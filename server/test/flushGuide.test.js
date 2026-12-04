import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cleanDomainLabel,
  DARJEELING_ESTATE_ELEVATIONS,
  extractHeritageFacts,
  getEffectiveBrewSpecs,
  getStandardFlushProfile,
  resolveEstateElevation,
  resolveEstateStory,
} from '../../client/src/utils/flushGuide.js';
import { buildEstateGroups } from '../../client/src/utils/discover.js';
import {
  buildCompareInsights,
  formatLotOptionLabel,
  getCuratedMatchups,
} from '../../client/src/utils/compare.js';
import { chatAboutTea } from '../lib/gemini.js';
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

test('extractHeritageFacts, cleanDomainLabel, and Discover displayElevation work across catalog', () => {
  const facts = extractHeritageFacts(
    'Originally established as Bara Ringtong in 1864 in the Kurseong Valley.',
    "Margaret's Hope"
  );
  assert.deepEqual(
    facts.map((f) => f.label),
    ['Est. 1864', 'Kurseong Valley']
  );

  assert.equal(cleanDomainLabel('https://in.teabox.com/products/castleton-spring'), 'in.teabox.com');
  assert.equal(cleanDomainLabel('https://www.goldentipstea.in/products/x'), 'goldentipstea.in');

  const diskTeas = loadTeas();
  const groups = buildEstateGroups(diskTeas);
  for (const g of groups) {
    assert.ok(g.displayElevation, `Expected displayElevation for ${g.estate}`);
  }
  const makaibari = groups.find((g) => g.estate === 'Makaibari');
  assert.equal(makaibari.elevationIsRef, true);
  assert.equal(makaibari.displayElevation, DARJEELING_ESTATE_ELEVATIONS.Makaibari);
});

test('chatAboutTea produces structured infographic headline and visual steps in DEMO_MODE', async () => {
  const diskTeas = loadTeas();
  const badamtamFirst = diskTeas.find(
    (t) => t.estate === 'Badamtam' && t.flush === 'first' && t.tea_type === 'Black Tea'
  );
  const brewReply = await chatAboutTea({
    tea: badamtamFirst,
    question: 'How should I brew this?',
    catalog: diskTeas,
    demoMode: true,
  });
  assert.equal(brewReply.intent, 'brew');
  assert.ok(brewReply.headline);
  assert.equal(Array.isArray(brewReply.steps), true);
  assert.equal(brewReply.steps.length, 3);
  assert.equal(brewReply.visualCard.type, 'brew');
  assert.equal(brewReply.visualCard.steps.length, 3);

  const pairReply = await chatAboutTea({
    tea: badamtamFirst,
    question: 'What food pairs well?',
    catalog: diskTeas,
    demoMode: true,
  });
  assert.equal(pairReply.intent, 'pairing');
  assert.equal(pairReply.steps.length, 3);
  assert.equal(pairReply.visualCard.steps.length, 3);
});

test('compare helpers generate non-flush-only matchups and compute visual insights', () => {
  const diskTeas = loadTeas();
  const matchups = getCuratedMatchups(diskTeas);
  assert.ok(matchups.length >= 3);
  assert.ok(matchups.some((m) => m.id === 'altitude-contrast'));
  assert.ok(matchups.some((m) => m.id === 'tea-styles'));

  const altMatchup = matchups.find((m) => m.id === 'altitude-contrast');
  const teaA = diskTeas[altMatchup.indexA];
  const teaB = diskTeas[altMatchup.indexB];
  assert.match(formatLotOptionLabel(teaB), /Glenburn/);

  const insights = buildCompareInsights(teaA, teaB, diskTeas);
  assert.equal(insights.higherTea, 'A'); // Happy Valley (2103m) > Glenburn (~245-975m)
  assert.ok(insights.brewA.temp);
  assert.ok(insights.brewB.temp);
  assert.ok(insights.swatchA);
  assert.ok(insights.swatchB);
});

test('chatAboutTea supports tea=null homepage & unified recommendation mode cleanly', async () => {
  const diskTeas = loadTeas();
  const globalRec = await chatAboutTea({
    tea: null,
    question: 'Recommend a mild floral morning tea without milk',
    catalog: diskTeas,
    demoMode: true,
    log: () => {},
  });
  assert.equal(globalRec.intent, 'recommend');
  assert.equal(globalRec.suggestedTeas.length, 3);
  assert.equal(globalRec.visualCard.type, 'recommend');
  assert.match(globalRec.reply, /Recommended from our verified Darjeeling atlas/i);

  const globalBrew = await chatAboutTea({
    tea: null,
    question: 'How should I brew first vs second flush Darjeeling?',
    catalog: diskTeas,
    demoMode: true,
    log: () => {},
  });
  assert.equal(globalBrew.intent, 'brew');
  assert.equal(globalBrew.steps.length, 3);
  assert.equal(globalBrew.visualCard.type, 'brew');
});
