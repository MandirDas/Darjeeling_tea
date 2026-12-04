import StampFrameSVG from './StampFrameSVG.jsx';

export default function ThurboStamp(props) {
  return (
    <StampFrameSVG
      {...props}
      outerElement={<path d="M18 118 V56 A52 46 0 0 1 122 56 V118 Z" />}
      innerElement={<path d="M25 111 V58 A45 39 0 0 1 115 58 V111 Z" />}
      icon={
        <>
          <polyline points="42,58 60,39 73,49 87,36 100,58" />
          <path d="M46 63 Q70 57 94 63" />
        </>
      }
      textY={84}
      dateY={103}
    />
  );
}
