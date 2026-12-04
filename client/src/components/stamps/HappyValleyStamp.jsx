import StampFrameSVG from './StampFrameSVG.jsx';

export default function HappyValleyStamp(props) {
  return (
    <StampFrameSVG
      {...props}
      outerElement={<polygon points="36,16 104,16 132,70 104,124 36,124 8,70" />}
      innerElement={<polygon points="40,23 100,23 124,70 100,117 40,117 16,70" />}
      icon={
        <>
          <path d="M57 52 A13 13 0 0 1 83 52" />
          <path d="M70 31 V36 M55 37 L58 40 M85 37 L82 40 M49 48 H53 M87 48 H91" />
          <path d="M40 54 Q70 48 100 54" />
        </>
      }
      textY={76}
      dateY={98}
    />
  );
}
