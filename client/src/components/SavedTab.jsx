import { useMemo, useState } from 'react';
import brewRitualImg from '../assets/brand/brew-ritual.png';
import {
  formatFlush,
  formatList,
  formatValue,
  getLiquorSwatchColor,
  getTeaKey,
  toRating,
} from '../utils/format.js';
import SeasonBadge from './SeasonBadge.jsx';
import TeaPassport from './TeaPassport.jsx';
import TeaResultCard from './TeaResultCard.jsx';

export default function SavedTab({
  teas = [],
  places = [],
  savedKeys = [],
  passportVersion = 0,
  onPassportUpdate = null,
  onToggleBookmark = null,
  onExploreEstates = null,
  onOpenEstate = null,
  onSharePassport = null,
}) {
  const [selectedTea, setSelectedTea] = useState(null);

  const savedSet = useMemo(() => new Set(savedKeys), [savedKeys]);
  const savedTeas = useMemo(
    () => teas.filter((t) => savedSet.has(getTeaKey(t))),
    [teas, savedSet]
  );

  // Dedicated full-width Result Page view (uniform across all tabs)
  if (selectedTea) {
    return (
      <div className="tab-stack">
        <div className="result-page-nav">
          <button
            type="button"
            className="btn btn-secondary back-btn"
            onClick={() => setSelectedTea(null)}
          >
            &larr; Back to Saved ({savedTeas.length})
          </button>
        </div>

        <TeaResultCard
          tea={selectedTea}
          teas={teas}
          places={places}
          sourceLabel="Saved Tea"
          isSaved={savedSet.has(getTeaKey(selectedTea))}
          onToggleBookmark={onToggleBookmark}
          onSelectTea={(nextTea) => setSelectedTea(nextTea)}
        />
      </div>
    );
  }

  return (
    <div className="tab-stack">
      <TeaPassport
        teas={teas}
        passportVersion={passportVersion}
        onPassportUpdate={onPassportUpdate}
        onOpenEstate={onOpenEstate}
        onSharePassport={onSharePassport}
      />

      <section className="card">
        <div className="atlas-head-row">
          <div>
            <h2 className="card-title">Saved Shelf</h2>
            <p className="card-subtitle compact-sub">Stored offline on this device</p>
          </div>
          <span className="atlas-count-pill">{savedTeas.length} saved</span>
        </div>

        {savedTeas.length === 0 && (
          <div className="empty-state-box">
            <img
              src={brewRitualImg}
              alt="Porcelain teacup and Darjeeling tea pairing"
              className="empty-state-art"
            />
            <h3 className="section-heading">Your tasting shelf awaits</h3>
            <p className="card-subtitle compact-sub">
              Bookmark teas from scans or gardens to compare later.
            </p>
            {onExploreEstates && (
              <button type="button" className="btn btn-primary" onClick={onExploreEstates}>
                Explore Garden Atlas
              </button>
            )}
          </div>
        )}
      </section>

      {savedTeas.map((tea, idx) => {
        const key = getTeaKey(tea);
        const flavors = formatList(tea.flavor_notes);
        const swatch = getLiquorSwatchColor(tea.liquor_color);
        const strength = toRating(tea.strength_1to5);
        return (
          <article key={`${key}-${idx}`} className="card rec-pick-card">
            <div className="rec-card-head">
              <div>
                <span className="flush-pill">{formatFlush(tea.flush)}</span>
                <h3 className="rec-estate">{formatValue(tea.estate)}</h3>
              </div>
              {onToggleBookmark && (
                <button
                  type="button"
                  className="bookmark-btn saved"
                  aria-label="Remove bookmark"
                  onClick={() => onToggleBookmark(tea)}
                >
                  <span aria-hidden="true">♥</span> Saved
                </button>
              )}
            </div>

            <div className="rec-visual-meta">
              {swatch && (
                <span className="liquor-swatch" style={{ backgroundColor: swatch }} aria-hidden="true" />
              )}
              <span className="rec-meta">
                {formatValue(tea.tea_type)}
                {flavors.length > 0 ? ` · ${flavors.slice(0, 3).join(', ')}` : ''}
              </span>
            </div>

            <div className="pick-infographic-strip">
              {strength && (
                <span className="mini-stat-chip">
                  <span className="mini-stat-dots" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span key={n} className={`c-pip ${n <= strength ? 'on' : ''}`} />
                    ))}
                  </span>
                  {strength}/5 Strength
                </span>
              )}
              <SeasonBadge flush={tea.flush} compact />
            </div>

            <div className="rec-card-footer">
              <button
                type="button"
                className="btn btn-primary btn-sm rec-view-btn"
                onClick={() => setSelectedTea(tea)}
              >
                Open tea card &rarr;
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
