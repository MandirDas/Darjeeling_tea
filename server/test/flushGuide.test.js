import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DARJEELING_ESTATE_ELEVATIONS,
  getEffectiveBrewSpecs,
  getStandardFlushProfile,
  resolveEstateElevation,
  resolveEstateStory,
} from '../../client/src/utils/flushGuide.js';
import { loadTeas } from '../lib/teas.js';

test('getStandardFlushProfile tailors reference defaults to flush and tea_type', () => {
  const firstBlack = getStandardFlushProfile({ flush: 'first', tea_type: 'Black Tea' });
  assert.equal(firstBlack.temp, '85-90');
  assert.equal(firstBlack.time, '2.5-3');
  assert.equal(firstBlack.guideLabel, 'First Flush Guide');

  const secondBlack = getStandardFlushProfile({ flush: 'second', tea_type: 'Black Tea' });
  assert.equal(secondBlack.temp, '90-95');
  assert.equal(secondBlack.guideLabel, 'Second Flush Guide');

  const badamtamWhite = getStandardFlushProfile({ flush: 'first', tea_type: 'White Tea' });
  assert.equal(badamtamWhite.temp, '80-85');
  assert.equal(badamtamWhite.guideLabel, 'White Tea Guide');

  const moonshineOolong = getStandardFlushProfile({ flush: 'first', tea_type: 'Oolong Tea' });
  assert.equal(moonshineOolong.guideLabel, 'Darjeeling Oolong Guide');
});

test('getEffectiveBrewSpecs merges packet-verified specs with Flush Guide fallbacks honestly', () => {
  const unlisted = getEffectiveBrewSpecs({
    estate: 'Badamtam',
    flush: 'first',
    tea_type: 'Black Tea',
    brew_temp_c: 'UNVERIFIED',
    brew_time_min: 'UNVERIFIED',
    grams_per_cup: 'UNVERIFIED',
  });
  assert.equal(unlisted.temp, '85-90');
  assert.equal(unlisted.time, '2.5-3');
  assert.equal(unlisted.grams, '2');
  assert.equal(unlisted.tempIsRef, true);
  assert.equal(unlisted.timeIsRef, true);
  assert.equal(unlisted.gramsIsRef, true);
  assert.equal(unlisted.hasAnyVerified, false);
  assert.equal(unlisted.allVerified, false);

  const partial = getEffectiveBrewSpecs({
    estate: 'Castleton',
    flush: 'first',
    tea_type: 'Moonlight Tea',
    brew_temp_c: 'UNVERIFIED',
    brew_time_min: '3-5',
    grams_per_cup: 1.2,
  });
  assert.equal(partial.temp, '80-85');
  assert.equal(partial.tempIsRef, true);
  assert.equal(partial.time, '3-5');
  assert.equal(partial.timeIsRef, false);
  assert.equal(partial.grams, '1.2');
  assert.equal(partial.gramsIsRef, false);
  assert.equal(partial.hasAnyVerified, true);
  assert.equal(partial.allVerified, false);
});

test('resolveEstateElevation and resolveEstateStory use catalog siblings and garden ranges cleanly', () => {
  const diskTeas = loadTeas();
  const badamtamFirst = diskTeas.find(
    (t) => t.estate === 'Badamtam' && t.flush === 'first' && t.tea_type === 'Black Tea'
  );
  const resolved = resolveEstateElevation(badamtamFirst, diskTeas);
  assert.equal(resolved.elevation, '1829');
  assert.equal(resolved.isRef, true);
  assert.equal(resolved.label, 'Estate record');

  // Standalone lookup without catalog falls back cleanly to documented garden range
  const standalone = resolveEstateElevation(badamtamFirst, []);
  assert.equal(standalone.elevation, DARJEELING_ESTATE_ELEVATIONS.Badamtam);
  assert.equal(standalone.isRef, true);
  assert.equal(standalone.label, 'Garden range');

  // Row with UNVERIFIED estate_story pulls verified story from sibling row
  const jungpanaFirst = diskTeas.find((t) => t.estate === 'Jungpana' && t.flush === 'first');
  const storyFallback = resolveEstateStory(jungpanaFirst, diskTeas);
  assert.equal(storyFallback.isRef, true);
  assert.match(storyFallback.story, /Jungpana/i);
});
