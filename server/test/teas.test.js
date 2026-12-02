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

test('loadTeas loads the 3 sample rows from data/teas.json', () => {
  const teas = loadTeas();
  assert.equal(Array.isArray(teas), true);
  assert.equal(teas.length, 3);
  assert.equal(teas[0].estate_story, 'SAMPLE - replace with verified data');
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

test('matchTea also matches against data/teas.json sample estate prefixes', () => {
  const diskTeas = loadTeas();
  const exact = matchTea({ estate: "Margaret's Hope", flush: 'second' }, diskTeas);
  assert.equal(exact.matchType, 'exact');
  assert.equal(exact.tea.flush, 'second');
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
