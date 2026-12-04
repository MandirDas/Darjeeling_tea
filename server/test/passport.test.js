import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  earnStamp,
  formatStampDisplayDate,
  getEstateFlushesInCatalog,
  getPassport,
  getProgress,
  getStampRotationDeg,
  getUniqueEstates,
  hasStamp,
  PASSPORT_STORAGE_KEY,
  resetPassport,
} from '../../client/src/lib/passport.js';
import {
  buildPassportShareCaption,
  buildPassportShareFileName,
  generateQrMatrix,
  preparePassportShareSlots,
} from '../../client/src/lib/passportShare.js';
import { executeShareFlow } from '../../client/src/lib/shareCard.js';
import { loadTeas } from '../lib/teas.js';

function createMemoryStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => {
      data.set(k, String(v));
    },
    removeItem: (k) => {
      data.delete(k);
    },
  };
}

function createThrowingStorage() {
  return {
    getItem: () => {
      throw new Error('Storage disabled');
    },
    setItem: () => {
      throw new Error('QuotaExceeded');
    },
    removeItem: () => {
      throw new Error('Storage disabled');
    },
  };
}

test('earnStamp enforces confidence >= 0.5 on scan_exact and allows scan_partial_confirmed', () => {
  const storage = createMemoryStorage();
  const teas = loadTeas();
  resetPassport({ storage });

  // Exact match at 0.49 is rejected
  const low = earnStamp({
    estate: 'Castleton',
    flush: 'first',
    source: 'scan_exact',
    confidence: 0.49,
    teas,
    storage,
  });
  assert.equal(low.isNew, false);
  assert.equal(low.record, null);
  assert.equal(hasStamp('Castleton', { storage }), false);

  // Exact match at 0.5 is accepted
  const boundary = earnStamp({
    estate: 'Castleton',
    flush: 'first',
    source: 'scan_exact',
    confidence: 0.5,
    teas,
    storage,
    now: new Date('2026-12-04T09:00:00Z'),
  });
  assert.equal(boundary.isNew, true);
  assert.equal(boundary.record.estate, 'Castleton');
  assert.equal(boundary.record.firstDate, '2026-12-04');
  assert.deepEqual(boundary.record.flushes, ['first']);

  // Partial scan with confirmed real flush in teas.json
  const partial = earnStamp({
    estate: "Margaret's Hope",
    flush: 'second',
    source: 'scan_partial_confirmed',
    teas,
    storage,
    now: new Date('2026-12-04T10:00:00Z'),
  });
  assert.equal(partial.isNew, true);
  assert.equal(partial.record.estate, "Margaret's Hope");
  assert.deepEqual(partial.record.flushes, ['second']);

  // Partial scan with nonexistent flush on that estate (Singell has only second in catalog)
  const badFlush = earnStamp({
    estate: 'Singell',
    flush: 'first',
    source: 'scan_partial_confirmed',
    teas,
    storage,
  });
  assert.equal(badFlush.isNew, false);
  assert.equal(badFlush.record, null);
});

test('earnStamp rejects manual, discover, quiz, recommend, saved, surprise, demo, sample, and unknown estates', () => {
  const storage = createMemoryStorage();
  const teas = loadTeas();
  resetPassport({ storage });

  for (const badSource of [
    'manual',
    'discover',
    'quiz',
    'recommend',
    'saved',
    'surprise',
    'demo',
    'sample',
    '',
  ]) {
    const res = earnStamp({
      estate: 'Makaibari',
      flush: 'first',
      source: badSource,
      confidence: 0.99,
      teas,
      storage,
    });
    assert.equal(res.isNew, false, `source "${badSource}" should be rejected`);
  }

  // DEMO_MODE and sample thumbnail rejected by default
  const blockedDemo = earnStamp({
    estate: 'Makaibari',
    flush: 'first',
    source: 'scan_exact',
    confidence: 0.9,
    demoMode: true,
    teas,
    storage,
  });
  assert.equal(blockedDemo.isNew, false);

  const blockedSample = earnStamp({
    estate: 'Makaibari',
    flush: 'first',
    source: 'scan_exact',
    confidence: 0.9,
    isSample: true,
    teas,
    storage,
  });
  assert.equal(blockedSample.isNew, false);
  assert.equal(hasStamp('Makaibari', { storage }), false);

  // Allowed ONLY when ?demo=1 is present in URL
  const allowedDemo = earnStamp({
    estate: 'Makaibari',
    flush: 'first',
    source: 'scan_exact',
    confidence: 0.9,
    demoMode: true,
    isSample: true,
    search: '?demo=1',
    teas,
    storage,
    now: new Date('2026-12-04T08:00:00Z'),
  });
  assert.equal(allowedDemo.isNew, true);
  assert.equal(hasStamp('Makaibari', { storage }), true);

  // Unknown estate rejected cleanly
  const unknown = earnStamp({
    estate: 'Imaginary Ridge Estate',
    flush: 'first',
    source: 'scan_exact',
    confidence: 0.95,
    teas,
    storage,
  });
  assert.equal(unknown.isNew, false);
  assert.equal(unknown.record, null);
});

test('Duplicate estate with new flush keeps firstDate unchanged and avoids duplicate stamp', () => {
  const storage = createMemoryStorage();
  const teas = loadTeas();
  resetPassport({ storage });

  const first = earnStamp({
    estate: 'Castleton',
    flush: 'first',
    source: 'scan_exact',
    confidence: 0.88,
    teas,
    storage,
    now: new Date('2026-12-01T10:00:00Z'),
  });
  assert.equal(first.isNew, true);
  assert.equal(first.record.firstDate, '2026-12-01');

  const secondFlush = earnStamp({
    estate: 'Castleton',
    flush: 'second',
    source: 'scan_partial_confirmed',
    teas,
    storage,
    now: new Date('2026-12-05T10:00:00Z'),
  });
  assert.equal(secondFlush.isNew, false);
  assert.equal(secondFlush.record.firstDate, '2026-12-01');
  assert.deepEqual(secondFlush.record.flushes, ['first', 'second']);

  // Scanning second flush again does not duplicate 'second'
  const repeat = earnStamp({
    estate: 'Castleton',
    flush: 'second',
    source: 'scan_exact',
    confidence: 0.91,
    teas,
    storage,
    now: new Date('2026-12-06T10:00:00Z'),
  });
  assert.equal(repeat.isNew, false);
  assert.deepEqual(repeat.record.flushes, ['first', 'second']);
  assert.equal(repeat.record.firstDate, '2026-12-01');
});

test('Corrupt localStorage JSON, unavailable storage fallback, and resetPassport work safely', () => {
  const storage = createMemoryStorage();
  const teas = loadTeas();
  storage.setItem(PASSPORT_STORAGE_KEY, '{corrupt json!!!');
  assert.deepEqual(getPassport({ storage }), {});

  storage.setItem(PASSPORT_STORAGE_KEY, JSON.stringify([{ bogus: true }]));
  assert.deepEqual(getPassport({ storage }), {});

  // Unavailable/throwing storage falls back seamlessly to in-memory store
  const brokenStorage = createThrowingStorage();
  resetPassport({ storage: brokenStorage });
  const earned = earnStamp({
    estate: 'Jungpana',
    flush: 'first',
    source: 'scan_exact',
    confidence: 0.8,
    teas,
    storage: brokenStorage,
    now: new Date('2026-12-04T12:00:00Z'),
  });
  assert.equal(earned.isNew, true);
  assert.equal(hasStamp('Jungpana', { storage: brokenStorage }), true);

  resetPassport({ storage: brokenStorage });
  assert.equal(hasStamp('Jungpana', { storage: brokenStorage }), false);
  assert.deepEqual(getPassport({ storage: brokenStorage }), {});
});

test('Progress counter supports N != 10 and rotation angle is deterministic in -8..+8', () => {
  const storage = createMemoryStorage();
  const teas = loadTeas();
  resetPassport({ storage });

  earnStamp({
    estate: 'Castleton',
    flush: 'first',
    source: 'scan_exact',
    confidence: 0.8,
    teas,
    storage,
  });

  const threeEstates = ['Castleton', 'Goomtee', 'Thurbo'];
  assert.deepEqual(getProgress(threeEstates, { storage }), { collected: 1, total: 3 });

  const twelveEstates = [
    ...getUniqueEstates(teas),
    'Avongrove',
    'Okayti',
  ];
  assert.deepEqual(getProgress(twelveEstates, { storage }), { collected: 1, total: 12 });

  assert.equal(getEstateFlushesInCatalog('Castleton', teas).length, 2);
  assert.equal(getEstateFlushesInCatalog('Singell', teas).length, 1);

  for (const name of twelveEstates) {
    const degA = getStampRotationDeg(name);
    const degB = getStampRotationDeg(name);
    assert.equal(degA, degB);
    assert.equal(degA >= -8 && degA <= 8, true);
  }
  assert.equal(formatStampDisplayDate('2026-12-04'), '04.12.2026');
});

test('Estate SVG stamp artwork uses dynamic estate props, --stamp-red, and grit SVG filter', () => {
  const testDir = path.dirname(fileURLToPath(import.meta.url));
  const stampsDir = path.resolve(testDir, '..', '..', 'client', 'src', 'components', 'stamps');
  const frameSrc = fs.readFileSync(path.join(stampsDir, 'StampFrameSVG.jsx'), 'utf8');
  assert.match(frameSrc, /feTurbulence/);
  assert.match(frameSrc, /feDisplacementMap/);
  assert.match(frameSrc, /--stamp-red/);

  const stampFiles = [
    'MakaibariStamp.jsx',
    'CastletonStamp.jsx',
    'MargaretsHopeStamp.jsx',
    'JungpanaStamp.jsx',
    'ThurboStamp.jsx',
    'GoomteeStamp.jsx',
    'HappyValleyStamp.jsx',
    'SingellStamp.jsx',
    'GlenburnStamp.jsx',
    'BadamtamStamp.jsx',
    'GenericStamp.jsx',
  ];
  for (const file of stampFiles) {
    const src = fs.readFileSync(path.join(stampsDir, file), 'utf8');
    assert.match(src, /StampFrameSVG/);
    assert.equal(/\b(Makaibari|Castleton|Margaret's Hope|Jungpana|Thurbo|Goomtee|Happy Valley|Singell|Glenburn|Badamtam)\b/.test(src.replace(/export default function \w+/, '')), false);
  }
});

test('Passport share slots cap at 10 with +N more overflow and offline QR generation', () => {
  const teas = loadTeas();
  const twelveEstates = [...getUniqueEstates(teas), 'Avongrove', 'Okayti'];
  const summary = preparePassportShareSlots(twelveEstates, {
    castleton: { estate: 'Castleton', firstDate: '2026-12-04', flushes: ['first'] },
  });

  assert.equal(summary.visibleEstates.length, 10);
  assert.equal(summary.overflowCount, 2);
  assert.equal(summary.overflowLabel, '+2 more');
  assert.equal(summary.collected, 1);
  assert.equal(summary.total, 12);
  assert.equal(summary.counterLabel, '1 of 12');

  const qr = generateQrMatrix('https://darjeeling-tea-ai.vercel.app');
  assert.equal(qr.size >= 21, true);
  assert.equal(qr.data.length, qr.size * qr.size);
  assert.equal(qr.data.some(Boolean), true);
});

test('Passport share card captions and fallback work when Share API is unavailable', async () => {
  const caption = buildPassportShareCaption({
    mode: 'new_stamp',
    estate: 'Castleton',
    date: '2026-12-04',
    collected: 3,
    total: 10,
    appUrl: 'https://chiya.example.app',
  });
  assert.match(caption, /Castleton/);
  assert.match(caption, /3 of 10/);
  assert.match(caption, /chiya\.example\.app/);
  assert.equal(
    buildPassportShareFileName({ mode: 'new_stamp', estate: "Margaret's Hope" }),
    'margaret-s-hope-tea-stamp.png'
  );
  assert.equal(buildPassportShareFileName({ mode: 'passport' }), 'darjeeling-tea-passport.png');

  let downloaded = null;
  const fakeBlob = { size: 64, type: 'image/png' };
  const result = await executeShareFlow({
    blob: fakeBlob,
    fileName: buildPassportShareFileName({ mode: 'passport' }),
    title: 'Tea Passport',
    caption,
    nav: {},
    createFile: (blob, name) => ({ blob, name }),
    downloadFn: (blob, name) => {
      downloaded = { blob, name };
    },
  });

  assert.equal(result.method, 'fallback');
  assert.deepEqual(downloaded, { blob: fakeBlob, name: 'darjeeling-tea-passport.png' });
  assert.match(result.whatsappUrl, /^https:\/\/wa\.me\/\?text=/);
  assert.match(decodeURIComponent(result.whatsappUrl), /chiya\.example\.app/);
});

test('ShareCardModal avoids inline default object props and unguarded tea property reads', () => {
  const testDir = path.dirname(fileURLToPath(import.meta.url));
  const modalSrc = fs.readFileSync(
    path.resolve(testDir, '..', '..', 'client', 'src', 'components', 'ShareCardModal.jsx'),
    'utf8'
  );
  assert.equal(/passport\s*=\s*\{\}/.test(modalSrc), false);
  assert.equal(/teas\s*=\s*\[\]/.test(modalSrc), false);
  assert.equal(/[^a-zA-Z0-9_?]tea\.estate/.test(modalSrc), false);
  assert.match(modalSrc, /EMPTY_PASSPORT/);
  assert.match(modalSrc, /renderDependencyKey/);
});
