import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { verifyGeminiApiKey } from '../lib/gemini.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..', '..');

dotenv.config({ path: path.join(rootDir, '.env') });

function maskKey(key) {
  if (!key || key.length < 10) return '(unset)';
  return `${key.slice(0, 6)}...${key.slice(-4)}`;
}

const args = process.argv.slice(2);
const modelArgIdx = args.indexOf('--model');
const targetModel =
  (modelArgIdx !== -1 && args[modelArgIdx + 1]) ||
  process.env.CHECK_MODEL ||
  'gemini-4-hydrogen';

console.log(`Checking Gemini API key (${maskKey(process.env.GEMINI_API_KEY)})...`);
console.log(`Target model: ${targetModel}`);

try {
  const result = await verifyGeminiApiKey({
    apiKey: process.env.GEMINI_API_KEY,
    model: targetModel,
  });

  console.log(`Key valid! Models visible on key: ${result.totalModels}`);
  if (result.hydrogenAvailable) {
    console.log(`Hydrogen model(s) found: ${result.hydrogenModels.join(', ')}`);
  } else {
    console.log('No model matching "hydrogen" appeared in /v1beta/models for this key.');
  }
  console.log(`generateContent JSON test (${result.model}): ${result.ok ? 'PASS' : 'UNEXPECTED REPLY'} -> ${result.rawReply}`);
  process.exit(result.ok ? 0 : 1);
} catch (error) {
  console.error(`Check failed [${error.code || 'ERROR'}]: ${error.message}`);
  if (error.hydrogenModels) {
    console.error(
      error.hydrogenModels.length > 0
        ? `Hydrogen models found in list: ${error.hydrogenModels.join(', ')}`
        : 'No "hydrogen" model found in /v1beta/models for this key.'
    );
  }
  process.exit(1);
}
