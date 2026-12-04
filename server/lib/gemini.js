import { recommendTeas } from './teas.js';

const EXTRACTION_SCHEMA = {
  type: 'OBJECT',
  properties: {
    estate: {
      type: 'STRING',
      nullable: true,
      description: 'Tea estate or garden name visible on the packet, or null if not clearly visible.',
    },
    flush: {
      type: 'STRING',
      enum: ['first', 'second', 'monsoon', 'autumn'],
      nullable: true,
      description: 'Harvest flush if explicitly visible on the packet, otherwise null.',
    },
    grade: {
      type: 'STRING',
      nullable: true,
      description: 'Leaf grade code visible on the packet (e.g. FTGFOP1, TGFOP), or null.',
    },
    tea_type: {
      type: 'STRING',
      nullable: true,
      description: 'Tea type visible on the packet (e.g. Black Tea, Green Tea, White Tea), or null.',
    },
    visible_text: {
      type: 'STRING',
      description: 'Short plain-text transcription of the main text actually visible on the packet.',
    },
    confidence: {
      type: 'NUMBER',
      description: 'Confidence score from 0.0 to 1.0 in the extraction accuracy.',
    },
    darjeeling_logo_visible: {
      type: 'BOOLEAN',
      nullable: true,
      description: 'true if the official Darjeeling GI emblem/logo (woman holding tea leaves / "Darjeeling" GI circular logo) is clearly visible, false if clearly absent on visible panels, null if unclear.',
    },
    tea_board_mark_visible: {
      type: 'BOOLEAN',
      nullable: true,
      description: 'true if a Tea Board of India seal/mark/text is clearly visible, false if clearly absent, null if unclear.',
    },
    certification_number_text: {
      type: 'STRING',
      nullable: true,
      description: 'GI or Tea Board certification/license number printed on the packet if visible, otherwise null.',
    },
    notes: {
      type: 'STRING',
      description: 'Brief factual note describing only what packaging/certification cues are visible in the photo.',
    },
  },
  required: [
    'estate',
    'flush',
    'grade',
    'tea_type',
    'visible_text',
    'confidence',
    'darjeeling_logo_visible',
    'tea_board_mark_visible',
    'certification_number_text',
    'notes',
  ],
};

const EXTRACTION_PROMPT = [
  'You are reading 1 or 2 photos of a Darjeeling tea packet or tin (front and/or back label).',
  'Extract ONLY text and visual cues that are actually visible across the provided image(s) and merge them into one result.',
  'Rules:',
  '- Do NOT guess or infer tea details from memory.',
  '- Use null for any field that is not clearly visible on the packet.',
  '- For flush, only use one of: "first", "second", "monsoon", "autumn", or null.',
  '- For darjeeling_logo_visible and tea_board_mark_visible, return true only if clearly visible, false if clearly not shown on the visible surface, or null if uncertain/cropped/back not shown.',
  '- For certification_number_text, extract exact printed GI/Tea Board certification or license numbers if visible, else null.',
  '- For notes, summarize only observable label/certification cues in one short sentence.',
  '- Set confidence between 0 and 1 based on image clarity and text legibility.',
  '- In visible_text, list the key text you can read across the image(s).',
].join('\n');

export const DEMO_EXTRACTION = {
  estate: "Margaret's Hope",
  flush: 'first',
  grade: 'FTGFOP1',
  tea_type: 'Black Tea',
  visible_text: "DEMO MODE: Margaret's Hope Darjeeling First Flush FTGFOP1",
  confidence: 0.92,
  darjeeling_logo_visible: true,
  tea_board_mark_visible: null,
  certification_number_text: null,
  notes: 'DEMO MODE: Darjeeling emblem visible on sample front label; back certification marks not shown.',
};

function clampConfidence(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(1, Number(num.toFixed(2))));
}

function sanitizeExtraction(raw) {
  const validFlushes = new Set(['first', 'second', 'monsoon', 'autumn']);
  return {
    estate: typeof raw?.estate === 'string' && raw.estate.trim() ? raw.estate.trim() : null,
    flush: validFlushes.has(raw?.flush) ? raw.flush : null,
    grade: typeof raw?.grade === 'string' && raw.grade.trim() ? raw.grade.trim() : null,
    tea_type: typeof raw?.tea_type === 'string' && raw.tea_type.trim() ? raw.tea_type.trim() : null,
    visible_text: typeof raw?.visible_text === 'string' ? raw.visible_text.trim() : '',
    confidence: clampConfidence(raw?.confidence),
    darjeeling_logo_visible: typeof raw?.darjeeling_logo_visible === 'boolean' ? raw.darjeeling_logo_visible : null,
    tea_board_mark_visible: typeof raw?.tea_board_mark_visible === 'boolean' ? raw.tea_board_mark_visible : null,
    certification_number_text:
      typeof raw?.certification_number_text === 'string' && raw.certification_number_text.trim()
        ? raw.certification_number_text.trim()
        : null,
    notes: typeof raw?.notes === 'string' ? raw.notes.trim() : '',
  };
}

const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function supportsThinkingLevel(model) {
  return /gemini-4-|gemini-3\.8-/i.test(String(model || ''));
}

function normalizeImagesInput({ images, imageBase64, mimeType }) {
  if (Array.isArray(images) && images.length > 0) {
    return images
      .slice(0, 2)
      .map((img) => ({
        imageBase64: img?.imageBase64 || '',
        mimeType: img?.mimeType || 'image/jpeg',
      }))
      .filter((img) => typeof img.imageBase64 === 'string' && img.imageBase64.trim());
  }
  if (typeof imageBase64 === 'string' && imageBase64.trim()) {
    return [{ imageBase64, mimeType: mimeType || 'image/jpeg' }];
  }
  return [];
}

async function callGeminiOnce({
  apiKey,
  model,
  body,
  timeoutMs,
  fetchImpl,
  expectJson = false,
}) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const startedAt = Date.now();

  let response;
  try {
    response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify(body),
    });
  } catch (error) {
    const elapsedMs = Date.now() - startedAt;
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      const err = new Error('Gemini request timed out. Please try again.');
      err.code = 'TIMEOUT';
      err.status = 504;
      err.retryable = true;
      err.elapsedMs = elapsedMs;
      throw err;
    }
    const err = new Error('Could not reach Gemini API. Check network or enable DEMO_MODE.');
    err.code = 'NETWORK_ERROR';
    err.status = 502;
    err.retryable = true;
    err.elapsedMs = elapsedMs;
    throw err;
  }

  const elapsedMs = Date.now() - startedAt;

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    const isBusy = response.status === 503 || response.status === 429;
    const err = new Error(
      isBusy
        ? `Gemini is temporarily busy (${response.status}). Please retry in a moment.`
        : `Gemini API returned status ${response.status}.`
    );
    err.code = isBusy ? 'GEMINI_UNAVAILABLE' : 'GEMINI_API_ERROR';
    err.status = isBusy ? response.status : 502;
    err.upstreamStatus = response.status;
    err.retryable = RETRYABLE_STATUSES.has(response.status);
    err.detail = detail.slice(0, 400);
    err.elapsedMs = elapsedMs;
    throw err;
  }

  const payload = await response.json();
  const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    const err = new Error('Gemini returned an empty response.');
    err.code = 'EMPTY_RESPONSE';
    err.status = 502;
    err.retryable = false;
    err.elapsedMs = elapsedMs;
    throw err;
  }

  if (!expectJson) {
    return { text: text.trim(), elapsedMs };
  }

  try {
    return { parsed: JSON.parse(text), elapsedMs };
  } catch {
    const err = new Error('Gemini returned invalid JSON.');
    err.code = 'INVALID_JSON';
    err.status = 502;
    err.retryable = false;
    err.elapsedMs = elapsedMs;
    throw err;
  }
}

/**
 * Shared retry + model-fallback runner for Gemini generateContent requests.
 */
async function callGeminiWithFallback({
  label,
  apiKey,
  models,
  buildBody,
  timeoutMs = 12000,
  retryDelayMs = 400,
  fetchImpl = fetch,
  log = console.log,
  expectJson = false,
}) {
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    err.code = 'MISSING_API_KEY';
    err.status = 500;
    throw err;
  }

  const uniqueModels = [...new Set(models.filter(Boolean))];
  const attempts = uniqueModels.length === 1 ? [uniqueModels[0], uniqueModels[0]] : uniqueModels;

  let lastError = null;
  for (let i = 0; i < attempts.length; i += 1) {
    const currentModel = attempts[i];
    const perAttemptTimeout = Math.max(4000, Math.min(timeoutMs, 10000));
    try {
      log(`[${label}] attempt ${i + 1}/${attempts.length} model=${currentModel}`);
      const res = await callGeminiOnce({
        apiKey,
        model: currentModel,
        body: buildBody(currentModel),
        timeoutMs: perAttemptTimeout,
        fetchImpl,
        expectJson,
      });
      return { ...res, modelUsed: currentModel };
    } catch (error) {
      lastError = error;
      log(
        `[${label}] failed model=${currentModel} code=${error.code} status=${error.upstreamStatus || error.status} elapsed=${error.elapsedMs || 0}ms detail=${JSON.stringify(error.detail || error.message)}`
      );
      if (!error.retryable || i === attempts.length - 1) {
        break;
      }
      if (retryDelayMs > 0) {
        await sleep(retryDelayMs);
      }
    }
  }

  throw lastError;
}

/**
 * Call Gemini Vision API (or return DEMO_EXTRACTION when demoMode is enabled).
 * Retries transient 503/429/timeout failures across fallback models.
 */
export async function extractPacketWithGemini({
  images,
  imageBase64,
  mimeType,
  apiKey = process.env.GEMINI_API_KEY,
  model = process.env.GEMINI_MODEL || 'gemini-4-hydrogen',
  fallbackModels = (process.env.GEMINI_FALLBACK_MODELS || 'gemini-3.8-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean),
  demoMode = process.env.DEMO_MODE === 'true',
  timeoutMs = 12000,
  retryDelayMs = 400,
  fetchImpl = fetch,
  log = console.log,
}) {
  if (demoMode) {
    log('[gemini] DEMO_MODE=true -> returning cached sample extraction');
    return { extraction: { ...DEMO_EXTRACTION }, demo: true, modelUsed: 'demo' };
  }

  const normalizedImages = normalizeImagesInput({ images, imageBase64, mimeType });
  const parts = [
    { text: EXTRACTION_PROMPT },
    ...normalizedImages.map((img) => ({
      inlineData: {
        mimeType: img.mimeType,
        data: img.imageBase64,
      },
    })),
  ];

  const { parsed, elapsedMs, modelUsed } = await callGeminiWithFallback({
    label: 'gemini',
    apiKey,
    models: [model, ...fallbackModels],
    timeoutMs,
    retryDelayMs,
    fetchImpl,
    log,
    expectJson: true,
    buildBody: (currentModel) => ({
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: EXTRACTION_SCHEMA,
        ...(supportsThinkingLevel(currentModel) ? { thinkingConfig: { thinkingLevel: 'LOW' } } : {}),
      },
    }),
  });

  const extraction = sanitizeExtraction(parsed);
  log(
    `[gemini] success model=${modelUsed} elapsed=${elapsedMs}ms imageCount=${normalizedImages.length} estate=${JSON.stringify(extraction.estate)} flush=${extraction.flush} confidence=${extraction.confidence}`
  );
  return { extraction, demo: false, modelUsed };
}

/**
 * Verify that GEMINI_API_KEY is valid, check available models (including "hydrogen" / gemini-4-hydrogen),
 * and run a minimal JSON-mode generateContent ping.
 */
export async function verifyGeminiApiKey({
  apiKey = process.env.GEMINI_API_KEY,
  model = process.env.GEMINI_MODEL || 'gemini-4-hydrogen',
  timeoutMs = 10000,
  fetchImpl = fetch,
} = {}) {
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    const err = new Error('GEMINI_API_KEY is missing or still set to the placeholder in .env.');
    err.code = 'MISSING_API_KEY';
    throw err;
  }

  const modelsRes = await fetchImpl('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100', {
    method: 'GET',
    headers: { 'x-goog-api-key': apiKey },
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!modelsRes.ok) {
    const detail = await modelsRes.text().catch(() => '');
    const err = new Error(`Model list check failed with HTTP ${modelsRes.status}: ${detail.slice(0, 200)}`);
    err.code = 'API_KEY_INVALID';
    throw err;
  }

  const modelsData = await modelsRes.json();
  const modelNames = (modelsData?.models || []).map((m) => String(m.name || '').replace(/^models\//, ''));
  const hydrogenModels = modelNames.filter((name) => name.toLowerCase().includes('hydrogen'));

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const pingRes = await fetchImpl(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      contents: [{ parts: [{ text: 'Return JSON {"ok": true} to confirm API connectivity.' }] }],
      generationConfig: {
        temperature: 0,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: { ok: { type: 'BOOLEAN' } },
          required: ['ok'],
        },
      },
    }),
  });

  if (!pingRes.ok) {
    const detail = await pingRes.text().catch(() => '');
    const err = new Error(`generateContent on "${model}" failed with HTTP ${pingRes.status}: ${detail.slice(0, 240)}`);
    err.code = 'MODEL_CALL_FAILED';
    err.hydrogenModels = hydrogenModels;
    throw err;
  }

  const pingData = await pingRes.json();
  const text = pingData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  let parsed = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = null;
  }

  return {
    ok: parsed?.ok === true,
    model,
    hydrogenAvailable: hydrogenModels.length > 0,
    hydrogenModels,
    totalModels: modelNames.length,
    rawReply: text,
  };
}

export const SUPPORTED_LANGUAGES = new Set(['English', 'Hindi', 'Bengali', 'Nepali']);

const TRANSLATION_SCHEMA = {
  type: 'OBJECT',
  properties: {
    tea_type: { type: 'STRING' },
    flush_label: { type: 'STRING' },
    flavor_notes: { type: 'ARRAY', items: { type: 'STRING' } },
    best_for: { type: 'ARRAY', items: { type: 'STRING' } },
    caffeine_level: { type: 'STRING' },
    aroma: { type: 'STRING' },
    liquor_color: { type: 'STRING' },
    best_time_of_day: { type: 'STRING' },
    milk_guidance: { type: 'STRING' },
    estate_story: { type: 'STRING' },
    not_available_label: { type: 'STRING' },
  },
  required: [
    'tea_type',
    'flush_label',
    'flavor_notes',
    'best_for',
    'caffeine_level',
    'aroma',
    'liquor_color',
    'best_time_of_day',
    'milk_guidance',
    'estate_story',
    'not_available_label',
  ],
};

const translationCache = new Map();
const MAX_TRANSLATION_CACHE = 200;

export function clearTranslationCache() {
  translationCache.clear();
}

function buildDemoTranslation(fields, targetLanguage) {
  const tags = {
    Hindi: { prefix: '[हिन्दी डेमो]', na: 'उपलब्ध नहीं' },
    Bengali: { prefix: '[বাংলা ডেমো]', na: 'তথ্য নেই' },
    Nepali: { prefix: '[नेपाली डेमो]', na: 'उपलब्ध छैन' },
  };
  const t = tags[targetLanguage] || { prefix: `[${targetLanguage}]`, na: 'Not available' };
  const mark = (v) => (v === 'Not available' ? t.na : `${t.prefix} ${v}`);
  return {
    tea_type: mark(fields.tea_type),
    flush_label: mark(fields.flush_label),
    flavor_notes: (fields.flavor_notes || []).map((n) => mark(n)),
    best_for: (fields.best_for || ['Not available']).map((n) => mark(n)),
    caffeine_level: mark(fields.caffeine_level || 'Not available'),
    aroma: mark(fields.aroma),
    liquor_color: mark(fields.liquor_color),
    best_time_of_day: mark(fields.best_time_of_day),
    milk_guidance: mark(fields.milk_guidance),
    estate_story: mark(fields.estate_story),
    not_available_label: t.na,
  };
}

/**
 * Translate a tea row's display fields into English, Hindi, Bengali, or Nepali using Gemini JSON mode.
 * Caches results in memory per (row, language).
 */
export async function translateTeaFields({
  rowKey,
  fields,
  targetLanguage,
  apiKey = process.env.GEMINI_API_KEY,
  model = process.env.GEMINI_TEXT_MODEL || 'gemini-3.5-flash-lite',
  fallbackModels = ['gemini-3.8-flash', 'gemini-3.1-flash-lite'],
  demoMode = process.env.DEMO_MODE === 'true',
  timeoutMs = 10000,
  retryDelayMs = 300,
  fetchImpl = fetch,
  log = console.log,
  cache = translationCache,
}) {
  if (!SUPPORTED_LANGUAGES.has(targetLanguage)) {
    const err = new Error('Unsupported language. Choose English, Hindi, Bengali, or Nepali.');
    err.code = 'UNSUPPORTED_LANGUAGE';
    err.status = 400;
    throw err;
  }

  if (targetLanguage === 'English') {
    return { language: 'English', translated: fields, cached: true, demo: false };
  }

  const cacheKey = `${rowKey}::${targetLanguage}`;
  if (cache.has(cacheKey)) {
    log(`[translate] cache hit key=${cacheKey}`);
    return { language: targetLanguage, translated: cache.get(cacheKey), cached: true, demo: demoMode };
  }

  if (demoMode) {
    const demoTranslated = buildDemoTranslation(fields, targetLanguage);
    cache.set(cacheKey, demoTranslated);
    return { language: targetLanguage, translated: demoTranslated, cached: false, demo: true };
  }

  const prompt = [
    `Translate ONLY the provided tea display fields into ${targetLanguage}.`,
    'Strict rules:',
    '- Translate ONLY; do NOT add, remove, or change any facts.',
    '- Keep numbers, units, measurements, tea grades, and URLs completely unchanged.',
    '- Translate "Not available" naturally into the target language for not_available_label and any field equal to "Not available".',
    '',
    JSON.stringify(fields),
  ].join('\n');

  const { parsed, elapsedMs, modelUsed } = await callGeminiWithFallback({
    label: 'translate',
    apiKey,
    models: [model, ...fallbackModels],
    timeoutMs,
    retryDelayMs,
    fetchImpl,
    log,
    expectJson: true,
    buildBody: (currentModel) => ({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: TRANSLATION_SCHEMA,
        ...(supportsThinkingLevel(currentModel) ? { thinkingConfig: { thinkingLevel: 'LOW' } } : {}),
      },
    }),
  });

  const translated = {
    tea_type: typeof parsed?.tea_type === 'string' ? parsed.tea_type : fields.tea_type,
    flush_label: typeof parsed?.flush_label === 'string' ? parsed.flush_label : fields.flush_label,
    flavor_notes: Array.isArray(parsed?.flavor_notes) ? parsed.flavor_notes.map(String) : fields.flavor_notes,
    best_for: Array.isArray(parsed?.best_for)
      ? parsed.best_for.map(String)
      : fields.best_for || ['Not available'],
    caffeine_level:
      typeof parsed?.caffeine_level === 'string'
        ? parsed.caffeine_level
        : fields.caffeine_level || 'Not available',
    aroma: typeof parsed?.aroma === 'string' ? parsed.aroma : fields.aroma,
    liquor_color: typeof parsed?.liquor_color === 'string' ? parsed.liquor_color : fields.liquor_color,
    best_time_of_day:
      typeof parsed?.best_time_of_day === 'string' ? parsed.best_time_of_day : fields.best_time_of_day,
    milk_guidance: typeof parsed?.milk_guidance === 'string' ? parsed.milk_guidance : fields.milk_guidance,
    estate_story: typeof parsed?.estate_story === 'string' ? parsed.estate_story : fields.estate_story,
    not_available_label:
      typeof parsed?.not_available_label === 'string' ? parsed.not_available_label : 'Not available',
  };

  if (cache.size >= MAX_TRANSLATION_CACHE) {
    const oldestKey = cache.keys().next().value;
    cache.delete(oldestKey);
  }
  cache.set(cacheKey, translated);
  log(`[translate] success lang=${targetLanguage} model=${modelUsed} elapsed=${elapsedMs}ms`);

  return { language: targetLanguage, translated, cached: false, demo: false, modelUsed };
}

const CHAT_SYSTEM_PROMPT = [
  'You are Chiya Guide, a concise, visual-first Darjeeling tea expert helping a visitor.',
  'Follow these rules strictly:',
  '1. For facts about this tea or alternative recommendations, use ONLY the provided matched tea JSON row, the provided verified catalog summary, and the user memory (quiz taste preferences & saved teas). Never invent facts or unlisted teas.',
  '2. If a requested attribute in the tea JSON row is "UNVERIFIED" or empty, honestly say it is not verified in the catalog for this tea.',
  '3. For general questions (such as food pairings, serving ideas, or general tea tips — or general flush brewing guidance after stating lot brew specs are unverified), keep tips concise and prefix your reply with the exact phrase "General suggestion:".',
  '4. If the question is unrelated to tea, politely decline in one short sentence.',
  '5. Construct your response for an INFOGRAPHIC UI — ultra-concise (max 1–2 crisp sentences in "reply"; zero paragraphs or walls of text).',
  '6. Reply ONLY as a compact JSON object (no markdown fences) with shape:',
  '   {"intent":"brew"|"pairing"|"taste"|"origin"|"recommend"|"general","headline":"<3-6 word infographic title>","reply":"<1-2 short grounded sentences>","steps":[{"icon":"temp"|"time"|"leaf"|"cup"|"food"|"aroma"|"mountain"|"spark","label":"<1-2 word step>","value":"<2-5 word concise spec or suggestion>"}],"highlights":["<2-4 short 2-4 word visual tags>"]}',
  '   Choose intent="brew" for brewing/temp/steep/milk prep, "pairing" for food/serving, "taste" for flavor/aroma/strength/caffeine, "origin" for estate/altitude/harvest/season, "recommend" for alternatives/fit, and "general" for anything else or declines (set steps=[] and highlights=[] when declining). Populate 3 visual "steps" for brew, pairing, taste, and origin questions so the chat interface renders infographic step cards.',
].join('\n');

function detectChatIntent(question, suggestedTeas = []) {
  const q = String(question || '').toLowerCase();
  if (/\b(weather|code|python|crypto|politics|cricket|movie|math|sports|stock)\b/i.test(q)) {
    return 'general';
  }
  if (
    suggestedTeas.length > 0 ||
    /\b(recommend|suggest|alternative|stronger|bolder|milder|lighter|other|instead|fit|match|quiz)\b/i.test(q)
  ) {
    return 'recommend';
  }
  if (/\b(brew|steep|temp|temperature|water|time|grams|boil|make|prepare|kettle|infuse|cup|milk)\b/i.test(q)) {
    return 'brew';
  }
  if (/\b(pair|pairing|pairings|food|eat|snack|biscuit|dessert|serve|serving|cold|iced|sweet|cake|scone)\b/i.test(q)) {
    return 'pairing';
  }
  if (/\b(flavor|flavour|taste|aroma|strength|astringency|liquor|colour|color|caffeine|notes)\b/i.test(q)) {
    return 'taste';
  }
  if (/\b(origin|estate|elevation|altitude|story|history|flush|harvest|season|where|ghum|kurseong)\b/i.test(q)) {
    return 'origin';
  }
  return 'general';
}

const ALLOWED_STEP_ICONS = new Set(['temp', 'time', 'leaf', 'cup', 'food', 'aroma', 'mountain', 'spark']);

function sanitizeChatSteps(rawSteps) {
  if (!Array.isArray(rawSteps)) return [];
  return rawSteps
    .filter((s) => s && typeof s === 'object' && String(s.label || '').trim() && String(s.value || '').trim())
    .slice(0, 4)
    .map((s) => ({
      icon: ALLOWED_STEP_ICONS.has(String(s.icon || '').trim()) ? String(s.icon).trim() : 'spark',
      label: String(s.label).trim().slice(0, 28),
      value: String(s.value).trim().slice(0, 48),
    }));
}

function parseStructuredChatReply(rawText, fallbackIntent) {
  const clean = String(rawText || '').trim();
  const unfenced = clean
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (unfenced.startsWith('{') && unfenced.endsWith('}')) {
    try {
      const parsed = JSON.parse(unfenced);
      if (parsed && typeof parsed.reply === 'string' && parsed.reply.trim()) {
        const validIntents = new Set(['brew', 'pairing', 'taste', 'origin', 'recommend', 'general']);
        const intent = validIntents.has(parsed.intent) ? parsed.intent : fallbackIntent;
        const highlights = Array.isArray(parsed.highlights)
          ? parsed.highlights
              .map((h) => String(h || '').trim())
              .filter(Boolean)
              .slice(0, 4)
          : [];
        return {
          intent,
          headline: typeof parsed.headline === 'string' ? parsed.headline.trim().slice(0, 72) : '',
          reply: parsed.reply.trim(),
          steps: sanitizeChatSteps(parsed.steps),
          highlights,
        };
      }
    } catch {
      // Fall back safely to plain-text parsing
    }
  }

  return {
    intent: fallbackIntent,
    headline: '',
    reply: clean,
    steps: [],
    highlights: [],
  };
}

function buildFallbackChatSteps(intent, tea, isMissing) {
  if (!tea) {
    if (intent === 'brew') {
      return [
        { icon: 'temp', label: '1st Flush', value: '85–90°C · 2.5–3m' },
        { icon: 'time', label: '2nd Flush', value: '90–95°C · 3–4m' },
        { icon: 'cup', label: 'White / Tea', value: '80–85°C · Plain' },
      ];
    }
    if (intent === 'pairing') {
      return [
        { icon: 'food', label: '1st Flush', value: 'Shortbread & citrus' },
        { icon: 'spark', label: '2nd Flush', value: 'Warm scones & almond' },
        { icon: 'cup', label: 'Serving', value: 'Plain or light milk' },
      ];
    }
    if (intent === 'origin') {
      return [
        { icon: 'mountain', label: 'Altitude', value: '245–2,103 m ASL' },
        { icon: 'spark', label: 'Atlas', value: '10 heritage estates' },
        { icon: 'leaf', label: 'Harvests', value: 'Spring, Summer, Autumn' },
      ];
    }
    return [];
  }

  const flush = String(tea?.flush || '').toLowerCase();
  const teaType = String(tea?.tea_type || '').toLowerCase();
  const isDelicate = flush === 'first' || teaType.includes('white') || teaType.includes('moonlight');

  if (intent === 'brew') {
    return [
      {
        icon: 'temp',
        label: 'Water',
        value: !isMissing(tea.brew_temp_c) ? `${tea.brew_temp_c}°C` : isDelicate ? '~85–90°C (Est.)' : '~90–95°C (Est.)',
      },
      {
        icon: 'time',
        label: 'Steep',
        value: !isMissing(tea.brew_time_min) ? `${tea.brew_time_min} min` : isDelicate ? '~2.5–3 min (Est.)' : '~3–4 min (Est.)',
      },
      {
        icon: 'cup',
        label: 'Serve',
        value:
          String(tea.milk_recommended || '').toLowerCase() === 'yes'
            ? 'Warm, milk ok'
            : 'Strain & sip plain',
      },
    ];
  }

  if (intent === 'pairing') {
    return isDelicate
      ? [
          { icon: 'food', label: 'Sweet', value: 'Butter shortbread' },
          { icon: 'spark', label: 'Fresh', value: 'Citrus / poached pear' },
          { icon: 'cup', label: 'Cup Prep', value: 'Serve warm plain' },
        ]
      : [
          { icon: 'food', label: 'Bakery', value: 'Warm scones & jam' },
          { icon: 'spark', label: 'Crunch', value: 'Almond biscotti' },
          { icon: 'cup', label: 'Cup Prep', value: 'Plain or light milk' },
        ];
  }

  if (intent === 'origin') {
    return [
      {
        icon: 'mountain',
        label: 'Garden',
        value: !isMissing(tea.elevation_m) ? `${tea.elevation_m} m ASL` : 'Darjeeling Slopes',
      },
      {
        icon: 'spark',
        label: 'Harvest',
        value: !isMissing(tea.flush) ? `${tea.flush} flush` : 'Seasonal lot',
      },
      {
        icon: 'leaf',
        label: 'Style',
        value: !isMissing(tea.tea_type) ? tea.tea_type : 'Orthodox leaf',
      },
    ];
  }

  return [];
}

function buildChatVisualCard({ intent, tea, suggestedTeas = [], highlights = [], headline = '', steps = [] }) {
  const safeTea = tea && typeof tea === 'object' ? tea : null;

  const isMissing = (v) =>
    v === null ||
    v === undefined ||
    String(v).trim() === '' ||
    String(v).trim().toUpperCase() === 'UNVERIFIED';

  const cleanList = (arr) =>
    Array.isArray(arr) ? arr.filter((x) => !isMissing(x)) : [];

  const resolvedSteps = steps.length > 0 ? steps : buildFallbackChatSteps(intent, safeTea, isMissing);

  if (intent === 'brew') {
    if (!safeTea) {
      return {
        type: 'brew',
        isGeneral: true,
        headline: headline || 'Darjeeling Steep Cheat Sheet',
        estate: 'Darjeeling Tea Atlas',
        flush: 'first',
        tea_type: 'Black Tea',
        brew_temp_c: '85-95',
        brew_time_min: '2.5-4',
        grams_per_cup: '2-2.5',
        milk_recommended: 'no',
        steps: resolvedSteps,
        highlights,
      };
    }
    return {
      type: 'brew',
      headline: headline || `Steep Ritual · ${safeTea.estate}`,
      estate: safeTea.estate,
      flush: safeTea.flush,
      tea_type: safeTea.tea_type,
      brew_temp_c: safeTea.brew_temp_c,
      brew_time_min: safeTea.brew_time_min,
      grams_per_cup: safeTea.grams_per_cup,
      milk_recommended: safeTea.milk_recommended,
      steps: resolvedSteps,
      highlights,
    };
  }

  if (intent === 'pairing') {
    return {
      type: 'pairing',
      headline: headline || (safeTea ? `Serving & Pairings · ${safeTea.estate}` : 'Darjeeling Tea Pairings'),
      estate: safeTea?.estate || 'Darjeeling',
      flush: safeTea?.flush || 'first',
      tea_type: safeTea?.tea_type || 'Black Tea',
      milk_recommended: safeTea?.milk_recommended || 'no',
      best_time_of_day: safeTea?.best_time_of_day || 'UNVERIFIED',
      best_for: safeTea ? cleanList(safeTea.best_for) : [],
      steps: resolvedSteps,
      highlights,
    };
  }

  if (intent === 'taste' && safeTea) {
    return {
      type: 'taste',
      headline: headline || `Cup Character · ${safeTea.estate}`,
      estate: safeTea.estate,
      flush: safeTea.flush,
      liquor_color: safeTea.liquor_color,
      aroma: safeTea.aroma,
      strength_1to5: safeTea.strength_1to5,
      astringency_1to5: safeTea.astringency_1to5,
      caffeine_level: safeTea.caffeine_level,
      flavor_notes: cleanList(safeTea.flavor_notes),
      steps: resolvedSteps,
      highlights,
    };
  }

  if (intent === 'origin') {
    return {
      type: 'origin',
      headline: headline || (safeTea ? `${safeTea.estate} Terroir` : 'Darjeeling Tea Atlas'),
      estate: safeTea?.estate || 'Darjeeling',
      flush: safeTea?.flush || 'first',
      elevation_m: safeTea?.elevation_m || '245-2103',
      best_for: safeTea ? cleanList(safeTea.best_for) : [],
      steps: resolvedSteps,
      highlights,
    };
  }

  if (intent === 'recommend' && suggestedTeas.length > 0) {
    return {
      type: 'recommend',
      headline: headline || (safeTea ? 'Similar Catalog Picks' : 'Personalised Tea Picks'),
      estate: safeTea?.estate || 'Catalog Matchmaker',
      highlights,
    };
  }

  return null;
}

function compactCatalogEntry(t) {
  return {
    estate: t.estate,
    flush: t.flush,
    tea_type: t.tea_type,
    strength_1to5: t.strength_1to5,
    milk_recommended: t.milk_recommended,
    flavor_notes: t.flavor_notes,
    best_for: t.best_for,
    caffeine_level: t.caffeine_level,
  };
}

function pickSuggestedTeas(tea, question, catalog, memory) {
  if (!Array.isArray(catalog) || catalog.length === 0) return [];
  const q = String(question || '').toLowerCase();
  const isGlobal = !tea || typeof tea !== 'object';
  const explicitRecVerb = /(recommend|suggest|similar|alternative|stronger|bolder|milder|lighter|other|instead|fit|find|pick|best|which tea)/i.test(
    q
  );
  const styleKeyword = /(milk|white tea|oolong|muscatel|floral|first flush|second flush|autumn|relax|focus|morning|evening)/i.test(
    q
  );
  const brewOrPairQuestion = /\b(brew|steep|temp|temperature|boil|kettle|pair|pairing|pairings|food|eat|snack|biscuit|dessert|scone)\b/i.test(
    q
  );
  if (brewOrPairQuestion && !explicitRecVerb) return [];
  const wantsRec =
    explicitRecVerb || (isGlobal && styleKeyword) || (!brewOrPairQuestion && /\bmilk\b/i.test(q));
  if (!wantsRec) return [];

  const others = tea
    ? catalog.filter((item) => !(item.estate === tea.estate && item.flush === tea.flush))
    : catalog;
  if (others.length === 0) return [];

  // Optional direct style narrowing for global queries ("white tea", "first flush", "muscatel")
  let pool = others;
  if (/\bwhite\b/i.test(q)) {
    const sub = pool.filter((t) => String(t.tea_type || '').toLowerCase().includes('white'));
    if (sub.length > 0) pool = sub;
  } else if (/\boolong\b/i.test(q)) {
    const sub = pool.filter((t) => String(t.tea_type || '').toLowerCase().includes('oolong'));
    if (sub.length > 0) pool = sub;
  } else if (/\b(first|1st|spring)\b/i.test(q)) {
    const sub = pool.filter((t) => String(t.flush || '').toLowerCase() === 'first');
    if (sub.length > 0) pool = sub;
  } else if (/\b(second|2nd|summer|muscatel)\b/i.test(q)) {
    const sub = pool.filter((t) => String(t.flush || '').toLowerCase() === 'second');
    if (sub.length > 0) pool = sub;
  } else if (/\b(autumn|autumnal)\b/i.test(q)) {
    const sub = pool.filter((t) => String(t.flush || '').toLowerCase() === 'autumn');
    if (sub.length > 0) pool = sub;
  }

  const prefs = {
    strength: /(stronger|bolder|richer|full|bold)/i.test(q)
      ? 'bold'
      : /(milder|lighter|gentle|delicate|mild|floral|smooth)/i.test(q)
        ? 'mild'
        : memory?.tasteProfile?.strength || 'mild',
    time: /(evening|afternoon|unwind)/i.test(q)
      ? 'evening'
      : /(morning|wake)/i.test(q)
        ? 'morning'
        : memory?.tasteProfile?.time || 'morning',
    milk: /(with milk|\bmilk\b)/i.test(q) && !/without milk|no milk|plain/i.test(q)
      ? 'yes'
      : memory?.tasteProfile?.milk || 'no',
    bestFor: /(relax|calm|sooth)/i.test(q)
      ? 'relaxation'
      : /(focus|alert|clarity)/i.test(q)
        ? 'focus'
        : /(refresh|energy|uplift)/i.test(q)
          ? 'refreshment'
          : memory?.tasteProfile?.bestFor || '',
  };

  const count = isGlobal ? 3 : 2;
  return recommendTeas(prefs, pool)
    .slice(0, count)
    .map((r) => r.tea);
}

function buildDemoChatReply(tea, question, suggestedTeas, memory, intent) {
  const q = String(question || '').toLowerCase();
  const isMissing = (v) =>
    v === null ||
    v === undefined ||
    String(v).trim() === '' ||
    String(v).trim().toUpperCase() === 'UNVERIFIED';

  if (/\b(weather|code|python|crypto|politics|cricket|movie|math|sports|stock)\b/i.test(q)) {
    return {
      intent: 'general',
      headline: '',
      reply: 'I can only answer questions about Darjeeling tea recommendations, estates, and brewing tips.',
      steps: [],
      highlights: [],
    };
  }
  if (!tea) {
    if (suggestedTeas.length > 0) {
      const names = suggestedTeas.map((s) => `${s.estate} (${s.flush} flush)`).join(', ');
      const prefNote = memory?.tasteProfile?.strength
        ? `Matched to your ${memory.tasteProfile.strength} taste profile:`
        : 'Recommended from our verified Darjeeling atlas:';
      return {
        intent: 'recommend',
        headline: 'Curated For Your Cup',
        reply: `${prefNote} explore ${names}. Tap any card below for tasting gauges & steep timer.`,
        steps: [],
        highlights: suggestedTeas.map((s) => `${s.estate} · ${s.flush}`),
      };
    }
    if (intent === 'pairing') {
      return {
        intent: 'pairing',
        headline: 'Darjeeling Pairing Guide',
        reply: 'General suggestion: Match floral First Flush with citrus biscuits or shortbread, and fuller Second Flush muscatel with warm scones or nuts.',
        steps: buildFallbackChatSteps('pairing', null, isMissing),
        highlights: ['Citrus shortbread', 'Warm scones', 'Serve warm plain'],
      };
    }
    if (intent === 'origin') {
      return {
        intent: 'origin',
        headline: 'Darjeeling Garden Atlas',
        reply: 'Our verified catalog spans 10 heritage gardens across slopes from ~245 m (Glenburn) up to 2,103 m (Happy Valley).',
        steps: buildFallbackChatSteps('origin', null, isMissing),
        highlights: ['10 heritage estates', '30 verified lots', 'Spring to Autumn'],
      };
    }
    return {
      intent: 'brew',
      headline: 'Darjeeling Brew Guide',
      reply: 'General suggestion: Steep delicate First Flush at ~85–90°C for 2.5–3 min plain, and Second Flush muscatel at ~90–95°C for 3–4 min.',
      steps: buildFallbackChatSteps('brew', null, isMissing),
      highlights: ['85–90°C Spring', '90–95°C Summer', '2–2.5g loose leaf'],
    };
  }

  if (intent === 'pairing' || /\b(pair|pairing|pairings|food|eat|snack|biscuit|dessert|serve|serving|cold|iced)\b/i.test(q)) {
    return {
      intent: 'pairing',
      headline: `${tea.estate} Pairing Guide`,
      reply: `General suggestion: Pair ${tea.estate} (${tea.flush} flush) with delicate butter shortbread or mild scones so floral notes shine.`,
      steps: buildFallbackChatSteps('pairing', tea, isMissing),
      highlights: ['Light shortbread', 'Almond biscotti', 'Serve warm plain'],
    };
  }
  if (suggestedTeas.length > 0) {
    const names = suggestedTeas.map((s) => `${s.estate} (${s.flush} flush)`).join(' or ');
    const prefHint = memory?.tasteProfile?.strength
      ? ` Based on your ${memory.tasteProfile.strength} quiz preference,`
      : '';
    return {
      intent: 'recommend',
      headline: 'Catalog Comparisons',
      reply: `${prefHint ? prefHint.trim() : 'From our verified catalog,'} try ${names} to compare with ${tea.estate}.`,
      steps: [],
      highlights: suggestedTeas.map((s) => `${s.estate} · ${s.flush}`),
    };
  }
  const flavors = Array.isArray(tea.flavor_notes)
    ? tea.flavor_notes.filter((f) => String(f).toUpperCase() !== 'UNVERIFIED')
    : [];
  const flavorLine =
    flavors.length > 0 ? `Flavor notes: ${flavors.join(', ')}.` : 'Flavor notes are not verified for this lot.';
  const brewLine =
    !isMissing(tea.brew_temp_c) || !isMissing(tea.brew_time_min)
      ? `Brew guide: ${tea.brew_temp_c}°C for ${tea.brew_time_min} min.`
      : 'Specific brew time/temperature is not verified in the catalog.';

  if (intent === 'brew') {
    const flushLower = String(tea.flush || '').toLowerCase();
    const isLightFlush = flushLower === 'first' || String(tea.tea_type || '').toLowerCase().includes('white');
    if (!isMissing(tea.brew_temp_c) || !isMissing(tea.brew_time_min)) {
      return {
        intent: 'brew',
        headline: `${tea.estate} Steep Ritual`,
        reply: `${tea.estate} (${tea.flush} flush): ${brewLine}`,
        steps: buildFallbackChatSteps('brew', tea, isMissing),
        highlights: [
          !isMissing(tea.brew_temp_c) ? `${tea.brew_temp_c}°C water` : 'Check temp on tin',
          !isMissing(tea.brew_time_min) ? `${tea.brew_time_min} min steep` : 'Check steep time',
          !isMissing(tea.grams_per_cup) ? `${tea.grams_per_cup}g leaf / cup` : 'Loose leaf',
        ],
      };
    }
    const generalBrewTip = isLightFlush
      ? 'General suggestion: Darjeeling first flush and delicate teas shine around ~85–90°C for 2.5–3 min plain.'
      : 'General suggestion: Darjeeling second or autumn flush teas brew smoothly at ~90–95°C for 3–4 min.';
    return {
      intent: 'brew',
      headline: `${tea.estate} · Flush Steep Guide`,
      reply: `${tea.estate} (${tea.flush} flush): ${brewLine} ${generalBrewTip}`,
      steps: buildFallbackChatSteps('brew', tea, isMissing),
      highlights: isLightFlush
        ? ['~85–90°C gentle water', '2.5–3 min steep', 'Enjoy plain']
        : ['~90–95°C hot water', '3–4 min steep', 'Whole leaf'],
    };
  }
  return {
    intent: intent || 'taste',
    headline: `${tea.estate} (${tea.flush} flush)`,
    reply: `${tea.estate} (${tea.flush} flush, ${tea.tea_type}): ${flavorLine} ${brewLine}`,
    steps: buildFallbackChatSteps(intent || 'taste', tea, isMissing),
    highlights: flavors.slice(0, 3),
  };
}

/**
 * Grounded Q&A about a matched tea row or global Darjeeling catalog recommendations + user memory.
 * Caps conversation history to the last 4 messages.
 */
export async function chatAboutTea({
  tea = null,
  question,
  history = [],
  catalog = [],
  memory = null,
  apiKey = process.env.GEMINI_API_KEY,
  model = process.env.GEMINI_TEXT_MODEL || 'gemini-3.5-flash-lite',
  fallbackModels = ['gemini-3.8-flash', 'gemini-3.1-flash-lite'],
  demoMode = process.env.DEMO_MODE === 'true',
  timeoutMs = 10000,
  retryDelayMs = 300,
  fetchImpl = fetch,
  log = console.log,
}) {
  const cleanQuestion = typeof question === 'string' ? question.trim().slice(0, 400) : '';
  if (!cleanQuestion) {
    const err = new Error('Please enter a question about this tea.');
    err.code = 'MISSING_QUESTION';
    err.status = 400;
    throw err;
  }
  const safeTea = tea && typeof tea === 'object' ? tea : null;

  const suggestedTeas = pickSuggestedTeas(safeTea, cleanQuestion, catalog, memory);
  const safeMemory = {
    tasteProfile: memory?.tasteProfile || null,
    savedTeas: Array.isArray(memory?.savedTeas) ? memory.savedTeas.slice(0, 10) : [],
  };
  const usedMemory = Boolean(safeMemory.tasteProfile || safeMemory.savedTeas.length > 0);
  const fallbackIntent = detectChatIntent(cleanQuestion, suggestedTeas);

  if (demoMode) {
    const demoStructured = buildDemoChatReply(safeTea, cleanQuestion, suggestedTeas, safeMemory, fallbackIntent);
    const visualCard = buildChatVisualCard({
      intent: demoStructured.intent,
      tea: safeTea,
      suggestedTeas,
      highlights: demoStructured.highlights,
      headline: demoStructured.headline,
      steps: demoStructured.steps,
    });
    log(`[chat] DEMO_MODE=true estate=${JSON.stringify(safeTea?.estate || 'GLOBAL')} suggestions=${suggestedTeas.length}`);
    return {
      reply: demoStructured.reply,
      intent: demoStructured.intent,
      headline: demoStructured.headline,
      steps: demoStructured.steps,
      highlights: demoStructured.highlights,
      visualCard,
      suggestedTeas,
      usedMemory,
      demo: true,
      modelUsed: 'demo',
    };
  }

  const cappedHistory = Array.isArray(history)
    ? history
        .slice(-4)
        .filter((m) => m && typeof m.text === 'string' && m.text.trim())
        .map((m) => ({
          role: m.role === 'assistant' || m.role === 'model' ? 'model' : 'user',
          parts: [{ text: m.text.trim().slice(0, 500) }],
        }))
    : [];

  const catalogSnippet =
    Array.isArray(catalog) && catalog.length > 0
      ? `\nVerified catalog summary (for comparisons/recommendations only):\n${JSON.stringify(
          catalog.slice(0, safeTea ? 20 : 25).map(compactCatalogEntry)
        )}`
      : '';

  const memorySnippet = usedMemory
    ? `\nUser memory (remembered preferences & saved teas):\n${JSON.stringify(safeMemory)}`
    : '';

  const teaContextLine = safeTea
    ? `Matched tea row JSON:\n${JSON.stringify(safeTea)}`
    : 'No single tea scanned yet — help the visitor discover the right tea from the Darjeeling catalog summary or answer general Darjeeling tea questions.';

  const contents = [
    ...cappedHistory,
    {
      role: 'user',
      parts: [
        {
          text: `${teaContextLine}${memorySnippet}${catalogSnippet}\n\nQuestion: ${cleanQuestion}`,
        },
      ],
    },
  ];

  const { text, elapsedMs, modelUsed } = await callGeminiWithFallback({
    label: 'chat',
    apiKey,
    models: [model, ...fallbackModels],
    timeoutMs,
    retryDelayMs,
    fetchImpl,
    log,
    expectJson: false,
    buildBody: (currentModel) => ({
      systemInstruction: { parts: [{ text: CHAT_SYSTEM_PROMPT }] },
      contents,
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 320,
        ...(supportsThinkingLevel(currentModel) ? { thinkingConfig: { thinkingLevel: 'LOW' } } : {}),
      },
    }),
  });

  const structured = parseStructuredChatReply(text, fallbackIntent);
  const visualCard = buildChatVisualCard({
    intent: structured.intent,
    tea: safeTea,
    suggestedTeas,
    highlights: structured.highlights,
    headline: structured.headline,
    steps: structured.steps,
  });

  log(`[chat] success model=${modelUsed} elapsed=${elapsedMs}ms estate=${JSON.stringify(safeTea?.estate || 'GLOBAL')}`);
  return {
    reply: structured.reply,
    intent: structured.intent,
    headline: structured.headline,
    steps: structured.steps,
    highlights: structured.highlights,
    visualCard,
    suggestedTeas,
    usedMemory,
    demo: false,
    modelUsed,
  };
}
