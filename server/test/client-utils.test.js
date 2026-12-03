import assert from 'node:assert/strict';
import test from 'node:test';
import { loadBookmarks, persistBookmarks, toggleBookmarkKey } from '../../client/src/utils/bookmarks.js';
import { buildEstateGroups } from '../../client/src/utils/discover.js';
import {
  getConfidenceMeta,
  getEstateMapUrl,
  getLiquorSwatchColor,
  getTeaKey,
  isUnverified,
  parseNumericRange,
} from '../../client/src/utils/format.js';
import { loadTeas } from '../lib/teas.js';

test('getEstateMapUrl uses lat/lng when present and falls back to search URL', () => {
  const withCoords = getEstateMapUrl({
    estate: 'Makaibari',
    estate_lat: 26.854,
    estate_lng: 88.257,
  });
  assert.equal(withCoords, 'https://www.google.com/maps/search/?api=1&query=26.854,88.257');

  const withoutCoords = getEstateMapUrl({
    estate: "Margaret's Hope",
    estate_lat: null,
    estate_lng: null,
  });
  assert.equal(
    withoutCoords,
    "https://www.google.com/maps/search/?api=1&query=Margaret's%20Hope%20Tea%20Estate%20Darjeeling"
  );
  assert.equal(isUnverified(null), true);
  assert.equal(isUnverified('UNVERIFIED'), true);
});

test('bookmark helpers toggle, persist, load, and survive storage errors', () => {
  const store = new Map();
  const mockStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v),
  };

  const tea = { estate: 'Makaibari', flush: 'first', source_urls: ['https://makaibari.in/1'] };
  const key = getTeaKey(tea);

  let keys = loadBookmarks(mockStorage);
  assert.deepEqual(keys, []);

  keys = toggleBookmarkKey(keys, tea);
  assert.deepEqual(keys, [key]);
  assert.equal(persistBookmarks(keys, mockStorage), true);
  assert.deepEqual(loadBookmarks(mockStorage), [key]);

  keys = toggleBookmarkKey(keys, tea);
  assert.deepEqual(keys, []);

  // Verify try/catch resilience when storage throws
  const brokenStorage = {
    getItem: () => {
      throw new Error('Blocked');
    },
    setItem: () => {
      throw new Error('QuotaExceededError');
    },
  };
  assert.deepEqual(loadBookmarks(brokenStorage), []);
  assert.equal(persistBookmarks([key], brokenStorage), false);
});

test('buildEstateGroups loads all 10 estates and filters by flush and strength', () => {
  const teas = loadTeas();
  const allGroups = buildEstateGroups(teas);
  assert.equal(allGroups.length, 10);

  const happyValley = allGroups.find((g) => g.estate === 'Happy Valley');
  assert.ok(happyValley);
  assert.deepEqual(happyValley.flushes, ['first', 'second', 'autumn']);
  assert.equal(happyValley.elevation, 2103);
  assert.ok(happyValley.sources.length >= 3);
  assert.match(happyValley.mapUrl, /Happy%20Valley%20Tea%20Estate%20Darjeeling/);

  const boldSecond = buildEstateGroups(teas, { flush: 'second', strength: 'bold' });
  assert.ok(boldSecond.length > 0);
  for (const g of boldSecond) {
    assert.equal(g.rows.every((r) => r.flush === 'second' && Number(r.strength_1to5) >= 4), true);
  }
});

test('getLiquorSwatchColor and getConfidenceMeta format visual tokens cleanly', () => {
  assert.equal(getLiquorSwatchColor('deep amber'), '#B45309');
  assert.equal(getLiquorSwatchColor('radiant amber'), '#D98E04');
  assert.equal(getLiquorSwatchColor('light gold'), '#EAB308');
  assert.equal(getLiquorSwatchColor('UNVERIFIED'), null);

  assert.deepEqual(getConfidenceMeta(0.92), { tier: 'high', symbol: '✓', label: '92% match' });
  assert.deepEqual(getConfidenceMeta(0.65), { tier: 'medium', symbol: '~', label: '65% match' });
  assert.deepEqual(getConfidenceMeta(0.35), { tier: 'low', symbol: '!', label: '35% low' });
});

test('memory helpers store and clear taste profile and capped tea chat history', async () => {
  const {
    loadTasteProfile,
    saveTasteProfile,
    loadTeaChat,
    saveTeaChat,
    clearTeaChat,
  } = await import('../../client/src/utils/memory.js');

  const store = new Map();
  const mockStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k),
  };

  assert.equal(loadTasteProfile(mockStorage), null);
  assert.equal(saveTasteProfile({ strength: 'mild', time: 'morning', milk: 'no' }, mockStorage), true);
  assert.equal(loadTasteProfile(mockStorage).strength, 'mild');

  const key = 'Makaibari|first|1';
  saveTeaChat(
    key,
    [
      { role: 'user', text: '1' },
      { role: 'assistant', text: '2' },
      { role: 'user', text: '3' },
      { role: 'assistant', text: '4' },
      { role: 'user', text: '5' },
    ],
    mockStorage
  );
  assert.equal(loadTeaChat(key, mockStorage).length, 4);
  assert.equal(loadTeaChat(key, mockStorage)[0].text, '2');

  clearTeaChat(key, mockStorage);
  assert.deepEqual(loadTeaChat(key, mockStorage), []);
});

test('parseNumericRange handles single numbers, ranges, and UNVERIFIED', () => {
  assert.deepEqual(parseNumericRange(1524), { min: 1524, max: 1524, mid: 1524, isRange: false });
  assert.deepEqual(parseNumericRange('1000-1830'), {
    min: 1000,
    max: 1830,
    mid: 1415,
    isRange: true,
  });
  assert.deepEqual(parseNumericRange('85–90'), { min: 85, max: 90, mid: 87.5, isRange: true });
  assert.equal(parseNumericRange('UNVERIFIED'), null);
  assert.equal(parseNumericRange(null), null);
});
