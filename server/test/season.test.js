import assert from 'node:assert/strict';
import test from 'node:test';
import seasonsData from '../../data/seasons.json' with { type: 'json' };
import {
  getEstateSeasonSummary,
  getSeasonStatus,
  OFF_SEASON_HELPER_TEXT,
  resolveSeasonDate,
} from '../../client/src/lib/season.js';

test('data/seasons.json stores typical harvest windows marked unverified with verification note', () => {
  assert.equal(seasonsData.verified, false);
  assert.match(seasonsData.note, /Tea Board|estate/i);
  assert.equal(seasonsData.first.startMonth, 3);
  assert.equal(seasonsData.first.endMonth, 4);
  assert.equal(seasonsData.second.startMonth, 5);
  assert.equal(seasonsData.second.endMonth, 6);
  assert.equal(seasonsData.monsoon.startMonth, 7);
  assert.equal(seasonsData.monsoon.endMonth, 9);
  assert.equal(seasonsData.autumn.startMonth, 10);
  assert.equal(seasonsData.autumn.endMonth, 11);
});

test('getSeasonStatus returns in_season, recently_ended, and off_season accurately', () => {
  // First Flush (March - April)
  const march = getSeasonStatus('first', '2026-03-15');
  assert.equal(march.status, 'in_season');
  assert.equal(march.label, 'In season now');
  assert.equal(march.nextHarvestMonth, 3);

  const april = getSeasonStatus('First Flush', '2026-04-30');
  assert.equal(april.status, 'in_season');

  // May is within 1 month after April
  const may = getSeasonStatus('first', '2026-05-10');
  assert.equal(may.status, 'recently_ended');
  assert.equal(may.label, 'Recently harvested');

  // July is off-season for First Flush
  const july = getSeasonStatus('first', '2026-07-05');
  assert.equal(july.status, 'off_season');
  assert.equal(july.label, 'Typically harvested March–April');
  assert.equal(july.helperText, OFF_SEASON_HELPER_TEXT);
  assert.equal(july.nextHarvestMonth, 3);
});

test('getSeasonStatus handles year-wrap transitions cleanly', () => {
  // Autumn Flush ends in November -> December is recently_ended, January is off_season
  const dec = getSeasonStatus('autumn', '2026-12-03');
  assert.equal(dec.status, 'recently_ended');
  assert.equal(dec.label, 'Recently harvested');

  const jan = getSeasonStatus('autumn', '2027-01-12');
  assert.equal(jan.status, 'off_season');
  assert.equal(jan.label, 'Typically harvested October–November');
  assert.equal(jan.nextHarvestMonth, 10);

  // Explicit cross-year window: Nov (11) through Jan (1)
  const wrapSeasons = {
    verified: false,
    first: { startMonth: 11, endMonth: 1 },
  };
  assert.equal(getSeasonStatus('first', '2026-12-20', wrapSeasons).status, 'in_season');
  assert.equal(getSeasonStatus('first', '2027-01-08', wrapSeasons).status, 'in_season');
  assert.equal(getSeasonStatus('first', '2027-02-05', wrapSeasons).status, 'recently_ended');
  assert.equal(getSeasonStatus('first', '2027-03-01', wrapSeasons).status, 'off_season');

  // Window ending in December -> January must wrap to recently_ended
  const decEndSeasons = {
    verified: false,
    autumn: { startMonth: 10, endMonth: 12 },
  };
  assert.equal(getSeasonStatus('autumn', '2027-01-10', decEndSeasons).status, 'recently_ended');
});

test('resolveSeasonDate parses ?date=YYYY-MM-DD dev override and ignores invalid values', () => {
  const fallback = new Date(2026, 11, 3); // Dec 3, 2026
  const override = resolveSeasonDate('?date=2026-03-20', fallback);
  assert.equal(override.isOverride, true);
  assert.equal(override.rawDate, '2026-03-20');
  assert.equal(getSeasonStatus('first', override.date).status, 'in_season');

  const invalid = resolveSeasonDate('?date=2026-02-30', fallback);
  assert.equal(invalid.isOverride, false);
  assert.equal(invalid.date, fallback);

  const empty = resolveSeasonDate('', fallback);
  assert.equal(empty.isOverride, false);
  assert.equal(empty.date, fallback);
});

test('getEstateSeasonSummary prioritizes active in-season flush when an estate has multiple flushes', () => {
  const juneSummary = getEstateSeasonSummary(['first', 'second', 'autumn'], '2026-06-10');
  assert.equal(juneSummary.status, 'in_season');
  assert.equal(juneSummary.flush, 'second');
});
