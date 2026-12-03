import { useEffect, useMemo, useRef, useState } from 'react';
import { loadBookmarks } from '../utils/bookmarks.js';
import {
  formatFlush,
  formatList,
  formatValue,
  getConfidenceMeta,
  getEstateMapUrl,
  getLiquorSwatchColor,
  getTeaKey,
  isUnverified,
  toRating,
} from '../utils/format.js';
import BrewTimer from './BrewTimer.jsx';
import TeaChatBox from './TeaChatBox.jsx';

const LANGUAGES = ['English', 'Hindi', 'Bengali', 'Nepali'];
const FEEDBACK_STORAGE_KEY = 'darjeeling_tea_ai_feedback_v1';

function RatingBar({ label, value, notAvailableLabel = 'Not available' }) {
  const rating = toRating(value);
  return (
    <div className="rating-row">
      <div className="rating-header">
        <span className="field-label">{label}</span>
        <span className="rating-num">{rating ? `${rating}/5` : notAvailableLabel}</span>
      </div>
      <div className="rating-track" aria-label={`${label}: ${rating || 0} out of 5`}>
        {[1, 2, 3, 4, 5].map((step) => (
          <span
            key={step}
            className={`rating-segment ${rating && step <= rating ? 'filled' : ''}`}
          />
        ))}
      </div>
    </div>
  );
}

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
    <section className="cues-box">
      <h3 className="section-heading">Authenticity cues</h3>
      <div className="cues-grid">
        <div className="cue-item">
          <span className="field-label">Darjeeling GI Logo</span>
          <span className={`cue-pill ${logo.cls}`}>
            <span aria-hidden="true">{logo.symbol}</span> {logo.label}
          </span>
        </div>
        <div className="cue-item">
          <span className="field-label">Tea Board Mark</span>
          <span className={`cue-pill ${board.cls}`}>
            <span aria-hidden="true">{board.symbol}</span> {board.label}
          </span>
        </div>
        <div className="cue-item cue-wide">
          <span className="field-label">Certification Number</span>
          <span className="field-value">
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
  const clientCacheRef = useRef(new Map());
  const revealTimerRef = useRef(null);

  const propTeaKey = useMemo(() => getTeaKey(tea), [tea]);
  const rowKey = useMemo(() => getTeaKey(activeTea), [activeTea]);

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
    setLanguage('English');
    setTranslated(null);
    setTranslateError('');
    setTranslating(false);
    setRevealWave(false);
    setImgHidden(false);
    return () => {
      if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
    };
  }, [rowKey]);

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

  if (!activeTea || !baseFields) return null;

  const activeFields = language !== 'English' && translated ? translated : baseFields;
  const naLabel = activeFields.not_available_label || 'Not available';
  const grades = formatList(activeTea.grade_examples);
  const sources = formatList(activeTea.source_urls);
  const mapUrl = getEstateMapUrl(activeTea);
  const hasPhoto = !isUnverified(activeTea.image_url) && !imgHidden;
  const swatchColor = getLiquorSwatchColor(activeTea.liquor_color);
  const confMeta = !overrideTea && confidence !== null ? getConfidenceMeta(confidence) : null;
  const effectiveIsSaved = useMemo(
    () => (overrideTea ? loadBookmarks().includes(rowKey) : isSaved),
    [overrideTea, rowKey, isSaved, bookmarkTick]
  );

  function handleSelectSuggestedTea(nextTea) {
    if (onSelectTea) {
      onSelectTea(nextTea);
    } else {
      setOverrideTea(nextTea);
    }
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

        <div className="result-header cascade-item" style={{ '--cascade-i': 0 }}>
          <div className="result-title-block">
            <span className="flush-pill">{activeFields.flush_label}</span>
            <h2 className="estate-title">{formatValue(activeTea.estate)}</h2>
            <p className="tea-subtitle">
              {activeFields.tea_type}
              {!isUnverified(activeTea.elevation_m) ? ` · ${activeTea.elevation_m} m` : ''}
            </p>
          </div>
          <div className="badge-stack">
            {onToggleBookmark && (
              <button
                type="button"
                className={`bookmark-btn ${effectiveIsSaved ? 'saved' : ''}`}
                aria-pressed={effectiveIsSaved}
                aria-label={effectiveIsSaved ? 'Remove bookmark' : 'Save tea bookmark'}
                onClick={() => {
                  onToggleBookmark(activeTea);
                  setBookmarkTick((t) => t + 1);
                }}
              >
                <span aria-hidden="true">{effectiveIsSaved ? '♥' : '♡'}</span>{' '}
                {effectiveIsSaved ? 'Saved' : 'Save'}
              </button>
            )}
            {confMeta && (
              <span className={`confidence-badge ${confMeta.tier}`}>
                <span aria-hidden="true">{confMeta.symbol}</span> {confMeta.label}
              </span>
            )}
            {!overrideTea && sourceLabel && <span className="confidence-badge">{sourceLabel}</span>}
            {!overrideTea && demo && <span className="demo-pill">Demo</span>}
          </div>
        </div>

        {hasPhoto && (
          <div className="result-photo-wrap cascade-item" style={{ '--cascade-i': 1 }}>
            <img
              src={activeTea.image_url}
              alt={`${activeTea.estate} ${activeTea.flush} packet`}
              className="result-photo"
              loading="lazy"
              onError={() => setImgHidden(true)}
            />
          </div>
        )}

        {(grades.length > 0 ||
          activeFields.flavor_notes[0] !== naLabel ||
          (activeFields.best_for && activeFields.best_for[0] !== naLabel)) && (
          <div className="result-chips-row cascade-item" style={{ '--cascade-i': 2 }}>
            {grades.map((g) => (
              <span key={`grade-${g}`} className="chip-badge chip-grade">
                Grade: {g}
              </span>
            ))}
            {activeFields.flavor_notes
              .filter((f) => f && f !== 'Not available' && f !== naLabel)
              .map((f) => (
                <span key={`flavor-${f}`} className="chip-badge chip-flavor">
                  {f}
                </span>
              ))}
            {(activeFields.best_for || [])
              .filter((b) => b && b !== 'Not available' && b !== naLabel)
              .map((b) => (
                <span key={`bestfor-${b}`} className="chip-badge chip-goal">
                  Best for: {b}
                </span>
              ))}
          </div>
        )}

        <section className="tasting-grid cascade-item" style={{ '--cascade-i': 3 }}>
          <div className="info-box">
            <span className="field-label">Aroma</span>
            <p className="field-value">{activeFields.aroma}</p>
          </div>
          <div className="info-box">
            <span className="field-label">Liquor Colour</span>
            <p className="field-value swatch-line">
              {swatchColor && (
                <span
                  className="liquor-swatch"
                  style={{ backgroundColor: swatchColor }}
                  aria-hidden="true"
                />
              )}
              <span>{activeFields.liquor_color}</span>
            </p>
          </div>
          <div className="info-box">
            <span className="field-label">Caffeine Level</span>
            <p className="field-value">{activeFields.caffeine_level || naLabel}</p>
          </div>
          <div className="info-box">
            <span className="field-label">Best Time &amp; Milk</span>
            <p className="field-value">
              {activeFields.best_time_of_day} · {activeFields.milk_guidance}
            </p>
          </div>
        </section>

        <section className="bars-section cascade-item" style={{ '--cascade-i': 4 }}>
          <RatingBar label="Strength" value={activeTea.strength_1to5} notAvailableLabel={naLabel} />
          <RatingBar label="Astringency" value={activeTea.astringency_1to5} notAvailableLabel={naLabel} />
        </section>

        <section className="brew-box cascade-item" style={{ '--cascade-i': 5 }}>
          <h3 className="section-heading">Brewing Guide</h3>
          <div className="brew-grid">
            <div className="brew-tile">
              <span className="brew-icon" aria-hidden="true">🌡</span>
              <span className="field-label">Temperature</span>
              <strong>{isUnverified(activeTea.brew_temp_c) ? naLabel : `${activeTea.brew_temp_c}°C`}</strong>
            </div>
            <div className="brew-tile">
              <span className="brew-icon" aria-hidden="true">⏱</span>
              <span className="field-label">Steep Time</span>
              <strong>{isUnverified(activeTea.brew_time_min) ? naLabel : `${activeTea.brew_time_min} min`}</strong>
            </div>
            <div className="brew-tile">
              <span className="brew-icon" aria-hidden="true">🍃</span>
              <span className="field-label">Leaf / Cup</span>
              <strong>{isUnverified(activeTea.grams_per_cup) ? naLabel : `${activeTea.grams_per_cup} g`}</strong>
            </div>
          </div>
          <BrewTimer
            brewTimeMin={activeTea.brew_time_min}
            brewTempC={activeTea.brew_temp_c}
            gramsPerCup={activeTea.grams_per_cup}
            naLabel={naLabel}
          />
        </section>

        <section className="story-box cascade-item" style={{ '--cascade-i': 6 }}>
          <div className="story-header">
            <h3 className="section-heading">Estate Story</h3>
            <span className="elevation-tag">
              Elevation: {isUnverified(activeTea.elevation_m) ? naLabel : `${activeTea.elevation_m} m`}
            </span>
          </div>
          <p className="story-text">{activeFields.estate_story}</p>
          {mapUrl && (
            <div className="map-link-row">
              <a
                href={mapUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary btn-sm map-btn"
              >
                View Estate on Map ↗
              </a>
            </div>
          )}
        </section>

        <div className="cascade-item" style={{ '--cascade-i': 7 }}>
          <AuthenticityCues cues={overrideTea ? null : authenticityCues} />
        </div>

        <footer className="sources-row cascade-item" style={{ '--cascade-i': 8 }}>
          <span className="field-label">Sources: </span>
          {sources.length > 0 ? (
            <span className="source-links">
              {sources.map((url, idx) => (
                <span key={url}>
                  {idx > 0 ? ', ' : ''}
                  <a href={url} target="_blank" rel="noreferrer">
                    {url}
                  </a>
                </span>
              ))}
            </span>
          ) : (
            <span className="muted-inline">{naLabel}</span>
          )}
        </footer>
      </article>

      {showFeedback && !overrideTea && <FeedbackSheet tea={activeTea} />}

      <TeaChatBox tea={activeTea} onSelectTea={handleSelectSuggestedTea} />
    </div>
  );
}
