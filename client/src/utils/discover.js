import { DARJEELING_ESTATE_ELEVATIONS, extractHeritageFacts } from './flushGuide.js';
import { formatList, getEstateMapUrl, getLiquorSwatchColor, isUnverified, toRating } from './format.js';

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
 * Group tea rows into estate cards with flushes, elevation, flavor/strength preview, sources, and mapUrl.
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
        displayElevation: null,
        elevationIsRef: false,
        imageUrl: null,
        sources: [],
        topFlavors: [],
        strengthSum: 0,
        strengthCount: 0,
        avgStrength: null,
        dominantSwatch: null,
        heritageFacts: [],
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
    for (const note of formatList(tea.flavor_notes)) {
      const cleanNote = note.trim();
      if (cleanNote && !g.topFlavors.some((n) => n.toLowerCase() === cleanNote.toLowerCase())) {
        g.topFlavors.push(cleanNote);
      }
    }
    const rStrength = toRating(tea.strength_1to5);
    if (rStrength) {
      g.strengthSum += rStrength;
      g.strengthCount += 1;
    }
    if (!g.dominantSwatch) {
      g.dominantSwatch = getLiquorSwatchColor(tea.liquor_color);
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

  for (const g of groups.values()) {
    const rangeFallback = DARJEELING_ESTATE_ELEVATIONS[g.estate] || null;
    g.displayElevation = g.elevation ? String(g.elevation) : rangeFallback;
    g.elevationIsRef = !g.elevation && Boolean(rangeFallback);
    g.topFlavors = g.topFlavors.slice(0, 3);
    g.avgStrength = g.strengthCount > 0 ? Math.round(g.strengthSum / g.strengthCount) : null;
    g.heritageFacts = extractHeritageFacts(g.story, g.estate);
    delete g.strengthSum;
    delete g.strengthCount;
  }

  return [...groups.values()];
}
