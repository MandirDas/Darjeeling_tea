import { useId } from 'react';
import { formatFlush, isUnverified, parseNumericRange, toRating } from '../utils/format.js';

function getSeasonPalette(flush, dark) {
  const f = String(flush || '').toLowerCase();
  if (dark) {
    return {
      skyTop: '#0d2119',
      skyBottom: '#1c3c2f',
      orbColor: '#f7e8c9',
      orbGlow: 'rgba(247, 232, 201, 0.25)',
      farPeak: '#163126',
      farSnow: '#4c7563',
      midHill: '#1d4233',
      ridgeStroke: '#386d57',
      nearHill: '#153428',
      mistColor: '#8eb8a3',
      viaductStone: '#284a3c',
      viaductArch: '#10241c',
      railColor: '#d98e04',
      locoMain: '#286475',
      locoTrim: '#d98e04',
      coachBody: '#e8dfc9',
      windowGlow: '#fde68a',
      badgeBg: 'rgba(13, 33, 25, 0.86)',
      badgeBorder: '#3b6a55',
      badgeText: '#faf5e9',
    };
  }
  if (f === 'second') {
    return {
      skyTop: '#f4dfba',
      skyBottom: '#fdf6e7',
      orbColor: '#e08e16',
      orbGlow: 'rgba(224, 142, 22, 0.22)',
      farPeak: '#bfd0c2',
      farSnow: '#f9f6ee',
      midHill: '#7fa78e',
      ridgeStroke: '#578269',
      nearHill: '#2f654c',
      mistColor: '#ffffff',
      viaductStone: '#a89f8d',
      viaductArch: '#e8e0cf',
      railColor: '#4c463b',
      locoMain: '#1f4e5f',
      locoTrim: '#d98e04',
      coachBody: '#faf5e9',
      windowGlow: '#fff4cf',
      badgeBg: 'rgba(255, 252, 245, 0.9)',
      badgeBorder: '#d7cab2',
      badgeText: '#1f4d3a',
    };
  }
  if (f === 'autumn') {
    return {
      skyTop: '#e8dfd1',
      skyBottom: '#f8efe2',
      orbColor: '#c97423',
      orbGlow: 'rgba(201, 116, 35, 0.2)',
      farPeak: '#b6c5bd',
      farSnow: '#f7f4ec',
      midHill: '#749880',
      ridgeStroke: '#4c7058',
      nearHill: '#285842',
      mistColor: '#ffffff',
      viaductStone: '#9e9281',
      viaductArch: '#e3dac9',
      railColor: '#443e36',
      locoMain: '#1f4e5f',
      locoTrim: '#d98e04',
      coachBody: '#faf5e9',
      windowGlow: '#ffefc8',
      badgeBg: 'rgba(255, 252, 245, 0.9)',
      badgeBorder: '#d7cab2',
      badgeText: '#1f4d3a',
    };
  }
  return {
    skyTop: '#d7eadf',
    skyBottom: '#fbf5e6',
    orbColor: '#e5a425',
    orbGlow: 'rgba(229, 164, 37, 0.24)',
    farPeak: '#b7cbbd',
    farSnow: '#ffffff',
    midHill: '#76a488',
    ridgeStroke: '#4f7f63',
    nearHill: '#245842',
    mistColor: '#ffffff',
    viaductStone: '#a59e8d',
    viaductArch: '#e6e0d0',
    railColor: '#40453e',
    locoMain: '#1f4e5f',
    locoTrim: '#d98e04',
    coachBody: '#faf5e9',
    windowGlow: '#fff7d8',
    badgeBg: 'rgba(255, 252, 245, 0.9)',
    badgeBorder: '#c7d8cb',
    badgeText: '#1f4d3a',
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
    : 'DHR Heritage Line';

  return (
    <div className="dhr-hero-banner" aria-hidden="true">
      <svg
        className="dhr-hero-svg"
        viewBox="0 0 380 122"
        preserveAspectRatio="xMidYMid slice"
        role="img"
      >
        <defs>
          <linearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.skyTop} />
            <stop offset="100%" stopColor={p.skyBottom} />
          </linearGradient>
          <linearGradient id={`beam-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#fde68a" stopOpacity={dark ? '0.62' : '0.18'} />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
          </linearGradient>
          <clipPath id={`clip-${uid}`}>
            <rect x="0" y="0" width="380" height="122" rx="14" />
          </clipPath>
        </defs>

        <g clipPath={`url(#clip-${uid})`}>
          {/* Sky */}
          <rect x="0" y="0" width="380" height="122" fill={`url(#sky-${uid})`} />

          {/* Night stars (dark mode) or soft sun rays */}
          {dark ? (
            <g fill="#faf5e9" opacity="0.72">
              <circle cx="44" cy="20" r="1.1" className="dhr-star" />
              <circle cx="102" cy="14" r="0.9" />
              <circle cx="158" cy="24" r="1.2" className="dhr-star dhr-star-delay" />
              <circle cx="242" cy="16" r="1" />
              <circle cx="294" cy="26" r="1.1" className="dhr-star" />
              <circle cx="342" cy="15" r="0.9" />
            </g>
          ) : null}

          {/* Sun or Moon */}
          <circle cx="316" cy="30" r="22" fill={p.orbGlow} />
          {dark ? (
            <path
              d="M321 20a11 11 0 1 0 8 18 9 9 0 1 1-8-18z"
              fill={p.orbColor}
            />
          ) : (
            <circle cx="316" cy="30" r="11" fill={p.orbColor} />
          )}

          {/* Far Kanchenjunga Himalayan Range */}
          <path
            d="M0 78 L36 44 L66 56 L108 20 L144 46 L184 18 L224 48 L264 30 L306 54 L344 36 L380 56 L380 122 L0 122 Z"
            fill={p.farPeak}
          />
          {/* Snow highlights */}
          <path
            d="M108 20 L122 33 L112 31 L101 37 L92 33 Z M184 18 L201 34 L189 30 L178 36 L169 32 Z M264 30 L277 41 L267 39 L254 41 Z"
            fill={p.farSnow}
            opacity={dark ? '0.55' : '0.88'}
          />

          {/* Drifting Himalayan valley mist */}
          <g className="dhr-mist-layer">
            <path
              d="M-30 58 Q20 48 75 58 T185 56 T300 58 T410 54 L410 74 L-30 74 Z"
              fill={p.mistColor}
              opacity={dark ? '0.12' : '0.46'}
            />
            <path
              d="M-50 66 Q15 58 95 66 T235 64 T380 65 L380 79 L-50 79 Z"
              fill={p.mistColor}
              opacity={dark ? '0.09' : '0.35'}
            />
          </g>

          {/* Midground terraced Darjeeling hills */}
          <path
            d="M0 76 Q74 56 154 70 T310 64 Q346 61 380 70 L380 122 L0 122 Z"
            fill={p.midHill}
          />
          <path
            d="M10 80 Q80 64 156 76 T306 71 T374 75"
            fill="none"
            stroke={p.ridgeStroke}
            strokeWidth="1.2"
            strokeDasharray="6 4"
            opacity="0.7"
          />
          <path
            d="M28 86 Q104 71 190 82 T348 78"
            fill="none"
            stroke={p.ridgeStroke}
            strokeWidth="1.1"
            strokeDasharray="4 5"
            opacity="0.6"
          />

          {/* Swaying foreground tea bush sprigs along the hillside */}
          <g fill={p.nearHill} opacity="0.92">
            <ellipse cx="42" cy="86" rx="22" ry="9" />
            <ellipse cx="96" cy="88" rx="28" ry="8" />
            <ellipse cx="268" cy="86" rx="26" ry="9" />
            <ellipse cx="338" cy="87" rx="30" ry="10" />
          </g>
          <g className="dhr-leaf-sway" stroke={p.locoTrim} strokeWidth="1.2" fill="none">
            <path d="M40 82 C39 75, 45 73, 47 75 C46 79, 43 81, 40 82 Z" fill="#639a75" stroke="none" />
            <path d="M270 81 C269 74, 275 72, 277 75 C276 78, 273 80, 270 81 Z" fill="#639a75" stroke="none" />
            <path d="M336 82 C335 76, 341 74, 343 76 C342 79, 339 81, 336 82 Z" fill="#639a75" stroke="none" />
          </g>

          {/* Batasia Loop arched viaduct wall */}
          <rect x="0" y="90" width="380" height="32" fill={p.viaductStone} />
          {[14, 88, 162, 236, 310].map((ax) => (
            <path
              key={ax}
              d={`M${ax} 122 L${ax} 107 A24 14 0 0 1 ${ax + 48} 107 L${ax + 48} 122 Z`}
              fill={p.viaductArch}
              opacity="0.88"
            />
          ))}
          {/* Track parapet coping */}
          <rect x="0" y="88" width="380" height="3.2" fill={p.railColor} opacity="0.85" />
          <line
            x1="0"
            y1="89.5"
            x2="380"
            y2="89.5"
            stroke="#fff7e2"
            strokeWidth="1"
            strokeDasharray="4 6"
            opacity="0.45"
          />

          {/* Moving DHR Toy Train (coupled heritage coach + B-Class steam locomotive) */}
          <g className="dhr-train-group">
            {/* Soft headlight beam cone */}
            <polygon points="103,72 172,64 172,88 103,79" fill={`url(#beam-${uid})`} />

            {/* Rising rhythmic steam puffs from locomotive chimney */}
            <circle cx="91" cy="54" r="3.5" fill="#ffffff" opacity="0.82" className="dhr-steam dhr-steam-1" />
            <circle cx="84" cy="48" r="4.6" fill="#ffffff" opacity="0.72" className="dhr-steam dhr-steam-2" />
            <circle cx="76" cy="42" r="5.5" fill="#ffffff" opacity="0.58" className="dhr-steam dhr-steam-3" />

            {/* Coupled Passenger Coach */}
            <g transform="translate(0, 0)">
              {/* Coupling bar */}
              <rect x="44" y="81" width="7" height="2" fill={p.railColor} />
              {/* Coach roof */}
              <path d="M2 65 Q24 61 46 65 L46 67 L2 67 Z" fill={p.locoMain} />
              {/* Coach upper ivory & lower green heritage body */}
              <rect x="3" y="67" width="42" height="9" rx="1" fill={p.coachBody} />
              <rect x="3" y="75" width="42" height="8" rx="1" fill="#1f4d3a" />
              <rect x="3" y="74.5" width="42" height="1.5" fill={p.locoTrim} />
              {/* Coach windows */}
              <rect x="7" y="69" width="7.5" height="4.5" rx="1" fill={p.windowGlow} stroke={p.locoMain} strokeWidth="0.7" />
              <rect x="19" y="69" width="9" height="4.5" rx="1" fill={p.windowGlow} stroke={p.locoMain} strokeWidth="0.7" />
              <rect x="32.5" y="69" width="7.5" height="4.5" rx="1" fill={p.windowGlow} stroke={p.locoMain} strokeWidth="0.7" />
              {/* Coach bogie wheels */}
              <g className="dhr-wheel-spin" style={{ transformOrigin: '12px 85px' }}>
                <circle cx="12" cy="85" r="3.4" fill={p.railColor} stroke={p.locoTrim} strokeWidth="1" />
                <line x1="9.5" y1="85" x2="14.5" y2="85" stroke="#fff" strokeWidth="0.7" />
              </g>
              <g className="dhr-wheel-spin" style={{ transformOrigin: '36px 85px' }}>
                <circle cx="36" cy="85" r="3.4" fill={p.railColor} stroke={p.locoTrim} strokeWidth="1" />
                <line x1="33.5" y1="85" x2="38.5" y2="85" stroke="#fff" strokeWidth="0.7" />
              </g>
            </g>

            {/* Iconic DHR B-Class Steam Locomotive */}
            <g transform="translate(50, 0)">
              {/* Chassis / Red buffer & cowcatcher */}
              <rect x="1" y="79" width="49" height="4" rx="1" fill="#8f2d22" />
              <polygon points="49,79 56,86 49,86" fill={p.railColor} />
              {/* Cab */}
              <path d="M1 61 L20 61 L20 79 L2 79 Z" fill={p.locoMain} />
              <path d="M0 60 Q11 57 22 60 L21 62 L0 62 Z" fill="#173a47" />
              <rect x="6" y="64" width="9" height="6" rx="1.5" fill={p.windowGlow} />
              {/* Boiler & Saddle tank */}
              <rect x="20" y="67" width="27" height="12" rx="2" fill={p.locoMain} />
              {/* Brass bands & steam dome */}
              <rect x="26" y="67" width="1.6" height="12" fill={p.locoTrim} />
              <rect x="36" y="67" width="1.6" height="12" fill={p.locoTrim} />
              <path d="M29 67 A3.2 3.2 0 0 1 35 67 Z" fill={p.locoTrim} />
              {/* Smokestack chimney */}
              <path d="M39 67 L40 57 L45 57 L44 67 Z" fill="#1b262c" />
              <rect x="39.2" y="56" width="6.5" height="2" rx="0.8" fill={p.locoTrim} />
              {/* Brass headlamp */}
              <rect x="47" y="70" width="3.5" height="4" rx="1" fill={p.locoTrim} />
              <circle cx="50.5" cy="72" r="1.7" fill="#fff3b0" />

              {/* Spoked Locomotive Wheels */}
              {[9, 24, 39].map((wx) => (
                <g key={wx} className="dhr-wheel-spin" style={{ transformOrigin: `${wx}px 84.5px` }}>
                  <circle cx={wx} cy="84.5" r="4" fill="#1b262c" stroke={p.locoTrim} strokeWidth="1.2" />
                  <line x1={wx - 2.8} y1="84.5" x2={wx + 2.8} y2="84.5" stroke="#f7e8c9" strokeWidth="0.7" />
                  <line x1={wx} y1="81.7" x2={wx} y2="87.3" stroke="#f7e8c9" strokeWidth="0.7" />
                </g>
              ))}
              {/* Connecting rod */}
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

      {/* Station Signboard & Flush Overlay Pill */}
      <div className="dhr-banner-overlay">
        <span className="dhr-station-tag">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <rect x="4" y="3" width="16" height="14" rx="3" />
            <path d="M4 11h16M8 21l2-4M16 21l-2-4" />
            <circle cx="8.5" cy="14" r="1" fill="currentColor" />
            <circle cx="15.5" cy="14" r="1" fill="currentColor" />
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

export function MiniRailwayLoader({ caption = 'Steam-chugging through verified gardens...' }) {
  return (
    <div className="mini-railway-wrap" aria-hidden="true">
      <svg className="mini-railway-svg" viewBox="0 0 280 44" preserveAspectRatio="xMidYMid meet">
        {/* Distant hill */}
        <path
          d="M0 36 L40 16 L76 28 L124 10 L166 26 L216 14 L280 34 L280 44 L0 44 Z"
          fill="#d4e4d8"
        />
        {/* Rails */}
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
        {/* Moving miniature Toy Train */}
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
  activeFields,
  swatchColor,
  isMilkRecommended,
  milkRaw,
  naLabel,
  dark = false,
}) {
  const uid = useId().replace(/:/g, '');
  const hasLiquor = Boolean(swatchColor);
  const liquidFill = swatchColor || (dark ? '#234436' : '#dfe7de');
  const caffeinePips = getCaffeineLevelCount(activeFields.caffeine_level);
  const timeKnown = activeFields.best_time_of_day && activeFields.best_time_of_day !== naLabel;
  const milkKnown = !isUnverified(milkRaw);

  let servingDisplay = naLabel;
  if (timeKnown && milkKnown) {
    servingDisplay = `${activeFields.best_time_of_day} · ${activeFields.milk_guidance}`;
  } else if (timeKnown) {
    servingDisplay = activeFields.best_time_of_day;
  } else if (milkKnown) {
    servingDisplay = activeFields.milk_guidance;
  }

  return (
    <section className="sensory-infographic-card" aria-label="Cup profile & tasting sensory infographic">
      {/* Left: Animated Porcelain Teacup Illustration */}
      <div className="teacup-stage">
        <svg className="teacup-svg" viewBox="0 0 116 116" aria-hidden="true">
          <defs>
            <radialGradient id={`tea-pool-${uid}`} cx="42%" cy="38%" r="60%">
              <stop offset="0%" stopColor="#fff8e1" stopOpacity={hasLiquor ? '0.62' : '0.25'} />
              <stop offset="55%" stopColor={liquidFill} stopOpacity="0.92" />
              <stop offset="100%" stopColor={liquidFill} stopOpacity="1" />
            </radialGradient>
          </defs>

          {/* Animated Curling Aroma Steam */}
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

          {/* Porcelain Saucer */}
          <ellipse
            cx="57"
            cy="88"
            rx="46"
            ry="15"
            fill={dark ? '#183026' : '#f4eee1'}
            stroke={dark ? '#38634f' : '#d8cfbd'}
            strokeWidth="1.5"
          />
          <ellipse
            cx="57"
            cy="86.5"
            rx="31"
            ry="8.5"
            fill={dark ? '#13271f' : '#ebe3d2'}
          />

          {/* Decorative Tea Leaf on Saucer */}
          <path
            d="M21 89 C18 83, 25 79, 31 84 C27 88, 24 90, 21 89 Z"
            fill="#4e8a62"
          />

          {/* Cup Handle */}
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

          {/* Cup Body */}
          <path
            d="M27 52 L87 52 C86 76, 75 88, 57 88 C39 88, 28 76, 27 52 Z"
            fill={dark ? '#254538' : '#ffffff'}
            stroke={dark ? '#487660' : '#d5ccb9'}
            strokeWidth="1.6"
          />
          {/* Subtle gold rim */}
          <ellipse
            cx="57"
            cy="52"
            rx="30"
            ry="10.5"
            fill={dark ? '#193328' : '#faf6ec'}
            stroke="#d98e04"
            strokeWidth="1.3"
          />
          {/* Brewed Liquor Surface */}
          <ellipse
            cx="57"
            cy="53"
            rx="26"
            ry="8"
            fill={`url(#tea-pool-${uid})`}
            stroke={hasLiquor ? 'none' : dark ? '#4d7c66' : '#c0cbbd'}
            strokeDasharray={hasLiquor ? undefined : '3 3'}
          />
          {/* Shimmer Ripple */}
          {hasLiquor && (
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
          {hasLiquor ? 'Infused Cup Hue' : 'Cup Hue Unverified'}
        </span>
      </div>

      {/* Right: Structured Sensory Vector Metrics */}
      <div className="sensory-rows">
        <div className="sensory-row">
          <span className="sensory-icon-wrap" aria-hidden="true">
            <span
              className="liquor-swatch-lg"
              style={{
                backgroundColor: swatchColor || 'transparent',
                borderStyle: swatchColor ? 'solid' : 'dashed',
              }}
            />
          </span>
          <div className="sensory-text-col">
            <span className="field-label">Liquor Colour</span>
            <span className={`sensory-val ${activeFields.liquor_color === naLabel ? 'is-muted' : ''}`}>
              {activeFields.liquor_color}
            </span>
          </div>
        </div>

        <div className="sensory-row">
          <span className="sensory-icon-wrap" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 4c-1 2 1 3.5 0 6" />
              <path d="M15 4c-1 2 1 3.5 0 6" />
              <path d="M5 14c2-2 5-3 7-3s5 1 7 3c-2 4-5 6-7 6s-5-2-7-6z" />
            </svg>
          </span>
          <div className="sensory-text-col">
            <span className="field-label">Aroma</span>
            <span className={`sensory-val ${activeFields.aroma === naLabel ? 'is-muted' : ''}`}>
              {activeFields.aroma}
            </span>
          </div>
        </div>

        <div className="sensory-row">
          <span className="sensory-icon-wrap" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
            </svg>
          </span>
          <div className="sensory-text-col">
            <span className="field-label">Caffeine</span>
            <div className="caffeine-inline">
              <div className="caffeine-pips" aria-hidden="true">
                {[1, 2, 3].map((pip) => (
                  <span
                    key={pip}
                    className={`caffeine-pip ${caffeinePips > 0 && pip <= caffeinePips ? 'active' : ''}`}
                  />
                ))}
              </div>
              <span className={`sensory-val ${!caffeinePips ? 'is-muted' : ''}`}>
                {activeFields.caffeine_level || naLabel}
              </span>
            </div>
          </div>
        </div>

        <div className="sensory-row">
          <span className="sensory-icon-wrap" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2" />
            </svg>
          </span>
          <div className="sensory-text-col">
            <span className="field-label">Best Time &amp; Serving</span>
            <span className={`sensory-val ${servingDisplay === naLabel ? 'is-muted' : ''}`}>
              {isMilkRecommended === false && milkKnown && '◇ '}
              {servingDisplay}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

function LeafRatingRow({ label, rating, tone = 'amber', notAvailableLabel }) {
  return (
    <div className="leaf-rating-row">
      <div className="rating-header">
        <span className="field-label">{label}</span>
        <span className="rating-num">{rating ? `${rating}/5` : notAvailableLabel}</span>
      </div>
      <div className="leaf-meter-track" aria-label={`${label}: ${rating || 0} out of 5`}>
        {[1, 2, 3, 4, 5].map((step) => {
          const filled = Boolean(rating && step <= rating);
          return (
            <svg
              key={step}
              className={`leaf-meter-svg ${filled ? `filled-${tone}` : 'empty'}`}
              viewBox="0 0 26 18"
              aria-hidden="true"
            >
              <path
                d="M2 15C4 6 12 2 24 3C22 12 14 16 2 15Z"
                className="leaf-blade"
              />
              <path
                d="M4 14C9 10 15 7 21 5"
                fill="none"
                strokeWidth="1.2"
                strokeLinecap="round"
                className="leaf-vein"
              />
            </svg>
          );
        })}
      </div>
    </div>
  );
}

export function TasteBalanceInfographic({ strengthValue, astringencyValue, notAvailableLabel = 'Not available' }) {
  const strength = toRating(strengthValue);
  const astringency = toRating(astringencyValue);
  const hasAnyRating = Boolean(strength || astringency);

  // Map 1..5 to SVG quadrant coordinates (x = strength, y = inverted astringency)
  const plotX = strength ? 16 + ((strength - 1) / 4) * 56 : 44;
  const plotY = astringency ? 72 - ((astringency - 1) / 4) * 56 : 44;

  return (
    <section className="taste-infographic-panel" aria-label="Strength and astringency taste balance">
      <div className="taste-meters-col">
        <LeafRatingRow
          label="Strength (Body)"
          rating={strength}
          tone="amber"
          notAvailableLabel={notAvailableLabel}
        />
        <LeafRatingRow
          label="Astringency (Briskness)"
          rating={astringency}
          tone="green"
          notAvailableLabel={notAvailableLabel}
        />
      </div>

      {/* 2D Botanical Taste Balance Compass */}
      <div className="taste-compass-box" aria-hidden="true">
        <svg className="taste-compass-svg" viewBox="0 0 88 88">
          <rect x="10" y="10" width="68" height="68" rx="10" className="compass-bg" />
          <line x1="44" y1="12" x2="44" y2="76" className="compass-axis" />
          <line x1="12" y1="44" x2="76" y2="44" className="compass-axis" />
          <circle cx="44" cy="44" r="21" className="compass-ring" />
          {hasAnyRating ? (
            <>
              <circle cx={plotX} cy={plotY} r="9" className="compass-glow" />
              <circle cx={plotX} cy={plotY} r="4.5" className="compass-dot" />
            </>
          ) : null}
          <text x="44" y="8" textAnchor="middle" className="compass-label">
            BRISK
          </text>
          <text x="44" y="86" textAnchor="middle" className="compass-label">
            SMOOTH
          </text>
          <text x="6" y="46" textAnchor="middle" className="compass-label" transform="rotate(-90 6 46)">
            DELICATE
          </text>
          <text x="82" y="46" textAnchor="middle" className="compass-label" transform="rotate(90 82 46)">
            BOLD
          </text>
        </svg>
      </div>
    </section>
  );
}

export function BrewingInfographicGrid({ tea, naLabel = 'Not available', brewTimerNode }) {
  const tempRange = parseNumericRange(tea.brew_temp_c);
  const timeRange = parseNumericRange(tea.brew_time_min);
  const gramsRange = parseNumericRange(tea.grams_per_cup);

  // Proportional visual fill levels
  const tempFillPct = tempRange ? Math.min(1, Math.max(0.2, (tempRange.mid - 65) / 35)) : 0;
  const mercuryY = 30 - tempFillPct * 18;
  const mercuryH = 18 * tempFillPct + 3;

  const timeFrac = timeRange ? Math.min(1, Math.max(0.15, timeRange.mid / 6)) : 0;
  const ringCircumference = 2 * Math.PI * 12;
  const ringOffset = ringCircumference * (1 - timeFrac);

  const leafCount = !gramsRange ? 0 : gramsRange.mid >= 2.3 ? 3 : gramsRange.mid >= 1.5 ? 2 : 1;
  const allBrewUnverified = !tempRange && !timeRange && !gramsRange;

  return (
    <section className="brew-box">
      <div className="brew-head-row">
        <div className="brew-head-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 10h11v6a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5v-6z" />
            <path d="M16 11h2.5a2.5 2.5 0 0 1 0 5H16" />
            <path d="M8 5c0 1.2 1 1.8 1 3M12 4c0 1.2 1 1.8 1 3" />
          </svg>
          <h3 className="section-heading">Brewing Guide</h3>
        </div>
        {allBrewUnverified && <span className="brew-unverified-tag">Pack specs unlisted</span>}
      </div>

      <div className="brew-grid">
        {/* Temperature Gauge */}
        <div className={`brew-tile ${!tempRange ? 'brew-tile-muted' : ''}`}>
          <svg className="brew-gauge-svg" viewBox="0 0 40 42" aria-hidden="true">
            <rect x="16" y="6" width="8" height="24" rx="4" className="gauge-track" />
            <circle cx="20" cy="33" r="6.5" className="gauge-track" />
            {tempRange ? (
              <>
                <rect x="17.8" y={mercuryY} width="4.4" height={mercuryH} rx="2.2" className="gauge-fill-amber" />
                <circle cx="20" cy="33" r="4.3" className="gauge-fill-amber" />
              </>
            ) : (
              <circle cx="20" cy="33" r="3" className="gauge-empty-core" />
            )}
            <line x1="26" y1="12" x2="29" y2="12" className="gauge-tick" />
            <line x1="26" y1="18" x2="29" y2="18" className="gauge-tick" />
            <line x1="26" y1="24" x2="29" y2="24" className="gauge-tick" />
          </svg>
          <span className="field-label">Temperature</span>
          <strong className={!tempRange ? 'brew-na-val' : ''}>
            {isUnverified(tea.brew_temp_c) ? naLabel : `${tea.brew_temp_c}°C`}
          </strong>
        </div>

        {/* Steep Time Dial */}
        <div className={`brew-tile ${!timeRange ? 'brew-tile-muted' : ''}`}>
          <svg className="brew-gauge-svg" viewBox="0 0 40 42" aria-hidden="true">
            <rect x="17" y="4" width="6" height="2.4" rx="1" className="gauge-tick-fill" />
            <circle cx="20" cy="24" r="12" className="dial-ring-track" />
            {timeRange ? (
              <circle
                cx="20"
                cy="24"
                r="12"
                className="dial-ring-fill"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                transform="rotate(-90 20 24)"
              />
            ) : null}
            <path d="M20 24 L20 17 M20 24 L24.5 26.5" className="dial-hands" />
          </svg>
          <span className="field-label">Steep Time</span>
          <strong className={!timeRange ? 'brew-na-val' : ''}>
            {isUnverified(tea.brew_time_min) ? naLabel : `${tea.brew_time_min} min`}
          </strong>
        </div>

        {/* Brass Scoop & Leaf Quantity */}
        <div className={`brew-tile ${!gramsRange ? 'brew-tile-muted' : ''}`}>
          <svg className="brew-gauge-svg" viewBox="0 0 40 42" aria-hidden="true">
            {/* Tea leaves proportional to dosage */}
            <g opacity={leafCount >= 1 ? 1 : 0.28}>
              <path d="M12 22 C11 16, 17 12, 22 14 C20 19, 16 22, 12 22 Z" className={leafCount >= 1 ? 'gauge-fill-green' : 'gauge-empty-core'} />
            </g>
            <g opacity={leafCount >= 2 ? 1 : 0.22}>
              <path d="M20 21 C20 14, 27 11, 31 15 C28 19, 24 21, 20 21 Z" className={leafCount >= 2 ? 'gauge-fill-amber' : 'gauge-empty-core'} />
            </g>
            <g opacity={leafCount >= 3 ? 1 : 0.18}>
              <path d="M16 14 C16 9, 21 6, 25 9 C23 13, 19 14, 16 14 Z" className={leafCount >= 3 ? 'gauge-fill-green' : 'gauge-empty-core'} />
            </g>
            {/* Brass spoon */}
            <path d="M7 29 C11 33, 21 33, 26 28 L35 25" fill="none" strokeWidth="2.4" strokeLinecap="round" className="scoop-stroke" />
          </svg>
          <span className="field-label">Leaf / Cup</span>
          <strong className={!gramsRange ? 'brew-na-val' : ''}>
            {isUnverified(tea.grams_per_cup) ? naLabel : `${tea.grams_per_cup} g`}
          </strong>
        </div>
      </div>

      {allBrewUnverified && (
        <p className="brew-unverified-note">
          Manufacturer brewing metrics aren&apos;t verified in our dataset for this packet yet.
        </p>
      )}

      {brewTimerNode}
    </section>
  );
}

export function EstateOriginInfographic({ tea, story, mapUrl, naLabel = 'Not available' }) {
  const uid = useId().replace(/:/g, '');
  const elevRange = parseNumericRange(tea.elevation_m);

  // Slope chart coordinate helpers: elevation 400m..2300m across x=30..310
  const mapElevX = (m) => {
    const clamped = Math.max(400, Math.min(2300, m));
    return 30 + ((clamped - 400) / 1900) * 276;
  };
  const mapSlopeY = (m) => {
    const clamped = Math.max(400, Math.min(2300, m));
    return 76 - ((clamped - 400) / 1900) * 52;
  };

  return (
    <section className="story-box">
      <div className="story-header">
        <h3 className="section-heading">Estate Origin &amp; Story</h3>
        <span className="elevation-pill-badge">
          {elevRange ? `${tea.elevation_m} m ASL` : `Elevation: ${naLabel}`}
        </span>
      </div>

      {/* Himalayan Altitude Profile Diagram */}
      <div className="altitude-chart-wrap" aria-hidden="true">
        <svg className="altitude-svg" viewBox="0 0 340 94" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id={`slope-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2b664d" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#2b664d" stopOpacity="0.06" />
            </linearGradient>
          </defs>

          {/* Subtle altitude horizontal rules */}
          {[
            { m: 1000, label: '1,000m' },
            { m: 1800, label: '1,800m' },
          ].map((mark) => {
            const y = mapSlopeY(mark.m);
            return (
              <g key={mark.m}>
                <line x1="22" y1={y} x2="328" y2={y} className="alt-grid-line" />
                <text x="19" y={y + 3} textAnchor="end" className="alt-grid-label">
                  {mark.label}
                </text>
              </g>
            );
          })}

          {/* Distant misty Himalayan crest behind measured slope */}
          <path
            d="M24 76 L72 52 L114 60 L168 32 L218 44 L274 20 L328 34 L328 84 L24 84 Z"
            fill={`url(#slope-${uid})`}
            opacity="0.5"
          />

          {/* Exact linear-calibrated Darjeeling elevation slope (400m..2300m) */}
          <path
            d="M24 77.1 L306 24 L328 29 L328 84 L24 84 Z"
            fill={`url(#slope-${uid})`}
          />
          <path
            d="M24 77.1 L306 24 L328 29"
            fill="none"
            className="alt-ridge-stroke"
          />

          {/* Baseline reference markers */}
          <text x="34" y="91" className="alt-place-label">Foothills</text>
          <text x="168" y="91" textAnchor="middle" className="alt-place-label">Mid-Slope Gardens</text>
          <text x="312" y="91" textAnchor="end" className="alt-place-label">Ghum Ridge</text>

          {/* Plotted verified estate elevation (single point OR verified elevation span) */}
          {elevRange && elevRange.isRange ? (
            <g>
              {(() => {
                const x1 = mapElevX(elevRange.min);
                const x2 = mapElevX(elevRange.max);
                const y1 = mapSlopeY(elevRange.min);
                const y2 = mapSlopeY(elevRange.max);
                return (
                  <>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} className="alt-span-band" />
                    <line x1={x1} y1={y1} x2={x1} y2="82" className="alt-drop-line" />
                    <line x1={x2} y1={y2} x2={x2} y2="82" className="alt-drop-line" />
                    <circle cx={x1} cy={y1} r="4" className="alt-pin-core" />
                    <circle cx={x2} cy={y2} r="4" className="alt-pin-core" />
                    <text x={(x1 + x2) / 2} y={Math.min(y1, y2) - 8} textAnchor="middle" className="alt-pin-label">
                      {elevRange.min}–{elevRange.max}m Zone
                    </text>
                  </>
                );
              })()}
            </g>
          ) : elevRange ? (
            <g>
              {(() => {
                const px = mapElevX(elevRange.mid);
                const py = mapSlopeY(elevRange.mid);
                return (
                  <>
                    <line x1={px} y1={py} x2={px} y2="82" className="alt-drop-line" />
                    <circle cx={px} cy={py} r="10" className="alt-pin-pulse" />
                    <circle cx={px} cy={py} r="4.6" className="alt-pin-core" />
                    <text x={Math.min(285, Math.max(60, px))} y={py - 10} textAnchor="middle" className="alt-pin-label">
                      {elevRange.mid}m
                    </text>
                  </>
                );
              })()}
            </g>
          ) : (
            <text x="180" y="54" textAnchor="middle" className="alt-unverified-hint">
              Garden altitude curve (height unverified for this lot)
            </text>
          )}
        </svg>
      </div>

      <blockquote className="estate-story-quote">
        <p className="story-text">{story}</p>
      </blockquote>

      {mapUrl && (
        <div className="map-link-row">
          <a
            href={mapUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary btn-sm map-btn"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10z" />
              <circle cx="12" cy="11" r="2.2" />
            </svg>
            <span>View {tea.estate} on Google Maps ↗</span>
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
  return (
    <svg className={`cue-seal-svg ${statusClass}`} viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20 4L33 9.5V19C33 27 27.5 33.5 20 36C12.5 33.5 7 27 7 19V9.5L20 4Z" className="seal-ring-outer" />
      <path d="M15 20L18.5 23.5L26 16" fill="none" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className="seal-check" />
    </svg>
  );
}
