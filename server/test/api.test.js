import assert from 'node:assert/strict';
import test from 'node:test';
import { extractPacketWithGemini } from '../lib/gemini.js';
import { createApp } from '../index.js';

test('extractPacketWithGemini returns cached sample in demoMode without calling fetch', async () => {
  let called = false;
  const result = await extractPacketWithGemini({
    imageBase64: '',
    mimeType: 'image/jpeg',
    demoMode: true,
    fetchImpl: async () => {
      called = true;
      throw new Error('Should not be called');
    },
  });

  assert.equal(called, false);
  assert.equal(result.demo, true);
  assert.equal(result.extraction.estate, "Margaret's Hope");
  assert.equal(result.extraction.flush, 'first');
});

test('extractPacketWithGemini parses strict JSON from mocked Gemini response', async () => {
  const mockResponse = {
    ok: true,
    json: async () => ({
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  estate: 'Castleton',
                  flush: 'autumn',
                  grade: 'TGFOP',
                  tea_type: 'Black Tea',
                  visible_text: 'Castleton Autumnal TGFOP',
                  confidence: 0.87,
                }),
              },
            ],
          },
        },
      ],
    }),
  };

  const result = await extractPacketWithGemini({
    imageBase64: 'ZmFrZQ==',
    mimeType: 'image/jpeg',
    apiKey: 'test-key',
    demoMode: false,
    fetchImpl: async () => mockResponse,
  });

  assert.equal(result.demo, false);
  assert.equal(result.extraction.estate, 'Castleton');
  assert.equal(result.extraction.flush, 'autumn');
  assert.equal(result.extraction.confidence, 0.87);
});

test('extractPacketWithGemini throws MISSING_API_KEY when key is unset', async () => {
  await assert.rejects(
    () =>
      extractPacketWithGemini({
        imageBase64: 'ZmFrZQ==',
        mimeType: 'image/jpeg',
        apiKey: '',
        demoMode: false,
      }),
    (err) => err.code === 'MISSING_API_KEY' && err.status === 500
  );
});

test('HTTP endpoints /api/teas, /api/recommend, and /api/scan work in DEMO_MODE', async () => {
  const prevDemo = process.env.DEMO_MODE;
  process.env.DEMO_MODE = 'true';

  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const teasRes = await fetch(`${baseUrl}/api/teas`);
    assert.equal(teasRes.status, 200);
    const teasBody = await teasRes.json();
    assert.equal(teasBody.teas.length, 30);

    const recRes = await fetch(`${baseUrl}/api/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ strength: 'mild', time: 'morning', milk: 'no' }),
    });
    assert.equal(recRes.status, 200);
    const recBody = await recRes.json();
    assert.equal(recBody.recommendations.length, 3);

    const scanRes = await fetch(`${baseUrl}/api/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64: 'ZmFrZQ==', mimeType: 'image/jpeg' }),
    });
    assert.equal(scanRes.status, 200);
    const scanBody = await scanRes.json();
    assert.equal(scanBody.demo, true);
    assert.equal(scanBody.matchType, 'exact');
    assert.equal(scanBody.tea.flush, 'first');
  } finally {
    server.close();
    if (prevDemo === undefined) {
      delete process.env.DEMO_MODE;
    } else {
      process.env.DEMO_MODE = prevDemo;
    }
  }
});

test('POST /api/scan rejects missing image or invalid mimeType when DEMO_MODE is false', async () => {
  const prevDemo = process.env.DEMO_MODE;
  process.env.DEMO_MODE = 'false';

  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const missingRes = await fetch(`${baseUrl}/api/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(missingRes.status, 400);

    const badMimeRes = await fetch(`${baseUrl}/api/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64: 'ZmFrZQ==', mimeType: 'application/pdf' }),
    });
    assert.equal(badMimeRes.status, 400);
  } finally {
    server.close();
    if (prevDemo === undefined) {
      delete process.env.DEMO_MODE;
    } else {
      process.env.DEMO_MODE = prevDemo;
    }
  }
});

test('verifyGeminiApiKey checks hydrogen models and JSON generateContent ping', async () => {
  const { verifyGeminiApiKey } = await import('../lib/gemini.js');

  const result = await verifyGeminiApiKey({
    apiKey: 'AIzaTestKey123456',
    model: 'gemini-4-hydrogen',
    fetchImpl: async (url) => {
      if (url.includes('/v1beta/models?')) {
        return {
          ok: true,
          json: async () => ({
            models: [
              { name: 'models/gemini-3.8-flash' },
              { name: 'models/gemini-4-hydrogen' },
            ],
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }],
        }),
      };
    },
  });

  assert.equal(result.ok, true);
  assert.equal(result.model, 'gemini-4-hydrogen');
  assert.equal(result.hydrogenAvailable, true);
  assert.deepEqual(result.hydrogenModels, ['gemini-4-hydrogen']);
});

test('extractPacketWithGemini falls back to flash model when primary returns 503', async () => {
  const calls = [];
  const result = await extractPacketWithGemini({
    imageBase64: 'ZmFrZQ==',
    mimeType: 'image/jpeg',
    apiKey: 'test-key',
    model: 'gemini-4-hydrogen',
    fallbackModels: ['gemini-3.8-flash'],
    retryDelayMs: 0,
    demoMode: false,
    log: () => {},
    fetchImpl: async (url) => {
      calls.push(url);
      if (url.includes('gemini-4-hydrogen')) {
        return {
          ok: false,
          status: 503,
          text: async () => '{"error":{"code":503,"message":"high demand"}}',
        };
      }
      return {
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      estate: "Margaret's Hope",
                      flush: 'second',
                      grade: null,
                      tea_type: 'Black Tea',
                      visible_text: "Margaret's Deck Goodricke",
                      confidence: 0.78,
                    }),
                  },
                ],
              },
            },
          ],
        }),
      };
    },
  });

  assert.equal(calls.length, 2);
  assert.equal(result.modelUsed, 'gemini-3.8-flash');
  assert.equal(result.extraction.estate, "Margaret's Hope");
});

test('extractPacketWithGemini returns friendly 503 error if all models are busy', async () => {
  await assert.rejects(
    () =>
      extractPacketWithGemini({
        imageBase64: 'ZmFrZQ==',
        mimeType: 'image/jpeg',
        apiKey: 'test-key',
        model: 'gemini-4-hydrogen',
        fallbackModels: ['gemini-3.8-flash'],
        retryDelayMs: 0,
        demoMode: false,
        log: () => {},
        fetchImpl: async () => ({
          ok: false,
          status: 503,
          text: async () => 'overloaded',
        }),
      }),
    (err) => err.status === 503 && err.code === 'GEMINI_UNAVAILABLE'
  );
});

test('extractPacketWithGemini sends up to 2 images in one request and merges extraction', async () => {
  let capturedBody = null;
  const result = await extractPacketWithGemini({
    images: [
      { imageBase64: 'ZnJvbnQ=', mimeType: 'image/jpeg' },
      { imageBase64: 'YmFjaw==', mimeType: 'image/png' },
    ],
    apiKey: 'test-key',
    model: 'gemini-4-hydrogen',
    demoMode: false,
    log: () => {},
    fetchImpl: async (_url, init) => {
      capturedBody = JSON.parse(init.body);
      return {
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      estate: 'Makaibari',
                      flush: 'first',
                      grade: 'FTGFOP1',
                      tea_type: 'Black Tea',
                      visible_text: 'Front: Makaibari; Back: First Flush FTGFOP1',
                      confidence: 0.94,
                    }),
                  },
                ],
              },
            },
          ],
        }),
      };
    },
  });

  const parts = capturedBody.contents[0].parts;
  assert.equal(parts.length, 3);
  assert.equal(parts[1].inlineData.data, 'ZnJvbnQ=');
  assert.equal(parts[2].inlineData.data, 'YmFjaw==');
  assert.equal(capturedBody.generationConfig.thinkingConfig.thinkingLevel, 'LOW');
  assert.equal(result.extraction.estate, 'Makaibari');
  assert.equal(result.extraction.grade, 'FTGFOP1');
});

test('extractPacketWithGemini returns sanitized authenticity cues', async () => {
  const result = await extractPacketWithGemini({
    images: [{ imageBase64: 'ZmFrZQ==', mimeType: 'image/jpeg' }],
    apiKey: 'test-key',
    model: 'gemini-4-hydrogen',
    demoMode: false,
    log: () => {},
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    estate: 'Castleton',
                    flush: 'first',
                    grade: null,
                    tea_type: 'Black Tea',
                    visible_text: 'Castleton Darjeeling GI Logo Tea Board India CTM-1234',
                    confidence: 0.9,
                    darjeeling_logo_visible: true,
                    tea_board_mark_visible: true,
                    certification_number_text: 'CTM-1234',
                    notes: 'Darjeeling GI emblem and Tea Board seal visible on label.',
                  }),
                },
              ],
            },
          },
        ],
      }),
    }),
  });

  assert.equal(result.extraction.darjeeling_logo_visible, true);
  assert.equal(result.extraction.tea_board_mark_visible, true);
  assert.equal(result.extraction.certification_number_text, 'CTM-1234');
  assert.match(result.extraction.notes, /Darjeeling GI emblem/);
});

test('translateTeaFields translates via Gemini JSON mode, preserves cache, and supports DEMO_MODE', async () => {
  const { translateTeaFields, clearTranslationCache } = await import('../lib/gemini.js');
  clearTranslationCache();

  const sampleFields = {
    tea_type: 'Black Tea',
    flush_label: 'First Flush (Spring)',
    flavor_notes: ['peach', 'floral'],
    aroma: 'Not available',
    liquor_color: 'light gold',
    best_time_of_day: 'Not available',
    milk_guidance: 'No milk (best plain)',
    estate_story: 'Harvested in spring.',
    not_available_label: 'Not available',
  };

  let fetchCalls = 0;
  const mockFetch = async () => {
    fetchCalls += 1;
    return {
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    tea_type: 'काली चाय',
                    flush_label: 'फर्स्ट फ्लश (वसंत)',
                    flavor_notes: ['आड़ू', 'फूलों जैसा'],
                    aroma: 'उपलब्ध नहीं',
                    liquor_color: 'हल्का सुनहरा',
                    best_time_of_day: 'उपलब्ध नहीं',
                    milk_guidance: 'बिना दूध के',
                    estate_story: 'वसंत में तोड़ी गई।',
                    not_available_label: 'उपलब्ध नहीं',
                  }),
                },
              ],
            },
          },
        ],
      }),
    };
  };

  const first = await translateTeaFields({
    rowKey: 'Makaibari|first|test',
    fields: sampleFields,
    targetLanguage: 'Hindi',
    apiKey: 'test-key',
    demoMode: false,
    fetchImpl: mockFetch,
    log: () => {},
  });
  assert.equal(first.cached, false);
  assert.equal(first.translated.tea_type, 'काली चाय');
  assert.equal(fetchCalls, 1);

  const second = await translateTeaFields({
    rowKey: 'Makaibari|first|test',
    fields: sampleFields,
    targetLanguage: 'Hindi',
    apiKey: 'test-key',
    demoMode: false,
    fetchImpl: mockFetch,
    log: () => {},
  });
  assert.equal(second.cached, true);
  assert.equal(fetchCalls, 1);

  const demo = await translateTeaFields({
    rowKey: 'Makaibari|first|demo',
    fields: sampleFields,
    targetLanguage: 'Bengali',
    demoMode: true,
    log: () => {},
  });
  assert.equal(demo.demo, true);
  assert.match(demo.translated.tea_type, /বাংলা ডেমো/);
});

test('chatAboutTea caps history to last 4 messages, sends grounded systemInstruction, and supports DEMO_MODE', async () => {
  const { chatAboutTea } = await import('../lib/gemini.js');
  const tea = {
    estate: 'Makaibari',
    flush: 'first',
    tea_type: 'Black Tea',
    flavor_notes: ['peach', 'floral'],
    brew_temp_c: 'UNVERIFIED',
    brew_time_min: 'UNVERIFIED',
  };

  let capturedPayload = null;
  const longHistory = [
    { role: 'user', text: 'q1' },
    { role: 'assistant', text: 'a1' },
    { role: 'user', text: 'q2' },
    { role: 'assistant', text: 'a2' },
    { role: 'user', text: 'q3' },
    { role: 'assistant', text: 'a3' },
  ];

  const live = await chatAboutTea({
    tea,
    question: 'What foods pair well?',
    history: longHistory,
    apiKey: 'test-key',
    demoMode: false,
    log: () => {},
    fetchImpl: async (_url, init) => {
      capturedPayload = JSON.parse(init.body);
      return {
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: 'General suggestion: Try light biscuits or scones.' }],
              },
            },
          ],
        }),
      };
    },
  });

  // 4 capped history messages + 1 current user message = 5 contents
  assert.equal(capturedPayload.contents.length, 5);
  assert.equal(capturedPayload.contents[0].parts[0].text, 'q2');
  assert.match(capturedPayload.systemInstruction.parts[0].text, /General suggestion:/);
  assert.match(live.reply, /^General suggestion:/);

  const demo = await chatAboutTea({
    tea,
    question: 'What food pairs with this?',
    demoMode: true,
    log: () => {},
  });
  assert.equal(demo.demo, true);
  assert.match(demo.reply, /^General suggestion:/);
});

test('HTTP endpoints /api/translate and /api/chat validate input and work in DEMO_MODE', async () => {
  const prevDemo = process.env.DEMO_MODE;
  process.env.DEMO_MODE = 'true';

  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const trRes = await fetch(`${baseUrl}/api/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rowKey: 'Castleton|first|1',
        targetLanguage: 'Nepali',
        fields: {
          tea_type: 'Black Tea',
          flush_label: 'First Flush (Spring)',
          flavor_notes: ['citrus'],
          aroma: 'fresh',
          liquor_color: 'gold',
          best_time_of_day: 'Not available',
          milk_guidance: 'No milk (best plain)',
          estate_story: 'Founded in 1885.',
          not_available_label: 'Not available',
        },
      }),
    });
    assert.equal(trRes.status, 200);
    const trBody = await trRes.json();
    assert.equal(trBody.demo, true);
    assert.match(trBody.translated.tea_type, /नेपाली डेमो/);

    const chatRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tea: { estate: 'Castleton', flush: 'first', tea_type: 'Black Tea', flavor_notes: ['citrus'] },
        question: 'Tell me about the flavor notes',
      }),
    });
    assert.equal(chatRes.status, 200);
    const chatBody = await chatRes.json();
    assert.equal(chatBody.demo, true);
    assert.match(chatBody.reply, /Castleton/);

    const badChat = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tea: { estate: 'Castleton' }, question: '' }),
    });
    assert.equal(badChat.status, 400);
  } finally {
    server.close();
    if (prevDemo === undefined) {
      delete process.env.DEMO_MODE;
    } else {
      process.env.DEMO_MODE = prevDemo;
    }
  }
});

test('HTTP endpoints /api/translate, /api/chat (mocked Gemini), and /api rate limiting', async () => {
  const prevDemo = process.env.DEMO_MODE;
  const prevKey = process.env.GEMINI_API_KEY;
  process.env.DEMO_MODE = 'false';
  process.env.GEMINI_API_KEY = 'mock-key';

  const { clearTranslationCache } = await import('../lib/gemini.js');
  clearTranslationCache();

  const app = createApp({
    rateLimitMax: 3,
    rateLimitWindowMs: 60_000,
    fetchImpl: async (url, init) => {
      if (url.includes(':generateContent')) {
        const body = JSON.parse(init.body);
        const isChat = Boolean(body.systemInstruction);
        return {
          ok: true,
          json: async () => ({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: isChat
                        ? 'Castleton First Flush has citrus flavor notes.'
                        : JSON.stringify({
                            tea_type: 'काली चाय',
                            flush_label: 'फर्स्ट फ्लश',
                            flavor_notes: ['खट्टा-मीठा'],
                            aroma: 'ताज़ा',
                            liquor_color: 'सुनहरा',
                            best_time_of_day: 'उपलब्ध नहीं',
                            milk_guidance: 'बिना दूध',
                            estate_story: 'दार्जिलिंग बागान।',
                            not_available_label: 'उपलब्ध नहीं',
                          }),
                    },
                  ],
                },
              },
            ],
          }),
        };
      }
      throw new Error('Unexpected fetch URL');
    },
  });

  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1st API call: /api/translate
    const trRes = await fetch(`${baseUrl}/api/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rowKey: 'RateLimitTest|first|1',
        targetLanguage: 'Hindi',
        fields: {
          tea_type: 'Black Tea',
          flush_label: 'First Flush',
          flavor_notes: ['citrus'],
          aroma: 'fresh',
          liquor_color: 'gold',
          best_time_of_day: 'Not available',
          milk_guidance: 'No milk',
          estate_story: 'Darjeeling estate.',
          not_available_label: 'Not available',
        },
      }),
    });
    assert.equal(trRes.status, 200);
    const trBody = await trRes.json();
    assert.equal(trBody.translated.tea_type, 'काली चाय');

    // 2nd API call: /api/chat (mocked Gemini)
    const chatRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tea: { estate: 'Castleton', flush: 'first', flavor_notes: ['citrus'] },
        question: 'What are the flavor notes?',
      }),
    });
    assert.equal(chatRes.status, 200);
    const chatBody = await chatRes.json();
    assert.match(chatBody.reply, /Castleton/);

    // 3rd API call: /api/health
    assert.equal((await fetch(`${baseUrl}/api/health`)).status, 200);

    // 4th API call within window -> 429 RATE_LIMITED
    const limitedRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(limitedRes.status, 429);
    const limitedBody = await limitedRes.json();
    assert.equal(limitedBody.code, 'RATE_LIMITED');
  } finally {
    server.close();
    if (prevDemo === undefined) delete process.env.DEMO_MODE;
    else process.env.DEMO_MODE = prevDemo;
    if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevKey;
  }
});

test('chatAboutTea returns catalog-grounded suggestedTeas and uses memory in DEMO_MODE and live mode', async () => {
  const { chatAboutTea } = await import('../lib/gemini.js');
  const { loadTeas } = await import('../lib/teas.js');
  const catalog = loadTeas();
  const makaibari = catalog.find((t) => t.estate === 'Makaibari' && t.flush === 'first');

  const demoRec = await chatAboutTea({
    tea: makaibari,
    question: 'Recommend a bolder tea for evening',
    catalog,
    memory: { tasteProfile: { strength: 'bold', time: 'evening', milk: 'no' }, savedTeas: [] },
    demoMode: true,
    log: () => {},
  });

  assert.equal(demoRec.usedMemory, true);
  assert.equal(demoRec.suggestedTeas.length, 2);
  assert.equal(demoRec.suggestedTeas.some((s) => s.estate === 'Makaibari' && s.flush === 'first'), false);

  let sentPrompt = '';
  const liveRec = await chatAboutTea({
    tea: makaibari,
    question: 'Does this fit my taste or suggest an alternative?',
    catalog,
    memory: { tasteProfile: { strength: 'mild', time: 'morning', milk: 'no' }, savedTeas: ['Castleton second'] },
    apiKey: 'test-key',
    demoMode: false,
    log: () => {},
    fetchImpl: async (_url, init) => {
      const body = JSON.parse(init.body);
      sentPrompt = body.contents[0].parts[0].text;
      return {
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: 'Try Castleton First Flush for a similar light morning cup.' }] } }],
        }),
      };
    },
  });

  assert.match(sentPrompt, /User memory/);
  assert.match(sentPrompt, /Verified catalog summary/);
  assert.equal(liveRec.usedMemory, true);
  assert.equal(liveRec.suggestedTeas.length, 2);

  // Structured JSON Gemini reply produces visualCard + highlights for brew questions
  const brewRes = await chatAboutTea({
    tea: makaibari,
    question: 'How should I brew this tea?',
    apiKey: 'test-key',
    demoMode: false,
    log: () => {},
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    intent: 'brew',
                    reply: 'Steep Makaibari carefully; exact brew specs are unverified in the catalog.',
                    highlights: ['Check pack label', 'Light gentle cup'],
                  }),
                },
              ],
            },
          },
        ],
      }),
    }),
  });
  assert.equal(brewRes.intent, 'brew');
  assert.equal(brewRes.visualCard.type, 'brew');
  assert.equal(brewRes.visualCard.estate, 'Makaibari');
  assert.deepEqual(brewRes.highlights, ['Check pack label', 'Light gentle cup']);

  // Off-topic DEMO question returns clean reply with null visualCard
  const offTopic = await chatAboutTea({
    tea: makaibari,
    question: 'What is the weather in Delhi?',
    demoMode: true,
    log: () => {},
  });
  assert.equal(offTopic.intent, 'general');
  assert.equal(offTopic.visualCard, null);
});

test('Express default export in server/index.js handles /api/health and /api/teas for Vercel', async () => {
  const { default: serverApp } = await import('../index.js');
  const http = await import('node:http');
  const server = http.createServer(serverApp).listen(0);
  const { port } = server.address();

  try {
    const health = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.equal(health.status, 200);
    const teasRes = await fetch(`http://127.0.0.1:${port}/api/teas`);
    assert.equal(teasRes.status, 200);
    const teasBody = await teasRes.json();
    assert.equal(teasBody.teas.length, 30);
  } finally {
    server.close();
  }
});
