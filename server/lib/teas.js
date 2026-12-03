import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_DATA_PATH = path.resolve(__dirname, '..', '..', 'data', 'teas.json');

const VALID_FLUSHES = ['first', 'second', 'monsoon', 'autumn'];

function resolveDataPath(dataPath) {
  if (dataPath !== DEFAULT_DATA_PATH) return dataPath;
  if (fs.existsSync(DEFAULT_DATA_PATH)) return DEFAULT_DATA_PATH;
  const serviceLocalPath = path.resolve(__dirname, '..', 'data', 'teas.json');
  if (fs.existsSync(serviceLocalPath)) return serviceLocalPath;
  const cwdPath = path.join(process.cwd(), 'data', 'teas.json');
  if (fs.existsSync(cwdPath)) return cwdPath;
  return DEFAULT_DATA_PATH;
}

/**
 * Load tea rows from a JSON file.
 * Re-reads from disk by default so swapping data/teas.json requires no restart.
 */
export function loadTeas(dataPath = DEFAULT_DATA_PATH) {
  const raw = fs.readFileSync(resolveDataPath(dataPath), 'utf8');
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error('data/teas.json must contain a JSON array');
  }
  return parsed;
}

/**
 * Lowercase, strip apostrophes without adding spaces ("Margaret's" -> "margarets"),
 * and replace other punctuation with single spaces.
 */
export function normalizeText(value) {
  if (typeof value !== 'string') return '';
  return value
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strip common generic labels like "sample" or "tea estate" for fuzzy comparison.
 */
function stripEstateNoise(normalized) {
  return normalized
    .replace(/\b(sample|tea estate|tea garden|estate|garden|darjeeling)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalize flush variations ("1st Flush", "Spring", "2nd", etc.) to canonical enum.
 */
export function normalizeFlush(value) {
  const norm = normalizeText(value);
  if (!norm) return null;

  if (/\b(first|1st|spring)\b/.test(norm)) return 'first';
  if (/\b(second|2nd|summer)\b/.test(norm)) return 'second';
  if (/\b(monsoon|rain|rainy)\b/.test(norm)) return 'monsoon';
  if (/\b(autumn|autumnal|fall)\b/.test(norm)) return 'autumn';
  if (VALID_FLUSHES.includes(norm)) return norm;
  return null;
}

/**
 * Standard Levenshtein edit distance between two strings.
 */
export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array(b.length + 1);

  for (let i = 0; i < a.length; i += 1) {
    curr[0] = i + 1;
    for (let j = 0; j < b.length; j += 1) {
      const cost = a[i] === b[j] ? 0 : 1;
      curr[j + 1] = Math.min(curr[j] + 1, prev[j + 1] + 1, prev[j] + cost);
    }
    for (let j = 0; j <= b.length; j += 1) {
      prev[j] = curr[j];
    }
  }
  return prev[b.length];
}

function similarityScore(queryRaw, candidateRaw) {
  const qFull = normalizeText(queryRaw);
  const cFull = normalizeText(candidateRaw);
  if (!qFull || !cFull) return 0;
  if (qFull === cFull) return 1;

  const qCore = stripEstateNoise(qFull) || qFull;
  const cCore = stripEstateNoise(cFull) || cFull;
  if (qCore === cCore) return 0.98;

  if (qCore.length >= 4 && cCore.length >= 4) {
    if (cCore.includes(qCore) || qCore.includes(cCore)) {
      return 0.9;
    }
  }

  const maxLen = Math.max(qCore.length, cCore.length);
  if (maxLen === 0) return 0;
  return 1 - levenshtein(qCore, cCore) / maxLen;
}

/**
 * Find the best matching estate name in the dataset using normalization + fuzzy matching.
 */
export function matchEstate(extractedEstate, teas, threshold = 0.65) {
  if (!extractedEstate || typeof extractedEstate !== 'string') {
    return { estate: null, score: 0 };
  }

  const uniqueEstates = [...new Set(teas.map((t) => t.estate).filter(Boolean))];
  let bestEstate = null;
  let bestScore = 0;

  for (const estate of uniqueEstates) {
    const score = similarityScore(extractedEstate, estate);
    if (score > bestScore) {
      bestScore = score;
      bestEstate = estate;
    }
  }

  if (bestScore >= threshold) {
    return { estate: bestEstate, score: Number(bestScore.toFixed(2)) };
  }
  return { estate: null, score: 0 };
}

/**
 * When multiple rows match the same estate + flush, pick the best match using
 * grade, tea_type, and visible_text hints; tie-break by original row order (first row).
 */
function pickBestFlushRow(flushRows, extraction) {
  if (flushRows.length <= 1) return flushRows[0] || null;

  const normGrade = normalizeText(extraction?.grade);
  const normType = normalizeText(extraction?.tea_type);
  const normVisible = normalizeText(extraction?.visible_text);

  let bestRow = flushRows[0];
  let bestScore = -1;

  for (const row of flushRows) {
    let score = 0;

    if (normGrade) {
      const grades = (Array.isArray(row.grade_examples) ? row.grade_examples : [])
        .map((g) => normalizeText(g))
        .filter((g) => g && g !== 'unverified');
      if (grades.some((g) => g.includes(normGrade) || normGrade.includes(g))) {
        score += 5;
      }
    }

    if (normType) {
      const rowType = normalizeText(row.tea_type);
      if (rowType && rowType !== 'unverified' && (rowType.includes(normType) || normType.includes(rowType))) {
        score += 4;
      }
    }

    if (normVisible) {
      const rowKeywords = new Set(
        normalizeText([
          row.tea_type,
          ...(Array.isArray(row.grade_examples) ? row.grade_examples : []),
          ...(Array.isArray(row.flavor_notes) ? row.flavor_notes : []),
          row.estate_story,
        ].join(' '))
          .split(' ')
          .filter((w) => w.length >= 4 && w !== 'unverified' && w !== 'darjeeling')
      );
      for (const word of rowKeywords) {
        if (normVisible.includes(word)) {
          score += 1;
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestRow = row;
    }
  }

  return bestRow;
}

/**
 * Match a Gemini extraction object against the local teas dataset.
 * Returns { matchType: 'exact' | 'partial' | 'none', matchedEstate, availableFlushes, tea, score }.
 */
export function matchTea(extraction, teas) {
  const safe = extraction || {};
  let estateMatch = matchEstate(safe.estate, teas);

  // Fallback: check if any dataset estate name appears directly inside visible_text
  if (!estateMatch.estate && typeof safe.visible_text === 'string' && safe.visible_text.trim()) {
    const normVisible = normalizeText(safe.visible_text);
    const uniqueEstates = [...new Set(teas.map((t) => t.estate).filter(Boolean))];
    for (const estate of uniqueEstates) {
      const core = stripEstateNoise(normalizeText(estate));
      if (core.length >= 5 && normVisible.includes(core)) {
        estateMatch = { estate, score: 0.85 };
        break;
      }
    }
  }

  if (!estateMatch.estate) {
    return {
      matchType: 'none',
      matchedEstate: null,
      availableFlushes: [],
      tea: null,
      score: 0,
    };
  }

  const estateRows = teas.filter((t) => t.estate === estateMatch.estate);
  const availableFlushes = [...new Set(estateRows.map((t) => t.flush))];

  let targetFlush = normalizeFlush(safe.flush);
  if (!targetFlush && typeof safe.visible_text === 'string') {
    targetFlush = normalizeFlush(safe.visible_text);
  }

  if (targetFlush) {
      const matchingRows = estateRows.filter((t) => normalizeFlush(t.flush) === targetFlush);
      if (matchingRows.length > 0) {
        return {
          matchType: 'exact',
          matchedEstate: estateMatch.estate,
          availableFlushes,
          tea: pickBestFlushRow(matchingRows, safe),
          score: estateMatch.score,
        };
      }
    }

    return {
      matchType: 'partial',
      matchedEstate: estateMatch.estate,
      availableFlushes,
      tea: null,
      score: estateMatch.score,
    };
  }

  function toNumberOrDefault(value, fallback = 3) {
    const num = Number(value);
    return Number.isFinite(num) && num >= 1 && num <= 5 ? num : fallback;
  }

function isUnverified(value) {
  return typeof value === 'string' && value.trim().toUpperCase() === 'UNVERIFIED';
}

const BEST_FOR_KEYWORDS = {
  relaxation: ['relax', 'calm', 'stress', 'sooth', 'slow morning'],
  focus: ['focus', 'clarity', 'alert', 'mental'],
  refreshment: ['refresh', 'uplift', 'energy', 'pick me up', 'bright'],
};

function matchesBestFor(bestForList, keywords) {
  if (!Array.isArray(bestForList) || keywords.length === 0) return [];
  const matched = [];
  for (const entry of bestForList) {
    if (isUnverified(entry)) continue;
    const norm = normalizeText(entry);
    if (keywords.some((kw) => norm.includes(kw))) {
      matched.push(entry);
    }
  }
  return matched;
}

/**
 * Deterministic scoring for the 3- or 4-question quiz.
 * preferences: { strength: 'mild'|'bold', time: 'morning'|'evening', milk: 'yes'|'no', bestFor?: 'relaxation'|'focus'|'refreshment' }
 */
export function recommendTeas(preferences, teas) {
  const prefStrength = preferences?.strength === 'bold' ? 'bold' : 'mild';
  const prefTime = preferences?.time === 'evening' ? 'evening' : 'morning';
  const prefMilk = preferences?.milk === 'yes' ? 'yes' : 'no';
  const prefGoal = normalizeText(preferences?.bestFor);
  const goalKeywords = BEST_FOR_KEYWORDS[prefGoal] || [];
  const hasGoalMatches =
    goalKeywords.length > 0 && teas.some((t) => matchesBestFor(t.best_for, goalKeywords).length > 0);

  const scored = teas.map((tea) => {
    let score = 0;
    const reasons = [];

    const strength = toNumberOrDefault(tea.strength_1to5, 3);
    const astringency = toNumberOrDefault(tea.astringency_1to5, 3);
    const intensity = (strength + astringency) / 2;

    if (prefStrength === 'mild') {
      const mildPoints = (6 - intensity) * 2; // 2..10
      score += mildPoints;
      if (intensity <= 3) {
        reasons.push(`gentle strength (${strength}/5) & astringency (${astringency}/5)`);
      }
    } else {
      const boldPoints = intensity * 2; // 2..10
      score += boldPoints;
      if (intensity >= 3) {
        reasons.push(`richer body (strength ${strength}/5, astringency ${astringency}/5)`);
      }
    }

    const bestTime = normalizeText(tea.best_time_of_day);
    if (bestTime && !isUnverified(tea.best_time_of_day)) {
      if (bestTime.includes(prefTime)) {
        score += 5;
        reasons.push(`suited for ${prefTime} (${tea.best_time_of_day})`);
      } else if (bestTime.includes('anytime') || bestTime.includes('all day')) {
        score += 2;
        reasons.push(`flexible timing (${tea.best_time_of_day})`);
      }
    }

    const milkRec = normalizeText(tea.milk_recommended);
    if (milkRec && !isUnverified(tea.milk_recommended)) {
      const supportsMilk = milkRec === 'yes' || milkRec === 'true';
      const wantsMilk = prefMilk === 'yes';
      if (supportsMilk === wantsMilk) {
        score += 5;
        reasons.push(wantsMilk ? 'pairs well with milk' : 'best enjoyed without milk');
      }
    }

    if (hasGoalMatches) {
      const matchedGoals = matchesBestFor(tea.best_for, goalKeywords);
      if (matchedGoals.length > 0) {
        score += 4;
        reasons.push(`best for ${prefGoal} (${matchedGoals.join(', ')})`);
      }
    }

    const reasonText =
      reasons.length > 0
        ? `Matches your taste: ${reasons.join('; ')}.`
        : `Closest available option in the current catalog (${tea.flush} flush).`;

    return {
      tea,
      score: Number(score.toFixed(2)),
      reason: reasonText,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 3);
}
