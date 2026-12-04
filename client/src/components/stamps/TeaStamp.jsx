import { formatStampDisplayDate } from '../../lib/passport.js';

export function TeaExplorerSeal({ className = '' }) {
  const pts = [];
  const teeth = 24;
  const cx = 50;
  const cy = 50;
  for (let i = 0; i < teeth * 2; i++) {
    const r = i % 2 === 0 ? 46 : 40;
    const a = (i * Math.PI) / teeth - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }

  return (
    <svg
      viewBox="0 0 100 100"
      className={`tea-explorer-seal ${className}`}
      role="img"
      aria-label="Tea Explorer Seal"
    >
      <defs>
        <radialGradient id="explorerGoldGrad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFF0B8" />
          <stop offset="48%" stopColor="#E6A926" />
          <stop offset="100%" stopColor="#A66A04" />
        </radialGradient>
      </defs>
      <polygon
        points={pts.join(' ')}
        fill="url(#explorerGoldGrad)"
        stroke="#8C5802"
        strokeWidth="1.4"
      />
      <circle cx="50" cy="50" r="33" fill="none" stroke="#FFF4C8" strokeWidth="1.4" />
      <circle cx="50" cy="50" r="29" fill="none" stroke="#8C5802" strokeWidth="1" opacity="0.55" />
      <text
        x="50"
        y="46"
        textAnchor="middle"
        fill="#4A2E00"
        fontSize="12.5"
        fontWeight="800"
        fontFamily="Fraunces, Georgia, serif"
        letterSpacing="0.6"
      >
        TEA
      </text>
      <text
        x="50"
        y="59"
        textAnchor="middle"
        fill="#4A2E00"
        fontSize="9.2"
        fontWeight="800"
        fontFamily="DM Sans, sans-serif"
        letterSpacing="0.8"
      >
        EXPLORER
      </text>
      <circle cx="50" cy="28" r="2" fill="#4A2E00" opacity="0.7" />
      <circle cx="50" cy="72" r="2" fill="#4A2E00" opacity="0.7" />
    </svg>
  );
}

/**
 * Render an inline SVG passport stamp for a Darjeeling estate (or dotted uncollected slot).
 */
export default function TeaStamp({
  estate = '',
  date = '',
  collected = false,
  size = 'md',
}) {
  const displayDate = collected && date ? formatStampDisplayDate(date) : '';

  return (
    <svg
      viewBox="0 0 140 140"
      className={`tea-stamp-svg is-${size} ${collected ? 'is-collected' : 'is-uncollected'}`}
      aria-hidden="true"
    >
      <circle
        cx="70"
        cy="70"
        r="60"
        fill={collected ? 'rgba(200, 55, 45, 0.04)' : 'rgba(90, 98, 91, 0.03)'}
        stroke="currentColor"
        strokeWidth={collected ? '2.6' : '1.8'}
        strokeDasharray={collected ? undefined : '4 4'}
      />
      <circle
        cx="70"
        cy="70"
        r="53"
        fill="none"
        stroke="currentColor"
        strokeWidth={collected ? '1.3' : '1'}
        strokeDasharray={collected ? undefined : '3 3'}
        opacity={collected ? '0.85' : '0.55'}
      />
      {collected && (
        <path
          d="M58 46 Q70 30 82 46 Q70 52 58 46 Z M70 32 L70 49"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      )}
      <text
        x="70"
        y={collected ? '74' : '68'}
        textAnchor="middle"
        fill="currentColor"
        fontSize={estate.length > 13 ? '11.5' : '13.5'}
        fontWeight="700"
        fontFamily="Fraunces, Georgia, serif"
      >
        {estate}
      </text>
      {collected && displayDate && (
        <text
          x="70"
          y="94"
          textAnchor="middle"
          fill="currentColor"
          fontSize="10.2"
          fontWeight="600"
          fontFamily="DM Sans, sans-serif"
          letterSpacing="0.8"
        >
          {displayDate}
        </text>
      )}
    </svg>
  );
}
