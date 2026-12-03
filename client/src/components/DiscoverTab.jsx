import { useMemo, useState } from 'react';
import { buildEstateGroups } from '../utils/discover.js';
import {
  formatFlush,
  formatList,
  formatValue,
  getTeaKey,
  isUnverified,
  toRating,
} from '../utils/format.js';
import SeasonBadge from './SeasonBadge.jsx';
import TeaResultCard from './TeaResultCard.jsx';

const FLUSH_FILTERS = [
  { id: 'all', label: 'All Flushes' },
  { id: 'first', label: 'First' },
  { id: 'second', label: 'Second' },
  { id: 'autumn', label: 'Autumn' },
];

const STRENGTH_FILTERS = [
  { id: 'all', label: 'All Strengths' },
  { id: 'mild', label: 'Mild (1–2)' },
  { id: 'medium', label: 'Medium (3)' },
  { id: 'bold', label: 'Bold (4–5)' },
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
  const [flushFilter, setFlushFilter] = useState('all');
  const [strengthFilter, setStrengthFilter] = useState('all');
  const [selectedEstateName, setSelectedEstateName] = useState('');
  const [selectedTea, setSelectedTea] = useState(null);

  const savedSet = useMemo(() => new Set(savedKeys), [savedKeys]);

  const estateGroups = useMemo(
    () => buildEstateGroups(teas, { flush: flushFilter, strength: strengthFilter, query }),
    [teas, flushFilter, strengthFilter, query]
  );

  // When viewing an estate page, show all rows for that estate from the full catalog
  const activeEstateGroup = useMemo(() => {
    if (!selectedEstateName) return null;
    return buildEstateGroups(teas).find((g) => g.estate === selectedEstateName) || null;
  }, [teas, selectedEstateName]);

  if (selectedTea) {
    return (
      <div className="tab-stack">
        <button
          type="button"
          className="btn btn-secondary back-btn"
          onClick={() => setSelectedTea(null)}
        >
          &larr; Back to {selectedEstateName || 'Estates'}
        </button>

        <TeaResultCard
          tea={selectedTea}
          sourceLabel="Estate Guide"
          isSaved={savedSet.has(getTeaKey(selectedTea))}
          onToggleBookmark={onToggleBookmark}
          onSelectTea={(nextTea) => {
            setSelectedEstateName(nextTea.estate || '');
            setSelectedTea(nextTea);
          }}
        />
      </div>
    );
  }

  if (activeEstateGroup) {
    return (
      <div className="tab-stack">
        <button
          type="button"
          className="btn btn-secondary back-btn"
          onClick={() => setSelectedEstateName('')}
        >
          &larr; All Tea Estates
        </button>

        <section className="card">
          <div className="discover-head">
            <EstateThumb src={activeEstateGroup.imageUrl} alt={`${activeEstateGroup.estate} packet`} />
            <div className="discover-head-info">
              <h2 className="estate-title">{activeEstateGroup.estate}</h2>
              <p className="elevation-tag">
                Elevation:{' '}
                {activeEstateGroup.elevation ? `${activeEstateGroup.elevation} m` : 'Not available'}
              </p>
              <div className="chip-row estate-flushes">
                {activeEstateGroup.flushes.map((f) => (
                  <span key={f} className="flush-pill">
                    {formatFlush(f)}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="story-box estate-detail-story">
            <h3 className="section-heading">Estate Story</h3>
            <p className="story-text">
              {activeEstateGroup.story || 'Verified estate history not available yet.'}
            </p>
            {activeEstateGroup.mapUrl && (
              <div className="map-link-row">
                <a
                  href={activeEstateGroup.mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary btn-sm map-btn"
                >
                  View Estate on Map ↗
                </a>
              </div>
            )}
          </div>

          <div className="discover-variants">
            <h3 className="section-heading">Available Harvests ({activeEstateGroup.rows.length})</h3>
            {activeEstateGroup.rows.map((row, idx) => {
              const rowKey = getTeaKey(row);
              const isSaved = savedSet.has(rowKey);
              const flavors = formatList(row.flavor_notes);
              const strength = toRating(row.strength_1to5);
              return (
                <div key={`${rowKey}-${idx}`} className="variant-row">
                  <button
                    type="button"
                    className="variant-open-btn"
                    onClick={() => setSelectedTea(row)}
                  >
                    <span className="variant-title">
                      {formatFlush(row.flush)} · {formatValue(row.tea_type)}
                      {strength ? ` · Strength ${strength}/5` : ''}
                    </span>
                    <span className="variant-meta">
                      {flavors.length > 0 ? flavors.slice(0, 4).join(', ') : 'View tasting & brew details'}
                    </span>
                    <SeasonBadge flush={row.flush} compact />
                  </button>
                  <button
                    type="button"
                    className={`bookmark-btn ${isSaved ? 'saved' : ''}`}
                    aria-pressed={isSaved}
                    aria-label={isSaved ? 'Remove bookmark' : 'Save tea bookmark'}
                    onClick={() => onToggleBookmark(row)}
                  >
                    {isSaved ? '♥' : '♡'}
                  </button>
                </div>
              );
            })}
          </div>

          <footer className="sources-row estate-detail-sources">
            <span className="field-label">Sources: </span>
            {activeEstateGroup.sources.length > 0 ? (
              <span className="source-links">
                {activeEstateGroup.sources.map((url, idx) => (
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
        </section>
      </div>
    );
  }

  return (
    <div className="tab-stack">
      <section className="card">
        <h2 className="card-title">Discover Tea Estates</h2>
        <p className="card-subtitle">
          Explore Darjeeling gardens, elevations, and stories. Tap any estate to view its flushes and map.
        </p>

        <input
          type="search"
          className="discover-search"
          placeholder="Search estate, flavor (e.g. muscatel), or story..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <div className="filter-group">
          <span className="field-label">Flush</span>
          <div className="chip-row discover-filters" role="group" aria-label="Filter by flush">
            {FLUSH_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`lang-pill ${flushFilter === f.id ? 'active' : ''}`}
                onClick={() => setFlushFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <span className="field-label">Strength</span>
          <div className="chip-row discover-filters" role="group" aria-label="Filter by strength">
            {STRENGTH_FILTERS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`lang-pill ${strengthFilter === s.id ? 'active' : ''}`}
                onClick={() => setStrengthFilter(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {estateGroups.length === 0 ? (
        <section className="card">
          <p className="card-subtitle">No estates match your current search or filters.</p>
        </section>
      ) : (
        estateGroups.map((group) => (
          <button
            key={group.estate}
            type="button"
            className="card discover-card estate-summary-btn"
            onClick={() => setSelectedEstateName(group.estate)}
          >
            <div className="discover-head">
              <EstateThumb src={group.imageUrl} alt={`${group.estate} packet`} />
              <div className="discover-head-info">
                <div className="story-header">
                  <h3 className="estate-title">{group.estate}</h3>
                  <span className="elevation-tag">
                    {group.elevation ? `${group.elevation} m` : 'Elevation N/A'}
                  </span>
                </div>
                <div className="chip-row estate-flushes">
                  {group.flushes.map((f) => (
                    <span key={f} className="flush-pill">
                      {formatFlush(f)}
                    </span>
                  ))}
                </div>
                <SeasonBadge flushes={group.flushes} />
                <p className="discover-story one-line-story">
                  {group.story || 'Verified estate history not available yet.'}
                </p>
              </div>
            </div>
          </button>
        ))
      )}
    </div>
  );
}
