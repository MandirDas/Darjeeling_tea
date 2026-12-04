import StampFrameSVG from './StampFrameSVG.jsx';

function buildScallopedCirclePath(cx, cy, outerR, innerR, lobes) {
  const cmds = [];
  for (let i = 0; i < lobes; i++) {
    const a1 = (i * 2 * Math.PI) / lobes;
    const mid = ((i + 0.5) * 2 * Math.PI) / lobes;
    const a2 = ((i + 1) * 2 * Math.PI) / lobes;
    const x1 = (cx + innerR * Math.cos(a1)).toFixed(1);
    const y1 = (cy + innerR * Math.sin(a1)).toFixed(1);
    const xc = (cx + outerR * Math.cos(mid)).toFixed(1);
    const yc = (cy + outerR * Math.sin(mid)).toFixed(1);
    const x2 = (cx + innerR * Math.cos(a2)).toFixed(1);
    const y2 = (cy + innerR * Math.sin(a2)).toFixed(1);
    if (i === 0) cmds.push(`M ${x1} ${y1}`);
    cmds.push(`Q ${xc} ${yc} ${x2} ${y2}`);
  }
  cmds.push('Z');
  return cmds.join(' ');
}

const SCALLOP_OUTER_D = buildScallopedCirclePath(70, 70, 65, 56, 16);

export default function GlenburnStamp(props) {
  return (
    <StampFrameSVG
      {...props}
      outerElement={<path d={SCALLOP_OUTER_D} />}
      innerElement={<circle cx="70" cy="70" r="49" />}
      icon={
        <>
          <polyline points="42,56 59,36 72,48 86,38 99,56" />
          <path d="M44 61 Q60 57 72 61 T96 60" />
        </>
      }
      textY={83}
      dateY={102}
    />
  );
}
