import seasonsData from '../../../data/seasons.json' with { type: 'json' };

const MONTH_NAMES = [
  '',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const OFF_SEASON_HELPER_TEXT = 'Teas on shelves now are from that harvest.';

function normalizeFlushKey(flush) {
  if (!flush) return '';
  const clean = String(flush).trim().toLowerCase();
  if (clean === 'first' || clean.includes('first')) return 'first';
  if (clean === 'second' || clean.includes('second')) return 'second';
  if (clean === 'monsoon' || clean.includes('monsoon') || clean.includes('rain')) return 'monsoon';
  if (clean === 'autumn' || clean.includes('autumn')) return 'autumn';
  return '';
}

export function parseYyyyMmDd(dateStr) {
  if (typeof dateStr !== 'string') return null;
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  // Validate exact calendar date (e.g. reject 2026-02-30)
  const check = new Date(year, month - 1, day);
  if (
    Number.isNaN(check.getTime()) ||
    check.getFullYear() !== year ||
    check.getMonth() !== month - 1 ||
    check.getDate() !== day
  ) {
    return null;
  }
  return check;
}

export function resolveSeasonDate(search = '', fallbackDate = new Date()) {
  const query = typeof search === 'string' ? search : '';
  if (query) {
    const clean = query.startsWith('?') ? query.slice(1) : query;
    const params = new URLSearchParams(clean);
    const raw = params.get('date');
    if (raw) {
      const parsed = parseYyyyMmDd(raw);
      if (parsed) {
        return { date: parsed, isOverride: true, rawDate: raw.trim() };
      }
    }
  }
  return {
    date: fallbackDate instanceof Date && !Number.isNaN(fallbackDate.getTime()) ? fallbackDate : new Date(),
    isOverride: false,
    rawDate: null,
  };
}

function getMonthNumber(dateInput) {
  if (typeof dateInput === 'string') {
    const parsed = parseYyyyMmDd(dateInput);
    if (parsed) return parsed.getMonth() + 1;
    const fallback = new Date(dateInput);
    if (!Number.isNaN(fallback.getTime())) return fallback.getMonth() + 1;
  }
  if (dateInput instanceof Date && !Number.isNaN(dateInput.getTime())) {
    return dateInput.getMonth() + 1;
  }
  return new Date().getMonth() + 1;
}

function isMonthInWindow(month, startMonth, endMonth) {
  if (startMonth <= endMonth) {
    return month >= startMonth && month <= endMonth;
  }
  // Wraps across December -> January (e.g. Nov..Jan)
  return month >= startMonth || month <= endMonth;
}

export function formatHarvestMonths(startMonth, endMonth) {
  const startName = MONTH_NAMES[startMonth] || '';
  const endName = MONTH_NAMES[endMonth] || '';
  if (!startName || !endName) return '';
  if (startMonth === endMonth) return startName;
  return `${startName}–${endName}`;
}

export function getSeasonStatus(flush, date = new Date(), seasonsConfig = seasonsData) {
  const flushKey = normalizeFlushKey(flush);
  const windowCfg = flushKey ? seasonsConfig?.[flushKey] : null;
  if (
    !windowCfg ||
    typeof windowCfg.startMonth !== 'number' ||
    typeof windowCfg.endMonth !== 'number'
  ) {
    return null;
  }

  const { startMonth, endMonth } = windowCfg;
  const currentMonth = getMonthNumber(date);
  const monthsLabel = formatHarvestMonths(startMonth, endMonth);
  const verified = Boolean(
    windowCfg.verified !== undefined ? windowCfg.verified : seasonsConfig?.verified
  );

  // Month immediately after endMonth (handling Dec 12 -> Jan 1 wrap)
  const monthAfterWindow = (endMonth % 12) + 1;

  if (isMonthInWindow(currentMonth, startMonth, endMonth)) {
    return {
      status: 'in_season',
      flush: flushKey,
      label: 'In season now',
      helperText: null,
      nextHarvestMonth: startMonth,
      startMonth,
      endMonth,
      monthsLabel,
      verified,
    };
  }

  if (currentMonth === monthAfterWindow) {
    return {
      status: 'recently_ended',
      flush: flushKey,
      label: 'Recently harvested',
      helperText: null,
      nextHarvestMonth: startMonth,
      startMonth,
      endMonth,
      monthsLabel,
      verified,
    };
  }

  return {
    status: 'off_season',
    flush: flushKey,
    label: `Typically harvested ${monthsLabel}`,
    helperText: OFF_SEASON_HELPER_TEXT,
    nextHarvestMonth: startMonth,
    startMonth,
    endMonth,
    monthsLabel,
    verified,
  };
}

export function getEstateSeasonSummary(flushes = [], date = new Date(), seasonsConfig = seasonsData) {
  const statuses = (Array.isArray(flushes) ? flushes : [])
    .map((f) => getSeasonStatus(f, date, seasonsConfig))
    .filter(Boolean);
  if (statuses.length === 0) return null;

  const inSeason = statuses.find((s) => s.status === 'in_season');
  if (inSeason) return inSeason;
  const recent = statuses.find((s) => s.status === 'recently_ended');
  if (recent) return recent;
  return statuses[0];
}

export { seasonsData };
