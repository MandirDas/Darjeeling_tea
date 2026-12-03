import { useEffect, useMemo, useRef, useState } from 'react';
import {
  formatFlush,
  formatList,
  formatValue,
  getEstateMapUrl,
  getTeaKey,
  isUnverified,
  toRating,
} from '../utils/format.js';
import BrewTimer from './BrewTimer.jsx';
import TeaChatBox from './TeaChatBox.jsx';

const LANGUAGES = ['English', 'Hindi', 'Bengali', 'Nepali'];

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
  if (val === true) return { label: 'seen', cls: 'cue-seen' };
  if (val === false) return { label: 'not seen', cls: 'cue-not-seen' };
  return { label: 'unclear', cls: 'cue-unclear' };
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
          <span className={`cue-pill ${logo.cls}`}>{logo.label}</span>
        </div>
        <div className="cue-item">
          <span className="field-label">Tea Board Mark</span>
          <span className={`cue-pill ${board.cls}`}>{board.label}</span>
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

export default function TeaResultCard({
  tea,
  confidence = null,
  sourceLabel = null,
  demo = false,
  authenticityCues = null,
  isSaved = false,
  onToggleBookmark = null,
}) {
  const [language, setLanguage] = useState('English');
  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState('');
  const [translated, setTranslated] = useState(null);
  const [imgHidden, setImgHidden] = useState(false);
  const clientCacheRef = useRef(new Map());

  const rowKey = useMemo(() => getTeaKey(tea), [tea]);

  const baseFields = useMemo(() => {
    if (!tea) return null;
    const flavors = formatList(tea.flavor_notes);
    const bestFor = formatList(tea.best_for);
    const milkGuidance = isUnverified(tea.milk_recommended)
      ? 'Not available'
      : String(tea.milk_recommended).toLowerCase() === 'yes'
        ? 'With milk'
        : 'No milk (best plain)';

    return {
      tea_type: formatValue(tea.tea_type),
      flush_label: formatFlush(tea.flush),
      flavor_notes: flavors.length > 0 ? flavors : ['Not available'],
      best_for: bestFor.length > 0 ? bestFor : ['Not available'],
      caffeine_level: formatValue(tea.caffeine_level),
      aroma: formatValue(tea.aroma),
      liquor_color: formatValue(tea.liquor_color),
      best_time_of_day: formatValue(tea.best_time_of_day),
      milk_guidance: milkGuidance,
      estate_story: formatValue(tea.estate_story),
      not_available_label: 'Not available',
    };
  }, [tea]);

  useEffect(() => {
    setLanguage('English');
    setTranslated(null);
    setTranslateError('');
    setTranslating(false);
    setImgHidden(false);
  }, [rowKey]);

  async function handleLanguageChange(nextLang) {
    setLanguage(nextLang);
    setTranslateError('');
    if (nextLang === 'English' || !baseFields) {
      setTranslated(null);
      return;
    }

    const cacheKey = `${rowKey}::${nextLang}`;
    if (clientCacheRef.current.has(cacheKey)) {
      setTranslated(clientCacheRef.current.get(cacheKey));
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
    } catch (err) {
      setTranslateError(err.message || 'Could not translate right now.');
      setLanguage('English');
      setTranslated(null);
    } finally {
      setTranslating(false);
    }
  }

  if (!tea || !baseFields) return null;

  const activeFields = language !== 'English' && translated ? translated : baseFields;
  const naLabel = activeFields.not_available_label || 'Not available';
  const grades = formatList(tea.grade_examples);
  const sources = formatList(tea.source_urls);
  const mapUrl = getEstateMapUrl(tea.estate);
  const hasPhoto = !isUnverified(tea.image_url) && !imgHidden;

  return (
    <div className="result-wrapper">
      <article className="card result-card">
        <div className="lang-bar" role="group" aria-label="Result card language">
          <span className="field-label">Language</span>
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
        </div>

        {translating && (
          <p className="translate-status" role="status">
            Translating to {language}...
          </p>
        )}
        {translateError && (
          <p className="translate-error" role="alert">
            {translateError}
          </p>
        )}

        <div className="result-header">
          <div className="result-title-block">
            <span className="flush-pill">{activeFields.flush_label}</span>
            <h2 className="estate-title">{formatValue(tea.estate)}</h2>
            <p className="tea-subtitle">
              {activeFields.tea_type}
              {grades.length > 0 ? ` · Grades: ${grades.join(', ')}` : ''}
            </p>
          </div>
          <div className="badge-stack">
            {onToggleBookmark && (
              <button
                type="button"
                className={`bookmark-btn ${isSaved ? 'saved' : ''}`}
                aria-pressed={isSaved}
                aria-label={isSaved ? 'Remove bookmark' : 'Save tea bookmark'}
                onClick={() => onToggleBookmark(tea)}
              >
                <span aria-hidden="true">{isSaved ? '★' : '☆'}</span> {isSaved ? 'Saved' : 'Save'}
              </button>
            )}
            {confidence !== null && (
              <span className={`confidence-badge ${confidence < 0.5 ? 'low' : ''}`}>
                {Math.round(confidence * 100)}% confidence
              </span>
            )}
            {sourceLabel && <span className="confidence-badge">{sourceLabel}</span>}
            {demo && <span className="demo-pill">Demo Mode</span>}
          </div>
        </div>

        {hasPhoto && (
          <div className="result-photo-wrap">
            <img
              src={tea.image_url}
              alt={`${tea.estate} ${tea.flush} packet`}
              className="result-photo"
              loading="lazy"
              onError={() => setImgHidden(true)}
            />
          </div>
        )}

        <section className="tasting-grid">
          <div className="info-box">
            <span className="field-label">Flavor Notes</span>
            <p className="field-value">{activeFields.flavor_notes.join(', ')}</p>
          </div>
          <div className="info-box">
            <span className="field-label">Aroma</span>
            <p className="field-value">{activeFields.aroma}</p>
          </div>
          <div className="info-box">
            <span className="field-label">Best For</span>
            <p className="field-value">{(activeFields.best_for || ['Not available']).join(', ')}</p>
          </div>
          <div className="info-box">
            <span className="field-label">Caffeine</span>
            <p className="field-value">{activeFields.caffeine_level || naLabel}</p>
          </div>
          <div className="info-box">
            <span className="field-label">Liquor Colour</span>
            <p className="field-value">{activeFields.liquor_color}</p>
          </div>
          <div className="info-box">
            <span className="field-label">Best Time & Milk</span>
            <p className="field-value">
              {activeFields.best_time_of_day} · {activeFields.milk_guidance}
            </p>
          </div>
        </section>

        <section className="bars-section">
          <RatingBar label="Strength" value={tea.strength_1to5} notAvailableLabel={naLabel} />
          <RatingBar label="Astringency" value={tea.astringency_1to5} notAvailableLabel={naLabel} />
        </section>

        <section className="brew-box">
          <h3 className="section-heading">Brewing Guide</h3>
          <div className="brew-grid">
            <div>
              <span className="field-label">Temperature</span>
              <strong>{isUnverified(tea.brew_temp_c) ? naLabel : `${tea.brew_temp_c}°C`}</strong>
            </div>
            <div>
              <span className="field-label">Steep Time</span>
              <strong>{isUnverified(tea.brew_time_min) ? naLabel : `${tea.brew_time_min} min`}</strong>
            </div>
            <div>
              <span className="field-label">Leaf / Cup</span>
              <strong>{isUnverified(tea.grams_per_cup) ? naLabel : `${tea.grams_per_cup} g`}</strong>
            </div>
          </div>
          <BrewTimer brewTimeMin={tea.brew_time_min} />
        </section>

        <section className="story-box">
          <div className="story-header">
            <h3 className="section-heading">Estate Story</h3>
            <span className="elevation-tag">
              Elevation: {isUnverified(tea.elevation_m) ? naLabel : `${tea.elevation_m} m`}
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

        <AuthenticityCues cues={authenticityCues} />

        <footer className="sources-row">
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

      <TeaChatBox tea={tea} />
    </div>
  );
}
