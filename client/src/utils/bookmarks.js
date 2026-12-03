import { getTeaKey } from './format.js';

const STORAGE_KEY = 'darjeeling_tea_ai_saved_v1';

export function loadBookmarks(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  try {
    if (!storage) return [];
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function persistBookmarks(
  keys,
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  try {
    if (!storage) return false;
    storage.setItem(STORAGE_KEY, JSON.stringify(keys));
    return true;
  } catch {
    return false;
  }
}

export function toggleBookmarkKey(keys, teaOrKey) {
  const key = typeof teaOrKey === 'string' ? teaOrKey : getTeaKey(teaOrKey);
  if (!key) return keys;
  return keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key];
}
