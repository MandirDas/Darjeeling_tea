import StampFrameSVG from './StampFrameSVG.jsx';

export default function SingellStamp(props) {
  return (
    <StampFrameSVG
      {...props}
      outerElement={<polygon points="70,8 132,70 70,132 8,70" />}
      innerElement={<polygon points="70,17 123,70 70,123 17,70" />}
      icon={
        <>
          <path d="M70 34 V58" />
          <path d="M70 48 Q56 42 54 32 Q66 34 70 48 Z" />
          <path d="M70 44 Q83 36 86 28 Q75 30 70 44 Z" />
        </>
      }
      textY={80}
      dateY={99}
    />
  );
}
