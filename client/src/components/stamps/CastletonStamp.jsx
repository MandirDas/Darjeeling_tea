import StampFrameSVG from './StampFrameSVG.jsx';

export default function CastletonStamp(props) {
  return (
    <StampFrameSVG
      {...props}
      outerElement={<rect x="12" y="20" width="116" height="100" rx="14" />}
      innerElement={<rect x="19" y="27" width="102" height="86" rx="9" />}
      icon={
        <>
          <path d="M62 34 L70 28 L78 34" />
          <rect x="64" y="34" width="12" height="22" rx="1" />
          <path d="M55 56 H85 M67 42 H73 M68 50 H72" />
        </>
      }
      textY={82}
      dateY={101}
    />
  );
}
