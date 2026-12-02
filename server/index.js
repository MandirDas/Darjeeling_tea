import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(rootDir, '.env') });

const app = express();
const port = Number(process.env.PORT || 3001);

app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    demoMode: process.env.DEMO_MODE === 'true',
    model: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
  });
});

// Serve built client in production if present
const clientDist = path.join(rootDir, 'client', 'dist');
app.use(express.static(clientDist));

app.listen(port, () => {
  console.log(`[server] listening on http://localhost:${port}`);
});
