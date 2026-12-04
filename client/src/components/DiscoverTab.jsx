import { useMemo, useState } from 'react';
import himalayaPeaksImg from '../assets/share/himalaya-peaks.png';
import teaHillTopImg from '../assets/share/tea-hill-top.png';
import teaSprigImg from '../assets/share/tea-sprig.png';
import { buildEstateGroups } from '../utils/discover.js';
import { cleanDomainLabel, getEffectiveBrewSpecs } from '../utils/flushGuide.js';
import {
  formatFlush,
  formatList,
  formatValue,
  getLiquorSwatchColor,
  getTeaKey,
  isUnverified,
  toRating,
} from '../utils/format.js';
import { BuyLocalCard, WhereToBuySection } from './CommunityPanels.jsx';
import SeasonBadge from './SeasonBadge.jsx';
import TeaResultCard from './TeaResultCard.jsx';

const FLUSH_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'first', label: 'First' },
  { id: 'second', label: 'Second' },
  { id: 'autumn', label: 'Autumn' },
];

const STRENGTH_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'mild', label: 'Mild (1–2)' },
  { id: 'medium', label: 'Medium (3)' },
  { id: 'bold', label: 'Bold (4–5)' },
];

function EstateThumb({ src, alt }) {
  const [fallback, setFallback] = useState(false);
  const useFallback = isUnverified(src) || fallback;
  return (
    <img
      src={useFallback ? teaSprigImg : src}
      alt={useFallback ? `${alt} illustration` : alt}
      className={`discover-thumb ${useFallback ? 'is-botanical' : ''}`}
      loading="lazy"
      onError={() => setFallback(true)}
    />
  );
}

export default function DiscoverTab({ teas, places = [], savedKeys, onToggleBookmark }) {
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
          &larr; Back to {selectedEstateName || 'Gardens'}
        </button>

        <TeaResultCard
          tea={selectedTea}
          teas={teas}
          places={places}
          sourceLabel="Garden Atlas"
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
          &larr; All Tea Gardens
        </button>

        <section className="card discover-detail-card">
          <div className="atlas-detail-horizon" aria-hidden="true">
            <img src={himalayaPeaksImg} alt="" className="atlas-peaks-img" />
            <img src={teaHillTopImg} alt="" className="atlas-hill-overlay" />
          </div>

          <div className="discover-head">
            <EstateThumb src={activeEstateGroup.imageUrl} alt={`${activeEstateGroup.estate} packet`} />
            <div className="discover-head-info">
              <div className="discover-title-row">
                <h2 className="estate-title">{activeEstateGroup.estate}</h2>
                {activeEstateGroup.displayElevation && (
                  <span className="elevation-pill-badge inline-elev">
                    {activeEstateGroup.elevationIsRef ? '~' : ''}
                    {activeEstateGroup.displayElevation} m ASL
                  </span>
                )}
              </div>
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
            {activeEstateGroup.heritageFacts?.length > 0 && (
              <div className="heritage-facts-row">
                {activeEstateGroup.heritageFacts.map((fact) => (
                  <span key={fact.label} className="heritage-fact-chip">
                    <span className="heritage-fact-dot" aria-hidden="true" />
                    {fact.label}
                  </span>
                ))}
              </div>
            )}
            <blockquote className="estate-story-quote">
              <p className="story-text">
                {activeEstateGroup.story || 'Verified estate history not available yet.'}
              </p>
            </blockquote>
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
            <h3 className="section-heading">Harvest Lots ({activeEstateGroup.rows.length})</h3>
            {activeEstateGroup.rows.map((row, idx) => {
              const rowKey = getTeaKey(row);
              const isSaved = savedSet.has(rowKey);
              const flavors = formatList(row.flavor_notes);
              const strength = toRating(row.strength_1to5);
              const swatch = getLiquorSwatchColor(row.liquor_color);
              const brewSpecs = getEffectiveBrewSpecs(row);
              return (
                <div key={`${rowKey}-${idx}`} className="variant-row">
                  <button
                    type="button"
                    className="variant-open-btn"
                    onClick={() => setSelectedTea(row)}
                  >
                    <span className="variant-title-line">
                      {swatch && (
                        <span
                          className="liquor-swatch"
                          style={{ backgroundColor: swatch }}
                          aria-hidden="true"
                        />
                      )}
                      <span className="variant-title">
                        {formatFlush(row.flush)} · {formatValue(row.tea_type)}
                      </span>
                    </span>
                    <div className="variant-visual-stats">
                      {strength && (
                        <span className="mini-stat-chip">
                          <span className="mini-stat-dots" aria-hidden="true">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <span key={n} className={`c-pip ${n <= strength ? 'on' : ''}`} />
                            ))}
                          </span>
                          {strength}/5
                        </span>
                      )}
                      <span className={`mini-stat-chip ${brewSpecs.tempIsRef ? 'is-ref' : ''}`}>
                        {brewSpecs.tempIsRef ? `~${brewSpecs.temp}°C` : `${brewSpecs.temp}°C`}
                      </span>
                      <span className={`mini-stat-chip ${brewSpecs.timeIsRef ? 'is-ref' : ''}`}>
                        {brewSpecs.timeIsRef ? `~${brewSpecs.time}m` : `${brewSpecs.time}m`}
                      </span>
                      <SeasonBadge flush={row.flush} compact />
                    </div>
                    {flavors.length > 0 && (
                      <span className="variant-meta variant-flavors-italic">
                        {flavors.slice(0, 3).join(' · ')}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    className={`variant-heart-btn ${isSaved ? 'saved' : ''}`}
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

          <WhereToBuySection places={places} estate={activeEstateGroup.estate} />

          <footer className="sources-row estate-detail-sources">
            <span className="field-label">Verified Sources</span>
            {activeEstateGroup.sources.length > 0 ? (
              <div className="source-pill-list">
                {activeEstateGroup.sources.map((url) => (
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
              <span className="muted-inline">Not available</span>
            )}
          </footer>
        </section>
      </div>
    );
  }

  return (
    <div className="tab-stack">
      <section className="card atlas-header-card">
        <div className="atlas-header-peaks" aria-hidden="true">
          <img src={himalayaPeaksImg} alt="" className="atlas-peaks-bg" />
        </div>
        <div className="atlas-head-row">
          <div>
            <h2 className="card-title">Garden Atlas</h2>
            <p className="card-subtitle compact-sub">Filter Darjeeling estates by harvest or body</p>
          </div>
          <span className="atlas-count-pill">{estateGroups.length} estates</span>
        </div>

        <input
          type="search"
          className="discover-search"
          placeholder="Search estate, muscatel, peach..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <div className="filter-group">
          <span className="field-label">Harvest Flush</span>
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
          <span className="field-label">Body &amp; Strength</span>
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
            <svg className="atlas-card-topo" viewBox="0 0 220 90" preserveAspectRatio="none" aria-hidden="true">
              <path d="M10 85 C55 52, 95 66, 138 36 C170 14, 198 24, 224 8" fill="none" stroke="rgba(31,77,58,0.09)" strokeWidth="1.2" />
              <path d="M40 92 C86 64, 128 72, 166 44 C190 28, 210 30, 224 20" fill="none" stroke="rgba(217,142,4,0.12)" strokeWidth="1" />
            </svg>
            <div className="discover-head">
              <EstateThumb src={group.imageUrl} alt={`${group.estate} packet`} />
              <div className="discover-head-info">
                <div className="discover-title-row">
                  <h3 className="estate-title">{group.estate}</h3>
                  {group.displayElevation && (
                    <span className="elevation-pill-badge">
                      {group.elevationIsRef ? '~' : ''}
                      {group.displayElevation} m
                    </span>
                  )}
                </div>

                <div className="discover-flush-strip">
                  {group.flushes.map((f) => (
                    <span key={f} className="flush-mini-pill">
                      {f.charAt(0).toUpperCase() + f.slice(1)}
                    </span>
                  ))}
                  <SeasonBadge flushes={group.flushes} compact />
                </div>

                <div className="discover-sensory-preview">
                  {group.dominantSwatch && (
                    <span
                      className="liquor-swatch"
                      style={{ backgroundColor: group.dominantSwatch }}
                      aria-hidden="true"
                    />
                  )}
                  {group.avgStrength && (
                    <span className="mini-stat-dots" aria-label={`Average strength ${group.avgStrength} of 5`}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <span key={n} className={`c-pip ${n <= group.avgStrength ? 'on' : ''}`} />
                      ))}
                    </span>
                  )}
                  <span className="discover-flavor-line">
                    {group.topFlavors?.length > 0
                      ? group.topFlavors.join(' · ')
                      : group.heritageFacts?.[0]?.label || `${group.rows.length} verified lots`}
                  </span>
                </div>
              </div>
            </div>
          </button>
        ))
      )}

      <WhereToBuySection places={places} id="discover-places" />
      <BuyLocalCard id="discover-buy-local" />
    </div>
  );
}
