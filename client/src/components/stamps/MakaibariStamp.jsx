import StampFrameSVG from './StampFrameSVG.jsx';

export default function MakaibariStamp(props) {
  return (
    <StampFrameSVG
      {...props}
      outerElement={<circle cx="70" cy="70" r="60" />}
      innerElement={<circle cx="70" cy="70" r="53" />}
      icon={
        <>
          <path d="M56 50 A14 14 0 0 1 84 50" />
          <path d="M70 28 V33 M54 35 L58 39 M86 35 L82 39 M48 48 H53 M87 48 H92" />
          <path d="M40 53 Q70 46 100 53 M36 59 Q70 53 104 59" />
        </>
      }
      textY={83}
      dateY={102}
    />
  );
}
