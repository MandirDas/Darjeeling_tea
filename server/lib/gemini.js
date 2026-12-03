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
  },
  required: ['estate', 'flush', 'grade', 'tea_type', 'visible_text', 'confidence'],
};

const EXTRACTION_PROMPT = [
  'You are reading a photo of a Darjeeling tea packet or tin.',
  'Extract ONLY text and details that are actually visible on the label.',
  'Rules:',
  '- Do NOT guess or infer tea details from memory.',
  '- Use null for any field that is not clearly visible on the packet.',
  '- For flush, only use one of: "first", "second", "monsoon", "autumn", or null.',
  '- Set confidence between 0 and 1 based on image clarity and text legibility.',
  '- In visible_text, list the key text you can read on the packet.',
].join('\n');

export const DEMO_EXTRACTION = {
  estate: "Margaret's Hope",
  flush: 'first',
  grade: 'FTGFOP1',
  tea_type: 'Black Tea',
  visible_text: "DEMO MODE: Margaret's Hope Darjeeling First Flush FTGFOP1",
  confidence: 0.92,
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
  };
}

/**
 * Call Gemini Vision API (or return DEMO_EXTRACTION when demoMode is enabled).
 */
export async function extractPacketWithGemini({
  imageBase64,
  mimeType,
  apiKey = process.env.GEMINI_API_KEY,
  model = process.env.GEMINI_MODEL || 'gemini-3.8-flash',
  demoMode = process.env.DEMO_MODE === 'true',
  timeoutMs = 12000,
  fetchImpl = fetch,
}) {
  if (demoMode) {
    return { extraction: { ...DEMO_EXTRACTION }, demo: true };
  }

  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    err.code = 'MISSING_API_KEY';
    err.status = 500;
    throw err;
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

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
        contents: [
          {
            parts: [
              { text: EXTRACTION_PROMPT },
              {
                inlineData: {
                  mimeType,
                  data: imageBase64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
          responseSchema: EXTRACTION_SCHEMA,
        },
      }),
    });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      const err = new Error('Gemini vision request timed out. Please try again or pick your tea manually.');
      err.code = 'TIMEOUT';
      err.status = 504;
      throw err;
    }
    const err = new Error('Could not reach Gemini API. Check network or enable DEMO_MODE.');
    err.code = 'NETWORK_ERROR';
    err.status = 502;
    throw err;
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    const err = new Error(`Gemini API returned status ${response.status}.`);
    err.code = 'GEMINI_API_ERROR';
    err.status = 502;
    err.detail = detail.slice(0, 300);
    throw err;
  }

  const payload = await response.json();
  const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    const err = new Error('Gemini returned an empty response.');
    err.code = 'EMPTY_RESPONSE';
    err.status = 502;
    throw err;
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    const err = new Error('Gemini returned invalid JSON.');
    err.code = 'INVALID_JSON';
    err.status = 502;
    throw err;
  }

  return { extraction: sanitizeExtraction(parsed), demo: false };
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
