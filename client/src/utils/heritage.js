import { FLUSH_EXPLAINER } from '../config/content.js';
import { formatHarvestMonths, seasonsData } from '../lib/season.js';
import { buildSpeechScript } from '../lib/speech.js';
import { isUnverified } from './format.js';

const PLACEHOLDER_STORY_PATTERN = /\b(SAMPLE|UNVERIFIED|PLACEHOLDER|TBD|TODO|LOREM IPSUM)\b/i;

/**
 * Returns true only when an estate story contains substantive non-placeholder prose.
 */
export function isValidEstateStory(story) {
  if (isUnverified(story)) return false;
  const text = String(story || '').trim();
  if (text.length < 20) return false;
  if (/^not available$/i.test(text)) return false;
  if (PLACEHOLDER_STORY_PATTERN.test(text)) return false;
  return true;
}

/**
 * Filter estate groups down to entries with grounded, non-placeholder estate stories.
 */
export function filterValidStoryEstates(estateGroups = []) {
  if (!Array.isArray(estateGroups)) return [];
  return estateGroups
    .filter((group) => group && isValidEstateStory(group.story))
    .map((group) => ({
      estate: group.estate,
      story: String(group.story).trim(),
      elevation: !isUnverified(group.elevation) ? String(group.elevation).trim() : null,
      flushes: Array.isArray(group.flushes) ? group.flushes : [],
      imageUrl: !isUnverified(group.imageUrl) ? group.imageUrl : null,
      rows: Array.isArray(group.rows) ? group.rows : [],
      primaryRow: group.rows?.[0] || { estate: group.estate, estate_story: group.story },
    }));
}

/**
 * Combine editorial seasonal descriptions with typical month windows from data/seasons.json.
 */
export function buildFlushExplainerRows(seasonsConfig = seasonsData) {
  return FLUSH_EXPLAINER.seasons.map((season) => {
    const win = seasonsConfig?.[season.id];
    const months =
      win && typeof win.startMonth === 'number' && typeof win.endMonth === 'number'
        ? formatHarvestMonths(win.startMonth, win.endMonth)
        : '';
    return {
      ...season,
      monthsLabel: months ? `Typically ${months}` : 'Typical window',
      typicalTag: 'Typical harvest',
    };
  });
}

/**
 * Build audio script for an estate story card by reusing buildSpeechScript plus story prose.
 */
export function buildStorySpeechText(item, lang = 'English', translated = null) {
  const baseIntro = buildSpeechScript(item?.primaryRow, lang, translated);
  const story = String(translated?.estate_story || item?.story || '').trim();
  if (story && story !== baseIntro) {
    return baseIntro ? `${baseIntro} ${story}` : story;
  }
  return baseIntro;
}
