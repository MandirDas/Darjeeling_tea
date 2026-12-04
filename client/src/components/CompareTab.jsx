import { useEffect, useId, useMemo, useState } from 'react';
import himalayaPeaksImg from '../assets/share/himalaya-peaks.png';
import iconCupImg from '../assets/share/icon-cup.png';
import iconLeafImg from '../assets/share/icon-leaf.png';
import iconTempImg from '../assets/share/icon-temp.png';
import iconTimeImg from '../assets/share/icon-time.png';
import teaHillTopImg from '../assets/share/tea-hill-top.png';
import teaSprigImg from '../assets/share/tea-sprig.png';
import {
  buildCompareInsights,
  formatLotOptionLabel,
  getCuratedMatchups,
} from '../utils/compare.js';
import { formatFlush, formatValue, getTeaKey, isUnverified } from '../utils/format.js';
import SeasonBadge from './SeasonBadge.jsx';
import TeaResultCard from './TeaResultCard.jsx';

function DuelCupThumb({ tea, alt }) {
  const [fallback, setFallback] = useState(false);
  const useFallback = isUnverified(tea?.image_url) || fallback;
  useEffect(() => {
    setFallback(false);
  }, [tea?.image_url]);

  return (
    <div className="duel-thumb-frame">
      <img
        src={useFallback ? teaSprigImg : tea.image_url}
        alt={useFallback ? `${alt} illustration` : alt}
        className={`duel-thumb-img ${useFallback ? 'is-sprig' : ''}`}
        loading="lazy"
        onError={() => setFallback(true)}
      />
    </div>
  );
}

function MiniSteepingCup({ color, sideLabel }) {
  const uid = useId().replace(/:/g, '');
  const strokeAccent = sideLabel === 'A' ? '#1f4d3a' : '#c97b12';
  return (
    <svg className="duel-cup-svg" viewBox="0 0 64 50" aria-hidden="true">
      <defs>
        <radialGradient id={`duel-liq-${uid}`} cx="42%" cy="38%" r="60%">
          <stop offset="0%" stopColor="#fff9e6" stopOpacity="0.6" />
          <stop offset="100%" stopColor={color || '#d98e04'} stopOpacity="0.96" />
        </radialGradient>
      </defs>
      <path d="M24 12 C22 8, 27 5, 25 1" fill="none" stroke="#859b8a" strokeWidth="1.4" strokeLinecap="round" className="tea-steam tea-steam-1" />
      <path d="M34 11 C32 7, 37 4, 35 1" fill="none" stroke={strokeAccent} strokeWidth="1.4" strokeLinecap="round" className="tea-steam tea-steam-2" />
      <ellipse cx="32" cy="41" rx="22" ry="6" fill="#f0ead8" stroke="#d5cbb6" strokeWidth="1" />
      <path d="M46 25 C53 25, 53 34, 45 35" fill="none" stroke="#d8cfbc" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M15 21 L47 21 C46 34, 41 41, 31 41 C21 41, 16 34, 15 21 Z" fill="#ffffff" stroke="#d2c8b4" strokeWidth="1.2" />
      <ellipse cx="31" cy="21" rx="16" ry="5.4" fill="#fbf7ec" stroke={strokeAccent} strokeWidth="1.2" />
      <ellipse cx="31" cy="21.5" rx="13.5" ry="4" fill={`url(#duel-liq-${uid})`} />
    </svg>
  );
}

function DualTasteButterflyBar({ label, valA, valB }) {
  return (
    <div className="duel-meter-row">
      <div className="duel-meter-nums">
        <span className="duel-num-a">{valA ? `${valA}/5` : 'Unrated'}</span>
        <span className="duel-meter-label">{label}</span>
        <span className="duel-num-b">{valB ? `${valB}/5` : 'Unrated'}</span>
      </div>
      <div className="duel-butterfly-track" aria-hidden="true">
        <div className="duel-half-left">
          {[5, 4, 3, 2, 1].map((step) => (
            <span
              key={`a-${step}`}
              className={`duel-seg is-a ${valA && step <= valA ? 'on' : ''}`}
            />
          ))}
        </div>
        <div className="duel-center-pin" />
        <div className="duel-half-right">
          {[1, 2, 3, 4, 5].map((step) => (
            <span
              key={`b-${step}`}
              className={`duel-seg is-b ${valB && step <= valB ? 'on' : ''}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function DualElevationOverlay({ insights, estateA, estateB }) {
  const uid = useId().replace(/:/g, '');
  const { rangeA, rangeB, elevA, elevB, higherTea } = insights;
  if (!rangeA && !rangeB) return null;

  const mapElevX = (m) => {
    const clamped = Math.max(300, Math.min(2300, m));
    return 52 + ((clamped - 300) / 2000) * 280;
  };
  const mapSlopeY = (m) => {
    const clamped = Math.max(300, Math.min(2300, m));
    return 94 - ((clamped - 300) / 2000) * 62;
  };

  return (
    <section className="compare-section-card">
      <div className="compare-sec-head">
        <h3 className="section-heading">Altitude Contrast</h3>
        {higherTea && higherTea !== 'tie' && (
          <span className="compare-verdict-pill">
            {higherTea === 'A' ? estateA : estateB} grows higher
          </span>
        )}
      </div>

      <div className="altitude-chart-wrap topo-atlas-stage" aria-hidden="true">
        <img src={teaHillTopImg} alt="" className="topo-backdrop-hill" />
        <svg className="altitude-svg topo-altitude-svg" viewBox="0 0 360 120" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id={`cmp-slope-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1f4d3a" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#1f4d3a" stopOpacity="0.03" />
            </linearGradient>
          </defs>

          {[
            { m: 900, label: '900m' },
            { m: 1800, label: '1,800m' },
          ].map((mark) => {
            const y = mapSlopeY(mark.m);
            return (
              <g key={mark.m}>
                <line x1="48" y1={y} x2="344" y2={y} className="alt-grid-line" />
                <text x="43" y={y + 3} textAnchor="end" className="alt-grid-label">
                  {mark.label}
                </text>
              </g>
            );
          })}

          <path d="M50 96 C95 82, 138 66, 178 72 C222 79, 258 42, 304 46 L346 44" fill="none" className="topo-iso-line" />
          <path d="M52 94 C118 82, 176 66, 232 52 C276 41, 308 34, 336 30 L346 34 L346 102 L52 102 Z" fill={`url(#cmp-slope-${uid})`} />
          <path d="M52 94 C118 82, 176 66, 232 52 C276 41, 308 34, 336 30 L346 34" fill="none" className="alt-ridge-stroke" />

          <text x="56" y="113" className="alt-place-label">Low Slopes (300m)</text>
          <text x="338" y="113" textAnchor="end" className="alt-place-label">High Ridge (2,200m)</text>

          {rangeA && (
            <g>
              <line x1={mapElevX(rangeA.mid)} y1={mapSlopeY(rangeA.mid)} x2={mapElevX(rangeA.mid)} y2="100" stroke="#1f4d3a" strokeWidth="1.4" strokeDasharray="3 3" />
              <circle cx={mapElevX(rangeA.mid)} cy={mapSlopeY(rangeA.mid)} r="7.5" fill="rgba(31,77,58,0.22)" />
              <circle cx={mapElevX(rangeA.mid)} cy={mapSlopeY(rangeA.mid)} r="4.5" fill="#1f4d3a" stroke="#ffffff" strokeWidth="1.4" />
            </g>
          )}
          {rangeB && (
            <g>
              <line x1={mapElevX(rangeB.mid)} y1={mapSlopeY(rangeB.mid)} x2={mapElevX(rangeB.mid)} y2="100" stroke="#d98e04" strokeWidth="1.4" strokeDasharray="3 3" />
              <circle cx={mapElevX(rangeB.mid)} cy={mapSlopeY(rangeB.mid)} r="7.5" fill="rgba(217,142,4,0.24)" />
              <circle cx={mapElevX(rangeB.mid)} cy={mapSlopeY(rangeB.mid)} r="4.5" fill="#d98e04" stroke="#ffffff" strokeWidth="1.4" />
            </g>
          )}
        </svg>
      </div>

      <div className="duel-elev-legend">
        <span className="legend-item is-a">
          <i className="legend-dot" /> <strong>{estateA}</strong>{' '}
          {elevA.elevation ? `${elevA.isRef ? '~' : ''}${elevA.elevation} m` : 'Unlisted'}
        </span>
        <span className="legend-item is-b">
          <i className="legend-dot" /> <strong>{estateB}</strong>{' '}
          {elevB.elevation ? `${elevB.isRef ? '~' : ''}${elevB.elevation} m` : 'Unlisted'}
        </span>
      </div>
    </section>
  );
}

export default function CompareTab({ teas, savedKeys = [], onToggleBookmark = null }) {
  const matchups = useMemo(() => getCuratedMatchups(teas), [teas]);
  const [indexA, setIndexA] = useState(0);
  const [indexB, setIndexB] = useState(1);
  const [activePreset, setActivePreset] = useState('');
  const [inspectTea, setInspectTea] = useState(null);

  useEffect(() => {
    if (teas.length < 2) return;
    if (matchups.length > 0 && !activePreset) {
      setIndexA(matchups[0].indexA);
      setIndexB(matchups[0].indexB);
      setActivePreset(matchups[0].id);
    }
  }, [teas, matchups, activePreset]);

  const savedSet = useMemo(() => new Set(savedKeys), [savedKeys]);

  if (inspectTea) {
    return (
      <div className="tab-stack">
        <button
          type="button"
          className="btn btn-secondary back-btn"
          onClick={() => setInspectTea(null)}
        >
          &larr; Back to Compare Studio
        </button>

        <TeaResultCard
          tea={inspectTea}
          teas={teas}
          sourceLabel="Compare Studio"
          isSaved={savedSet.has(getTeaKey(inspectTea))}
          onToggleBookmark={onToggleBookmark}
          onSelectTea={(nextTea) => setInspectTea(nextTea)}
        />
      </div>
    );
  }

  if (!Array.isArray(teas) || teas.length < 2) {
    return (
      <section className="card">
        <h2 className="card-title">Cup Compare Studio</h2>
        <p className="card-subtitle">At least two tea lots are needed to compare.</p>
      </section>
    );
  }

  const safeIdxA = Math.min(Math.max(0, indexA), teas.length - 1);
  const safeIdxB = Math.min(Math.max(0, indexB), teas.length - 1);
  const teaA = teas[safeIdxA];
  const teaB = teas[safeIdxB];
  const insights = buildCompareInsights(teaA, teaB, teas);

  function applyPreset(preset) {
    setIndexA(preset.indexA);
    setIndexB(preset.indexB);
    setActivePreset(preset.id);
  }

  function handleSwap() {
    setIndexA(safeIdxB);
    setIndexB(safeIdxA);
    setActivePreset('custom');
  }

  const hasQuadrantPlot =
    insights.strengthA &&
    insights.astringencyA &&
    insights.strengthB &&
    insights.astringencyB;
  const ptA = hasQuadrantPlot
    ? {
        x: 20 + ((insights.strengthA - 1) / 4) * 60,
        y: 80 - ((insights.astringencyA - 1) / 4) * 60,
      }
    : null;
  const ptB = hasQuadrantPlot
    ? {
        x: 20 + ((insights.strengthB - 1) / 4) * 60,
        y: 80 - ((insights.astringencyB - 1) / 4) * 60,
      }
    : null;

  return (
    <div className="tab-stack">
      <section className="card compare-hero-card">
        <div className="atlas-header-peaks" aria-hidden="true">
          <img src={himalayaPeaksImg} alt="" className="atlas-peaks-bg" />
        </div>

        <div className="atlas-head-row">
          <div>
            <h2 className="card-title">Tea Compare Studio</h2>
            <p className="card-subtitle compact-sub">
              Match any two gardens, harvest seasons, or leaf styles
            </p>
          </div>
          <span className="atlas-count-pill">{teas.length} lots</span>
        </div>

        {matchups.length > 0 && (
          <div className="compare-presets-row" role="group" aria-label="Featured matchups">
            {matchups.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`compare-preset-pill ${activePreset === m.id ? 'active' : ''}`}
                onClick={() => applyPreset(m)}
              >
                <span className="preset-pill-label">{m.label}</span>
              </button>
            ))}
          </div>
        )}

        <div className="compare-dual-selectors">
          <label className="compare-select-box is-a">
            <span className="select-side-badge">Cup A</span>
            <select
              aria-label="Choose Cup A"
              value={safeIdxA}
              onChange={(e) => {
                setIndexA(Number(e.target.value));
                setActivePreset('custom');
              }}
            >
              {teas.map((t, i) => (
                <option key={`a-${getTeaKey(t)}-${i}`} value={i}>
                  {formatLotOptionLabel(t)}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="compare-swap-btn"
            aria-label="Swap Cup A and Cup B"
            title="Swap sides"
            onClick={handleSwap}
          >
            ⇄
          </button>

          <label className="compare-select-box is-b">
            <span className="select-side-badge">Cup B</span>
            <select
              aria-label="Choose Cup B"
              value={safeIdxB}
              onChange={(e) => {
                setIndexB(Number(e.target.value));
                setActivePreset('custom');
              }}
            >
              {teas.map((t, i) => (
                <option key={`b-${getTeaKey(t)}-${i}`} value={i}>
                  {formatLotOptionLabel(t)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {insights && (
        <>
          {/* Module 1: Visual Duel Stage (Packets + Live Tinted Cups) */}
          <section className="card compare-duel-card" aria-label="Cup visual duel">
            <div className="duel-grid">
              <div className="duel-pane is-a">
                <DuelCupThumb tea={teaA} alt={`${teaA.estate} packet`} />
                <span className="duel-flush-badge">{formatFlush(teaA.flush)}</span>
                <h3 className="duel-estate-name">{formatValue(teaA.estate)}</h3>
                <span className="duel-type-sub">{formatValue(teaA.tea_type)}</span>
                <SeasonBadge flush={teaA.flush} compact />
                <div className="duel-cup-visual">
                  <MiniSteepingCup color={insights.swatchA} sideLabel="A" />
                  <span className="duel-liquor-label">{insights.liquorLabelA}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm duel-open-btn"
                  onClick={() => setInspectTea(teaA)}
                >
                  Open Cup A &rarr;
                </button>
              </div>

              <div className="duel-vs-divider" aria-hidden="true">
                <span className="duel-vs-badge">VS</span>
              </div>

              <div className="duel-pane is-b">
                <DuelCupThumb tea={teaB} alt={`${teaB.estate} packet`} />
                <span className="duel-flush-badge is-b">{formatFlush(teaB.flush)}</span>
                <h3 className="duel-estate-name">{formatValue(teaB.estate)}</h3>
                <span className="duel-type-sub">{formatValue(teaB.tea_type)}</span>
                <SeasonBadge flush={teaB.flush} compact />
                <div className="duel-cup-visual">
                  <MiniSteepingCup color={insights.swatchB} sideLabel="B" />
                  <span className="duel-liquor-label">{insights.liquorLabelB}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm duel-open-btn"
                  onClick={() => setInspectTea(teaB)}
                >
                  Open Cup B &rarr;
                </button>
              </div>
            </div>
          </section>

          {/* Module 2: Overlaid Quadrant & Opposing Strength/Astringency Butterfly Meters */}
          <section className="card compare-sensory-card" aria-label="Sensory balance comparison">
            <div className="compare-sec-head">
              <h3 className="section-heading">Cup Balance</h3>
              {insights.strongerTea && insights.strongerTea !== 'tie' && (
                <span className="compare-verdict-pill">
                  {insights.strongerTea === 'A' ? teaA.estate : teaB.estate} has fuller body
                </span>
              )}
            </div>

            <div className={`duel-sensory-layout ${ptA && ptB ? 'with-quadrant' : ''}`}>
              <div className="duel-meters-stack">
                <DualTasteButterflyBar
                  label="Strength"
                  valA={insights.strengthA}
                  valB={insights.strengthB}
                />
                <DualTasteButterflyBar
                  label="Astringency"
                  valA={insights.astringencyA}
                  valB={insights.astringencyB}
                />
              </div>

              {ptA && ptB && (
                <div className="duel-quadrant-wrap" aria-hidden="true">
                  <svg className="duel-quadrant-svg" viewBox="0 0 100 100">
                    <rect x="12" y="12" width="76" height="76" rx="12" className="compass-bg" />
                    <line x1="50" y1="14" x2="50" y2="86" className="compass-axis" />
                    <line x1="14" y1="50" x2="86" y2="50" className="compass-axis" />
                    <circle cx="50" cy="50" r="24" className="compass-ring" />
                    <line
                      x1={ptA.x}
                      y1={ptA.y}
                      x2={ptB.x}
                      y2={ptB.y}
                      stroke="#8a9688"
                      strokeWidth="1.2"
                      strokeDasharray="3 2"
                    />
                    <circle cx={ptA.x} cy={ptA.y} r="7.5" fill="rgba(31,77,58,0.22)" />
                    <circle cx={ptA.x} cy={ptA.y} r="4.3" fill="#1f4d3a" stroke="#ffffff" strokeWidth="1.2" />
                    <circle cx={ptB.x} cy={ptB.y} r="7.5" fill="rgba(217,142,4,0.24)" />
                    <circle cx={ptB.x} cy={ptB.y} r="4.3" fill="#d98e04" stroke="#ffffff" strokeWidth="1.2" />
                    <text x="50" y="9" textAnchor="middle" className="compass-label">BRISK</text>
                    <text x="50" y="97" textAnchor="middle" className="compass-label">SMOOTH</text>
                    <text x="7" y="52" textAnchor="middle" className="compass-label" transform="rotate(-90 7 52)">LIGHT</text>
                    <text x="94" y="52" textAnchor="middle" className="compass-label" transform="rotate(90 94 52)">BOLD</text>
                  </svg>
                </div>
              )}
            </div>

            {/* Flavour Contrast Strip */}
            <div className="duel-flavor-contrast">
              <div className="duel-flavor-col is-a">
                <span className="field-label">{teaA.estate} Notes</span>
                <p className="duel-flavor-italic">
                  {(insights.uniqueA.length > 0 ? insights.uniqueA : insights.sharedFlavors).join(' · ') || 'Unlisted'}
                </p>
              </div>
              {insights.sharedFlavors.length > 0 && (
                <div className="duel-shared-pill">
                  <span>Shared: {insights.sharedFlavors.slice(0, 2).join(', ')}</span>
                </div>
              )}
              <div className="duel-flavor-col is-b">
                <span className="field-label">{teaB.estate} Notes</span>
                <p className="duel-flavor-italic">
                  {(insights.uniqueB.length > 0 ? insights.uniqueB : insights.sharedFlavors).join(' · ') || 'Unlisted'}
                </p>
              </div>
            </div>
          </section>

          {/* Module 3: Overlaid Altitude Topography */}
          <DualElevationOverlay
            insights={insights}
            estateA={teaA.estate}
            estateB={teaB.estate}
          />

          {/* Module 4: Brewing Prep Comparison Tray */}
          <section className="card compare-brew-card" aria-label="Brewing specifications contrast">
            <div className="brew-head-row">
              <div className="brew-head-title">
                <img src={iconCupImg} alt="" className="brew-head-icon-img" aria-hidden="true" />
                <h3 className="section-heading">Side-by-Side Brew Dial</h3>
              </div>
            </div>

            <div className="duel-brew-matrix">
              <div className="duel-brew-line">
                <span className={`duel-brew-val is-a ${insights.brewA.tempIsRef ? 'is-ref' : ''}`}>
                  {insights.brewA.tempIsRef ? `~${insights.brewA.temp}°C` : `${insights.brewA.temp}°C`}
                </span>
                <span className="duel-brew-center">
                  <img src={iconTempImg} alt="" className="duel-brew-icon" aria-hidden="true" />
                  Temp
                </span>
                <span className={`duel-brew-val is-b ${insights.brewB.tempIsRef ? 'is-ref' : ''}`}>
                  {insights.brewB.tempIsRef ? `~${insights.brewB.temp}°C` : `${insights.brewB.temp}°C`}
                </span>
              </div>

              <div className="duel-brew-line">
                <span className={`duel-brew-val is-a ${insights.brewA.timeIsRef ? 'is-ref' : ''}`}>
                  {insights.brewA.timeIsRef ? `~${insights.brewA.time}m` : `${insights.brewA.time}m`}
                </span>
                <span className="duel-brew-center">
                  <img src={iconTimeImg} alt="" className="duel-brew-icon" aria-hidden="true" />
                  Steep
                </span>
                <span className={`duel-brew-val is-b ${insights.brewB.timeIsRef ? 'is-ref' : ''}`}>
                  {insights.brewB.timeIsRef ? `~${insights.brewB.time}m` : `${insights.brewB.time}m`}
                </span>
              </div>

              <div className="duel-brew-line">
                <span className={`duel-brew-val is-a ${insights.brewA.gramsIsRef ? 'is-ref' : ''}`}>
                  {insights.brewA.gramsIsRef ? `~${insights.brewA.grams}g` : `${insights.brewA.grams}g`}
                </span>
                <span className="duel-brew-center">
                  <img src={iconLeafImg} alt="" className="duel-brew-icon" aria-hidden="true" />
                  Leaf
                </span>
                <span className={`duel-brew-val is-b ${insights.brewB.gramsIsRef ? 'is-ref' : ''}`}>
                  {insights.brewB.gramsIsRef ? `~${insights.brewB.grams}g` : `${insights.brewB.grams}g`}
                </span>
              </div>
            </div>

            {(insights.brewA.hasAnyRef || insights.brewB.hasAnyRef) && (
              <p className="brew-ref-note">
                Values marked with ~ follow Darjeeling Flush Guide baselines where pack metrics are unlisted.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
