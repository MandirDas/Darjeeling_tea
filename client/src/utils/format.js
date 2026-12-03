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

export function getTeaKey(tea) {
  if (!tea) return '';
  return `${tea.estate}|${tea.flush}|${(tea.source_urls || [])[0] || ''}`;
}

export function getEstateMapUrl(estate) {
  if (isUnverified(estate)) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${estate} Tea Estate, Darjeeling, India`
  )}`;
}
