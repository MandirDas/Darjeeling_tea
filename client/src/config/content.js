/**
 * Static editorial copy and configurable external links for Chiya.
 * Keep tea facts strictly grounded; mark editorial definitions where source verification applies.
 */

export const BUY_LOCAL_CONTENT = {
  kicker: 'Local Communities',
  title: 'Buy local, buy authentic',
  summary:
    'Support Darjeeling growers and neighbourhood merchants by purchasing directly from estate tasting counters or trusted hill tea rooms.',
  checklist: [
    'Darjeeling GI Crest on sealed packs',
    'Tea Board certification & lot details',
  ],
  disclaimer: 'This app reads what is visible on a pack. It cannot prove authenticity.',
};

export const FLUSH_EXPLAINER = {
  kicker: 'Seasonal Harvest Rhythm',
  title: 'What is a flush?',
  subtitle:
    'A flush marks a distinct harvest window on Darjeeling slopes. Typical months shift each season with rain and altitude.',
  seasons: [
    {
      id: 'first',
      title: 'First Flush (Spring)',
      summary: 'Delicate silvery buds, crisp spring floral lift, and a pale golden liquor.',
      tone: 'spring',
    },
    {
      id: 'second',
      title: 'Second Flush (Summer)',
      summary: 'Slow-grown summer leaves famous for ripe stone fruit and amber muscatel character.',
      tone: 'summer',
    },
    {
      id: 'monsoon',
      title: 'Monsoon Flush (Rains)',
      summary: 'Lush rain-fed leaves brewing a smooth, fuller cup suited to everyday and spiced tea.',
      tone: 'monsoon',
    },
    {
      id: 'autumn',
      title: 'Autumn Flush',
      summary: 'Clear post-monsoon harvests yielding warm woody notes and gentle honeyed sweetness.',
      tone: 'autumn',
    },
  ],
};

// TODO(source-verification): Verify each one-line tea glossary definition against Tea Board of India / domain sources.
export const GLOSSARY_TERMS = [
  {
    term: 'Flush',
    definition: 'A distinct seasonal tea-picking window across the Darjeeling harvest year.',
  },
  {
    term: 'Muscatel',
    definition: 'Signature grape-and-stone-fruit sweetness prized in summer Second Flush lots.',
  },
  {
    term: 'Liquor',
    definition: 'The brewed tea infusion itself, judged by its colour, clarity, and mouthfeel.',
  },
  {
    term: 'Astringency',
    definition: 'Crisp, brisk drying sensation on the palate rather than unpleasant bitterness.',
  },
  {
    term: 'FTGFOP',
    definition: 'Finest Tippy Golden Flowery Orange Pekoe — whole-leaf grading noting abundant buds.',
  },
  {
    term: 'Orthodox',
    definition: 'Traditional rolling and oxidation process preserving whole twisted Darjeeling leaves.',
  },
  {
    term: 'Chinary',
    definition: 'Slow-growing small-leaf Camellia sinensis var. sinensis heritage bushes in hill gardens.',
  },
];

export function resolveConfigurableUrl(rawUrl) {
  const clean = String(rawUrl || '').trim();
  if (!clean) return '';
  return /^https?:\/\//i.test(clean) ? clean : '';
}

const configuredTeaBoardUrl = resolveConfigurableUrl(
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_TEA_BOARD_URL
    : ''
);

export const GI_EXPLAINER_CONTENT = {
  kicker: 'Sustainable Tourism',
  title: 'Darjeeling GI Protection',
  summary:
    'The Geographical Indication (GI) seal protects Darjeeling tea as a regional hill craft — tying packs back to registered gardens and sustaining mountain communities.',
  pillars: [
    'Protects regional identity & hand-plucked orthodox leaf',
    'Connects visitors to registered gardens across valley altitudes',
  ],
  teaBoardUrl: configuredTeaBoardUrl,
  linkLabel: 'Tea Board GI Information ↗',
};

export const WHY_THIS_APP_ITEMS = [
  {
    id: 'heritage',
    title: 'Heritage',
    caption: 'Estate stories, flushes & audio lore',
    target: 'heritage',
  },
  {
    id: 'visitor',
    title: 'Visitor experience',
    caption: 'Listen, translate & brew by cup',
    target: 'visitor',
  },
  {
    id: 'communities',
    title: 'Local communities',
    caption: 'Hill counters & GI check guidance',
    target: 'communities',
  },
  {
    id: 'tourism',
    title: 'Sustainable tourism',
    caption: 'Protected GI & garden trail maps',
    target: 'tourism',
  },
];

export const HOME_GARDEN_TAGLINE =
  'Misty Himalayan ridges, heritage bushes, and four harvests in every cup.';
