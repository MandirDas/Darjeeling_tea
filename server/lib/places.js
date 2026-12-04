import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getVerifiedPlaces } from '../../client/src/utils/places.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_PLACES_PATH = path.resolve(__dirname, '..', '..', 'data', 'places.json');

function resolvePlacesPath(placesPath) {
  if (placesPath !== DEFAULT_PLACES_PATH) return placesPath;
  if (fs.existsSync(DEFAULT_PLACES_PATH)) return DEFAULT_PLACES_PATH;
  const serviceLocalPath = path.resolve(__dirname, '..', 'data', 'places.json');
  if (fs.existsSync(serviceLocalPath)) return serviceLocalPath;
  const cwdPath = path.join(process.cwd(), 'data', 'places.json');
  if (fs.existsSync(cwdPath)) return cwdPath;
  return DEFAULT_PLACES_PATH;
}

export function loadVerifiedPlaces(placesPath = DEFAULT_PLACES_PATH) {
  const target = resolvePlacesPath(placesPath);
  if (!fs.existsSync(target)) return [];
  const raw = fs.readFileSync(target, 'utf8');
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error('data/places.json must contain a JSON array');
  }
  return getVerifiedPlaces(parsed);
}
