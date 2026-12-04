import { useEffect, useId, useState } from 'react';
import himalayaPeaksImg from '../assets/share/himalaya-peaks.png';
import iconCupImg from '../assets/share/icon-cup.png';
import iconLeafImg from '../assets/share/icon-leaf.png';
import iconTempImg from '../assets/share/icon-temp.png';
import iconTimeImg from '../assets/share/icon-time.png';
import iconVerifiedImg from '../assets/share/icon-verified.png';
import teaHillTopImg from '../assets/share/tea-hill-top.png';
import {
  calculateCupLeafGrams,
  extractHeritageFacts,
  getEffectiveBrewSpecs,
  getStandardFlushProfile,
  resolveEstateElevation,
  resolveEstateStory,
} from '../utils/flushGuide.js';
import { formatFlush, isUnverified, parseNumericRange, toRating } from '../utils/format.js';

function getSeasonPalette(flush, dark) {
  const f = String(flush || '').toLowerCase();
  if (dark) {
    return {
      skyTop: '#0d2119',
      skyBottom: '#1c3c2f',
      orbColor: '#f7e8c9',
      orbGlow: 'rgba(247, 232, 201, 0.22)',
      mistColor: '#8eb8a3',
      viaductStone: '#254537',
      viaductArch: '#11261d',
      railColor: '#d98e04',
      locoMain: '#286475',
      locoTrim: '#d98e04',
      coachBody: '#e8dfc9',
      windowGlow: '#fde68a',
    };
  }
  if (f === 'second') {
    return {
      skyTop: '#f5e1be',
      skyBottom: '#fbf4e3',
      orbColor: '#e08e16',
      orbGlow: 'rgba(224, 142, 22, 0.22)',
      mistColor: '#ffffff',
      viaductStone: '#a29885',
      viaductArch: '#efe7d5',
      railColor: '#4c463b',
      locoMain: '#1f4e5f',
      locoTrim: '#d98e04',
      coachBody: '#faf5e9',
      windowGlow: '#fff4cf',
    };
  }
  if (f === 'autumn') {
    return {
      skyTop: '#e7dfd1',
      skyBottom: '#f7efe1',
      orbColor: '#c97423',
      orbGlow: 'rgba(201, 116, 35, 0.2)',
      mistColor: '#ffffff',
      viaductStone: '#998d7c',
      viaductArch: '#ebe2d1',
      railColor: '#443e36',
      locoMain: '#1f4e5f',
      locoTrim: '#d98e04',
      coachBody: '#faf5e9',
      windowGlow: '#ffefc8',
    };
  }
  return {
    skyTop: '#d7ebdf',
    skyBottom: '#fbf6e7',
    orbColor: '#e5a425',
    orbGlow: 'rgba(229, 164, 37, 0.22)',
    mistColor: '#ffffff',
    viaductStone: '#9a9685',
    viaductArch: '#ece6d6',
    railColor: '#3f453d',
    locoMain: '#1f4e5f',
    locoTrim: '#d98e04',
    coachBody: '#faf5e9',
    windowGlow: '#fff7d8',
  };
}

export function DarjeelingRailwayBanner({
  estate,
  flush,
  flushLabel,
  elevationM,
  dark = false,
}) {
  const uid = useId().replace(/:/g, '');
  const p = getSeasonPalette(flush, dark);
  const elevRange = parseNumericRange(elevationM);
  const trailLabel = elevRange
    ? `${elevRange.isRange ? `${elevRange.min}–${elevRange.max}` : elevRange.min}m Ridge`
    : 'DHR Trail · Ghum';

  return (
    <div
      className="dhr-hero-banner"
      style={{ background: `linear-gradient(180deg, ${p.skyTop} 0%, ${p.skyBottom} 100%)` }}
      aria-hidden="true"
    >
      {/* Painterly Watercolor Himalayan Ridge & Tea Hill Backdrop */}
      <img src={himalayaPeaksImg} alt="" className="dhr-backdrop-peaks" />
      <img src={teaHillTopImg} alt="" className="dhr-backdrop-hill" />

      {/* Topographic Contour Lines + Animated Toy Train Foreground */}
      <svg
        className="dhr-hero-svg"
        viewBox="0 0 380 124"
        preserveAspectRatio="xMidYMid slice"
        role="img"
      >
        <defs>
          <linearGradient id={`beam-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#fde68a" stopOpacity={dark ? '0.62' : '0.16'} />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
          </linearGradient>
          <clipPath id={`clip-${uid}`}>
            <rect x="0" y="0" width="380" height="124" rx="14" />
          </clipPath>
        </defs>

        <g clipPath={`url(#clip-${uid})`}>
          {/* Warm Sun or Starlit Crescent */}
          {dark ? (
            <g fill="#faf5e9" opacity="0.72">
              <circle cx="44" cy="20" r="1.1" className="dhr-star" />
              <circle cx="102" cy="14" r="0.9" />
              <circle cx="158" cy="24" r="1.2" className="dhr-star dhr-star-delay" />
              <circle cx="242" cy="16" r="1" />
              <circle cx="294" cy="26" r="1.1" className="dhr-star" />
            </g>
          ) : null}

          <circle cx="326" cy="28" r="20" fill={p.orbGlow} />
          {dark ? (
            <path d="M330 18a10 10 0 1 0 7 17 8.5 8.5 0 1 1-7-17z" fill={p.orbColor} />
          ) : (
            <circle cx="326" cy="28" r="9.5" fill={p.orbColor} opacity="0.9" />
          )}

          {/* Topographic Ridge Contour Hairlines */}
          <path
            d="M-10 68 Q75 44 170 64 T390 54"
            fill="none"
            stroke={dark ? 'rgba(250,245,233,0.16)' : 'rgba(31,77,58,0.18)'}
            strokeWidth="1"
            strokeDasharray="5 4"
          />
          <path
            d="M-10 80 Q105 56 215 74 T390 66"
            fill="none"
            stroke={dark ? 'rgba(217,142,4,0.22)' : 'rgba(217,142,4,0.28)'}
            strokeWidth="1"
          />

          {/* Drifting translucent valley mist ribbon */}
          <g className="dhr-mist-layer">
            <path
              d="M-30 62 Q30 52 95 62 T230 60 T390 62 L390 80 L-30 80 Z"
              fill={p.mistColor}
              opacity={dark ? '0.1' : '0.32'}
            />
          </g>

          {/* Batasia Loop Viaduct */}
          <rect x="0" y="92" width="380" height="32" fill={p.viaductStone} opacity="0.92" />
          {[14, 88, 162, 236, 310].map((ax) => (
            <path
              key={ax}
              d={`M${ax} 124 L${ax} 109 A24 14 0 0 1 ${ax + 48} 109 L${ax + 48} 124 Z`}
              fill={p.viaductArch}
              opacity="0.88"
            />
          ))}
          <rect x="0" y="90" width="380" height="3" fill={p.railColor} opacity="0.88" />
          <line
            x1="0"
            y1="91.5"
            x2="380"
            y2="91.5"
            stroke="#fff7e2"
            strokeWidth="1"
            strokeDasharray="4 6"
            opacity="0.45"
          />

          {/* Animated DHR Heritage Toy Train */}
          <g className="dhr-train-group" transform="translate(0, 2)">
            <polygon points="103,72 172,64 172,88 103,79" fill={`url(#beam-${uid})`} />
            <circle cx="91" cy="54" r="3.5" fill="#ffffff" opacity="0.82" className="dhr-steam dhr-steam-1" />
            <circle cx="84" cy="48" r="4.6" fill="#ffffff" opacity="0.72" className="dhr-steam dhr-steam-2" />
            <circle cx="76" cy="42" r="5.5" fill="#ffffff" opacity="0.58" className="dhr-steam dhr-steam-3" />

            <g>
              <rect x="44" y="81" width="7" height="2" fill={p.railColor} />
              <path d="M2 65 Q24 61 46 65 L46 67 L2 67 Z" fill={p.locoMain} />
              <rect x="3" y="67" width="42" height="9" rx="1" fill={p.coachBody} />
              <rect x="3" y="75" width="42" height="8" rx="1" fill="#1f4d3a" />
              <rect x="3" y="74.5" width="42" height="1.5" fill={p.locoTrim} />
              <rect x="7" y="69" width="7.5" height="4.5" rx="1" fill={p.windowGlow} stroke={p.locoMain} strokeWidth="0.7" />
              <rect x="19" y="69" width="9" height="4.5" rx="1" fill={p.windowGlow} stroke={p.locoMain} strokeWidth="0.7" />
              <rect x="32.5" y="69" width="7.5" height="4.5" rx="1" fill={p.windowGlow} stroke={p.locoMain} strokeWidth="0.7" />
              <g className="dhr-wheel-spin">
                <circle cx="12" cy="85" r="3.4" fill={p.railColor} stroke={p.locoTrim} strokeWidth="1" />
                <line x1="9.5" y1="85" x2="14.5" y2="85" stroke="#fff" strokeWidth="0.7" />
              </g>
              <g className="dhr-wheel-spin">
                <circle cx="36" cy="85" r="3.4" fill={p.railColor} stroke={p.locoTrim} strokeWidth="1" />
                <line x1="33.5" y1="85" x2="38.5" y2="85" stroke="#fff" strokeWidth="0.7" />
              </g>
            </g>

            <g transform="translate(50, 0)">
              <rect x="1" y="79" width="49" height="4" rx="1" fill="#8f2d22" />
              <polygon points="49,79 56,86 49,86" fill={p.railColor} />
              <path d="M1 61 L20 61 L20 79 L2 79 Z" fill={p.locoMain} />
              <path d="M0 60 Q11 57 22 60 L21 62 L0 62 Z" fill="#173a47" />
              <rect x="6" y="64" width="9" height="6" rx="1.5" fill={p.windowGlow} />
              <rect x="20" y="67" width="27" height="12" rx="2" fill={p.locoMain} />
              <rect x="26" y="67" width="1.6" height="12" fill={p.locoTrim} />
              <rect x="36" y="67" width="1.6" height="12" fill={p.locoTrim} />
              <path d="M29 67 A3.2 3.2 0 0 1 35 67 Z" fill={p.locoTrim} />
              <path d="M39 67 L40 57 L45 57 L44 67 Z" fill="#1b262c" />
              <rect x="39.2" y="56" width="6.5" height="2" rx="0.8" fill={p.locoTrim} />
              <rect x="47" y="70" width="3.5" height="4" rx="1" fill={p.locoTrim} />
              <circle cx="50.5" cy="72" r="1.7" fill="#fff3b0" />
              {[9, 24, 39].map((wx) => (
                <g key={wx} className="dhr-wheel-spin">
                  <circle cx={wx} cy="84.5" r="4" fill="#1b262c" stroke={p.locoTrim} strokeWidth="1.2" />
                  <line x1={wx - 2.8} y1="84.5" x2={wx + 2.8} y2="84.5" stroke="#f7e8c9" strokeWidth="0.7" />
                  <line x1={wx} y1="81.7" x2={wx} y2="87.3" stroke="#f7e8c9" strokeWidth="0.7" />
                </g>
              ))}
              <line
                x1="9"
                y1="85.2"
                x2="39"
                y2="85.2"
                stroke="#f7e8c9"
                strokeWidth="1.4"
                strokeLinecap="round"
                className="dhr-rod-pulse"
              />
            </g>
          </g>
        </g>
      </svg>

      <div className="dhr-banner-overlay">
        <span className="dhr-station-tag">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <rect x="4" y="3" width="16" height="14" rx="3" />
            <path d="M4 11h16M8 21l2-4M16 21l-2-4" />
          </svg>
          <span>{trailLabel}</span>
        </span>
        {flushLabel && (
          <span className="dhr-flush-chip">
            {flushLabel || formatFlush(flush)}
          </span>
        )}
      </div>
      {estate && <span className="sr-only">{estate} Darjeeling Himalayan Railway vista</span>}
    </div>
  );
}

export function MiniRailwayLoader({ caption = 'Matching verified gardens...' }) {
  return (
    <div className="mini-railway-wrap" aria-hidden="true">
      <svg className="mini-railway-svg" viewBox="0 0 280 44" preserveAspectRatio="xMidYMid meet">
        <path
          d="M0 36 L40 16 L76 28 L124 10 L166 26 L216 14 L280 34 L280 44 L0 44 Z"
          fill="#d4e4d8"
        />
        <line x1="0" y1="36" x2="280" y2="36" stroke="#1f4d3a" strokeWidth="1.6" />
        <line
          x1="0"
          y1="38.5"
          x2="280"
          y2="38.5"
          stroke="#7a6f5d"
          strokeWidth="1.5"
          strokeDasharray="4 6"
        />
        <g className="mini-train-glide">
          <circle cx="48" cy="17" r="2.4" fill="#fff" opacity="0.85" className="dhr-steam dhr-steam-1" />
          <circle cx="43" cy="13" r="3" fill="#fff" opacity="0.65" className="dhr-steam dhr-steam-2" />
          <rect x="4" y="24" width="22" height="10" rx="1.5" fill="#faf5e9" stroke="#1f4d3a" strokeWidth="1" />
          <rect x="4" y="29" width="22" height="5" fill="#1f4d3a" />
          <rect x="8" y="25.5" width="4" height="2.8" fill="#d98e04" />
          <rect x="14" y="25.5" width="4" height="2.8" fill="#d98e04" />
          <rect x="20" y="25.5" width="4" height="2.8" fill="#d98e04" />
          <rect x="28" y="26" width="26" height="8" rx="1.5" fill="#1f4e5f" />
          <rect x="28" y="21" width="10" height="7" rx="1" fill="#1f4e5f" />
          <rect x="46" y="19" width="4" height="7" fill="#1f4d3a" />
          <rect x="38" y="25" width="16" height="1.5" fill="#d98e04" />
          <circle cx="10" cy="35" r="2" fill="#1f4d3a" />
          <circle cx="21" cy="35" r="2" fill="#1f4d3a" />
          <circle cx="34" cy="35" r="2.3" fill="#d98e04" />
          <circle cx="43" cy="35" r="2.3" fill="#d98e04" />
          <circle cx="51" cy="35" r="2.3" fill="#d98e04" />
        </g>
      </svg>
      <span className="mini-railway-caption">{caption}</span>
    </div>
  );
}

function getCaffeineLevelCount(caffeineStr) {
  const s = String(caffeineStr || '').toLowerCase();
  if (isUnverified(caffeineStr) || s === 'not available') return 0;
  if (s.includes('high')) return 3;
  if (s.includes('moderate') || s.includes('medium')) return 2;
  if (s.includes('low')) return 1;
  return 0;
}

export function TeaCupInfographic({
  tea = null,
  activeFields,
  swatchColor,
  milkRaw,
  naLabel,
  dark = false,
}) {
  const uid = useId().replace(/:/g, '');
  const guide = getStandardFlushProfile(tea);
  const hasLiquor = Boolean(swatchColor);
  const caffeinePips = getCaffeineLevelCount(activeFields.caffeine_level);

  const liquorKnown = activeFields.liquor_color && activeFields.liquor_color !== naLabel;
  const aromaKnown = activeFields.aroma && activeFields.aroma !== naLabel;
  const timeKnown = activeFields.best_time_of_day && activeFields.best_time_of_day !== naLabel;
  const milkKnown = !isUnverified(milkRaw);

  const verifiedItems = [];
  if (liquorKnown) {
    verifiedItems.push({
      id: 'liquor',
      label: 'Liquor',
      value: activeFields.liquor_color,
      swatch: swatchColor,
    });
  }
  if (aromaKnown) {
    verifiedItems.push({
      id: 'aroma',
      label: 'Aroma',
      value: activeFields.aroma,
    });
  }
  if (caffeinePips > 0) {
    verifiedItems.push({
      id: 'caffeine',
      label: 'Caffeine',
      value: activeFields.caffeine_level,
      pips: caffeinePips,
    });
  }
  if (timeKnown || milkKnown) {
    const parts = [
      timeKnown ? activeFields.best_time_of_day : null,
      milkKnown ? activeFields.milk_guidance : null,
    ].filter(Boolean);
    verifiedItems.push({
      id: 'serving',
      label: 'Serving',
      value: parts.join(' · '),
    });
  }

  const isGuideOnly = verifiedItems.length === 0;
  const liquidFill = swatchColor || (isGuideOnly ? guide.liquorSwatch : dark ? '#234436' : '#e6ebe3');
  const displayItems = isGuideOnly
    ? [
        {
          id: 'liquor',
          label: `Typical Liquor (${guide.guideLabel})`,
          value: guide.liquor,
          swatch: guide.liquorSwatch,
          isRef: true,
        },
        {
          id: 'serving',
          label: 'Typical Serving & Caffeine',
          value: `${guide.servingWindow} · ${guide.milkLabel} · ${guide.caffeine} caffeine`,
          isRef: true,
        },
      ]
    : verifiedItems;

  const unlistedLabels = [];
  if (!isGuideOnly) {
    if (!liquorKnown) unlistedLabels.push('Liquor');
    if (!aromaKnown) unlistedLabels.push('Aroma');
    if (caffeinePips === 0) unlistedLabels.push('Caffeine');
    if (!timeKnown && !milkKnown) unlistedLabels.push('Serving');
  }

  return (
    <section
      className={`sensory-infographic-card ${isGuideOnly ? 'is-reference' : ''}`}
      aria-label="Cup profile & sensory infographic"
    >
      <div className="teacup-stage">
        <svg className="teacup-svg" viewBox="0 0 116 116" aria-hidden="true">
          <defs>
            <radialGradient id={`tea-pool-${uid}`} cx="42%" cy="38%" r="60%">
              <stop offset="0%" stopColor="#fff8e1" stopOpacity={hasLiquor ? '0.62' : '0.45'} />
              <stop offset="55%" stopColor={liquidFill} stopOpacity={isGuideOnly ? '0.78' : '0.92'} />
              <stop offset="100%" stopColor={liquidFill} stopOpacity={isGuideOnly ? '0.88' : '1'} />
            </radialGradient>
          </defs>

          <path
            d="M44 36 C41 28, 49 23, 45 14"
            fill="none"
            stroke={dark ? '#a8c1b1' : '#859b8a'}
            strokeWidth="1.8"
            strokeLinecap="round"
            className="tea-steam tea-steam-1"
          />
          <path
            d="M57 34 C54 25, 62 19, 58 10"
            fill="none"
            stroke={dark ? '#d98e04' : '#b78932'}
            strokeWidth="1.8"
            strokeLinecap="round"
            className="tea-steam tea-steam-2"
          />
          <path
            d="M70 36 C67 28, 74 23, 70 15"
            fill="none"
            stroke={dark ? '#a8c1b1' : '#859b8a'}
            strokeWidth="1.6"
            strokeLinecap="round"
            className="tea-steam tea-steam-3"
          />

          <ellipse
            cx="57"
            cy="88"
            rx="46"
            ry="15"
            fill={dark ? '#183026' : '#f4eee1'}
            stroke={dark ? '#38634f' : '#d8cfbd'}
            strokeWidth="1.5"
          />
          <ellipse cx="57" cy="86.5" rx="31" ry="8.5" fill={dark ? '#13271f' : '#ebe3d2'} />
          <path d="M21 89 C18 83, 25 79, 31 84 C27 88, 24 90, 21 89 Z" fill="#4e8a62" />

          <path
            d="M84 58 C97 58, 97 76, 82 77"
            fill="none"
            stroke={dark ? '#d5dfd7' : '#e3dac8'}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M84 58 C97 58, 97 76, 82 77"
            fill="none"
            stroke={dark ? '#234235' : '#ffffff'}
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          <path
            d="M27 52 L87 52 C86 76, 75 88, 57 88 C39 88, 28 76, 27 52 Z"
            fill={dark ? '#254538' : '#ffffff'}
            stroke={dark ? '#487660' : '#d5ccb9'}
            strokeWidth="1.6"
          />
          <ellipse
            cx="57"
            cy="52"
            rx="30"
            ry="10.5"
            fill={dark ? '#193328' : '#faf6ec'}
            stroke="#d98e04"
            strokeWidth="1.3"
          />
          <ellipse
            cx="57"
            cy="53"
            rx="26"
            ry="8"
            fill={`url(#tea-pool-${uid})`}
            stroke={hasLiquor ? 'none' : dark ? '#4d7c66' : '#c0cbbd'}
            strokeDasharray={hasLiquor ? undefined : '3 3'}
          />
          {(hasLiquor || isGuideOnly) && (
            <ellipse
              cx="53"
              cy="52"
              rx="11"
              ry="3.2"
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.48"
              strokeWidth="1.1"
              className="tea-ripple-ring"
            />
          )}
        </svg>
        <span className="teacup-caption">
          {hasLiquor ? 'Cup Hue' : isGuideOnly ? 'Typical Hue' : 'Hue Unlisted'}
        </span>
      </div>

      <div className="sensory-rows">
        {displayItems.map((item) => (
          <div key={item.id} className="sensory-row">
            <span className="sensory-icon-wrap" aria-hidden="true">
              {item.id === 'liquor' && (
                <span className="liquor-swatch-lg" style={{ backgroundColor: item.swatch }} />
              )}
              {item.id === 'aroma' && (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 4c-1 2 1 3.5 0 6M15 4c-1 2 1 3.5 0 6M5 14c2-2 5-3 7-3s5 1 7 3c-2 4-5 6-7 6s-5-2-7-6z" />
                </svg>
              )}
              {item.id === 'caffeine' && (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
                </svg>
              )}
              {item.id === 'serving' && (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M2 12h2M20 12h2" />
                </svg>
              )}
            </span>
            <div className="sensory-text-col">
              <span className="field-label">{item.label}</span>
              {item.pips ? (
                <div className="caffeine-inline">
                  <div className="caffeine-pips" aria-hidden="true">
                    {[1, 2, 3].map((pip) => (
                      <span
                        key={pip}
                        className={`caffeine-pip ${pip <= item.pips ? 'active' : ''}`}
                      />
                    ))}
                  </div>
                  <span className="sensory-val">{item.value}</span>
                </div>
              ) : (
                <span className="sensory-val">{item.value}</span>
              )}
            </div>
          </div>
        ))}
        {isGuideOnly ? (
          <p className="sensory-footnote">
            Pack liquor, aroma &amp; caffeine unlisted · Showing typical {guide.guideLabel}.
          </p>
        ) : (
          unlistedLabels.length > 0 && (
            <p className="sensory-footnote">
              {unlistedLabels.join(' · ')}: {naLabel}
            </p>
          )
        )}
      </div>
    </section>
  );
}

function HorizontalScoreBar({ label, rating, notAvailableLabel }) {
  return (
    <div className="share-style-bar-row">
      <div className="rating-header">
        <span className="field-label">{label}</span>
        <span className="rating-num">{rating ? `${rating} / 5` : notAvailableLabel}</span>
      </div>
      <div className="score-pill-track" aria-label={`${label}: ${rating || 0} out of 5`}>
        {[1, 2, 3, 4, 5].map((step) => (
          <span
            key={step}
            className={`score-pill-seg ${rating && step <= rating ? 'filled' : ''}`}
          />
        ))}
      </div>
    </div>
  );
}

export function TasteBalanceInfographic({
  strengthValue,
  astringencyValue,
  tea = null,
  notAvailableLabel = 'Not available',
}) {
  const strength = toRating(strengthValue);
  const astringency = toRating(astringencyValue);

  // If BOTH metrics are unverified on the SKU, show a clean flush expectation guide instead of a dead "Not available" bar
  if (!strength && !astringency) {
    const guide = getStandardFlushProfile(tea);
    return (
      <section className="taste-compact-empty is-guide" aria-label="Strength and astringency status">
        <div className="taste-guide-head">
          <span className="field-label">Body &amp; Briskness</span>
          <span className="muted-inline">Pack unrated · {guide.guideLabel}</span>
        </div>
        <p className="taste-guide-note">{guide.bodyExpectation}</p>
      </section>
    );
  }

  const hasBoth = Boolean(strength && astringency);
  const plotX = 16 + ((strength - 1) / 4) * 56;
  const plotY = 72 - ((astringency - 1) / 4) * 56;

  return (
    <section
      className={`taste-infographic-panel ${hasBoth ? 'with-compass' : 'bars-only'}`}
      aria-label="Strength and astringency taste balance"
    >
      <div className="taste-meters-col">
        <HorizontalScoreBar
          label="Strength"
          rating={strength}
          notAvailableLabel={notAvailableLabel}
        />
        <HorizontalScoreBar
          label="Astringency"
          rating={astringency}
          notAvailableLabel={notAvailableLabel}
        />
      </div>

      {/* Only render 2D quadrant when BOTH metrics are verified so it never renders blank */}
      {hasBoth && (
        <div className="taste-compass-box" aria-hidden="true">
          <svg className="taste-compass-svg" viewBox="0 0 88 88">
            <rect x="10" y="10" width="68" height="68" rx="10" className="compass-bg" />
            <line x1="44" y1="12" x2="44" y2="76" className="compass-axis" />
            <line x1="12" y1="44" x2="76" y2="44" className="compass-axis" />
            <circle cx="44" cy="44" r="21" className="compass-ring" />
            <circle cx={plotX} cy={plotY} r="9" className="compass-glow" />
            <circle cx={plotX} cy={plotY} r="4.5" className="compass-dot" />
            <text x="44" y="8" textAnchor="middle" className="compass-label">BRISK</text>
            <text x="44" y="86" textAnchor="middle" className="compass-label">SMOOTH</text>
            <text x="6" y="46" textAnchor="middle" className="compass-label" transform="rotate(-90 6 46)">
              LIGHT
            </text>
            <text x="82" y="46" textAnchor="middle" className="compass-label" transform="rotate(90 82 46)">
              BOLD
            </text>
          </svg>
        </div>
      )}
    </section>
  );
}

export function BrewingInfographicGrid({ tea, brewTimerNode }) {
  const specs = getEffectiveBrewSpecs(tea);
  const [cups, setCups] = useState(1);

  useEffect(() => {
    setCups(1);
  }, [tea?.estate, tea?.flush, tea?.grams_per_cup]);

  const cupCalc = calculateCupLeafGrams(tea?.grams_per_cup, cups);

  return (
    <section className="brew-box">
      <div className="brew-head-row">
        <div className="brew-head-title">
          <img src={iconCupImg} alt="" className="brew-head-icon-img" aria-hidden="true" />
          <h3 className="section-heading">Brewing Guide</h3>
        </div>
        <span className={`brew-ref-badge ${specs.allVerified ? 'is-verified' : 'is-ref'}`}>
          {specs.allVerified ? 'Pack Verified' : specs.guideLabel}
        </span>
      </div>

      <div className="brew-panel-inner">
        <div className={`brew-col ${specs.tempIsRef ? 'is-ref' : ''}`}>
          <img src={iconTempImg} alt="" className="brew-asset-icon" aria-hidden="true" />
          <strong>
            {specs.tempIsRef ? `~${specs.temp}°C` : `${specs.temp}°C`}
          </strong>
          <span className="field-label">
            Temperature{specs.tempIsRef ? ' (Est.)' : ''}
          </span>
        </div>

        <div className={`brew-col ${specs.timeIsRef ? 'is-ref' : ''}`}>
          <img src={iconTimeImg} alt="" className="brew-asset-icon" aria-hidden="true" />
          <strong>
            {specs.timeIsRef ? `~${specs.time} min` : `${specs.time} min`}
          </strong>
          <span className="field-label">
            Steep Time{specs.timeIsRef ? ' (Est.)' : ''}
          </span>
        </div>

        <div className={`brew-col ${specs.gramsIsRef ? 'is-ref' : ''}`}>
          <img src={iconLeafImg} alt="" className="brew-asset-icon" aria-hidden="true" />
          <strong>
            {specs.gramsIsRef ? `~${specs.grams} g` : `${specs.grams} g`}
          </strong>
          <span className="field-label">
            Leaf / Cup{specs.gramsIsRef ? ' (Est.)' : ''}
          </span>
        </div>
      </div>

      {specs.hasAnyRef && (
        <p className="brew-ref-note">
          {specs.hasAnyVerified
            ? `Values marked Est. follow standard ${specs.guideLabel}; others are printed for this lot.`
            : `Pack metrics unlisted · Showing standard ${specs.guideLabel} (${specs.milkLabel.toLowerCase()}).`}
        </p>
      )}

      {cupCalc && (
        <div className="cup-calc-box" aria-label="Cup leaf calculator">
          <div className="cup-calc-head">
            <span className="field-label">Cup Calculator ({cupCalc.perCupLabel})</span>
            <strong className="cup-calc-result">
              {cupCalc.cups} {cupCalc.cups === 1 ? 'cup' : 'cups'} · {cupCalc.label} loose leaf
            </strong>
          </div>
          <div className="cup-calc-pills" role="group" aria-label="Select number of cups">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                className={`cup-calc-pill ${cups === n ? 'active' : ''}`}
                aria-pressed={cups === n}
                onClick={() => setCups(n)}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      )}

      {brewTimerNode}
    </section>
  );
}

export function EstateOriginInfographic({
  tea,
  story,
  allTeas = [],
  mapUrl,
  naLabel = 'Not available',
}) {
  const uid = useId().replace(/:/g, '');
  const elevInfo = resolveEstateElevation(tea, allTeas);
  const elevRange = parseNumericRange(elevInfo.elevation);
  const storyFallback = resolveEstateStory(tea, allTeas);
  const displayedStory =
    story && story !== naLabel ? story : storyFallback.story || naLabel;
  const heritageFacts = extractHeritageFacts(displayedStory, tea?.estate);

  // Calibrated slope coordinates across undulating contour strata (x=54..332)
  const mapElevX = (m) => {
    const clamped = Math.max(400, Math.min(2300, m));
    return 54 + ((clamped - 400) / 1900) * 276;
  };
  const mapSlopeY = (m) => {
    const clamped = Math.max(400, Math.min(2300, m));
    return 86 - ((clamped - 400) / 1900) * 56;
  };

  return (
    <section className="story-box">
      <div className="story-header">
        <h3 className="section-heading">Origin &amp; Topography</h3>
        <span className="elevation-pill-badge">
          {elevInfo.elevation
            ? `${elevInfo.isRef ? '~' : ''}${elevInfo.elevation} m ASL`
            : `Elevation: ${naLabel}`}
        </span>
      </div>

      {/* Multi-contour Himalayan topography profile layered with watercolor ridge silhouette */}
      {elevRange ? (
        <div className="altitude-chart-wrap topo-atlas-stage" aria-hidden="true">
          <img src={teaHillTopImg} alt="" className="topo-backdrop-hill" />
          <svg className="altitude-svg topo-altitude-svg" viewBox="0 0 360 116" preserveAspectRatio="xMidYMid meet">
            <defs>
              <linearGradient id={`slope-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1f4d3a" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#1f4d3a" stopOpacity="0.03" />
              </linearGradient>
              <linearGradient id={`ridge-${uid}`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#4f7c66" stopOpacity="0.6" />
                <stop offset="60%" stopColor="#1f4d3a" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#163b2c" stopOpacity="0.85" />
              </linearGradient>
            </defs>

            {[
              { m: 1000, label: '1,000m' },
              { m: 1800, label: '1,800m' },
            ].map((mark) => {
              const y = mapSlopeY(mark.m);
              return (
                <g key={mark.m}>
                  <line x1="50" y1={y} x2="344" y2={y} className="alt-grid-line" />
                  <text x="45" y={y + 3} textAnchor="end" className="alt-grid-label">
                    {mark.label}
                  </text>
                </g>
              );
            })}

            {/* Layered contour strata lines evocative of Darjeeling ridge survey maps */}
            <path
              d="M52 88 C92 78, 128 60, 168 68 C210 76, 250 38, 296 44 C320 47, 336 40, 346 46"
              fill="none"
              className="topo-iso-line"
            />
            <path
              d="M52 78 C96 64, 134 50, 178 58 C222 66, 260 32, 304 34 C324 35, 338 30, 346 36"
              fill="none"
              className="topo-iso-line is-faint"
            />
            <path
              d="M52 94 C112 88, 180 76, 246 66 C292 59, 326 52, 346 56 L346 96 L52 96 Z"
              fill={`url(#slope-${uid})`}
              opacity="0.45"
            />

            {/* Primary calibrated ridge curve */}
            <path
              d="M54 86 C115 74, 170 60, 224 48 C272 37, 304 30, 332 28 L346 33 L346 96 L54 96 Z"
              fill={`url(#slope-${uid})`}
            />
            <path
              d="M54 86 C115 74, 170 60, 224 48 C272 37, 304 30, 332 28 L346 33"
              fill="none"
              stroke={`url(#ridge-${uid})`}
              className="alt-ridge-stroke"
            />

            {/* Mini Cartographic Compass */}
            <g className="topo-compass" transform="translate(332, 16)" opacity="0.58">
              <circle cx="0" cy="0" r="8" fill="none" stroke="currentColor" strokeWidth="0.9" />
              <path d="M0 -5 L1.8 1 L0 -0.5 L-1.8 1 Z" fill="currentColor" />
              <text x="0" y="-10" textAnchor="middle" fontSize="6" fontWeight="700" fill="currentColor">N</text>
            </g>

            <text x="58" y="108" className="alt-place-label">Foothills</text>
            <text x="192" y="108" textAnchor="middle" className="alt-place-label">Valley Slopes</text>
            <text x="336" y="108" textAnchor="end" className="alt-place-label">Ghum Ridge</text>

            {elevRange.isRange ? (
              <g>
                {(() => {
                  const x1 = mapElevX(elevRange.min);
                  const x2 = mapElevX(elevRange.max);
                  const y1 = mapSlopeY(elevRange.min);
                  const y2 = mapSlopeY(elevRange.max);
                  return (
                    <>
                      <line x1={x1} y1={y1} x2={x2} y2={y2} className="alt-span-band" />
                      <line x1={x1} y1={y1} x2={x1} y2="95" className="alt-drop-line" />
                      <line x1={x2} y1={y2} x2={x2} y2="95" className="alt-drop-line" />
                      <circle cx={x1} cy={y1} r="4" className="alt-pin-core" />
                      <circle cx={x2} cy={y2} r="4" className="alt-pin-core" />
                      <text x={(x1 + x2) / 2} y={Math.min(y1, y2) - 9} textAnchor="middle" className="alt-pin-label">
                        {elevRange.min}–{elevRange.max}m Zone
                      </text>
                    </>
                  );
                })()}
              </g>
            ) : (
              <g>
                {(() => {
                  const px = mapElevX(elevRange.mid);
                  const py = mapSlopeY(elevRange.mid);
                  return (
                    <>
                      <line x1={px} y1={py} x2={px} y2="95" className="alt-drop-line" />
                      <circle cx={px} cy={py} r="10" className="alt-pin-pulse" />
                      <circle cx={px} cy={py} r="4.6" className="alt-pin-core" />
                      <text x={Math.min(295, Math.max(85, px))} y={py - 10} textAnchor="middle" className="alt-pin-label">
                        {elevRange.mid}m
                      </text>
                    </>
                  );
                })()}
              </g>
            )}
          </svg>
        </div>
      ) : (
        <div className="origin-scenic-strip" aria-hidden="true">
          <img src={himalayaPeaksImg} alt="" className="origin-scenic-img" />
        </div>
      )}

      {heritageFacts.length > 0 && (
        <div className="heritage-facts-row" aria-label="Estate heritage highlights">
          {heritageFacts.map((fact) => (
            <span key={fact.label} className="heritage-fact-chip">
              <span className="heritage-fact-dot" aria-hidden="true" />
              {fact.label}
            </span>
          ))}
        </div>
      )}

      <blockquote className="estate-story-quote">
        <p className="story-text">{displayedStory}</p>
      </blockquote>

      {mapUrl && (
        <div className="map-link-row">
          <a
            href={mapUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary btn-sm map-btn"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10z" />
              <circle cx="12" cy="11" r="2.2" />
            </svg>
            <span>Visit this estate ↗</span>
          </a>
        </div>
      )}
    </section>
  );
}

export function SealVector({ kind, status }) {
  const statusClass =
    status === true ? 'seal-seen' : status === false ? 'seal-not-seen' : 'seal-unclear';

  if (kind === 'gi') {
    return (
      <svg className={`cue-seal-svg ${statusClass}`} viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="17" className="seal-ring-outer" />
        <circle cx="20" cy="20" r="13.5" className="seal-ring-inner" />
        <path d="M13 24C14 16 20 12 28 13C26 21 21 25 13 24Z" className="seal-emblem" />
        <path d="M15 23C19 19 22 17 26 15" fill="none" strokeWidth="1.2" className="seal-vein" />
      </svg>
    );
  }
  if (status === true) {
    return (
      <img src={iconVerifiedImg} alt="" className="cue-seal-img" aria-hidden="true" />
    );
  }
  return (
    <svg className={`cue-seal-svg ${statusClass}`} viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20 4L33 9.5V19C33 27 27.5 33.5 20 36C12.5 33.5 7 27 7 19V9.5L20 4Z" className="seal-ring-outer" />
      <path d="M15 20L18.5 23.5L26 16" fill="none" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className="seal-check" />
    </svg>
  );
}
