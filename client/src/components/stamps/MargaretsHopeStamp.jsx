import StampFrameSVG from './StampFrameSVG.jsx';

export default function MargaretsHopeStamp(props) {
  return (
    <StampFrameSVG
      {...props}
      outerElement={<ellipse cx="70" cy="70" rx="62" ry="47" />}
      innerElement={<ellipse cx="70" cy="70" rx="55" ry="40" />}
      icon={
        <>
          <circle cx="70" cy="43" r="3" />
          <circle cx="70" cy="36" r="3" />
          <circle cx="76" cy="41" r="3" />
          <circle cx="74" cy="48" r="3" />
          <circle cx="66" cy="48" r="3" />
          <circle cx="64" cy="41" r="3" />
        </>
      }
      textY={74}
      dateY={96}
    />
  );
}
