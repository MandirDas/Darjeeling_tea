import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSpeechScript,
  findMatchingVoice,
  resolveSpeechLang,
} from '../../client/src/lib/speech.js';

const SAMPLE_FULL_ROW = {
  estate: 'Castleton',
  flush: 'second',
  flavor_notes: ['muscatel', 'sweet', 'wine-like', 'fruity'],
  brew_temp_c: '85-90',
  brew_time_min: '3-5',
  best_time_of_day: 'morning, evening',
};

const SAMPLE_PARTIAL_UNVERIFIED = {
  estate: 'Makaibari',
  flush: 'first',
  flavor_notes: ['peach', 'floral', 'UNVERIFIED'],
  brew_temp_c: 'UNVERIFIED',
  brew_time_min: null,
  best_time_of_day: 'UNVERIFIED',
};

test('buildSpeechScript skips missing and UNVERIFIED fields cleanly', () => {
  const script = buildSpeechScript(SAMPLE_PARTIAL_UNVERIFIED, 'English');
  assert.match(script, /Makaibari/);
  assert.match(script, /First Flush \(Spring\)/);
  assert.match(script, /peach and floral/);
  assert.doesNotMatch(script, /UNVERIFIED/i);
  assert.doesNotMatch(script, /Not available/i);
  assert.doesNotMatch(script, /degrees Celsius/i);
  assert.doesNotMatch(script, /minutes/i);
  assert.doesNotMatch(script, /Best enjoyed/i);

  // Completely empty optional fields row
  const bareScript = buildSpeechScript({ estate: 'Goomtee', flush: 'autumn' }, 'English');
  assert.equal(bareScript, 'Goomtee, Autumn Flush Darjeeling tea.');
  assert.equal(buildSpeechScript(null, 'English'), '');
});

test('buildSpeechScript formats each language (English, Hindi, Bengali, Nepali)', () => {
  const en = buildSpeechScript(SAMPLE_FULL_ROW, 'English');
  assert.match(en, /Castleton, Second Flush \(Summer\) Darjeeling tea\./);
  assert.match(en, /muscatel, sweet and wine-like/);
  assert.match(en, /Brew at 85 to 90 degrees Celsius for 3 to 5 minutes\./);
  assert.match(en, /Best enjoyed during morning, evening\./);

  const hi = buildSpeechScript(SAMPLE_FULL_ROW, 'Hindi');
  assert.match(hi, /यह Castleton/);
  assert.match(hi, /85 से 90 डिग्री सेल्सियस/);
  assert.match(hi, /3 से 5 मिनट/);

  const bn = buildSpeechScript(SAMPLE_FULL_ROW, 'Bengali');
  assert.match(bn, /এটি Castleton এস্টেটের/);
  assert.match(bn, /85 থেকে 90 ডিগ্রি সেলসিয়াস/);

  const ne = buildSpeechScript(SAMPLE_FULL_ROW, 'Nepali');
  assert.match(ne, /यो Castleton बगानको/);
  assert.match(ne, /85 देखि 90 डिग्री सेल्सियसमा/);
});

test('buildSpeechScript prefers translated fields when present and skips localized unavailable values', () => {
  const hiTranslated = {
    flush_label: 'द्वितीय फ्लश (गर्मी)',
    flavor_notes: ['मस्काटेल', 'मीठा'],
    best_time_of_day: 'सुबह और शाम',
    not_available_label: 'उपलब्ध नहीं',
  };
  const hiScript = buildSpeechScript(
    {
      estate: 'Castleton',
      flush: 'second',
      flavor_notes: ['muscatel', 'sweet'],
      brew_temp_c: 90,
      brew_time_min: 4,
      best_time_of_day: 'morning',
    },
    'Hindi',
    hiTranslated
  );
  assert.match(hiScript, /द्वितीय फ्लश \(गर्मी\)/);
  assert.match(hiScript, /मस्काटेल, मीठा/);
  assert.match(hiScript, /सुबह और शाम/);

  // Translated unavailable marker must be skipped cleanly
  const bnSkipped = buildSpeechScript(SAMPLE_PARTIAL_UNVERIFIED, 'Bengali', {
    flush_label: 'ফার্স্ট ফ্লাশ',
    flavor_notes: ['উপলব্ধ নয়'],
    best_time_of_day: 'উপলব্ধ নয়',
    not_available_label: 'উপলব্ধ নয়',
  });
  assert.match(bnSkipped, /ফার্স্ট ফ্লাশ/);
  assert.doesNotMatch(bnSkipped, /উপলব্ধ নয়/);
});

test('resolveSpeechLang and findMatchingVoice match BCP-47 speech codes and handle missing voices', () => {
  assert.equal(resolveSpeechLang('English').code, 'en-IN');
  assert.equal(resolveSpeechLang('Hindi').code, 'hi-IN');
  assert.equal(resolveSpeechLang('Bengali').code, 'bn-IN');
  assert.equal(resolveSpeechLang('Nepali').code, 'ne-NP');

  const voices = [
    { name: 'Samantha', lang: 'en-US' },
    { name: 'Rishi', lang: 'en_IN' },
    { name: 'Lekha', lang: 'hi-IN' },
  ];

  // Exact match preferred over base fallback
  assert.equal(findMatchingVoice(voices, 'English').name, 'Rishi');
  assert.equal(findMatchingVoice(voices, 'Hindi').name, 'Lekha');
  assert.equal(findMatchingVoice(voices, 'Bengali'), null);
  assert.equal(findMatchingVoice(voices, 'Nepali'), null);
});
