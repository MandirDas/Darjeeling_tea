import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { extractPacketWithGemini } from './lib/gemini.js';
import { loadTeas, matchTea, recommendTeas } from './lib/teas.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(rootDir, '.env') });

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BASE64_LENGTH = 5 * 1024 * 1024; // ~3.7MB decoded image limit

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      demoMode: process.env.DEMO_MODE === 'true',
      model: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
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

  app.post('/api/recommend', (req, res) => {
    try {
      const { strength, time, milk } = req.body || {};
      const teas = loadTeas();
      const recommendations = recommendTeas({ strength, time, milk }, teas);
      res.json({ recommendations });
    } catch (error) {
      res.status(500).json({ error: error.message || 'Recommendation failed' });
    }
  });

  app.post('/api/scan', async (req, res) => {
    const { imageBase64, mimeType } = req.body || {};
    const demoMode = process.env.DEMO_MODE === 'true';

    if (!demoMode) {
      if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
        return res.status(400).json({
          error: 'Please select or capture a tea packet photo first.',
          code: 'MISSING_IMAGE',
        });
      }
      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        return res.status(400).json({
          error: 'Unsupported image format. Please upload a JPEG, PNG, or WebP photo.',
          code: 'INVALID_MIME_TYPE',
        });
      }
      if (imageBase64.length > MAX_BASE64_LENGTH) {
        return res.status(413).json({
          error: 'Image is too large even after compression. Try a smaller photo.',
          code: 'IMAGE_TOO_LARGE',
        });
      }
    }

    try {
      const { extraction, demo } = await extractPacketWithGemini({
        imageBase64: imageBase64 || '',
        mimeType: mimeType || 'image/jpeg',
        demoMode,
      });

      const teas = loadTeas();
      const match = matchTea(extraction, teas);

      return res.json({
        demo,
        extraction,
        lowConfidence: extraction.confidence < 0.5,
        ...match,
      });
    } catch (error) {
      const status = error.status || 500;
      return res.status(status).json({
        error: error.message || 'Scan failed.',
        code: error.code || 'SCAN_FAILED',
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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3001);
  const app = createApp();
  app.listen(port, () => {
    console.log(`[server] listening on http://localhost:${port}`);
  });
}
