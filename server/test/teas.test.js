import assert from 'node:assert/strict';
import test from 'node:test';
import {
  levenshtein,
  loadTeas,
  matchEstate,
  matchTea,
  normalizeFlush,
  normalizeText,
  recommendTeas,
} from '../lib/teas.js';

const SAMPLE_TEAS = [
  {
    estate: "Margaret's Hope",
    flush: 'first',
    tea_type: 'SAMPLE Black Tea',
    grade_examples: ['SAMPLE-FTGFOP1'],
    flavor_notes: ['SAMPLE floral'],
    aroma: 'SAMPLE fresh',
    liquor_color: 'SAMPLE gold',
    strength_1to5: 2,
    astringency_1to5: 2,
    best_time_of_day: 'morning',
    milk_recommended: 'no',
    brew_temp_c: 85,
    brew_time_min: '3-4',
    grams_per_cup: 2.5,
    estate_story: 'SAMPLE - replace with verified data',
    elevation_m: 'UNVERIFIED',
    source_urls: [],
  },
  {
    estate: "Margaret's Hope",
    flush: 'second',
    tea_type: 'SAMPLE Black Tea',
    grade_examples: ['SAMPLE-SFTGFOP1'],
    flavor_notes: ['SAMPLE fruity'],
    aroma: 'SAMPLE sweet',
    liquor_color: 'SAMPLE amber',
    strength_1to5: 4,
    astringency_1to5: 3,
    best_time_of_day: 'afternoon, evening',
    milk_recommended: 'yes',
    brew_temp_c: 90,
    brew_time_min: '4-5',
    grams_per_cup: 2.5,
    estate_story: 'SAMPLE - replace with verified data',
    elevation_m: 'UNVERIFIED',
    source_urls: [],
  },
  {
    estate: 'Castleton',
    flush: 'autumn',
    tea_type: 'SAMPLE Black Tea',
    grade_examples: ['SAMPLE-TGFOP'],
    flavor_notes: ['SAMPLE nutty'],
    aroma: 'UNVERIFIED',
    liquor_color: 'SAMPLE copper',
    strength_1to5: 3,
    astringency_1to5: 2,
    best_time_of_day: 'evening',
    milk_recommended: 'no',
    brew_temp_c: 90,
    brew_time_min: '3-4',
    grams_per_cup: 2,
    estate_story: 'SAMPLE - replace with verified data',
    elevation_m: 'UNVERIFIED',
    source_urls: [],
  },
];

test('loadTeas loads 30 verified rows from data/teas.json without SAMPLE rows', () => {
  const teas = loadTeas();
  assert.equal(Array.isArray(teas), true);
  assert.equal(teas.length, 30);
  for (const row of teas) {
    assert.equal(Array.isArray(row.source_urls), true);
    assert.equal(Array.isArray(row.grade_examples), true);
    assert.equal(Array.isArray(row.flavor_notes), true);
    assert.equal(Array.isArray(row.best_for), true);
    assert.equal(['low', 'moderate', 'high', 'UNVERIFIED'].includes(row.caffeine_level), true);
    assert.equal(row.estate_lat === null || typeof row.estate_lat === 'number', true);
    assert.equal(row.estate_lng === null || typeof row.estate_lng === 'number', true);
    assert.equal(String(row.estate_story).includes('SAMPLE'), false);
  }
});

test('normalizeText handles apostrophes, curly quotes, punctuation, and case', () => {
  assert.equal(normalizeText("Margaret's Hope"), 'margarets hope');
  assert.equal(normalizeText('MARGARET’S HOPE!'), 'margarets hope');
  assert.equal(normalizeText('  Castleton-Tea, Estate  '), 'castleton tea estate');
});

test('normalizeFlush maps flush aliases reliably', () => {
  assert.equal(normalizeFlush('1st Flush'), 'first');
  assert.equal(normalizeFlush('SECOND'), 'second');
  assert.equal(normalizeFlush('Monsoon Flush'), 'monsoon');
  assert.equal(normalizeFlush('Autumnal'), 'autumn');
  assert.equal(normalizeFlush('unknown'), null);
});

test('levenshtein computes exact edit distance', () => {
  assert.equal(levenshtein('margarets hope', 'margarets hope'), 0);
  assert.equal(levenshtein('margrets hope', 'margarets hope'), 1);
});

test('matchEstate matches apostrophe, case, and minor typo variations', () => {
  const apostropheStripped = matchEstate('margarets hope', SAMPLE_TEAS);
  assert.equal(apostropheStripped.estate, "Margaret's Hope");
  assert.equal(apostropheStripped.score, 1);

  const upperWithNoise = matchEstate("MARGARET'S HOPE TEA ESTATE", SAMPLE_TEAS);
  assert.equal(upperWithNoise.estate, "Margaret's Hope");

  const typoMatch = matchEstate('Margret Hope', SAMPLE_TEAS);
  assert.equal(typoMatch.estate, "Margaret's Hope");

  const noMatch = matchEstate('Assam Gold Blend', SAMPLE_TEAS);
  assert.equal(noMatch.estate, null);
});

test('matchTea returns exact, partial, and none results', () => {
  const exact = matchTea({ estate: 'margarets hope', flush: 'first' }, SAMPLE_TEAS);
  assert.equal(exact.matchType, 'exact');
  assert.equal(exact.tea.flush, 'first');

  const partial = matchTea({ estate: "Margaret's Hope", flush: null }, SAMPLE_TEAS);
  assert.equal(partial.matchType, 'partial');
  assert.deepEqual(partial.availableFlushes, ['first', 'second']);
  assert.equal(partial.tea, null);

  const none = matchTea({ estate: 'Unknown Garden', flush: 'first', visible_text: 'Random Pack' }, SAMPLE_TEAS);
  assert.equal(none.matchType, 'none');
  assert.equal(none.tea, null);
});

test('matchTea matches real estates and picks the best/first row when multiple rows share a flush', () => {
  const diskTeas = loadTeas();

  const margaretSecond = matchTea({ estate: "Margaret's Hope", flush: 'second' }, diskTeas);
  assert.equal(margaretSecond.matchType, 'exact');
  assert.equal(margaretSecond.tea.flush, 'second');

  const makaibariFirst = matchTea({ estate: 'Makaibari', flush: 'first' }, diskTeas);
  assert.equal(makaibariFirst.matchType, 'exact');
  assert.equal(makaibariFirst.tea.estate, 'Makaibari');
  assert.deepEqual(makaibariFirst.availableFlushes, ['first', 'second']);

  const badamtamWhite = matchTea(
    {
      estate: 'Badamtam',
      flush: 'first',
      grade: 'FTGFOP1',
      tea_type: 'White Tea',
      visible_text: 'Badamtam White Pride FTGFOP1 First Flush White Tea',
    },
    diskTeas
  );
  assert.equal(badamtamWhite.matchType, 'exact');
  assert.equal(badamtamWhite.tea.tea_type, 'White Tea');
  assert.deepEqual(badamtamWhite.tea.grade_examples, ['FTGFOP1']);
});

test('recommendTeas ranks top 3 deterministically with reasons', () => {
  const mildMorningNoMilk = recommendTeas(
    { strength: 'mild', time: 'morning', milk: 'no' },
    SAMPLE_TEAS
  );
  assert.equal(mildMorningNoMilk.length, 3);
  assert.equal(mildMorningNoMilk[0].tea.flush, 'first');
  assert.match(mildMorningNoMilk[0].reason, /gentle strength/i);

  const boldEveningMilk = recommendTeas(
    { strength: 'bold', time: 'evening', milk: 'yes' },
    SAMPLE_TEAS
  );
  assert.equal(boldEveningMilk[0].tea.flush, 'second');
  assert.match(boldEveningMilk[0].reason, /milk/i);
});

test('recommendTeas uses best_for when matching rows have best_for data and skips cleanly otherwise', () => {
  const teasWithBestFor = [
    { ...SAMPLE_TEAS[0], estate: 'A', best_for: ['gentle energy boost'] },
    { ...SAMPLE_TEAS[1], estate: 'B', best_for: ['alertness and focus', 'stress relief'] },
    { ...SAMPLE_TEAS[2], estate: 'C', best_for: ['UNVERIFIED'] },
  ];

  const focusPicks = recommendTeas(
    { strength: 'bold', time: 'evening', milk: 'yes', bestFor: 'focus' },
    teasWithBestFor
  );
  assert.equal(focusPicks[0].tea.estate, 'B');
  assert.match(focusPicks[0].reason, /best for focus/i);

  const unverifiedTeas = SAMPLE_TEAS.map((t) => ({ ...t, best_for: ['UNVERIFIED'] }));
  const withoutBestFor = recommendTeas(
    { strength: 'mild', time: 'morning', milk: 'no', bestFor: 'focus' },
    unverifiedTeas
  );
  assert.doesNotMatch(withoutBestFor[0].reason, /best for focus/i);
});
