import React, { useId, useMemo, useState } from 'react';
import { buildElevation, ELEVATION_WIDTH, ELEVATION_HEIGHT } from './elevationGeometry.js';
import { fmtDose } from './model.js';
import { SEVERITY_WORDS } from './dailyCheckIn.js';

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const percentFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1, signDisplay: 'exceptZero' });

export default function ElevationLine({ state, today, future, openEnded, symptoms = {} }) {
  const fade = useId();
  const [selectedOffset, setSelectedOffset] = useState(null);
  const [showSymptoms, setShowSymptoms] = useState(true);
  const symptomDates = Object.keys(symptoms).filter(date => symptoms[date].score > 0);
  const terrain = useMemo(() => buildElevation({
    startDate: state.startDate, today, events: state.events, baselineRecorded: state.baselineRecorded,
    steps: future.steps, openEnded,
  }), [state, today, future, openEnded]);
  const interactive = terrain.lastOffset > 0;
  const offset = Math.min(terrain.lastOffset, selectedOffset ?? terrain.todayOffset);
  const point = terrain.pointAtOffset(offset);
  const date = dateFormat.format(new Date(point.date));
  const dose = point.dose === undefined ? 'No recorded dose' : fmtDose(point.dose);
  const daySymptoms = symptoms[point.date];
  const symptomText = daySymptoms ? [daySymptoms.intensity ? `Symptoms ${SEVERITY_WORDS[daySymptoms.intensity]}`
    : daySymptoms.score > 0 && 'Symptoms logged without an intensity', ...daySymptoms.triggers].filter(Boolean).join(' · ') : '';
  const percent = terrain.referenceDose > 0 && point.dose !== undefined
    ? `${percentFormat.format(100 * (point.dose - terrain.referenceDose) / terrain.referenceDose)}% from start` : '';

  function scrub(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    setSelectedOffset(terrain.offsetAtX((event.clientX - rect.left) / rect.width * ELEVATION_WIDTH));
  }

  function keyboardScrub(event) {
    const steps = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -7, PageUp: 7 };
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? terrain.lastOffset : offset + steps[event.key];
    if (!Number.isFinite(next)) return;
    event.preventDefault();
    setSelectedOffset(Math.max(0, Math.min(terrain.lastOffset, next)));
  }

  return <figure className="elevation">
    <div className="elevation__readout num">
      <span className="instrument-kicker">Dose elevation</span>
      <div><time dateTime={point.date}>{date}</time><strong>{dose}</strong>
        {percent && <span>{percent}</span>}{point.projected && <span className="elevation__draft">Draft</span>}
        {showSymptoms && symptomText && <span className="elevation__symptom-readout">{symptomText}</span>}
      </div>
    </div>
    <div className="elevation__plot" role={interactive ? 'slider' : undefined}
      aria-label={interactive ? 'Explore dose by date' : undefined}
      aria-valuemin={interactive ? 1 : undefined} aria-valuemax={interactive ? terrain.lastOffset + 1 : undefined}
      aria-valuenow={interactive ? offset + 1 : undefined}
      aria-valuetext={interactive ? [date, dose, percent, point.projected && 'Draft', showSymptoms && symptomText].filter(Boolean).join(', ') : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={keyboardScrub}
      onPointerDown={event => {
        if (event.button !== 0 || !interactive) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        scrub(event);
      }}
      onPointerMove={event => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) scrub(event);
      }}>
      <svg viewBox={`0 0 ${ELEVATION_WIDTH} ${ELEVATION_HEIGHT}`} preserveAspectRatio="none" role="img"
        aria-label={openEnded ? 'Recorded dose elevation. The route rests here.' : 'Dose elevation through today, with any draft steps shown dashed.'}>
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
        {showSymptoms && <g className="elevation__symptoms" aria-hidden="true">
          {symptomDates.map(date => {
            const x = terrain.xForDate(date);
            const height = symptoms[date].score * 5;
            return <path key={date} className="elevation__symptom" data-score={symptoms[date].score}
              vectorEffect="non-scaling-stroke" d={`M${x} 82V${82 - height}`} />;
          })}
        </g>}
        <path className="elevation__ink" vectorEffect="non-scaling-stroke" pathLength="1" d={terrain.past} />
        <path className="elevation__today elevation__dot" vectorEffect="non-scaling-stroke" d={`M${terrain.todayX} ${terrain.todayY}h.001`} />
        {interactive && <>
          <path className="elevation__cursor" vectorEffect="non-scaling-stroke" d={`M${point.x} 8V76`} />
          <path className="elevation__cursor-dot elevation__dot" vectorEffect="non-scaling-stroke" d={`M${point.x} ${point.y}h.001`} />
        </>}
      </svg>
    </div>
    <figcaption>
      {interactive ? 'Drag across the line or use the arrow keys to explore.' : 'Your terrain, drawn one day at a time.'}
      {symptomDates.length > 0 && <>
        {' '}<button type="button" className="chip elevation__symptom-toggle" aria-pressed={showSymptoms}
          onClick={() => setShowSymptoms(!showSymptoms)}>Symptom overlay</button>
        {showSymptoms && <span className="elevation__legend"> Taller marks show higher reported intensity. A short mark can also mean symptoms were logged without an intensity.</span>}
      </>}
    </figcaption>
  </figure>;
}
