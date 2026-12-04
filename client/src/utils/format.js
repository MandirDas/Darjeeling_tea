export function normalizeText(value) {
  if (typeof value !== 'string') return '';
  return value
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isUnverified(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed === '' || trimmed.toUpperCase() === 'UNVERIFIED';
  }
  if (Array.isArray(value)) {
    const valid = value.filter((item) => !isUnverified(item));
    return valid.length === 0;
  }
  return false;
}

export function formatValue(value, suffix = '') {
  if (isUnverified(value)) return 'Not available';
  if (Array.isArray(value)) {
    return value.filter((item) => !isUnverified(item)).join(', ');
  }
  return `${value}${suffix}`;
}

export function formatFlush(flush) {
  if (isUnverified(flush)) return 'Not available';
  const map = {
    first: 'First Flush (Spring)',
    second: 'Second Flush (Summer)',
    monsoon: 'Monsoon Flush',
    autumn: 'Autumn Flush',
  };
  return map[String(flush).toLowerCase()] || flush;
}

export function formatList(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => !isUnverified(item));
}

export function toRating(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 1 || num > 5) return null;
  return Math.round(num);
}

export function parseNumericRange(value) {
  if (isUnverified(value)) return null;
  if (typeof value === 'number' && Number.isFinite(value)) {
    return { min: value, max: value, mid: value, isRange: false };
  }
  const str = String(value).trim();
  const rangeMatch = str.match(/^(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)$/);
  if (rangeMatch) {
    const low = Number(rangeMatch[1]);
    const high = Number(rangeMatch[2]);
    if (Number.isFinite(low) && Number.isFinite(high) && high >= low) {
      return { min: low, max: high, mid: (low + high) / 2, isRange: low !== high };
    }
  }
  const single = Number(str.replace(/[^\d.]/g, ''));
  if (str && /\d/.test(str) && Number.isFinite(single)) {
    return { min: single, max: single, mid: single, isRange: false };
  }
  return null;
}

export function getTeaKey(tea) {
  if (!tea) return '';
  return `${tea.estate}|${tea.flush}|${(tea.source_urls || [])[0] || ''}`;
}

export function getEstateMapUrl(teaOrEstate) {
  if (!teaOrEstate) return null;
  if (typeof teaOrEstate === 'object') {
    const { estate, estate_lat: lat, estate_lng: lng } = teaOrEstate;
    if (
      typeof lat === 'number' &&
      Number.isFinite(lat) &&
      typeof lng === 'number' &&
      Number.isFinite(lng)
    ) {
      return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    }
    if (isUnverified(estate)) return null;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${estate} Tea Estate Darjeeling`
    )}`;
  }
  if (isUnverified(teaOrEstate)) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${teaOrEstate} Tea Estate Darjeeling`
  )}`;
}

export function getLiquorSwatchColor(liquorColor) {
  if (isUnverified(liquorColor)) return null;
  const s = String(liquorColor).toLowerCase();
  if (s.includes('copper') || s.includes('deep amber')) return '#B45309';
  if (s.includes('amber')) return '#D98E04';
  if (s.includes('bright gold') || s.includes('light gold') || s.includes('pale gold') || s.includes('gold')) {
    return '#EAB308';
  }
  if (s.includes('pale yellow') || s.includes('yellow')) return '#FDE047';
  if (s.includes('green')) return '#A3B86C';
  if (s.includes('light') || s.includes('bright')) return '#E5B94E';
  return '#C97B2A';
}

export function getConfidenceMeta(confidence) {
  const num = Number(confidence);
  if (!Number.isFinite(num)) return null;
  const pct = Math.round(num * 100);
  if (num >= 0.8) {
    return { tier: 'high', symbol: '✓', label: `${pct}% match` };
  }
  if (num >= 0.5) {
    return { tier: 'medium', symbol: '~', label: `${pct}% match` };
  }
  return { tier: 'low', symbol: '!', label: `${pct}% low` };
}
