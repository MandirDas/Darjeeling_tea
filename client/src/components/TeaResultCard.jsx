import { formatFlush, formatList, formatValue, isUnverified, toRating } from '../utils/format.js';

function RatingBar({ label, value }) {
  const rating = toRating(value);
  return (
    <div className="rating-row">
      <div className="rating-header">
        <span className="field-label">{label}</span>
        <span className="rating-num">{rating ? `${rating}/5` : 'Not available'}</span>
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
}) {
  if (!tea) return null;

  const grades = formatList(tea.grade_examples);
  const flavors = formatList(tea.flavor_notes);
  const sources = formatList(tea.source_urls);

  const milkDisplay = isUnverified(tea.milk_recommended)
    ? 'Not available'
    : String(tea.milk_recommended).toLowerCase() === 'yes'
      ? 'With milk'
      : 'No milk (best plain)';

  return (
    <article className="card result-card">
      <div className="result-header">
        <div>
          <span className="flush-pill">{formatFlush(tea.flush)}</span>
          <h2 className="estate-title">{formatValue(tea.estate)}</h2>
          <p className="tea-subtitle">
            {formatValue(tea.tea_type)}
            {grades.length > 0 ? ` · Grades: ${grades.join(', ')}` : ''}
          </p>
        </div>
        <div className="badge-stack">
          {confidence !== null && (
            <span className={`confidence-badge ${confidence < 0.5 ? 'low' : ''}`}>
              {Math.round(confidence * 100)}% confidence
            </span>
          )}
          {sourceLabel && <span className="confidence-badge">{sourceLabel}</span>}
          {demo && <span className="demo-pill">Demo Mode</span>}
        </div>
      </div>

      <section className="tasting-grid">
        <div className="info-box">
          <span className="field-label">Flavor Notes</span>
          <p className="field-value">
            {flavors.length > 0 ? flavors.join(', ') : 'Not available'}
          </p>
        </div>
        <div className="info-box">
          <span className="field-label">Aroma</span>
          <p className="field-value">{formatValue(tea.aroma)}</p>
        </div>
        <div className="info-box">
          <span className="field-label">Liquor Colour</span>
          <p className="field-value">{formatValue(tea.liquor_color)}</p>
        </div>
        <div className="info-box">
          <span className="field-label">Best Time & Milk</span>
          <p className="field-value">
            {formatValue(tea.best_time_of_day)} · {milkDisplay}
          </p>
        </div>
      </section>

      <section className="bars-section">
        <RatingBar label="Strength" value={tea.strength_1to5} />
        <RatingBar label="Astringency" value={tea.astringency_1to5} />
      </section>

      <section className="brew-box">
        <h3 className="section-heading">Brewing Guide</h3>
        <div className="brew-grid">
          <div>
            <span className="field-label">Temperature</span>
            <strong>{formatValue(tea.brew_temp_c, '°C')}</strong>
          </div>
          <div>
            <span className="field-label">Steep Time</span>
            <strong>{formatValue(tea.brew_time_min, ' min')}</strong>
          </div>
          <div>
            <span className="field-label">Leaf / Cup</span>
            <strong>{formatValue(tea.grams_per_cup, ' g')}</strong>
          </div>
        </div>
      </section>

      <section className="story-box">
        <div className="story-header">
          <h3 className="section-heading">Estate Story</h3>
          <span className="elevation-tag">
            Elevation: {formatValue(tea.elevation_m, ' m')}
          </span>
        </div>
        <p className="story-text">{formatValue(tea.estate_story)}</p>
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
          <span className="muted-inline">Not available</span>
        )}
      </footer>
    </article>
  );
}
