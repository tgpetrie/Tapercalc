import React, { useId } from 'react';
import { buildElevation, ELEVATION_WIDTH, ELEVATION_HEIGHT } from './elevationGeometry.js';

export default function ElevationLine({ state, today, future, openEnded }) {
  const fade = useId();
  const terrain = buildElevation({
    startDate: state.startDate, today, events: state.events, baselineRecorded: state.baselineRecorded,
    steps: future.steps, openEnded,
  });
  return <figure className="elevation">
    <svg viewBox={`0 0 ${ELEVATION_WIDTH} ${ELEVATION_HEIGHT}`} role="img"
      aria-label={openEnded ? 'Recorded dose elevation. The route rests here.' : 'Dose elevation through today, with any draft steps in dashed sand.'}>
      {openEnded && <defs>
        <linearGradient id={fade} x1={terrain.todayX} x2={terrain.fadeEnd} y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop className="path__fade-stop" offset="0" />
          <stop className="path__fade-stop" offset="1" stopOpacity="0" />
        </linearGradient>
      </defs>}
      {terrain.rests.map(({ x, y, width }, index) => <g key={index}>
        <rect className="elevation__band" x={x} y="8" width={width} height="68" rx="2" />
        <path className="elevation__camp" vectorEffect="non-scaling-stroke" d={`M${x} ${y - 8}v4`} />
      </g>)}
      {terrain.future && <path className="elevation__future" vectorEffect="non-scaling-stroke" d={terrain.future}
        style={openEnded ? { stroke: `url(#${fade})` } : undefined} />}
      <path className="elevation__ink" vectorEffect="non-scaling-stroke" pathLength="1" d={terrain.past} />
      <circle className="elevation__today" cx={terrain.todayX} cy={terrain.todayY} r="2" />
    </svg>
    <figcaption>Your terrain, drawn one day at a time.</figcaption>
  </figure>;
}
