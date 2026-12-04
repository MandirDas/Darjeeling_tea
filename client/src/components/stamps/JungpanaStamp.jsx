import StampFrameSVG from './StampFrameSVG.jsx';

export default function JungpanaStamp(props) {
  return (
    <StampFrameSVG
      {...props}
      outerElement={
        <polygon points="70,10 124,40 124,100 70,130 16,100 16,40" />
      }
      innerElement={
        <polygon points="70,17 117,44 117,96 70,123 23,96 23,44" />
      }
      icon={
        <>
          <polyline points="42,57 58,41 69,50 83,35 98,57" />
          <path d="M52 57 H88" />
        </>
      }
      textY={82}
      dateY={102}
    />
  );
}
