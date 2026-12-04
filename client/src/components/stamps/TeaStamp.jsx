import { normalizeText } from '../../utils/format.js';
import BadamtamStamp from './BadamtamStamp.jsx';
import CastletonStamp from './CastletonStamp.jsx';
import GenericStamp from './GenericStamp.jsx';
import GlenburnStamp from './GlenburnStamp.jsx';
import GoomteeStamp from './GoomteeStamp.jsx';
import HappyValleyStamp from './HappyValleyStamp.jsx';
import JungpanaStamp from './JungpanaStamp.jsx';
import MakaibariStamp from './MakaibariStamp.jsx';
import MargaretsHopeStamp from './MargaretsHopeStamp.jsx';
import SingellStamp from './SingellStamp.jsx';
import ThurboStamp from './ThurboStamp.jsx';

export const ESTATE_STAMP_COMPONENTS = {
  makaibari: MakaibariStamp,
  castleton: CastletonStamp,
  'margarets hope': MargaretsHopeStamp,
  jungpana: JungpanaStamp,
  thurbo: ThurboStamp,
  goomtee: GoomteeStamp,
  'happy valley': HappyValleyStamp,
  singell: SingellStamp,
  glenburn: GlenburnStamp,
  badamtam: BadamtamStamp,
};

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
 * Resolves the bespoke SVG stamp component for any catalog estate, or falls back to GenericStamp.
 */
export default function TeaStamp({
  estate = '',
  date = '',
  collected = false,
  size = 'md',
}) {
  const key = normalizeText(estate);
  const StampComponent = ESTATE_STAMP_COMPONENTS[key] || GenericStamp;

  return (
    <StampComponent
      estate={estate}
      date={date}
      collected={collected}
      size={size}
    />
  );
}
