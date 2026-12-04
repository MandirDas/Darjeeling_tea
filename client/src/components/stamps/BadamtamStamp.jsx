import StampFrameSVG from './StampFrameSVG.jsx';

export default function BadamtamStamp(props) {
  return (
    <StampFrameSVG
      {...props}
      outerElement={
        <path d="M24 20 H116 Q116 32 128 32 V108 Q116 108 116 120 H24 Q24 108 12 108 V32 Q24 32 24 20 Z" />
      }
      innerElement={
        <path d="M29 27 H111 Q113 37 121 37 V103 Q113 103 111 113 H29 Q27 103 19 103 V37 Q27 37 29 27 Z" />
      }
      icon={
        <>
          <polyline points="38,57 57,36 70,48 84,33 102,57" />
          <path d="M46 57 H94 M56 47 L63 53 M84 44 L76 54" />
        </>
      }
      textY={81}
      dateY={101}
    />
  );
}
