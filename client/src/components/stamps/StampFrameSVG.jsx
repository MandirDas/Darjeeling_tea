import { useId } from 'react';
import { formatStampDisplayDate } from '../../lib/passport.js';

function splitEstateTitle(name) {
  const clean = String(name || '').trim();
  if (clean.length <= 12 || !clean.includes(' ')) return [clean];
  const parts = clean.split(/\s+/);
  if (parts.length === 2) return parts;
  const mid = Math.ceil(parts.length / 2);
  return [parts.slice(0, mid).join(' '), parts.slice(mid).join(' ')];
}

/**
 * Shared SVG stamp frame handling outer/inner border geometry, hand-pressed grit filter,
 * dynamic estate name from teas.json props, and collected date line.
 */
export default function StampFrameSVG({
  estate = '',
  date = '',
  collected = false,
  size = 'md',
  outerElement,
  innerElement,
  icon = null,
  textY = 82,
  dateY = 104,
}) {
  const uid = useId().replace(/:/g, '');
  const filterId = `stamp-grit-${uid}`;
  const displayDate = collected && date ? formatStampDisplayDate(date) : '';
  const lines = splitEstateTitle(estate);
  const singleLineFont = lines[0].length > 10 ? 11.5 : 13.5;

  return (
    <svg
      viewBox="0 0 140 140"
      className={`tea-stamp-svg is-${size} ${collected ? 'is-collected' : 'is-uncollected'}`}
      style={collected ? { color: 'var(--stamp-red, #C8372D)' } : undefined}
      aria-hidden="true"
    >
      {collected && (
        <defs>
          <filter id={filterId} x="-6%" y="-6%" width="112%" height="112%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.065"
              numOctaves="1"
              seed="7"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="1.8"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      )}

      <g filter={collected ? `url(#${filterId})` : undefined}>
        <g
          fill={collected ? 'rgba(200, 55, 45, 0.045)' : 'rgba(90, 98, 91, 0.03)'}
          stroke="currentColor"
          strokeWidth={collected ? '2.5' : '1.7'}
          strokeDasharray={collected ? undefined : '4 4'}
          strokeLinejoin="round"
        >
          {outerElement}
        </g>

        <g
          fill="none"
          stroke="currentColor"
          strokeWidth={collected ? '1.2' : '1'}
          strokeDasharray={collected ? undefined : '3 3'}
          opacity={collected ? '0.86' : '0.52'}
          strokeLinejoin="round"
        >
          {innerElement}
        </g>

        {collected && icon && (
          <g
            fill="none"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {icon}
          </g>
        )}

        {lines.length === 1 ? (
          <text
            x="70"
            y={collected ? textY : 73}
            textAnchor="middle"
            fill="currentColor"
            fontSize={singleLineFont}
            fontWeight="700"
            fontFamily="Fraunces, Georgia, serif"
          >
            {lines[0]}
          </text>
        ) : (
          <>
            <text
              x="70"
              y={collected ? textY - 8 : 66}
              textAnchor="middle"
              fill="currentColor"
              fontSize="11.2"
              fontWeight="700"
              fontFamily="Fraunces, Georgia, serif"
            >
              {lines[0]}
            </text>
            <text
              x="70"
              y={collected ? textY + 5 : 79}
              textAnchor="middle"
              fill="currentColor"
              fontSize="11.2"
              fontWeight="700"
              fontFamily="Fraunces, Georgia, serif"
            >
              {lines[1]}
            </text>
          </>
        )}

        {collected && displayDate && (
          <text
            x="70"
            y={lines.length > 1 ? Math.max(dateY + 4, textY + 18) : dateY}
            textAnchor="middle"
            fill="currentColor"
            fontSize="9.4"
            fontWeight="700"
            fontFamily="DM Sans, sans-serif"
            letterSpacing="0.8"
          >
            {displayDate}
          </text>
        )}
      </g>
    </svg>
  );
}
