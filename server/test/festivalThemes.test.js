import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { formatPlaceType, getVerifiedPlaces, isVerifiedPlace } from '../../client/src/utils/places.js';
import { BUY_LOCAL_CONTENT } from '../../client/src/config/content.js';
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
