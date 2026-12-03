const TASTE_KEY = 'darjeeling_tea_ai_taste_v1';
const CHAT_PREFIX = 'darjeeling_tea_ai_chat_v1::';

export function loadTasteProfile(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  try {
    if (!storage) return null;
    const raw = storage.getItem(TASTE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveTasteProfile(
  profile,
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  try {
    if (!storage || !profile || typeof profile !== 'object') return false;
    storage.setItem(TASTE_KEY, JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
}

export function loadTeaChat(
  teaKey,
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  try {
    if (!storage || !teaKey) return [];
    const raw = storage.getItem(`${CHAT_PREFIX}${teaKey}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(-4) : [];
  } catch {
    return [];
  }
}

export function saveTeaChat(
  teaKey,
  messages,
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  try {
    if (!storage || !teaKey) return false;
    const capped = Array.isArray(messages) ? messages.slice(-4) : [];
    storage.setItem(`${CHAT_PREFIX}${teaKey}`, JSON.stringify(capped));
    return true;
  } catch {
    return false;
  }
}

export function clearTeaChat(
  teaKey,
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  try {
    if (!storage || !teaKey) return false;
    storage.removeItem(`${CHAT_PREFIX}${teaKey}`);
    return true;
  } catch {
    return false;
  }
}
