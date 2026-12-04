import StampFrameSVG from './StampFrameSVG.jsx';

export default function GoomteeStamp(props) {
  return (
    <StampFrameSVG
      {...props}
      outerElement={
        <path d="M20 22 H120 V74 C120 104 94 122 70 130 C46 122 20 104 20 74 Z" />
      }
      innerElement={
        <path d="M27 29 H113 V73 C113 99 90 115 70 122 C50 115 27 99 27 73 Z" />
      }
      icon={
        <>
          <path d="M55 47 H82 A12 12 0 0 1 68.5 58 A12 12 0 0 1 55 47 Z" />
          <path d="M82 49 C88 49 88 55 82 55" />
          <path d="M50 61 H88" />
          <path d="M62 36 Q60 40 62 43 M69 34 Q67 39 69 43 M76 36 Q74 40 76 43" />
        </>
      }
      textY={82}
      dateY={102}
    />
  );
}
