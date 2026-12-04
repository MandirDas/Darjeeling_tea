import catalogTeas from '../../../data/teas.json' with { type: 'json' };
import { isUnverified, normalizeText } from '../utils/format.js';

export const PASSPORT_STORAGE_KEY = 'teaPassport.v1';
const VALID_SOURCES = new Set(['scan_exact', 'scan_partial_confirmed']);

let memoryPassport = {};
let memoryFallbackActive = false;

function formatIsoDate(date = new Date()) {
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatStampDisplayDate(isoDate) {
  if (typeof isoDate !== 'string') return 'DD.MM.YYYY';
  const match = isoDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return isoDate;
  return `${match[3]}.${match[2]}.${match[1]}`;
}

function cloneRecordMap(map) {
  const copy = {};
  for (const [k, v] of Object.entries(map || {})) {
    copy[k] = {
      estate: v.estate,
      firstDate: v.firstDate,
      flushes: [...v.flushes],
    };
  }
  return copy;
}

function sanitizePassportMap(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const clean = {};
  for (const [, entry] of Object.entries(raw)) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const estate = typeof entry.estate === 'string' ? entry.estate.trim() : '';
    const firstDate = typeof entry.firstDate === 'string' ? entry.firstDate.trim() : '';
    const normKey = normalizeText(estate);
    if (!normKey || !firstDate) continue;
    const flushes = Array.isArray(entry.flushes)
      ? [...new Set(entry.flushes.map((f) => normalizeText(String(f || ''))).filter(Boolean))]
      : [];
    clean[normKey] = {
      estate,
      firstDate,
      flushes,
    };
  }
  return clean;
}

function resolveStorage(providedStorage) {
  if (providedStorage !== undefined) return providedStorage;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function readStore(storageOpt) {
  const storage = resolveStorage(storageOpt);
  if (!storage || typeof storage.getItem !== 'function') {
    return cloneRecordMap(memoryPassport);
  }
  let raw = null;
  try {
    raw = storage.getItem(PASSPORT_STORAGE_KEY);
  } catch {
    memoryFallbackActive = true;
    return cloneRecordMap(memoryPassport);
  }
  if (!raw) {
    return memoryFallbackActive ? cloneRecordMap(memoryPassport) : {};
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return sanitizePassportMap(parsed);
  } catch {
    return {};
  }
}

function writeStore(nextMap, storageOpt) {
  const clean = sanitizePassportMap(nextMap);
  memoryPassport = cloneRecordMap(clean);
  const storage = resolveStorage(storageOpt);
  if (!storage || typeof storage.setItem !== 'function') {
    memoryFallbackActive = true;
    return false;
  }
  try {
    storage.setItem(PASSPORT_STORAGE_KEY, JSON.stringify(clean));
    memoryFallbackActive = false;
    return true;
  } catch {
    memoryFallbackActive = true;
    return false;
  }
}

export function isDemoOverrideEnabled(
  search = typeof window !== 'undefined' && window.location ? window.location.search : ''
) {
  try {
    const params = new URLSearchParams(String(search || ''));
    return params.get('demo') === '1';
  } catch {
    return false;
  }
}

export function getUniqueEstates(teas = catalogTeas) {
  if (!Array.isArray(teas)) return [];
  const seen = new Set();
  const names = [];
  for (const row of teas) {
    const raw = typeof row === 'string' ? row : row?.estate;
    if (isUnverified(raw)) continue;
    const estateName = String(raw).trim();
    if (/\bSAMPLE\b/i.test(estateName)) continue;
    const key = normalizeText(estateName);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    names.push(estateName);
  }
  return names;
}

export function getEstateFlushesInCatalog(estate, teas = catalogTeas) {
  const targetKey = normalizeText(estate);
  if (!targetKey || !Array.isArray(teas)) return [];
  const flushes = [];
  const seen = new Set();
  for (const row of teas) {
    if (normalizeText(row?.estate) !== targetKey) continue;
    const f = normalizeText(row?.flush);
    if (!f || seen.has(f)) continue;
    seen.add(f);
    flushes.push(f);
  }
  return flushes;
}

export function getStampRotationDeg(estate) {
  const key = normalizeText(estate);
  if (!key) return 0;
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  // Range strictly within -8 to +8 degrees
  return (hash % 17) - 8;
}

export function getPassport({ storage } = {}) {
  return readStore(storage);
}

export function hasStamp(estate, { storage } = {}) {
  const key = normalizeText(estate);
  if (!key) return false;
  const passport = readStore(storage);
  return Boolean(passport[key]);
}

export function getProgress(estates = catalogTeas, { storage } = {}) {
  const uniqueEstates = getUniqueEstates(estates);
  const passport = readStore(storage);
  let collected = 0;
  for (const estate of uniqueEstates) {
    if (passport[normalizeText(estate)]) {
      collected += 1;
    }
  }
  return {
    collected,
    total: uniqueEstates.length,
  };
}

export function resetPassport({ storage } = {}) {
  memoryPassport = {};
  memoryFallbackActive = false;
  const resolved = resolveStorage(storage);
  if (resolved && typeof resolved.removeItem === 'function') {
    try {
      resolved.removeItem(PASSPORT_STORAGE_KEY);
    } catch {
      // Ignore storage errors and keep reset idempotent
    }
  }
  return {};
}

export function earnStamp({
  estate,
  flush = '',
  source = '',
  confidence,
  demoMode = false,
  isSample = false,
  search,
  teas = catalogTeas,
  storage,
  now = new Date(),
} = {}) {
  const key = normalizeText(estate);
  const current = readStore(storage);
  const existing = key ? current[key] || null : null;

  if (!VALID_SOURCES.has(source)) {
    return { isNew: false, earned: false, record: existing };
  }

  const demoAllowed = isDemoOverrideEnabled(search);
  if ((demoMode || isSample) && !demoAllowed) {
    return { isNew: false, earned: false, record: existing };
  }

  if (!key || !Array.isArray(teas)) {
    return { isNew: false, earned: false, record: existing };
  }

  const matchingRows = teas.filter(
    (row) => row && !isUnverified(row.estate) && normalizeText(row.estate) === key
  );
  if (matchingRows.length === 0) {
    return { isNew: false, earned: false, record: existing };
  }

  const canonicalEstate = String(matchingRows[0].estate).trim();
  const normFlush = normalizeText(flush);

  if (source === 'scan_exact') {
    const confNum = Number(confidence);
    if (!Number.isFinite(confNum) || confNum < 0.5) {
      return { isNew: false, earned: false, record: existing };
    }
  } else if (source === 'scan_partial_confirmed') {
    if (!normFlush) {
      return { isNew: false, earned: false, record: existing };
    }
    const flushRow = matchingRows.find((row) => normalizeText(row.flush) === normFlush);
    if (!flushRow) {
      return { isNew: false, earned: false, record: existing };
    }
  }

  const resolvedFlushRow = normFlush
    ? matchingRows.find((row) => normalizeText(row.flush) === normFlush)
    : null;
  const flushToAdd = resolvedFlushRow ? normalizeText(resolvedFlushRow.flush) : normFlush;

  if (existing) {
    const updatedFlushes =
      flushToAdd && !existing.flushes.includes(flushToAdd)
        ? [...existing.flushes, flushToAdd]
        : [...existing.flushes];
    const updated = {
      estate: existing.estate || canonicalEstate,
      firstDate: existing.firstDate,
      flushes: updatedFlushes,
    };
    const nextMap = { ...current, [key]: updated };
    writeStore(nextMap, storage);
    return { isNew: false, earned: true, record: updated };
  }

  const created = {
    estate: canonicalEstate,
    firstDate: formatIsoDate(now),
    flushes: flushToAdd ? [flushToAdd] : [],
  };
  const nextMap = { ...current, [key]: created };
  writeStore(nextMap, storage);
  return { isNew: true, earned: true, record: created };
}
