import assert from 'node:assert/strict';
import test from 'node:test';
import {
  APP_NAME,
  buildShareCaption,
  buildShareFileName,
  buildWhatsAppShareUrl,
  executeShareFlow,
  resolveAppUrl,
} from '../../client/src/lib/shareCard.js';

const TEA_SAMPLE = {
  estate: "Margaret's Hope",
  flush: 'first',
  flavor_notes: ['wood apple', 'ripe mango', 'lemon', 'vegetal'],
  brew_temp_c: '85-90',
  brew_time_min: 5,
  grams_per_cup: 2,
  strength_1to5: 2,
};

test('buildShareCaption formats grounded estate, flush, up to 3 flavor notes, verified line, and VITE_APP_URL', () => {
  const customUrl = resolveAppUrl({ VITE_APP_URL: 'https://ghum-tea.example.com' }, null);
  assert.equal(customUrl, 'https://ghum-tea.example.com');

  const caption = buildShareCaption(TEA_SAMPLE, customUrl);
  assert.match(caption, /Margaret's Hope · First Flush \(Spring\)/);
  assert.match(caption, /Flavour notes: wood apple, ripe mango, lemon/);
  assert.doesNotMatch(caption, /vegetal/);
  assert.match(caption, /Verified Darjeeling tea data/);
  assert.match(caption, new RegExp(APP_NAME));
  assert.match(caption, /https:\/\/ghum-tea\.example\.com/);

  // Unverified flavor notes omitted cleanly
  const captionMinimal = buildShareCaption(
    { estate: 'Makaibari', flush: 'first', flavor_notes: ['UNVERIFIED'] },
    'https://tea.local'
  );
  assert.doesNotMatch(captionMinimal, /Flavour notes/);
  assert.doesNotMatch(captionMinimal, /UNVERIFIED/);
});

test('buildShareFileName and buildWhatsAppShareUrl generate safe share artifacts', () => {
  assert.equal(buildShareFileName(TEA_SAMPLE), 'margaret-s-hope-first-tea-card.png');
  const caption = buildShareCaption(TEA_SAMPLE, 'https://tea.local');
  const waUrl = buildWhatsAppShareUrl(caption);
  assert.ok(waUrl.startsWith('https://wa.me/?text='));
  assert.equal(decodeURIComponent(waUrl.replace('https://wa.me/?text=', '')), caption);
});

test('executeShareFlow uses navigator.share when canShare({files}) is true', async () => {
  const calls = [];
  const fakeBlob = new Blob(['png-bytes'], { type: 'image/png' });
  const mockNav = {
    canShare: (payload) => Array.isArray(payload?.files) && payload.files.length === 1,
    share: async (payload) => {
      calls.push(payload);
    },
  };
  let downloaded = false;

  const outcome = await executeShareFlow({
    blob: fakeBlob,
    fileName: 'castleton-second-tea-card.png',
    title: 'Castleton',
    caption: 'Castleton · Second Flush',
    nav: mockNav,
    createFile: (b, name) => ({ blob: b, name, type: 'image/png' }),
    downloadFn: () => {
      downloaded = true;
    },
  });

  assert.equal(outcome.method, 'native');
  assert.equal(downloaded, false);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].files[0].name, 'castleton-second-tea-card.png');
  assert.equal(calls[0].text, 'Castleton · Second Flush');
});

test('executeShareFlow falls back to PNG download and WhatsApp link when canShare({files}) is false or absent', async () => {
  const downloads = [];
  const fakeBlob = new Blob(['png-bytes'], { type: 'image/png' });

  // Case 1: navigator missing / lacks canShare
  const noShareOutcome = await executeShareFlow({
    blob: fakeBlob,
    fileName: 'makaibari-first-tea-card.png',
    caption: 'Makaibari caption',
    nav: {},
    createFile: (b, name) => ({ blob: b, name, type: 'image/png' }),
    downloadFn: (b, name) => downloads.push({ b, name }),
  });

  assert.equal(noShareOutcome.method, 'fallback');
  assert.equal(noShareOutcome.whatsappUrl, 'https://wa.me/?text=Makaibari%20caption');
  assert.equal(downloads.length, 1);
  assert.equal(downloads[0].name, 'makaibari-first-tea-card.png');

  // Case 2: canShare({files}) explicitly returns false
  const refusedCanShareOutcome = await executeShareFlow({
    blob: fakeBlob,
    fileName: 'thurbo-first-tea-card.png',
    caption: 'Thurbo caption',
    nav: {
      canShare: () => false,
      share: async () => {
        throw new Error('Should not be called');
      },
    },
    createFile: (b, name) => ({ blob: b, name, type: 'image/png' }),
    downloadFn: (b, name) => downloads.push({ b, name }),
  });

  assert.equal(refusedCanShareOutcome.method, 'fallback');
  assert.equal(downloads.length, 2);
  assert.equal(downloads[1].name, 'thurbo-first-tea-card.png');

  // Case 3: user cancels native share sheet (AbortError) -> do NOT force download
  const abortedOutcome = await executeShareFlow({
    blob: fakeBlob,
    fileName: 'abort.png',
    caption: 'Abort caption',
    nav: {
      canShare: () => true,
      share: async () => {
        const err = new Error('Cancelled');
        err.name = 'AbortError';
        throw err;
      },
    },
    createFile: (b, name) => ({ blob: b, name, type: 'image/png' }),
    downloadFn: () => {
      throw new Error('Download should not trigger when user cancels share sheet');
    },
  });

  assert.equal(abortedOutcome.method, 'cancelled');
});
