import { useMemo, useState } from 'react';
import { formatFlush, formatList, formatValue, getTeaKey } from '../utils/format.js';
import TeaResultCard from './TeaResultCard.jsx';

export default function SavedTab({
  teas = [],
  savedKeys = [],
  onToggleBookmark = null,
  onExploreEstates = null,
}) {
  const [selectedTea, setSelectedTea] = useState(null);

  const savedSet = useMemo(() => new Set(savedKeys), [savedKeys]);
  const savedTeas = useMemo(
    () => teas.filter((t) => savedSet.has(getTeaKey(t))),
    [teas, savedSet]
  );

  // Dedicated full-width Result Page view (uniform with Scan & Discover)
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
      <section className="card">
        <div className="saved-head">
          <div>
            <h2 className="card-title">Saved Teas ({savedTeas.length})</h2>
            <p className="card-subtitle">
              Bookmarked teas stored locally on your device—handy at the tea shop counter.
            </p>
          </div>
        </div>

        {savedTeas.length === 0 && (
          <div className="empty-state-box">
            <div className="empty-icon" aria-hidden="true">♡</div>
            <h3 className="section-heading">No saved teas yet</h3>
            <p className="card-subtitle">
              Tap the <strong>♡ Save</strong> button on any scanned tea, estate harvest, or quiz pick to build your tea list.
            </p>
            {onExploreEstates && (
              <button type="button" className="btn btn-primary" onClick={onExploreEstates}>
                Explore Tea Estates
              </button>
            )}
          </div>
        )}
      </section>

      {savedTeas.map((tea, idx) => {
        const key = getTeaKey(tea);
        const flavors = formatList(tea.flavor_notes);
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

            <p className="rec-meta">
              {formatValue(tea.tea_type)}
              {flavors.length > 0 ? ` · ${flavors.slice(0, 3).join(', ')}` : ''}
            </p>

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
