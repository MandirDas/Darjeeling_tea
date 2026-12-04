import { isUnverified, parseNumericRange } from './format.js';

/**
 * Documented Darjeeling estate altitude ranges (meters ASL) from Tea Board / garden records.
 * Used transparently as labeled "Garden range" fallback when an individual SKU omits elevation_m.
 */
export const DARJEELING_ESTATE_ELEVATIONS = {
  Makaibari: '600-1500',
  Castleton: '1000-1830',
  "Margaret's Hope": '1067-1829',
  Jungpana: '1000-1500',
  Thurbo: '980-1890',
  Goomtee: '900-1800',
  'Happy Valley': '2100',
  Singell: '1000-1500',
  Glenburn: '245-975',
  Badamtam: '305-1830',
};

/**
 * Standard Darjeeling Tea Board / flush brewing & cup baselines by tea_type and harvest flush.
 * Clearly labeled in the UI as Flush Guide / Reference so pack-unlisted specs stay honest.
 */
export function getStandardFlushProfile(tea) {
  const flush = String(tea?.flush || '').trim().toLowerCase();
  const teaType = String(tea?.tea_type || '').trim().toLowerCase();

  if (teaType.includes('white') || teaType.includes('moonlight')) {
    return {
      temp: '80-85',
      time: '3-4',
      grams: '2',
      milk: 'no',
      milkLabel: 'Serve plain',
      liquor: 'pale champagne gold',
      liquorSwatch: '#EAB308',
      caffeine: 'low-moderate',
      servingWindow: 'Morning or afternoon',
      guideLabel: teaType.includes('moonlight') ? 'Moonlight Guide' : 'White Tea Guide',
      bodyExpectation: 'Silky, delicate silver-bud infusion — low briskness and sweet linger.',
      cupSummary: 'Delicate bud-rich cup · Gentle temperature protects sweet floral aromatics.',
    };
  }

  if (teaType.includes('oolong')) {
    return {
      temp: '85-90',
      time: '3-4',
      grams: '2.5',
      milk: 'no',
      milkLabel: 'Serve plain',
      liquor: 'bright golden amber',
      liquorSwatch: '#D98E04',
      caffeine: 'moderate',
      servingWindow: 'Mid-day or afternoon',
      guideLabel: 'Darjeeling Oolong Guide',
      bodyExpectation: 'Rounded, silky semi-oxidized body with balanced sweetness.',
      cupSummary: 'Balanced golden oolong cup · Steep below boiling for layered aromatics.',
    };
  }

  if (flush === 'first') {
    return {
      temp: '85-90',
      time: '2.5-3',
      grams: '2',
      milk: 'no',
      milkLabel: 'Serve plain',
      liquor: 'bright pale gold',
      liquorSwatch: '#EAB308',
      caffeine: 'moderate',
      servingWindow: 'Morning · Afternoon',
      guideLabel: 'First Flush Guide',
      bodyExpectation: 'Light-bodied and lively · Typical spring lots highlight floral crispness.',
      cupSummary: 'Bright golden liquor · Steep slightly cooler so delicate spring aromatics stay sweet.',
    };
  }

  if (flush === 'second') {
    return {
      temp: '90-95',
      time: '3-4',
      grams: '2.5',
      milk: 'optional',
      milkLabel: 'Plain or light milk',
      liquor: 'rich amber copper',
      liquorSwatch: '#D98E04',
      caffeine: 'moderate',
      servingWindow: 'Afternoon · Morning',
      guideLabel: 'Second Flush Guide',
      bodyExpectation: 'Medium to full muscatel body · Richer warmth that suits plain sipping or light milk.',
      cupSummary: 'Warm amber cup · Handles near-boiling water to draw out classic summer depth.',
    };
  }

  return {
    temp: '90-95',
    time: '3-4',
    grams: '2',
    milk: 'no',
    milkLabel: 'Serve plain',
    liquor: 'warm copper amber',
    liquorSwatch: '#C97B2A',
    caffeine: 'moderate',
    servingWindow: 'Afternoon · Evening',
    guideLabel: flush === 'monsoon' ? 'Monsoon Flush Guide' : 'Autumn Flush Guide',
    bodyExpectation: 'Smooth, mellow late-season cup with rounded warmth and gentle briskness.',
    cupSummary: 'Mellow copper liquor · Steady heat brings out toasted sweetness cleanly.',
  };
}

/**
 * Resolves effective brew values per field, tagging reference fallbacks distinctly from packet specs.
 */
export function getEffectiveBrewSpecs(tea) {
  const ref = getStandardFlushProfile(tea);
  const hasTemp = !isUnverified(tea?.brew_temp_c);
  const hasTime = !isUnverified(tea?.brew_time_min);
  const hasGrams = !isUnverified(tea?.grams_per_cup);

  return {
    temp: hasTemp ? String(tea.brew_temp_c).trim() : ref.temp,
    time: hasTime ? String(tea.brew_time_min).trim() : ref.time,
    grams: hasGrams ? String(tea.grams_per_cup).trim() : ref.grams,
    tempIsRef: !hasTemp,
    timeIsRef: !hasTime,
    gramsIsRef: !hasGrams,
    hasAnyVerified: hasTemp || hasTime || hasGrams,
    allVerified: hasTemp && hasTime && hasGrams,
    hasAnyRef: !hasTemp || !hasTime || !hasGrams,
    guideLabel: ref.guideLabel,
    milkLabel: ref.milkLabel,
  };
}

/**
 * Resolves estate altitude: first lot elevation_m, then verified sibling row in catalog,
 * then documented DARJEELING_ESTATE_ELEVATIONS garden range.
 */
export function resolveEstateElevation(tea, catalog = []) {
  if (!isUnverified(tea?.elevation_m)) {
    return {
      elevation: String(tea.elevation_m).trim(),
      isRef: false,
      label: 'Verified',
    };
  }

  const targetEstate = String(tea?.estate || '').trim().toLowerCase();
  if (targetEstate && Array.isArray(catalog)) {
    const sibling = catalog.find(
      (row) =>
        String(row?.estate || '').trim().toLowerCase() === targetEstate &&
        !isUnverified(row?.elevation_m)
    );
    if (sibling) {
      return {
        elevation: String(sibling.elevation_m).trim(),
        isRef: true,
        label: 'Estate record',
      };
    }
  }

  const estateKey = Object.keys(DARJEELING_ESTATE_ELEVATIONS).find(
    (name) => name.toLowerCase() === targetEstate
  );
  if (estateKey) {
    return {
      elevation: DARJEELING_ESTATE_ELEVATIONS[estateKey],
      isRef: true,
      label: 'Garden range',
    };
  }

  return { elevation: null, isRef: false, label: '' };
}

/**
 * Resolves sibling estate story cleanly when an individual SKU row lacks estate_story.
 */
export function resolveEstateStory(tea, catalog = []) {
  if (!isUnverified(tea?.estate_story)) {
    return { story: tea.estate_story, isRef: false };
  }
  const targetEstate = String(tea?.estate || '').trim().toLowerCase();
  if (targetEstate && Array.isArray(catalog)) {
    const sibling = catalog.find(
      (row) =>
        String(row?.estate || '').trim().toLowerCase() === targetEstate &&
        !isUnverified(row?.estate_story)
    );
    if (sibling) {
      return { story: sibling.estate_story, isRef: true };
    }
  }
  return { story: '', isRef: false };
}

/**
 * Extracts crisp visual heritage chips (founded year, valley/subregion, method) from estate text
 * so origin cards don't rely solely on a text blockquote.
 */
export function extractHeritageFacts(story, estate = '') {
  const facts = [];
  const text = String(story || '');
  if (!text || text.toUpperCase() === 'UNVERIFIED') return facts;

  const yearMatch = text.match(/\b(?:established|founded|started|circa|since|in)\s+(?:in\s+)?(1[89]\d{2}|20[0-2]\d)\b/i);
  if (yearMatch) {
    facts.push({ kind: 'year', label: `Est. ${yearMatch[1]}` });
  }

  const valleyPatterns = [
    { rx: /kurseong/i, label: 'Kurseong Valley' },
    { rx: /lebong/i, label: 'Lebong Slope' },
    { rx: /sonada/i, label: 'Sonada Hills' },
    { rx: /mirik/i, label: 'Mirik Valley' },
    { rx: /pankhabari/i, label: 'Pankhabari Ridge' },
    { rx: /darjeeling town/i, label: 'Darjeeling Ridge' },
  ];
  const matchedValley = valleyPatterns.find((p) => p.rx.test(text));
  if (matchedValley) {
    facts.push({ kind: 'place', label: matchedValley.label });
  } else if (/singell/i.test(estate)) {
    facts.push({ kind: 'place', label: 'Kurseong Valley' });
  }

  if (/biodynamic/i.test(text)) {
    facts.push({ kind: 'leaf', label: 'Biodynamic Garden' });
  } else if (/organic/i.test(text)) {
    facts.push({ kind: 'leaf', label: 'Organic Lot' });
  } else if (/muscatel/i.test(text)) {
    facts.push({ kind: 'cup', label: 'Muscatel Reserve' });
  }

  return facts.slice(0, 3);
}

/**
 * Compact domain display ("https://in.teabox.com/products/..." -> "in.teabox.com") for visual source chips.
 */
export function cleanDomainLabel(url) {
  try {
    const host = new URL(String(url || '')).hostname.replace(/^www\./i, '');
    return host || 'Source';
  } catch {
    return 'Source';
  }
}

/**
 * Computes total leaf weight for 1-6 cups only when raw grams_per_cup is present & verified.
 */
export function calculateCupLeafGrams(gramsPerCup, cups = 1) {
  const count = Math.round(Number(cups));
  if (!Number.isFinite(count) || count < 1 || count > 6) return null;
  if (isUnverified(gramsPerCup)) return null;

  const parsed = parseNumericRange(gramsPerCup);
  if (!parsed || !Number.isFinite(parsed.min) || parsed.min <= 0) return null;

  const roundOne = (n) => Math.round(n * 10) / 10;
  const fmt = (n) => (Number.isInteger(n) ? String(n) : String(roundOne(n)));
  const minGrams = roundOne(parsed.min * count);
  const maxGrams = roundOne((Number.isFinite(parsed.max) ? parsed.max : parsed.min) * count);

  return {
    cups: count,
    minGrams,
    maxGrams,
    label: minGrams === maxGrams ? `${fmt(minGrams)} g` : `${fmt(minGrams)}–${fmt(maxGrams)} g`,
    perCupLabel: `${String(gramsPerCup).trim()} g/cup`,
  };
}

