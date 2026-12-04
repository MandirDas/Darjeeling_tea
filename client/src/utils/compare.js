import { getEffectiveBrewSpecs, getStandardFlushProfile, resolveEstateElevation } from './flushGuide.js';
import { formatFlush, formatList, getLiquorSwatchColor, isUnverified, parseNumericRange, toRating } from './format.js';

/**
 * Finds the richest matching tea row in catalog by partial estate, flush, and optional teaType.
 */
function findLot(teas, { estate, flush, teaType = null }) {
  return (
    teas.find((t) => {
      const sameEstate = String(t?.estate || '').toLowerCase() === estate.toLowerCase();
      const sameFlush = String(t?.flush || '').toLowerCase() === flush.toLowerCase();
      const sameType = !teaType || String(t?.tea_type || '').toLowerCase().includes(teaType.toLowerCase());
      return sameEstate && sameFlush && sameType;
    }) || null
  );
}

/**
 * Curated comparison matchups highlighting Darjeeling variety beyond First vs Second Flush.
 */
export function getCuratedMatchups(teas) {
  if (!Array.isArray(teas) || teas.length < 2) return [];

  const definitions = [
    {
      id: 'spring-muscatel',
      label: 'Spring vs Muscatel',
      sub: 'Castleton 1st vs Castleton 2nd',
      pick: () => [
        findLot(teas, { estate: 'Castleton', flush: 'first', teaType: 'Black' }) || findLot(teas, { estate: 'Castleton', flush: 'first' }),
        findLot(teas, { estate: 'Castleton', flush: 'second' }),
      ],
    },
    {
      id: 'altitude-contrast',
      label: 'Peak vs Valley',
      sub: 'Happy Valley 2,103m vs Glenburn Slopes',
      pick: () => [
        findLot(teas, { estate: 'Happy Valley', flush: 'second' }),
        findLot(teas, { estate: 'Glenburn', flush: 'first' }),
      ],
    },
    {
      id: 'tea-styles',
      label: 'White vs Muscatel',
      sub: 'Badamtam White Pride vs Singell Black',
      pick: () => [
        findLot(teas, { estate: 'Badamtam', flush: 'first', teaType: 'White' }),
        findLot(teas, { estate: 'Singell', flush: 'second' }),
      ],
    },
    {
      id: 'spring-autumn',
      label: 'Spring vs Autumn',
      sub: 'Thurbo 1st Flush vs Happy Valley Autumn Gold',
      pick: () => [
        findLot(teas, { estate: 'Thurbo', flush: 'first' }),
        findLot(teas, { estate: 'Happy Valley', flush: 'autumn' }),
      ],
    },
  ];

  const resolved = [];
  for (const def of definitions) {
    const [a, b] = def.pick();
    if (a && b && a !== b) {
      resolved.push({
        id: def.id,
        label: def.label,
        sub: def.sub,
        indexA: teas.indexOf(a),
        indexB: teas.indexOf(b),
      });
    }
  }
  return resolved;
}

/**
 * Clean concise lot label for dropdowns ("Castleton · First Flush · Black Tea").
 */
export function formatLotOptionLabel(tea) {
  if (!tea) return '';
  const typeTag = tea.tea_type && !isUnverified(tea.tea_type) && tea.tea_type !== 'Black Tea'
    ? ` · ${tea.tea_type}`
    : '';
  return `${tea.estate} · ${formatFlush(tea.flush)}${typeTag}`;
}

/**
 * Computes structured side-by-side tasting, brewing, flavor Venn, and elevation insights.
 */
export function buildCompareInsights(teaA, teaB, teas = []) {
  if (!teaA || !teaB) return null;

  const flavorsA = formatList(teaA.flavor_notes);
  const flavorsB = formatList(teaB.flavor_notes);
  const normB = new Set(flavorsB.map((f) => f.trim().toLowerCase()));
  const sharedFlavors = flavorsA.filter((f) => normB.has(f.trim().toLowerCase()));
  const sharedSet = new Set(sharedFlavors.map((f) => f.trim().toLowerCase()));

  const uniqueA = flavorsA.filter((f) => !sharedSet.has(f.trim().toLowerCase())).slice(0, 3);
  const uniqueB = flavorsB.filter((f) => !sharedSet.has(f.trim().toLowerCase())).slice(0, 3);

  const strengthA = toRating(teaA.strength_1to5);
  const strengthB = toRating(teaB.strength_1to5);
  const astringencyA = toRating(teaA.astringency_1to5);
  const astringencyB = toRating(teaB.astringency_1to5);

  let strongerTea = null;
  if (strengthA && strengthB) {
    strongerTea = strengthA > strengthB ? 'A' : strengthB > strengthA ? 'B' : 'tie';
  }

  const elevA = resolveEstateElevation(teaA, teas);
  const elevB = resolveEstateElevation(teaB, teas);
  const rangeA = parseNumericRange(elevA.elevation);
  const rangeB = parseNumericRange(elevB.elevation);

  let higherTea = null;
  if (rangeA && rangeB) {
    higherTea = rangeA.mid > rangeB.mid ? 'A' : rangeB.mid > rangeA.mid ? 'B' : 'tie';
  }

  const guideA = getStandardFlushProfile(teaA);
  const guideB = getStandardFlushProfile(teaB);

  const swatchA = getLiquorSwatchColor(teaA.liquor_color) || guideA.liquorSwatch;
  const swatchB = getLiquorSwatchColor(teaB.liquor_color) || guideB.liquorSwatch;

  const liquorLabelA = !isUnverified(teaA.liquor_color) ? teaA.liquor_color : `${guideA.liquor} (Est.)`;
  const liquorLabelB = !isUnverified(teaB.liquor_color) ? teaB.liquor_color : `${guideB.liquor} (Est.)`;

  const brewA = getEffectiveBrewSpecs(teaA);
  const brewB = getEffectiveBrewSpecs(teaB);

  return {
    sharedFlavors,
    uniqueA,
    uniqueB,
    strengthA,
    strengthB,
    astringencyA,
    astringencyB,
    strongerTea,
    elevA,
    elevB,
    rangeA,
    rangeB,
    higherTea,
    swatchA,
    swatchB,
    liquorLabelA,
    liquorLabelB,
    brewA,
    brewB,
    guideA,
    guideB,
  };
}
