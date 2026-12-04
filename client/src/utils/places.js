/**
 * Grounded filtering and formatting helpers for community tea shops & estate counters.
 */

const PLACEHOLDER_PATTERN = /\b(SAMPLE|UNVERIFIED)\b/i;

function normalizeEstateKey(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isVerifiedPlace(place) {
  if (!place || typeof place !== 'object') return false;
  if (place.verified !== true) return false;
  if (!place.name || !String(place.name).trim()) return false;
  if (PLACEHOLDER_PATTERN.test(String(place.name)) || PLACEHOLDER_PATTERN.test(String(place.id || ''))) {
    return false;
  }
  return true;
}

/**
 * Filter places strictly to verified:true records (excluding any SAMPLE/UNVERIFIED placeholders).
 * Optionally scopes to a specific estate name when provided.
 */
export function getVerifiedPlaces(places = [], { estate = '' } = {}) {
  if (!Array.isArray(places)) return [];
  const targetEstate = normalizeEstateKey(estate);

  return places.filter((place) => {
    if (!isVerifiedPlace(place)) return false;
    if (!targetEstate) return true;
    return normalizeEstateKey(place.estate) === targetEstate;
  });
}

export function formatPlaceType(type) {
  if (type === 'estate_counter') return 'Estate counter';
  return 'Local shop';
}
