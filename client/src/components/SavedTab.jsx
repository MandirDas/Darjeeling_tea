import { useMemo, useState } from 'react';
import { formatFlush, formatList, formatValue, getTeaKey } from '../utils/format.js';
import TeaResultCard from './TeaResultCard.jsx';

export default function SavedTab({
  teas = [],
  savedKeys = [],
  onToggleBookmark = null,
  onExploreEstates = null,
}) {
  const [expandedKey, setExpandedKey] = useState(null);

  const savedSet = useMemo(() => new Set(savedKeys), [savedKeys]);
  const savedTeas = useMemo(
    () => teas.filter((t) => savedSet.has(getTeaKey(t))),
    [teas, savedSet]
  );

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

        {savedTeas.length === 0 ? (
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
        ) : (
          <div className="rec-list">
            {savedTeas.map((tea, idx) => {
              const key = getTeaKey(tea);
              const flavors = formatList(tea.flavor_notes);
              const isOpen = expandedKey === key;
              return (
                <div key={`${key}-${idx}`} className="rec-item">
                  <div className="rec-top">
                    <div>
                      <span className="flush-pill">{formatFlush(tea.flush)}</span>
                      <h3 className="rec-estate">{formatValue(tea.estate)}</h3>
                      <p className="rec-meta">
                        {formatValue(tea.tea_type)}
                        {flavors.length > 0 ? ` · ${flavors.slice(0, 3).join(', ')}` : ''}
                      </p>
                    </div>
                    <div className="rec-actions">
                      <button
                        type="button"
                        className="btn btn-chip"
                        onClick={() => setExpandedKey(isOpen ? null : key)}
                      >
                        {isOpen ? 'Hide' : 'Open'}
                      </button>
                      {onToggleBookmark && (
                        <button
                          type="button"
                          className="bookmark-btn saved"
                          aria-label="Remove bookmark"
                          onClick={() => onToggleBookmark(tea)}
                        >
                          ♥
                        </button>
                      )}
                    </div>
                  </div>
                  {isOpen && (
                    <div className="rec-expanded">
                      <TeaResultCard
                        tea={tea}
                        sourceLabel="Saved Tea"
                        isSaved={true}
                        onToggleBookmark={onToggleBookmark}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
