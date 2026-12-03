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

async function callGeminiVisionOnce({
  images,
  apiKey,
  model,
  timeoutMs,
  fetchImpl,
}) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const startedAt = Date.now();

  const parts = [
    { text: EXTRACTION_PROMPT },
    ...images.map((img) => ({
      inlineData: {
        mimeType: img.mimeType,
        data: img.imageBase64,
      },
    })),
  ];

  const generationConfig = {
    temperature: 0.1,
    responseMimeType: 'application/json',
    responseSchema: EXTRACTION_SCHEMA,
    ...(supportsThinkingLevel(model) ? { thinkingConfig: { thinkingLevel: 'LOW' } } : {}),
  };

  let response;
  try {
    response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig,
      }),
    });
  } catch (error) {
    const elapsedMs = Date.now() - startedAt;
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      const err = new Error('Gemini vision request timed out. Please try again or pick your tea manually.');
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
        ? `Gemini is temporarily busy (${response.status}). Please retry in a moment or pick your tea manually.`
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

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    const err = new Error('Gemini returned invalid JSON.');
    err.code = 'INVALID_JSON';
    err.status = 502;
    err.retryable = false;
    err.elapsedMs = elapsedMs;
    throw err;
  }

  return { extraction: sanitizeExtraction(parsed), elapsedMs };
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

  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    err.code = 'MISSING_API_KEY';
    err.status = 500;
    throw err;
  }

  const normalizedImages = normalizeImagesInput({ images, imageBase64, mimeType });
  const candidateModels = [...new Set([model, ...fallbackModels].filter(Boolean))];
  // If only one model is configured, retry it once on transient errors
  const attempts = candidateModels.length === 1 ? [candidateModels[0], candidateModels[0]] : candidateModels;

  let lastError = null;
  for (let i = 0; i < attempts.length; i += 1) {
    const currentModel = attempts[i];
    const perAttemptTimeout = Math.max(4000, Math.min(timeoutMs, 10000));
    try {
      log(
        `[gemini] attempt ${i + 1}/${attempts.length} model=${currentModel} imageCount=${normalizedImages.length}`
      );
      const { extraction, elapsedMs } = await callGeminiVisionOnce({
        images: normalizedImages,
        apiKey,
        model: currentModel,
        timeoutMs: perAttemptTimeout,
        fetchImpl,
      });
      log(
        `[gemini] success model=${currentModel} elapsed=${elapsedMs}ms estate=${JSON.stringify(extraction.estate)} flush=${extraction.flush} confidence=${extraction.confidence}`
      );
      return { extraction, demo: false, modelUsed: currentModel };
    } catch (error) {
      lastError = error;
      log(
        `[gemini] failed model=${currentModel} code=${error.code} status=${error.upstreamStatus || error.status} elapsed=${error.elapsedMs || 0}ms detail=${JSON.stringify(error.detail || error.message)}`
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
