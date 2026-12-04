import { useMemo } from 'react';
import teaSprigImg from '../assets/share/tea-sprig.png';
import { FLUSH_EXPLAINER, GLOSSARY_TERMS } from '../config/content.js';
import { SPEECH_LANGUAGES } from '../lib/speech.js';
import { formatFlush, getEstateMapUrl, isUnverified } from '../utils/format.js';
import { buildFlushExplainerRows, filterValidStoryEstates } from '../utils/heritage.js';

export function FlushExplainerCard({ id = 'flush-explainer' }) {
  const rows = useMemo(() => buildFlushExplainerRows(), []);

  return (
    <section id={id} className="card flush-explainer-card" aria-label={FLUSH_EXPLAINER.title}>
      <div className="explainer-head">
        <div>
          <span className="community-kicker">{FLUSH_EXPLAINER.kicker}</span>
          <h3 className="section-heading">{FLUSH_EXPLAINER.title}</h3>
        </div>
        <span className="typical-window-pill">Typical windows</span>
      </div>
      <p className="explainer-subtitle">{FLUSH_EXPLAINER.subtitle}</p>

      <div className="flush-season-grid">
        {rows.map((season) => (
          <article key={season.id} className={`flush-season-tile tone-${season.tone}`}>
            <div className="flush-season-top">
              <h4 className="flush-season-name">{season.title}</h4>
              <span className="flush-typical-chip">{season.monthsLabel}</span>
            </div>
            <p className="flush-season-desc">{season.summary}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function GlossaryAccordion({ id = 'tea-glossary', defaultOpen = false }) {
  return (
    <details id={id} className="card glossary-card" open={defaultOpen}>
      <summary className="glossary-summary">
        <div>
          <span className="community-kicker">Field Notes</span>
          <h3 className="section-heading">Darjeeling Tea Glossary</h3>
        </div>
        <span className="glossary-count-pill">{GLOSSARY_TERMS.length} terms ▾</span>
      </summary>

      <dl className="glossary-list">
        {GLOSSARY_TERMS.map((item) => (
          <div key={item.term} className="glossary-row">
            <dt className="glossary-term">{item.term}</dt>
            <dd className="glossary-def">{item.definition}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

export function StoriesView({
  estateGroups = [],
  language = 'English',
  translating = false,
  translateError = '',
  translatedStories = {},
  speakingEstate = '',
  voiceAvailable = false,
  onSelectLanguage = null,
  onToggleListen = null,
  onOpenEstate = null,
}) {
  const storyEstates = useMemo(() => filterValidStoryEstates(estateGroups), [estateGroups]);

  return (
    <div className="tab-stack">
      <section id="discover-stories" className="card stories-header-card">
        <div className="explainer-head">
          <div>
            <span className="community-kicker">Preserving Heritage</span>
            <h2 className="card-title">Estate Stories</h2>
          </div>
          <span className="atlas-count-pill">{storyEstates.length} gardens</span>
        </div>
        <p className="card-subtitle compact-sub">
          Tap Listen for audio storytelling in English, Hindi, Bengali, or Nepali.
        </p>

        <div className="lang-bar stories-lang-bar" role="group" aria-label="Stories narration language">
          {SPEECH_LANGUAGES.map((lang) => (
            <button
              key={lang}
              type="button"
              className={`lang-pill ${language === lang ? 'active' : ''}`}
              disabled={translating}
              onClick={() => onSelectLanguage && onSelectLanguage(lang)}
            >
              {lang}
            </button>
          ))}
        </div>

        {translateError && (
          <p className="error-text" role="alert">
            {translateError}
          </p>
        )}
      </section>

      {storyEstates.length === 0 ? (
        <section className="card">
          <p className="card-subtitle">No verified estate stories are available yet.</p>
        </section>
      ) : (
        <div className="stories-stack">
          {storyEstates.map((item) => {
            const tr = language !== 'English' ? translatedStories[item.estate] : null;
            const displayStory = tr?.estate_story || item.story;
            const isSpeaking = speakingEstate === item.estate;

            return (
              <article key={item.estate} className="card story-estate-card">
                <div className="story-card-top">
                  <img
                    src={!isUnverified(item.imageUrl) ? item.imageUrl : teaSprigImg}
                    alt={`${item.estate} garden`}
                    className={`story-thumb ${isUnverified(item.imageUrl) ? 'is-botanical' : ''}`}
                    loading="lazy"
                  />
                  <div className="story-card-head">
                    <div className="story-title-row">
                      <h3 className="estate-title">{item.estate}</h3>
                      {item.elevation && (
                        <span className="elevation-pill-badge">{item.elevation} m</span>
                      )}
                    </div>
                    <div className="discover-flush-strip">
                      {item.flushes.map((f) => (
                        <span key={f} className="flush-mini-pill">
                          {formatFlush(f)}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <p className="story-body-quote">{displayStory}</p>

                <div className="story-card-actions">
                  <button
                    type="button"
                    className={`btn btn-secondary btn-sm ${isSpeaking ? 'is-speaking' : ''}`}
                    disabled={!voiceAvailable || translating}
                    onClick={() => onToggleListen && onToggleListen(item, tr)}
                    title={
                      voiceAvailable
                        ? `Listen to ${item.estate} story in ${language}`
                        : 'Audio narration unavailable in this browser'
                    }
                  >
                    {isSpeaking ? '■ Stop' : '🔊 Listen'}
                  </button>
                  {onOpenEstate && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onOpenEstate(item.estate)}
                    >
                      Explore lots &rarr;
                    </button>
                  )}
                  {(() => {
                    const visitUrl = getEstateMapUrl(item.primaryRow);
                    return visitUrl ? (
                      <a
                        href={visitUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-ghost btn-sm"
                      >
                        Visit this estate ↗
                      </a>
                    ) : null;
                  })()}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <FlushExplainerCard />
      <GlossaryAccordion />
    </div>
  );
}
