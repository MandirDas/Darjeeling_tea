import { useMemo, useState } from 'react';
import {
  formatFlush,
  formatList,
  formatValue,
  getEstateMapUrl,
  getTeaKey,
  isUnverified,
} from '../utils/format.js';
import TeaResultCard from './TeaResultCard.jsx';

const FILTERS = [
  { id: 'all', label: 'All Estates' },
  { id: 'first', label: 'First Flush' },
  { id: 'second', label: 'Second Flush' },
  { id: 'autumn', label: 'Autumn' },
  { id: 'saved', label: 'Saved' },
];

function EstateThumb({ src, alt }) {
  const [hidden, setHidden] = useState(false);
  if (isUnverified(src) || hidden) return null;
  return (
    <img
      src={src}
      alt={alt}
      className="discover-thumb"
      loading="lazy"
      onError={() => setHidden(true)}
    />
  );
}

export default function DiscoverTab({ teas, savedKeys, onToggleBookmark }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedTea, setSelectedTea] = useState(null);

  const savedSet = useMemo(() => new Set(savedKeys), [savedKeys]);

  const estateGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const groups = new Map();

    for (const tea of teas) {
      const flush = String(tea.flush || '').toLowerCase();
      const key = getTeaKey(tea);

      if (filter === 'saved' && !savedSet.has(key)) continue;
      if (filter !== 'all' && filter !== 'saved' && flush !== filter) continue;

      if (q) {
        const haystack = [
          tea.estate,
          tea.flush,
          tea.tea_type,
          tea.estate_story,
          ...(Array.isArray(tea.flavor_notes) ? tea.flavor_notes : []),
          ...(Array.isArray(tea.best_for) ? tea.best_for : []),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) continue;
      }

      if (!groups.has(tea.estate)) {
        groups.set(tea.estate, {
          estate: tea.estate,
          rows: [],
          story: null,
          elevation: null,
          imageUrl: null,
        });
      }
      const g = groups.get(tea.estate);
      g.rows.push(tea);

      // Prefer richest verified story/elevation/image across the estate's rows
      if (!isUnverified(tea.estate_story) && (!g.story || tea.estate_story.length > g.story.length)) {
        g.story = tea.estate_story;
      }
      if (!isUnverified(tea.elevation_m) && !g.elevation) {
        g.elevation = tea.elevation_m;
      }
      if (!isUnverified(tea.image_url) && !g.imageUrl) {
        g.imageUrl = tea.image_url;
      }
    }

    return [...groups.values()];
  }, [teas, filter, query, savedSet]);

  if (selectedTea) {
    return (
      <div className="tab-stack">
        <button
          type="button"
          className="btn btn-secondary back-btn"
          onClick={() => setSelectedTea(null)}
        >
          &larr; Back to Discover Estates
        </button>

        <TeaResultCard
          tea={selectedTea}
          sourceLabel="Estate Guide"
          isSaved={savedSet.has(getTeaKey(selectedTea))}
          onToggleBookmark={onToggleBookmark}
        />
      </div>
    );
  }

  return (
    <div className="tab-stack">
      <section className="card">
        <h2 className="card-title">Discover Tea Estates &amp; History</h2>
        <p className="card-subtitle">
          Explore Darjeeling gardens, elevations, harvest stories, and your saved teas.
        </p>

        <input
          type="search"
          className="discover-search"
          placeholder="Search estate, flavor (e.g. muscatel), or story..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <div className="chip-row discover-filters" role="group" aria-label="Filter estates">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`lang-pill ${filter === f.id ? 'active' : ''}`}
              onClick={() => setFilter(f.id)}
            >
              {f.id === 'saved' ? `Saved (${savedKeys.length})` : f.label}
            </button>
          ))}
        </div>
      </section>

      {estateGroups.length === 0 ? (
        <section className="card">
          <p className="card-subtitle">
            {filter === 'saved'
              ? 'No saved teas yet. Tap ☆ Save on any tea card to bookmark it here.'
              : 'No estates match your current search or filter.'}
          </p>
        </section>
      ) : (
        estateGroups.map((group) => {
          const mapUrl = getEstateMapUrl(group.estate);
          return (
            <article key={group.estate} className="card discover-card">
              <div className="discover-head">
                <EstateThumb src={group.imageUrl} alt={`${group.estate} packet`} />
                <div className="discover-head-info">
                  <div className="story-header">
                    <h3 className="estate-title">{group.estate}</h3>
                    <span className="elevation-tag">
                      Elevation: {group.elevation ? `${group.elevation} m` : 'Not available'}
                    </span>
                  </div>
                  <p className="discover-story">
                    {group.story || 'Verified estate history not available yet.'}
                  </p>
                  {mapUrl && (
                    <a
                      href={mapUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-link discover-map-link"
                    >
                      View Estate on Map ↗
                    </a>
                  )}
                </div>
              </div>

              <div className="discover-variants">
                {group.rows.map((row, idx) => {
                  const rowKey = getTeaKey(row);
                  const isSaved = savedSet.has(rowKey);
                  const flavors = formatList(row.flavor_notes);
                  return (
                    <div key={`${rowKey}-${idx}`} className="variant-row">
                      <button
                        type="button"
                        className="variant-open-btn"
                        onClick={() => setSelectedTea(row)}
                      >
                        <span className="variant-title">
                          {formatFlush(row.flush)} · {formatValue(row.tea_type)}
                        </span>
                        <span className="variant-meta">
                          {flavors.length > 0 ? flavors.slice(0, 3).join(', ') : 'View tasting & brew details'}
                        </span>
                      </button>
                      <button
                        type="button"
                        className={`bookmark-btn ${isSaved ? 'saved' : ''}`}
                        aria-pressed={isSaved}
                        aria-label={isSaved ? 'Remove bookmark' : 'Save bookmark'}
                        onClick={() => onToggleBookmark(row)}
                      >
                        {isSaved ? '★' : '☆'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}
