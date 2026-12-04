import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import {
  chatAboutTea,
  extractPacketWithGemini,
  SUPPORTED_LANGUAGES,
  translateTeaFields,
} from './lib/gemini.js';
import { loadTeas, matchTea, recommendTeas } from './lib/teas.js';
import { loadVerifiedPlaces } from './lib/places.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(rootDir, '.env') });

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BASE64_LENGTH = 5 * 1024 * 1024; // ~3.7MB decoded image limit

function createRateLimiter({ maxRequests = 30, windowMs = 60_000 } = {}) {
  const hits = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const recent = (hits.get(ip) || []).filter((ts) => now - ts < windowMs);

    if (recent.length >= maxRequests) {
      const oldest = recent[0];
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
      res.set('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: 'Too many requests. Please wait a minute and try again.',
        code: 'RATE_LIMITED',
      });
    }

    recent.push(now);
    hits.set(ip, recent);
    if (hits.size > 1000) {
      for (const [key, timestamps] of hits.entries()) {
        if (timestamps.every((ts) => now - ts >= windowMs)) {
          hits.delete(key);
        }
      }
    }
    return next();
  };
}

export function createApp({
  rateLimitMax = Number(process.env.RATE_LIMIT_MAX_PER_MIN || 30),
  rateLimitWindowMs = 60_000,
  fetchImpl = fetch,
} = {}) {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));
  app.use('/api', createRateLimiter({ maxRequests: rateLimitMax, windowMs: rateLimitWindowMs }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      demoMode: process.env.DEMO_MODE === 'true',
      model: process.env.GEMINI_MODEL || 'gemini-4-hydrogen',
    });
  });

  app.get('/api/teas', (_req, res) => {
    try {
      const teas = loadTeas();
      const estates = [...new Set(teas.map((t) => t.estate).filter(Boolean))];
      res.json({ teas, estates });
    } catch (error) {
      res.status(500).json({ error: error.message || 'Failed to load teas dataset' });
    }
  });

  app.get('/api/places', (_req, res) => {
    try {
      const places = loadVerifiedPlaces();
      res.json({ places });
    } catch (error) {
      res.status(500).json({ error: error.message || 'Failed to load community places dataset' });
    }
  });

  app.post('/api/recommend', (req, res) => {
    try {
      const { strength, time, milk, bestFor } = req.body || {};
      const teas = loadTeas();
      const recommendations = recommendTeas({ strength, time, milk, bestFor }, teas);
      console.log(
        `[recommend] strength=${strength} time=${time} milk=${milk} bestFor=${bestFor || 'any'} -> top=${recommendations[0]?.tea?.estate || 'none'}`
      );
      res.json({ recommendations });
    } catch (error) {
      console.error(`[recommend] error=${error.message}`);
      res.status(500).json({ error: error.message || 'Recommendation failed' });
    }
  });

  app.post('/api/scan', async (req, res) => {
    const { images, imageBase64, mimeType } = req.body || {};
    const demoMode = process.env.DEMO_MODE === 'true';

    const incomingImages = Array.isArray(images)
      ? images
      : imageBase64 || mimeType
        ? [{ imageBase64, mimeType }]
        : [];

    if (incomingImages.length > 2) {
      return res.status(400).json({
        error: 'You can scan at most 2 photos (front and back) at once.',
        code: 'TOO_MANY_IMAGES',
      });
    }

    const totalChars = incomingImages.reduce(
      (sum, img) => sum + (typeof img?.imageBase64 === 'string' ? img.imageBase64.length : 0),
      0
    );

    console.log(
      `[scan] request demoMode=${demoMode} imageCount=${incomingImages.length} totalBase64Chars=${totalChars}`
    );

    if (!demoMode) {
      if (incomingImages.length === 0) {
        console.warn('[scan] rejected: MISSING_IMAGE');
        return res.status(400).json({
          error: 'Please select or capture a tea packet photo first.',
          code: 'MISSING_IMAGE',
        });
      }

      for (const img of incomingImages) {
        if (typeof img?.imageBase64 !== 'string' || !img.imageBase64.trim()) {
          console.warn('[scan] rejected: MISSING_IMAGE');
          return res.status(400).json({
            error: 'Each attached photo must contain image data.',
            code: 'MISSING_IMAGE',
          });
        }
        if (!ALLOWED_MIME_TYPES.has(img?.mimeType)) {
          console.warn(`[scan] rejected: INVALID_MIME_TYPE (${img?.mimeType})`);
          return res.status(400).json({
            error: 'Unsupported image format. Please upload JPEG, PNG, or WebP photos.',
            code: 'INVALID_MIME_TYPE',
          });
        }
        if (img.imageBase64.length > MAX_BASE64_LENGTH) {
          console.warn(`[scan] rejected: IMAGE_TOO_LARGE (${img.imageBase64.length} chars)`);
          return res.status(413).json({
            error: 'An image is too large even after compression. Try a smaller photo.',
            code: 'IMAGE_TOO_LARGE',
          });
        }
      }
    }

    try {
      const { extraction, demo, modelUsed } = await extractPacketWithGemini({
        images: incomingImages,
        demoMode,
        fetchImpl,
      });

      const teas = loadTeas();
      const match = matchTea(extraction, teas);

      console.log(
        `[scan] matchType=${match.matchType} matchedEstate=${JSON.stringify(match.matchedEstate)} modelUsed=${modelUsed}`
      );

      return res.json({
        demo,
        modelUsed,
        extraction,
        lowConfidence: extraction.confidence < 0.5,
        ...match,
      });
    } catch (error) {
      const status = error.status || 500;
      console.error(
        `[scan] error status=${status} code=${error.code || 'SCAN_FAILED'} message=${error.message}`
      );
      return res.status(status).json({
        error: error.message || 'Scan failed.',
        code: error.code || 'SCAN_FAILED',
      });
    }
  });

  app.post('/api/translate', async (req, res) => {
    const { fields, targetLanguage, rowKey } = req.body || {};
    const demoMode = process.env.DEMO_MODE === 'true';

    if (!fields || typeof fields !== 'object') {
      return res.status(400).json({ error: 'Missing tea display fields to translate.', code: 'MISSING_FIELDS' });
    }
    if (!SUPPORTED_LANGUAGES.has(targetLanguage)) {
      return res.status(400).json({
        error: 'Unsupported language. Choose English, Hindi, Bengali, or Nepali.',
        code: 'UNSUPPORTED_LANGUAGE',
      });
    }

    const safeKey =
      typeof rowKey === 'string' && rowKey.trim()
        ? rowKey.trim()
        : JSON.stringify(fields).slice(0, 120);

    try {
      const result = await translateTeaFields({
        rowKey: safeKey,
        fields,
        targetLanguage,
        demoMode,
        fetchImpl,
      });
      return res.json(result);
    } catch (error) {
      const status = error.status || 500;
      console.error(`[translate] error status=${status} code=${error.code || 'TRANSLATE_FAILED'} message=${error.message}`);
      return res.status(status).json({
        error: error.message || 'Translation failed.',
        code: error.code || 'TRANSLATE_FAILED',
      });
    }
  });

  app.post('/api/chat', async (req, res) => {
    const { tea, question, history, memory } = req.body || {};
    const demoMode = process.env.DEMO_MODE === 'true';

    try {
      const catalog = loadTeas();
      const result = await chatAboutTea({
        tea,
        question,
        history,
        catalog,
        memory,
        demoMode,
        fetchImpl,
      });
      return res.json(result);
    } catch (error) {
      const status = error.status || 500;
      console.error(`[chat] error status=${status} code=${error.code || 'CHAT_FAILED'} message=${error.message}`);
      return res.status(status).json({
        error: error.message || 'Chat failed.',
        code: error.code || 'CHAT_FAILED',
      });
    }
  });

  const clientDist = path.join(rootDir, 'client', 'dist');
  app.use(express.static(clientDist));

  // Ensure JSON parse or payload-too-large errors return clean JSON
  app.use((err, _req, res, next) => {
    if (err?.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Uploaded image payload is too large.', code: 'IMAGE_TOO_LARGE' });
    }
    if (err instanceof SyntaxError && err.status === 400) {
      return res.status(400).json({ error: 'Invalid JSON request body.', code: 'BAD_JSON' });
    }
    return next(err);
  });

  return app;
}

const defaultApp = createApp();

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3001);
  defaultApp.listen(port, () => {
    const mode = process.env.DEMO_MODE === 'true' ? 'DEMO' : 'LIVE';
    const model = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';
    const fallback = process.env.GEMINI_FALLBACK_MODELS || 'gemini-3.8-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite';
    console.log(`[server] listening on http://localhost:${port} mode=${mode} model=${model} fallback=${fallback}`);
  });
}

export default defaultApp;
