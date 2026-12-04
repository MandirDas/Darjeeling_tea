import { formatFlush, formatList, isUnverified } from '../utils/format.js';

export const SPEECH_LANGUAGES = ['English', 'Hindi', 'Bengali', 'Nepali'];

export const SPEECH_LANG_MAP = {
  English: { key: 'English', code: 'en-IN', base: 'en' },
  Hindi: { key: 'Hindi', code: 'hi-IN', base: 'hi' },
  Bengali: { key: 'Bengali', code: 'bn-IN', base: 'bn' },
  Nepali: { key: 'Nepali', code: 'ne-NP', base: 'ne' },
};

export function resolveSpeechLang(lang = 'English') {
  const raw = String(lang || 'English').trim().toLowerCase();
  if (raw === 'hindi' || raw === 'hi' || raw.startsWith('hi-') || raw.startsWith('hi_')) {
    return SPEECH_LANG_MAP.Hindi;
  }
  if (raw === 'bengali' || raw === 'bn' || raw.startsWith('bn-') || raw.startsWith('bn_')) {
    return SPEECH_LANG_MAP.Bengali;
  }
  if (raw === 'nepali' || raw === 'ne' || raw.startsWith('ne-') || raw.startsWith('ne_')) {
    return SPEECH_LANG_MAP.Nepali;
  }
  return SPEECH_LANG_MAP.English;
}

function cleanSpeechValue(val, extraInvalidLabel = '') {
  if (isUnverified(val)) return '';
  const text = String(val).trim();
  if (!text) return '';
  const lower = text.toLowerCase();
  if (lower === 'not available') return '';
  if (extraInvalidLabel && lower === String(extraInvalidLabel).trim().toLowerCase()) {
    return '';
  }
  return text;
}

function cleanSpeechList(list, extraInvalidLabel = '') {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => cleanSpeechValue(item, extraInvalidLabel))
    .filter(Boolean);
}

function formatRangeForSpeech(value, connector = 'to') {
  const clean = cleanSpeechValue(value);
  if (!clean) return '';
  return clean.replace(/\s*[-–]\s*/g, ` ${connector} `);
}

export function buildSpeechScript(row, lang = 'English', translated = null) {
  if (!row || typeof row !== 'object') return '';

  const { key: langKey } = resolveSpeechLang(lang);
  const naLabel = translated?.not_available_label || row.not_available_label || '';

  const estate = cleanSpeechValue(row.estate, naLabel);

  // Use translated flush_label when available, otherwise raw flush formatted cleanly
  const translatedFlush = cleanSpeechValue(translated?.flush_label || row.flush_label, naLabel);
  const rawFlush = cleanSpeechValue(row.flush, naLabel);
  const flush = translatedFlush || (rawFlush ? formatFlush(rawFlush) : '');

  // Use translated flavour notes when available, otherwise raw row flavour notes
  const translatedFlavors = cleanSpeechList(translated?.flavor_notes, naLabel);
  const rawFlavors = cleanSpeechList(formatList(row.flavor_notes), naLabel);
  const flavors = (translatedFlavors.length > 0 ? translatedFlavors : rawFlavors).slice(0, 3);

  const rawTemp = cleanSpeechValue(row.brew_temp_c, naLabel);
  const rawTime = cleanSpeechValue(row.brew_time_min, naLabel);

  const translatedBestTime = cleanSpeechValue(
    translated?.best_time_of_day || (!translated ? row.best_time_of_day : ''),
    naLabel
  );
  const bestTime = translatedBestTime || (!translated ? cleanSpeechValue(row.best_time_of_day, naLabel) : '');

  const parts = [];

  if (langKey === 'Hindi') {
    const tempText = formatRangeForSpeech(rawTemp, 'से');
    const timeText = formatRangeForSpeech(rawTime, 'से');
    if (estate && flush) {
      parts.push(`यह ${estate}, ${flush} दार्जिलिंग चाय है।`);
    } else if (estate) {
      parts.push(`यह ${estate} दार्जिलिंग चाय है।`);
    } else if (flush) {
      parts.push(`यह ${flush} दार्जिलिंग चाय है।`);
    }
    if (flavors.length > 0) {
      parts.push(`इसके स्वाद में ${flavors.join(', ')} के नोट्स हैं।`);
    }
    if (tempText && timeText) {
      parts.push(`इसे ${tempText} डिग्री सेल्सियस पर ${timeText} मिनट तक पकाएं।`);
    } else if (tempText) {
      parts.push(`इसे ${tempText} डिग्री सेल्सियस पानी में पकाएं।`);
    } else if (timeText) {
      parts.push(`इसे ${timeText} मिनट तक पकाएं।`);
    }
    if (bestTime) {
      parts.push(`इसे पीने का सबसे अच्छा समय ${bestTime} है।`);
    }
    return parts.join(' ').trim();
  }

  if (langKey === 'Bengali') {
    const tempText = formatRangeForSpeech(rawTemp, 'থেকে');
    const timeText = formatRangeForSpeech(rawTime, 'থেকে');
    if (estate && flush) {
      parts.push(`এটি ${estate} এস্টেটের ${flush} দার্জিলিং চা।`);
    } else if (estate) {
      parts.push(`এটি ${estate} এস্টেটের দার্জিলিং চা।`);
    } else if (flush) {
      parts.push(`এটি ${flush} দার্জিলিং চা।`);
    }
    if (flavors.length > 0) {
      parts.push(`এর স্বাদে ${flavors.join(', ')} নোট রয়েছে।`);
    }
    if (tempText && timeText) {
      parts.push(`${tempText} ডিগ্রি সেলসিয়াস জলে ${timeText} মিনিট ভিজিয়ে রাখুন।`);
    } else if (tempText) {
      parts.push(`${tempText} ডিগ্রি সেলসিয়াস জলে ভিজিয়ে রাখুন।`);
    } else if (timeText) {
      parts.push(`${timeText} মিনিট ভিজিয়ে রাখুন।`);
    }
    if (bestTime) {
      parts.push(`পান করার সেরা সময় ${bestTime}।`);
    }
    return parts.join(' ').trim();
  }

  if (langKey === 'Nepali') {
    const tempText = formatRangeForSpeech(rawTemp, 'देखि');
    const timeText = formatRangeForSpeech(rawTime, 'देखि');
    if (estate && flush) {
      parts.push(`यो ${estate} बगानको ${flush} दार्जिलिङ चिया हो।`);
    } else if (estate) {
      parts.push(`यो ${estate} बगानको दार्जिलिङ चिया हो।`);
    } else if (flush) {
      parts.push(`यो ${flush} दार्जिलिङ चिया हो।`);
    }
    if (flavors.length > 0) {
      parts.push(`यसको स्वादमा ${flavors.join(', ')} पाइन्छ।`);
    }
    if (tempText && timeText) {
      parts.push(`${tempText} डिग्री सेल्सियसमा ${timeText} मिनेट भिजाउनुहोस्।`);
    } else if (tempText) {
      parts.push(`${tempText} डिग्री सेल्सियस पानीमा भिजाउनुहोस्।`);
    } else if (timeText) {
      parts.push(`${timeText} मिनेट भिजाउनुहोस्।`);
    }
    if (bestTime) {
      parts.push(`यो चिया ${bestTime} मा पिउन उपयुक्त हुन्छ।`);
    }
    return parts.join(' ').trim();
  }

  // English (en-IN)
  const tempText = formatRangeForSpeech(rawTemp, 'to');
  const timeText = formatRangeForSpeech(rawTime, 'to');
  if (estate && flush) {
    parts.push(`${estate}, ${flush} Darjeeling tea.`);
  } else if (estate) {
    parts.push(`${estate} Darjeeling tea.`);
  } else if (flush) {
    parts.push(`${flush} Darjeeling tea.`);
  }

  if (flavors.length > 0) {
    const last = flavors[flavors.length - 1];
    const flavorListText =
      flavors.length === 1
        ? last
        : `${flavors.slice(0, -1).join(', ')} and ${last}`;
    parts.push(`Flavour notes include ${flavorListText}.`);
  }

  if (tempText && timeText) {
    parts.push(`Brew at ${tempText} degrees Celsius for ${timeText} minutes.`);
  } else if (tempText) {
    parts.push(`Brew at ${tempText} degrees Celsius.`);
  } else if (timeText) {
    parts.push(`Steep for ${timeText} minutes.`);
  }

  if (bestTime) {
    parts.push(`Best enjoyed during ${bestTime}.`);
  }

  return parts.join(' ').trim();
}

export function findMatchingVoice(voices, lang = 'English') {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const { code, base } = resolveSpeechLang(lang);
  const targetExact = code.toLowerCase();

  const normalizeVoiceLang = (voiceLang) =>
    String(voiceLang || '')
      .trim()
      .toLowerCase()
      .replace(/_/g, '-');

  const exactMatch = voices.find((v) => normalizeVoiceLang(v?.lang) === targetExact);
  if (exactMatch) return exactMatch;

  return (
    voices.find((v) => {
      const vl = normalizeVoiceLang(v?.lang);
      return vl === base || vl.startsWith(`${base}-`);
    }) || null
  );
}

export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function stopSpeech() {
  try {
    if (typeof window !== 'undefined' && window.speechSynthesis && typeof window.speechSynthesis.cancel === 'function') {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignore speechSynthesis errors
  }
}

export function subscribeVoices(onVoices) {
  if (!isSpeechSupported() || typeof onVoices !== 'function') return () => {};
  const synth = window.speechSynthesis;
  const sync = () => {
    try {
      onVoices(synth.getVoices() || []);
    } catch {
      onVoices([]);
    }
  };
  sync();
  if (typeof synth.addEventListener === 'function') {
    synth.addEventListener('voiceschanged', sync);
    return () => synth.removeEventListener('voiceschanged', sync);
  }
  return () => {};
}

export function startSpeechUtterance({ text, language = 'English', voices = [], onEnd }) {
  if (!isSpeechSupported() || !text) return null;
  stopSpeech();
  const { code } = resolveSpeechLang(language);
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = code;
  const matched = findMatchingVoice(voices, language);
  if (matched) utterance.voice = matched;
  utterance.rate = 0.96;
  utterance.onend = () => onEnd && onEnd(utterance);
  utterance.onerror = () => onEnd && onEnd(utterance);
  window.speechSynthesis.speak(utterance);
  return utterance;
}
