import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { formatPlaceType, getVerifiedPlaces, isVerifiedPlace } from '../../client/src/utils/places.js';
import {
  BUY_LOCAL_CONTENT,
  FLUSH_EXPLAINER,
  GI_EXPLAINER_CONTENT,
  GLOSSARY_TERMS,
  HOME_GARDEN_TAGLINE,
  resolveConfigurableUrl,
  WHY_THIS_APP_ITEMS,
} from '../../client/src/config/content.js';
import {
  buildFlushExplainerRows,
  buildStorySpeechText,
  filterValidStoryEstates,
  isValidEstateStory,
} from '../../client/src/utils/heritage.js';
import { calculateCupLeafGrams } from '../../client/src/utils/flushGuide.js';
import { DEFAULT_PLACES_PATH, loadVerifiedPlaces } from '../lib/places.js';
import { createApp } from '../index.js';

test('data/places.json ships with clearly labelled SAMPLE unverified rows and exposes zero in UI', () => {
  const raw = JSON.parse(fs.readFileSync(path.resolve(DEFAULT_PLACES_PATH), 'utf8'));
  assert.equal(Array.isArray(raw), true);
  assert.equal(raw.length >= 2, true);
  assert.equal(
    raw.every((row) => row.verified === false && /SAMPLE/i.test(row.name)),
    true
  );
  assert.deepEqual(loadVerifiedPlaces(), []);
});

test('getVerifiedPlaces returns only verified:true rows and skips unverified or SAMPLE entries', () => {
  const fixture = [
    {
      id: 'sample-1',
      name: 'SAMPLE — Demo Stall',
      type: 'shop',
      area: 'Chowrasta',
      estate: null,
      mapUrl: 'https://maps.google.com',
      verified: true, // defensive: even if flagged verified, SAMPLE must never leak
    },
    {
      id: 'unverified-1',
      name: 'Kurseong Tea Room',
      type: 'shop',
      area: 'Kurseong',
      estate: null,
      mapUrl: 'https://maps.google.com',
      verified: false,
    },
    {
      id: 'real-counter',
      name: 'Castleton Tasting Room',
      type: 'estate_counter',
      area: 'Kurseong Valley',
      estate: 'Castleton',
      mapUrl: 'https://maps.google.com',
      verified: true,
    },
    {
      id: 'real-shop',
      name: 'Nehru Road Heritage Co-op',
      type: 'shop',
      area: 'Darjeeling Town',
      estate: null,
      mapUrl: 'https://maps.google.com',
      verified: true,
    },
  ];

  const allVerified = getVerifiedPlaces(fixture);
  assert.deepEqual(
    allVerified.map((p) => p.id),
    ['real-counter', 'real-shop']
  );

  const estateScoped = getVerifiedPlaces(fixture, { estate: 'castleton' });
  assert.deepEqual(
    estateScoped.map((p) => p.id),
    ['real-counter']
  );

  assert.deepEqual(getVerifiedPlaces(fixture, { estate: 'Makaibari' }), []);
  assert.equal(isVerifiedPlace(fixture[0]), false);
  assert.equal(isVerifiedPlace(fixture[2]), true);
  assert.equal(formatPlaceType('estate_counter'), 'Estate counter');
  assert.equal(formatPlaceType('shop'), 'Local shop');
});

test('Buy local copy includes explicit non-proof pack disclaimer', () => {
  assert.equal(BUY_LOCAL_CONTENT.title, 'Buy local, buy authentic');
  assert.equal(
    BUY_LOCAL_CONTENT.disclaimer,
    'This app reads what is visible on a pack. It cannot prove authenticity.'
  );
});

test('GET /api/places returns empty verified array when data/places.json has only SAMPLE rows', async () => {
  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/places`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body.places, []);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('filterValidStoryEstates skips missing, UNVERIFIED, short, and SAMPLE stories', () => {
  const groups = [
    { estate: 'Castleton', story: 'Founded in 1885 in the Kurseong hills overlooking misty ridges.', elevation: '1524', flushes: ['first'], rows: [{ estate: 'Castleton', flush: 'first' }] },
    { estate: 'MissingOne', story: '', elevation: '1200', flushes: ['first'], rows: [] },
    { estate: 'UnverifiedOne', story: 'UNVERIFIED', elevation: '1200', flushes: ['first'], rows: [] },
    { estate: 'SampleEstate', story: 'SAMPLE placeholder history text for testing purposes only.', elevation: 'UNVERIFIED', flushes: ['second'], rows: [] },
    { estate: 'TbdEstate', story: 'TODO write history here for estate card', elevation: null, flushes: ['autumn'], rows: [] },
    { estate: 'NoElevEstate', story: 'Certified organic slope with heritage Chinary bushes since 1859.', elevation: 'UNVERIFIED', flushes: ['first'], rows: [{ estate: 'NoElevEstate', flush: 'first' }] },
  ];

  const valid = filterValidStoryEstates(groups);
  assert.deepEqual(
    valid.map((g) => g.estate),
    ['Castleton', 'NoElevEstate']
  );
  assert.equal(valid[0].elevation, '1524');
  assert.equal(valid[1].elevation, null);
  assert.equal(isValidEstateStory('Not available'), false);

  const speech = buildStorySpeechText(valid[0], 'English', null);
  assert.match(speech, /Castleton/);
  assert.match(speech, /Founded in 1885/);
});

test('Flush explainer maps all 4 seasons from data/seasons.json with typical label', () => {
  const rows = buildFlushExplainerRows();
  assert.deepEqual(
    rows.map((r) => r.id),
    ['first', 'second', 'monsoon', 'autumn']
  );
  assert.equal(rows[0].monthsLabel, 'Typically March–April');
  assert.equal(rows[1].monthsLabel, 'Typically May–June');
  assert.equal(rows[2].monthsLabel, 'Typically July–September');
  assert.equal(rows[3].monthsLabel, 'Typically October–November');
  assert.equal(FLUSH_EXPLAINER.title, 'What is a flush?');
});

test('Glossary has 6-8 terms with concise definitions and verification comment', () => {
  assert.equal(GLOSSARY_TERMS.length >= 6 && GLOSSARY_TERMS.length <= 8, true);
  const terms = GLOSSARY_TERMS.map((t) => t.term.toLowerCase());
  for (const required of ['flush', 'muscatel', 'liquor', 'astringency', 'ftgfop', 'orthodox']) {
    assert.equal(terms.includes(required), true);
  }
  const testDir = path.dirname(fileURLToPath(import.meta.url));
  const contentSource = fs.readFileSync(
    path.resolve(testDir, '..', '..', 'client', 'src', 'config', 'content.js'),
    'utf8'
  );
  assert.match(contentSource, /source-verification|verify/i);
});

test('GI explainer hides link when unset and validates configured external URLs', () => {
  assert.equal(GI_EXPLAINER_CONTENT.title, 'Darjeeling GI Protection');
  assert.equal(GI_EXPLAINER_CONTENT.teaBoardUrl, '');
  assert.equal(resolveConfigurableUrl(''), '');
  assert.equal(resolveConfigurableUrl('javascript:alert(1)'), '');
  assert.equal(
    resolveConfigurableUrl('https://www.teaboard.gov.in/'),
    'https://www.teaboard.gov.in/'
  );

  const testDir = path.dirname(fileURLToPath(import.meta.url));
  const cuesSource = fs.readFileSync(
    path.resolve(testDir, '..', '..', 'client', 'src', 'components', 'TeaResultCard.jsx'),
    'utf8'
  );
  assert.match(cuesSource, /What we could see on this pack/);
  assert.match(cuesSource, /Based on what is visible in the photo\. This is not proof of authenticity\./);
});

test('calculateCupLeafGrams computes 1-6 cups only when verified grams_per_cup exists', () => {
  assert.equal(calculateCupLeafGrams('UNVERIFIED', 2), null);
  assert.equal(calculateCupLeafGrams('', 2), null);
  assert.equal(calculateCupLeafGrams('2.5', 0), null);
  assert.equal(calculateCupLeafGrams('2.5', 7), null);

  const single = calculateCupLeafGrams('2.5', 1);
  assert.equal(single.label, '2.5 g');
  const four = calculateCupLeafGrams('2.5', 4);
  assert.equal(four.label, '10 g');
  const sixRange = calculateCupLeafGrams('2-2.5', 6);
  assert.equal(sixRange.label, '12–15 g');
});

test('buildStorySpeechText supports English, Hindi, Bengali, and Nepali scripts', () => {
  const sampleItem = {
    estate: "Margaret's Hope",
    story: 'Established in 1864 in Kurseong Valley.',
    primaryRow: { estate: "Margaret's Hope", flush: 'first' },
  };
  for (const lang of ['English', 'Hindi', 'Bengali', 'Nepali']) {
    const script = buildStorySpeechText(sampleItem, lang, {
      estate_story: `${lang} translated story.`,
    });
    assert.match(script, new RegExp(`${lang} translated story\\.`));
  }
});

test('Home page Why This App strip covers all 4 themes and closing garden tagline', () => {
  assert.equal(WHY_THIS_APP_ITEMS.length, 4);
  assert.deepEqual(
    WHY_THIS_APP_ITEMS.map((item) => item.title),
    ['Heritage', 'Visitor experience', 'Local communities', 'Sustainable tourism']
  );
  assert.deepEqual(
    WHY_THIS_APP_ITEMS.map((item) => item.target),
    ['heritage', 'visitor', 'communities', 'tourism']
  );
  assert.equal(typeof HOME_GARDEN_TAGLINE, 'string');
  assert.equal(HOME_GARDEN_TAGLINE.length > 15, true);
});
