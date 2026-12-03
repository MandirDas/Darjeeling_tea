import { getEstateMapUrl, isUnverified } from './format.js';

export function matchesStrengthFilter(strengthVal, strengthFilter) {
  if (!strengthFilter || strengthFilter === 'all') return true;
  const num = Number(strengthVal);
  if (!Number.isFinite(num)) return false;
  if (strengthFilter === 'mild') return num <= 2;
  if (strengthFilter === 'medium') return num === 3;
  if (strengthFilter === 'bold') return num >= 4;
  return true;
}

/**
 * Group tea rows into estate cards with flushes, elevation, one-line story, sources, and mapUrl.
 */
export function buildEstateGroups(teas, { flush = 'all', strength = 'all', query = '' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const groups = new Map();

  for (const tea of teas) {
    if (!tea?.estate) continue;
    const teaFlush = String(tea.flush || '').toLowerCase();
    if (flush !== 'all' && teaFlush !== flush) continue;
    if (!matchesStrengthFilter(tea.strength_1to5, strength)) continue;

    if (q) {
      const haystack = [
        tea.estate,
        tea.flush,
        tea.tea_type,
        tea.estate_story,
        ...(Array.isArray(tea.flavor_notes) ? tea.flavor_notes : []),
        ...(Array.isArray(tea.best_for) ? tea.best_for : []),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) continue;
    }

    if (!groups.has(tea.estate)) {
      groups.set(tea.estate, {
        estate: tea.estate,
        rows: [],
        flushes: [],
        story: null,
        elevation: null,
        imageUrl: null,
        sources: [],
        mapUrl: getEstateMapUrl(tea),
      });
    }

    const g = groups.get(tea.estate);
    g.rows.push(tea);

    if (tea.flush && !g.flushes.includes(tea.flush)) {
      g.flushes.push(tea.flush);
    }
    if (!isUnverified(tea.estate_story) && (!g.story || tea.estate_story.length > g.story.length)) {
      g.story = tea.estate_story;
    }
    if (!isUnverified(tea.elevation_m) && !g.elevation) {
      g.elevation = tea.elevation_m;
    }
    if (!isUnverified(tea.image_url) && !g.imageUrl) {
      g.imageUrl = tea.image_url;
    }
    if (
      typeof tea.estate_lat === 'number' &&
      Number.isFinite(tea.estate_lat) &&
      typeof tea.estate_lng === 'number' &&
      Number.isFinite(tea.estate_lng)
    ) {
      g.mapUrl = getEstateMapUrl(tea);
    }
    if (Array.isArray(tea.source_urls)) {
      for (const url of tea.source_urls) {
        if (!isUnverified(url) && !g.sources.includes(url)) {
          g.sources.push(url);
        }
      }
    }
  }

  return [...groups.values()];
}
