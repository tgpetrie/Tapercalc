import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import './taper-shapes.css';

/**
 * Chart pieces shared by Library pages. A chart is drawn at its real pixel
 * width so text stays at reading size on a phone and on a desktop. Lines are
 * named on the chart, colours come only from tokens, and every figure can
 * show its numbers as a table. The one motion is a left-to-right reveal the
 * first time a figure scrolls into view; with reduced motion it is drawn.
 */

export const pct = value => `${Math.round(value * 10) / 10}%`;

export function useWidth(fallback = 560) {
  const ref = useRef(null);
  const [width, setWidth] = useState(fallback);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const measure = () => setWidth(Math.max(260, Math.round(node.getBoundingClientRect().width)));
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

// Lines draw once, the first time the figure is mostly on screen. Calling
// redraw remounts the plots so the reveal plays again.
export function useDrawOnView() {
  const ref = useRef(null);
  const [drawn, setDrawn] = useState(false);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node || drawn) return undefined;
    if (typeof IntersectionObserver === 'undefined') { setDrawn(true); return undefined; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setDrawn(true); observer.disconnect(); }
    }, { threshold: 0.1 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [drawn]);
  return { ref, drawn, run, redraw: () => setRun(value => value + 1) };
}

// A series is { key, label, values } (y at x = 0, 1, 2…, shifted by offset)
// or { key, label, points: [[x, y], …] }.
const pointsOf = s => s.points || s.values.map((value, i) => [i + (s.offset || 0), value]);

// Doses are held between steps, so a route is drawn as a staircase.
function stairPath(points, x, y) {
  return points.map(([px, py], i) => (i === 0
    ? `M${x(px).toFixed(1)} ${y(py).toFixed(1)}`
    : `H${x(px).toFixed(1)}V${y(py).toFixed(1)}`)).join('');
}

const linePath = (points, x, y) => points.map(([px, py], i) => `${i ? 'L' : 'M'}${x(px).toFixed(1)} ${y(py).toFixed(1)}`).join('');

const valueAt = (points, at) => {
  let found = null;
  for (const [px, py] of points) if (px <= at + 1e-9) found = py;
  return found;
};

/**
 * One chart. Props:
 * - xMax: the right end of the x axis (x starts at 0); xStart / xEnd label the ends
 * - yMax, yTicks ([value, label] pairs, default 0 / half / max in percent), yLabel
 * - series: see pointsOf. kind 'stairs' (default) or 'line'; labelAt (an x) and
 *   labelSide 'above' | 'below' put the name on the line instead of at its end
 * - notes: [{ x, y, text, anchor }] short words written on the plot
 * - rules: [{ x, label }] dotted vertical lines, such as "today"
 * - active / onPick: a step cursor and markers, moved by a tap
 */
export function ShapeChart({ title, describe, series, xMax, xStart = 'start', xEnd, yMax = 100, yTicks, yLabel,
  height = 200, active, onPick, drawn, run, notes = [], rules = [], legend = false, padLeft, padRight }) {
  const [wrapRef, width] = useWidth();
  const titleId = useId();
  const ticks = yTicks || [[0, '0%'], [yMax / 2, `${yMax / 2}%`], [yMax, `${yMax}%`]];
  // Room for the longest tick label on the left and end label on the right.
  const endChars = legend ? 0 : Math.max(0, ...series.filter(s => s.labelAt == null && s.label).map(s => s.label.length));
  const tickChars = Math.max(...ticks.map(([, label]) => String(label).length));
  const pad = { top: 18, right: padRight ?? (endChars ? Math.round(endChars * 7.4 + 14) : 12), bottom: 30,
    left: padLeft ?? Math.max(40, Math.round(tickChars * 6.8 + 12)) };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const x = v => pad.left + (plotW * v) / xMax;
  const y = v => pad.top + plotH - (plotH * v) / yMax;
  const clipId = `${titleId}-clip`.replace(/:/g, '');
  const pick = event => {
    if (!onPick) return;
    const box = event.currentTarget.getBoundingClientRect();
    const raw = ((event.clientX - box.left) * (width / box.width) - pad.left) / plotW;
    onPick(Math.max(0, Math.min(xMax, Math.round(raw * xMax))));
  };
  const labelPos = (s, points) => {
    if (s.labelAt == null) {
      const [lx, ly] = points[points.length - 1];
      return { x: x(lx) + 8, y: y(ly) + 4 + (s.labelNudge || 0), anchor: 'start' };
    }
    // On a falling staircase the space above a stair's left end and below
    // its right end is clear of the line.
    const at = valueAt(points, s.labelAt);
    const step = s.kind === 'line' ? 0 : 1;
    return s.labelSide === 'below'
      ? { x: x(s.labelAt + step) - 4, y: y(at) + 16, anchor: 'end' }
      : { x: x(s.labelAt) + 4, y: y(at) - 7, anchor: 'start' };
  };

  return <div className="taper-chart" ref={wrapRef}>
    {title && <p className="taper-chart__title" id={titleId}>{title}</p>}
    {legend && <ul className="taper-legend">
      {series.filter(s => s.label).map(s => <li key={s.key} className={`taper-chart__series--${s.style || s.key}`}>
        <svg width="24" height="10" aria-hidden="true"><path className="taper-chart__line" d="M1 5H23" /></svg>
        {s.label}
      </li>)}
    </ul>}
    <svg className={`taper-chart__plot${drawn ? ' is-drawn' : ''}${onPick ? ' is-pickable' : ''}`} key={run}
      width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img"
      aria-labelledby={title ? titleId : undefined} aria-describedby={`${titleId}-d`} onClick={pick}>
      <desc id={`${titleId}-d`}>{describe}</desc>
      <defs><clipPath id={clipId}>
        <rect className="taper-chart__reveal" x={pad.left - 4} y="0" width={plotW + 8} height={height} />
      </clipPath></defs>
      {ticks.map(([value, label]) => <g key={value} className="taper-chart__grid">
        <line x1={pad.left} x2={pad.left + plotW} y1={y(value)} y2={y(value)} />
        <text x={pad.left - 6} y={y(value) + 4} textAnchor="end">{label}</text>
      </g>)}
      <text className="taper-chart__axis" x={pad.left} y={height - 8}>{xStart}</text>
      {xEnd && <text className="taper-chart__axis" x={pad.left + plotW} y={height - 8} textAnchor="end">{xEnd}</text>}
      {yLabel && <text className="taper-chart__axis" x={pad.left} y={pad.top - 5}>{yLabel}</text>}
      {rules.map(rule => <g key={rule.x} className="taper-chart__rule">
        <line x1={x(rule.x)} x2={x(rule.x)} y1={pad.top} y2={pad.top + plotH} />
        {rule.label && <text x={x(rule.x)} y={height - 8} textAnchor="middle">{rule.label}</text>}
      </g>)}
      {active != null && <line className="taper-chart__cursor" x1={x(active)} x2={x(active)} y1={pad.top} y2={pad.top + plotH} />}
      {series.map(s => {
        const points = pointsOf(s);
        const d = s.kind === 'line' ? linePath(points, x, y) : stairPath(points, x, y);
        const point = active != null && points[0][0] <= active && active <= points[points.length - 1][0]
          ? valueAt(points, active) : null;
        const label = !legend && s.label && labelPos(s, points);
        return <g key={s.key} className={`taper-chart__series taper-chart__series--${s.style || s.key}`}>
          <path d={d} className="taper-chart__line" clipPath={`url(#${clipId})`} />
          {point != null && <circle cx={x(active)} cy={y(point)} r="4.5" className="taper-chart__marker" />}
          {label && <text className="taper-chart__label" x={label.x} y={label.y} textAnchor={label.anchor}>{s.label}</text>}
        </g>;
      })}
      {notes.map(note => <text key={note.text} className="taper-chart__note" x={x(note.x)} y={y(note.y) + (note.dy || 0)}
        textAnchor={note.anchor || 'middle'}>{note.text}</text>)}
    </svg>
  </div>;
}

export function StepButtons({ step, min = 0, max, onStep, label, describe, unit = 'step' }) {
  return <div className="taper-stepper" role="group" aria-label={label}>
    <button type="button" className="margin-link" onClick={() => onStep(Math.max(min, step - 1))} disabled={step === min}>← {unit}</button>
    <span className="taper-stepper__now" aria-live="polite">{describe(step)}</span>
    <button type="button" className="margin-link" onClick={() => onStep(Math.min(max, step + 1))} disabled={step === max}>{unit} →</button>
  </div>;
}

// Live when it follows step links, so the new values are read out.
export function Readout({ rows, live = false }) {
  return <dl className="taper-readout" aria-live={live ? 'polite' : undefined} aria-atomic={live ? 'true' : undefined}>
    {rows.map(([term, text]) => <div key={term}><dt>{term}</dt><dd>{text}</dd></div>)}
  </dl>;
}

export function NumbersTable({ caption, head, rows }) {
  // Printed pages show every table, even the ones folded away on screen.
  const ref = useRef(null);
  useEffect(() => {
    let wasOpen = false;
    const before = () => { wasOpen = ref.current?.open; if (ref.current) ref.current.open = true; };
    const after = () => { if (ref.current) ref.current.open = wasOpen; };
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => { window.removeEventListener('beforeprint', before); window.removeEventListener('afterprint', after); };
  }, []);
  return <details className="taper-numbers" ref={ref}>
    <summary>See the numbers</summary>
    <table>
      <caption>{caption}</caption>
      <thead><tr>{head.map(cell => <th key={cell} scope="col">{cell}</th>)}</tr></thead>
      <tbody>{rows.map(row => <tr key={row[0]}>{row.map((cell, i) => i === 0
        ? <th key={i} scope="row">{cell}</th> : <td key={i}>{cell}</td>)}</tr>)}</tbody>
    </table>
  </details>;
}

// A figure between hairlines: a heading, its charts, a caption with a
// "Draw again" link, and anything after (a table).
export function DrawnFigure({ id, title, caption, children, after }) {
  const draw = useDrawOnView();
  return <figure className="taper-figure" ref={draw.ref} aria-labelledby={`${id}-title`} data-figure={id}>
    <h3 id={`${id}-title`}>{title}</h3>
    {children(draw)}
    <figcaption>
      {caption}
      <button type="button" className="margin-link taper-figure__replay" onClick={draw.redraw}>Draw again</button>
    </figcaption>
    {after}
  </figure>;
}
