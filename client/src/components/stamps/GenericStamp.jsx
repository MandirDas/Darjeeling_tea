import StampFrameSVG from './StampFrameSVG.jsx';

export default function GenericStamp(props) {
  return (
    <StampFrameSVG
      {...props}
      outerElement={<circle cx="70" cy="70" r="60" />}
      innerElement={<circle cx="70" cy="70" r="53" />}
      icon={
        <>
          <path d="M58 50 Q70 30 83 46 Q72 56 58 50 Z" />
          <path d="M70 34 L70 54" />
        </>
      }
      textY={80}
      dateY={100}
    />
  );
}
