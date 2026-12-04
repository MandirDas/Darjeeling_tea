import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  buildSpeechScript,
  findMatchingVoice,
  isSpeechSupported,
  resolveSpeechLang,
  stopSpeech,
} from '../lib/speech.js';
import { loadBookmarks } from '../utils/bookmarks.js';
import { cleanDomainLabel, getEffectiveBrewSpecs, resolveEstateElevation } from '../utils/flushGuide.js';
import {
  formatFlush,
  formatList,
  formatValue,
  getConfidenceMeta,
  getEstateMapUrl,
  getLiquorSwatchColor,
  getTeaKey,
  isUnverified,
} from '../utils/format.js';
import BrewTimer from './BrewTimer.jsx';
import SeasonBadge from './SeasonBadge.jsx';
import ShareCardModal from './ShareCardModal.jsx';
import TeaChatBox from './TeaChatBox.jsx';
import teaSprigImg from '../assets/share/tea-sprig.png';
import {
  BrewingInfographicGrid,
  DarjeelingRailwayBanner,
  EstateOriginInfographic,
  SealVector,
  TasteBalanceInfographic,
  TeaCupInfographic,
} from './TeaInfographics.jsx';

const LANGUAGES = ['English', 'Hindi', 'Bengali', 'Nepali'];
const FEEDBACK_STORAGE_KEY = 'darjeeling_tea_ai_feedback_v1';

function cueStatus(val) {
  if (val === true) return { label: 'seen', symbol: '✓', cls: 'cue-seen' };
  if (val === false) return { label: 'not seen', symbol: '–', cls: 'cue-not-seen' };
  return { label: 'unclear', symbol: '?', cls: 'cue-unclear' };
}

export function AuthenticityCues({ cues }) {
  if (!cues) return null;
  const logo = cueStatus(cues.darjeeling_logo_visible);
  const board = cueStatus(cues.tea_board_mark_visible);

  return (
    <section className="cues-box stamp-cues-card">
      <div className="cues-head-row">
        <div>
          <span className="cues-kicker">Packet Stamp Check</span>
          <h3 className="section-heading">Authenticity cues</h3>
        </div>
        <span className="cues-stamp-tag" aria-hidden="true">GI INSPECT</span>
      </div>

      <div className="cues-ledger">
        <div className="cue-ledger-row">
          <SealVector kind="gi" status={cues.darjeeling_logo_visible} />
          <span className="field-label">Darjeeling GI Logo</span>
          <span className={`cue-pill ${logo.cls}`}>
            <span aria-hidden="true">{logo.symbol}</span> {logo.label}
          </span>
        </div>

        <div className="cue-ledger-row">
          <SealVector kind="board" status={cues.tea_board_mark_visible} />
          <span className="field-label">Tea Board Mark</span>
          <span className={`cue-pill ${board.cls}`}>
            <span aria-hidden="true">{board.symbol}</span> {board.label}
          </span>
        </div>

        <div className="cue-ledger-row cue-ledger-cert">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="cue-cert-icon" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="M7 10h10M7 14h6" />
          </svg>
          <span className="field-label">Certification Number</span>
          <span className="cue-cert-val">
            {cues.certification_number_text || 'Not seen / unclear'}
          </span>
        </div>
      </div>

      {cues.notes && <p className="cue-notes">{cues.notes}</p>}
      <p className="cue-disclaimer">
        Based on what is visible in the photo. This is not proof of authenticity.
      </p>
    </section>
  );
}

function FeedbackSheet({ tea }) {
  const [choice, setChoice] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const key = getTeaKey(tea);

  useEffect(() => {
    setChoice('');
    setConsent(false);
    setSubmitted(false);
  }, [key]);

  function submitFeedback(selected) {
    setChoice(selected);
    setSubmitted(true);
    try {
      const existing = JSON.parse(localStorage.getItem(FEEDBACK_STORAGE_KEY) || '[]');
      const next = [
        ...(Array.isArray(existing) ? existing.slice(-19) : []),
        { tea: key, matchRight: selected === 'yes', photoConsent: consent, at: Date.now() },
      ];
      localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <section className="card feedback-card" aria-label="Scan feedback">
      <div className="feedback-head">
        <h3 className="section-heading">Was this right?</h3>
        {submitted && <span className="confidence-badge">✓ Saved locally</span>}
      </div>
      {submitted ? (
        <p className="card-subtitle">
          {choice === 'yes'
            ? 'Glad it matched! Thanks for confirming.'
            : 'Thanks for letting us know—use the manual picker above to choose the right tea.'}
          {consent ? ' Label photo consent noted locally.' : ''}
        </p>
      ) : (
        <div className="feedback-body">
          <div className="feedback-btns">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => submitFeedback('yes')}
            >
              ✓ Yes, right tea
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => submitFeedback('other')}
            >
              It&apos;s another tea
            </button>
          </div>
          <label className="consent-row">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>Consent to save packet photo locally to improve Darjeeling label recognition.</span>
          </label>
        </div>
      )}
    </section>
  );
}

export default function TeaResultCard({
  tea,
  teas = [],
  confidence = null,
  sourceLabel = null,
  demo = false,
  authenticityCues = null,
  isSaved = false,
  onToggleBookmark = null,
  showFeedback = false,
  onSelectTea = null,
}) {
  const [overrideTea, setOverrideTea] = useState(null);
  const activeTea = overrideTea || tea;

  const [language, setLanguage] = useState('English');
  const [translating, setTranslating] = useState(false);
  const [revealWave, setRevealWave] = useState(false);
  const [translateError, setTranslateError] = useState('');
  const [translated, setTranslated] = useState(null);
  const [imgHidden, setImgHidden] = useState(false);
  const [darkCard, setDarkCard] = useState(false);
  const [bookmarkTick, setBookmarkTick] = useState(0);
  const [voices, setVoices] = useState([]);
  const [speaking, setSpeaking] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const clientCacheRef = useRef(new Map());
  const revealTimerRef = useRef(null);
  const utteranceRef = useRef(null);
  const voiceTipId = useId();

  const propTeaKey = useMemo(() => getTeaKey(tea), [tea]);
  const rowKey = useMemo(() => getTeaKey(activeTea), [activeTea]);

  const effectiveIsSaved = useMemo(
    () => (overrideTea ? loadBookmarks().includes(rowKey) : isSaved),
    [overrideTea, rowKey, isSaved, bookmarkTick]
  );

  useEffect(() => {
    setOverrideTea(null);
  }, [propTeaKey]);

  const baseFields = useMemo(() => {
    if (!activeTea) return null;
    const flavors = formatList(activeTea.flavor_notes);
    const bestFor = formatList(activeTea.best_for);
    const milkGuidance = isUnverified(activeTea.milk_recommended)
      ? 'Not available'
      : String(activeTea.milk_recommended).toLowerCase() === 'yes'
        ? 'With milk'
        : 'No milk (best plain)';

    return {
      tea_type: formatValue(activeTea.tea_type),
      flush_label: formatFlush(activeTea.flush),
      flavor_notes: flavors.length > 0 ? flavors : ['Not available'],
      best_for: bestFor.length > 0 ? bestFor : ['Not available'],
      caffeine_level: formatValue(activeTea.caffeine_level),
      aroma: formatValue(activeTea.aroma),
      liquor_color: formatValue(activeTea.liquor_color),
      best_time_of_day: formatValue(activeTea.best_time_of_day),
      milk_guidance: milkGuidance,
      estate_story: formatValue(activeTea.estate_story),
      not_available_label: 'Not available',
    };
  }, [activeTea]);

  useEffect(() => {
    stopSpeech();
    utteranceRef.current = null;
    setSpeaking(false);
    setShareOpen(false);
    setLanguage('English');
    setTranslated(null);
    setTranslateError('');
    setTranslating(false);
    setRevealWave(false);
    setImgHidden(false);
    return () => {
      if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
      stopSpeech();
    };
  }, [rowKey]);

  useEffect(() => {
    if (!isSpeechSupported()) return undefined;
    const synth = window.speechSynthesis;
    const syncVoices = () => {
      try {
        setVoices(synth.getVoices() || []);
      } catch {
        setVoices([]);
      }
    };
    syncVoices();
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', syncVoices);
      return () => {
        synth.removeEventListener('voiceschanged', syncVoices);
      };
    }
    return undefined;
  }, []);

  useEffect(() => {
    stopSpeech();
    utteranceRef.current = null;
    setSpeaking(false);
  }, [language]);

  function triggerRevealWave() {
    if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
    setRevealWave(false);
    requestAnimationFrame(() => {
      setRevealWave(true);
      revealTimerRef.current = setTimeout(() => setRevealWave(false), 1100);
    });
  }

  async function handleLanguageChange(nextLang) {
    setLanguage(nextLang);
    setTranslateError('');
    if (nextLang === 'English' || !baseFields) {
      setTranslated(null);
      triggerRevealWave();
      return;
    }

    const cacheKey = `${rowKey}::${nextLang}`;
    if (clientCacheRef.current.has(cacheKey)) {
      setTranslated(clientCacheRef.current.get(cacheKey));
      triggerRevealWave();
      return;
    }

    setTranslating(true);
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rowKey, fields: baseFields, targetLanguage: nextLang }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Translation unavailable.');
      }
      clientCacheRef.current.set(cacheKey, data.translated);
      setTranslated(data.translated);
      triggerRevealWave();
    } catch (err) {
      setTranslateError(err.message || 'Could not translate right now.');
      setLanguage('English');
      setTranslated(null);
    } finally {
      setTranslating(false);
    }
  }

  const matchingVoice = useMemo(
    () => findMatchingVoice(voices, language),
    [voices, language]
  );
  const voiceAvailable = Boolean(isSpeechSupported() && matchingVoice);

  if (!activeTea || !baseFields) return null;

  const activeFields = language !== 'English' && translated ? translated : baseFields;
  const naLabel = activeFields.not_available_label || 'Not available';
  const grades = formatList(activeTea.grade_examples);
  const sources = formatList(activeTea.source_urls);
  const mapUrl = getEstateMapUrl(activeTea);
  const hasPhoto = !isUnverified(activeTea.image_url) && !imgHidden;
  const swatchColor = getLiquorSwatchColor(activeTea.liquor_color);
  const confMeta = !overrideTea && confidence !== null ? getConfidenceMeta(confidence) : null;
  const elevInfo = useMemo(() => resolveEstateElevation(activeTea, teas), [activeTea, teas]);
  const brewSpecs = useMemo(() => getEffectiveBrewSpecs(activeTea), [activeTea]);

  function handleSelectSuggestedTea(nextTea) {
    stopSpeech();
    setSpeaking(false);
    if (onSelectTea) {
      onSelectTea(nextTea);
    } else {
      setOverrideTea(nextTea);
    }
  }

  function handleToggleListen() {
    if (speaking) {
      stopSpeech();
      utteranceRef.current = null;
      setSpeaking(false);
      return;
    }
    if (!voiceAvailable || !isSpeechSupported()) return;

    const localized = language !== 'English' ? translated : null;
    const script = buildSpeechScript(activeTea, language, localized);
    if (!script) return;

    stopSpeech();
    const { code } = resolveSpeechLang(language);
    const utterance = new SpeechSynthesisUtterance(script);
    utterance.lang = code;
    utterance.voice = matchingVoice;
    utterance.rate = 0.96;

    utterance.onend = () => {
      if (utteranceRef.current === utterance) {
        utteranceRef.current = null;
        setSpeaking(false);
      }
    };
    utterance.onerror = () => {
      if (utteranceRef.current === utterance) {
        utteranceRef.current = null;
        setSpeaking(false);
      }
    };

    utteranceRef.current = utterance;
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div className="result-wrapper">
      {overrideTea && (
        <button
          type="button"
          className="btn btn-secondary back-btn"
          onClick={() => setOverrideTea(null)}
        >
          &larr; Back to {formatValue(tea.estate)}
        </button>
      )}

      <article
        className={`card result-card ${darkCard ? 'result-card-dark' : ''} ${
          translating ? 'is-translating' : ''
        } ${revealWave ? 'is-revealing' : ''}`}
      >
        {translating && (
          <div className="magic-sweep-overlay" aria-hidden="true">
            <div className="magic-sweep-beam" />
          </div>
        )}

        <div className="lang-bar" role="group" aria-label="Result card controls">
          <div className="lang-pills">
            {LANGUAGES.map((lang) => (
              <button
                key={lang}
                type="button"
                disabled={translating}
                className={`lang-pill ${language === lang ? 'active' : ''}`}
                onClick={() => handleLanguageChange(lang)}
              >
                {lang}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="theme-toggle-pill"
            aria-pressed={darkCard}
            onClick={() => setDarkCard((prev) => !prev)}
          >
            {darkCard ? '☀ Light' : '☾ Dark'}
          </button>
        </div>

        {translating && (
          <div className="translate-magic-pill" role="status">
            <span aria-hidden="true">✨</span> Rewriting card in {language}...
          </div>
        )}
        {translateError && (
          <p className="translate-error" role="alert">
            {translateError}
          </p>
        )}

        {/* Animated Darjeeling Himalayan Railway Panorama */}
        <div className="cascade-item" style={{ '--cascade-i': 0 }}>
          <DarjeelingRailwayBanner
            estate={activeTea.estate}
            flush={activeTea.flush}
            flushLabel={activeFields.flush_label}
            elevationM={elevInfo.elevation}
            dark={darkCard}
          />
        </div>

        {/* Identity + Asymmetric Media Thumbnail + Editorial Tasting Line */}
        <div className="result-hero-block cascade-item" style={{ '--cascade-i': 1 }}>
          <div className="result-hero-split">
            <div className="result-hero-main">
              <div className="result-hero-meta-row">
                {confMeta && (
                  <span className={`confidence-badge ${confMeta.tier}`}>
                    <span aria-hidden="true">{confMeta.symbol}</span> {confMeta.label}
                  </span>
                )}
                {!overrideTea && sourceLabel && <span className="confidence-badge">{sourceLabel}</span>}
                {!overrideTea && demo && <span className="demo-pill">Demo</span>}
              </div>

              <h2 className="estate-title">{formatValue(activeTea.estate)}</h2>
              <p className="tea-subtitle">
                {activeFields.tea_type}
                {elevInfo.elevation ? ` · ${elevInfo.isRef ? '~' : ''}${elevInfo.elevation} m` : ''}
              </p>
              <SeasonBadge flush={activeTea.flush} />
            </div>

            {hasPhoto ? (
              <div className="result-hero-media">
                <div className="result-photo-mini">
                  <img
                    src={activeTea.image_url}
                    alt={`${activeTea.estate} ${activeTea.flush} packet`}
                    className="result-photo"
                    loading="lazy"
                    onError={() => setImgHidden(true)}
                  />
                </div>
              </div>
            ) : (
              <div className="result-hero-media result-hero-botanical" aria-hidden="true">
                <img src={teaSprigImg} alt="" className="result-hero-sprig" />
              </div>
            )}
          </div>

          <div className="hero-utility-bar">
            <button
              type="button"
              className={`utility-action-btn listen-btn ${speaking ? 'speaking' : ''}`}
              aria-pressed={speaking}
              aria-label={
                speaking
                  ? `Stop reading ${formatValue(activeTea.estate)} details aloud`
                  : `Listen to ${formatValue(activeTea.estate)} summary in ${language}`
              }
              aria-describedby={!voiceAvailable ? voiceTipId : undefined}
              disabled={!voiceAvailable}
              title={
                !voiceAvailable
                  ? 'Voice not available for this language on your device'
                  : speaking
                    ? 'Stop reading aloud'
                    : `Listen in ${language}`
              }
              onClick={handleToggleListen}
            >
              {speaking ? (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <rect x="6" y="6" width="12" height="12" rx="2" />
                </svg>
              ) : (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                  <path d="M18.5 5.5a9 9 0 0 1 0 13" />
                </svg>
              )}
              <span>{speaking ? 'Stop' : 'Listen'}</span>
            </button>

            <button
              type="button"
              className="utility-action-btn share-trigger-btn"
              aria-label={`Share ${formatValue(activeTea.estate)} tea card`}
              onClick={() => setShareOpen(true)}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
              </svg>
              <span>Share</span>
            </button>

            {onToggleBookmark && (
              <button
                type="button"
                className={`utility-action-btn bookmark-btn ${effectiveIsSaved ? 'saved' : ''}`}
                aria-pressed={effectiveIsSaved}
                aria-label={effectiveIsSaved ? 'Remove bookmark' : 'Save tea bookmark'}
                onClick={() => {
                  onToggleBookmark(activeTea);
                  setBookmarkTick((t) => t + 1);
                }}
              >
                <span aria-hidden="true">{effectiveIsSaved ? '♥' : '♡'}</span>
                <span>{effectiveIsSaved ? 'Saved' : 'Save'}</span>
              </button>
            )}

            {!voiceAvailable && (
              <span id={voiceTipId} className="voice-unavailable-tip">
                Voice not available for this language on your device
              </span>
            )}
          </div>

          {(() => {
            const cleanFlavors = (activeFields.flavor_notes || []).filter(
              (f) => f && f !== 'Not available' && f !== naLabel
            );
            const cleanGoals = (activeFields.best_for || []).filter(
              (b) => b && b !== 'Not available' && b !== naLabel
            );
            if (!grades.length && !cleanFlavors.length && !cleanGoals.length) return null;

            return (
              <div className="result-notes-editorial">
                {cleanFlavors.length > 0 && (
                  <div className="flavor-line-block">
                    <span className="flavor-line-kicker">Flavour Notes</span>
                    <p className="flavor-line-text">{cleanFlavors.join(', ')}</p>
                  </div>
                )}
                {(grades.length > 0 || cleanGoals.length > 0) && (
                  <div className="result-chips-row">
                    {grades.map((g) => (
                      <span key={`grade-${g}`} className="chip-badge chip-grade">
                        {g}
                      </span>
                    ))}
                    {cleanGoals.map((b) => (
                      <span key={`bestfor-${b}`} className="chip-badge chip-goal">
                        ★ Best for: {b}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Cup Liquor & Sensory Vector Infographic */}
        <div className="cascade-item" style={{ '--cascade-i': 2 }}>
          <TeaCupInfographic
            tea={activeTea}
            activeFields={activeFields}
            swatchColor={swatchColor}
            milkRaw={activeTea.milk_recommended}
            naLabel={naLabel}
            dark={darkCard}
          />
        </div>

        {/* Strength & Astringency Leaf Meters + Balance Quadrant */}
        <div className="cascade-item" style={{ '--cascade-i': 3 }}>
          <TasteBalanceInfographic
            strengthValue={activeTea.strength_1to5}
            astringencyValue={activeTea.astringency_1to5}
            tea={activeTea}
            notAvailableLabel={naLabel}
          />
        </div>

        {/* Brewing Dial Infographics + Live Timer */}
        <div className="cascade-item" style={{ '--cascade-i': 4 }}>
          <BrewingInfographicGrid
            tea={activeTea}
            naLabel={naLabel}
            brewTimerNode={
              <BrewTimer
                brewTimeMin={brewSpecs.time}
                brewTempC={brewSpecs.temp}
                gramsPerCup={brewSpecs.grams}
                isTimeRef={brewSpecs.timeIsRef}
                isTempRef={brewSpecs.tempIsRef}
                isGramsRef={brewSpecs.gramsIsRef}
                naLabel={naLabel}
              />
            }
          />
        </div>

        {/* Himalayan Elevation Profile & Estate Story */}
        <div className="cascade-item" style={{ '--cascade-i': 5 }}>
          <EstateOriginInfographic
            tea={activeTea}
            story={activeFields.estate_story}
            allTeas={teas}
            mapUrl={mapUrl}
            naLabel={naLabel}
          />
        </div>

        {/* GI Seal Inspection Infographic */}
        <div className="cascade-item" style={{ '--cascade-i': 6 }}>
          <AuthenticityCues cues={overrideTea ? null : authenticityCues} />
        </div>

        <footer className="sources-row cascade-item" style={{ '--cascade-i': 7 }}>
          <span className="field-label">Verified Sources</span>
          {sources.length > 0 ? (
            <div className="source-pill-list">
              {sources.map((url) => (
                <a
                  key={url}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="source-domain-chip"
                >
                  {cleanDomainLabel(url)} ↗
                </a>
              ))}
            </div>
          ) : (
            <span className="muted-inline">{naLabel}</span>
          )}
        </footer>
      </article>

      <TeaChatBox tea={activeTea} teas={teas} onSelectTea={handleSelectSuggestedTea} />

      {showFeedback && !overrideTea && <FeedbackSheet tea={activeTea} />}

      {shareOpen && <ShareCardModal tea={activeTea} teas={teas} onClose={() => setShareOpen(false)} />}
    </div>
  );
}
