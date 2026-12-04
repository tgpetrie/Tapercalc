import React, { useState } from 'react';
import { addDays, daysBetween, fmtDose } from './model.js';

const WINDOW = [28, 84, 364, Infinity];
const dateLabel = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
const weekdayLabel = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' });
const labelDate = date => dateLabel.format(new Date(date));

export default function ProjectionCalendar({ start, startDate, steps }) {
  const [zoom, setZoom] = useState(WINDOW.length - 1);
  const [selected, setSelected] = useState(0);
  const last = daysBetween(startDate, steps.at(-1).date);
  const changes = steps.map(step => ({ day: daysBetween(startDate, step.date), dose: step.dose }));
  const span = Math.min(last + 1, WINDOW[zoom]);
  const from = Math.min(Math.max(0, selected - Math.floor(span / 2)), last + 1 - span);
  const until = from + span - 1;
  const doseOn = day => changes.findLast(change => change.day <= day)?.dose ?? start;
  const x = day => 12 + 336 * (day - from) / Math.max(1, until - from);
  const y = amount => 88 - 72 * amount / start;
  const line = changes.filter(change => change.day > from && change.day <= until)
    .reduce((path, change) => path + `H${x(change.day)}V${y(change.dose)}`, `M12 ${y(doseOn(from))}`) + 'H348';
  const firstDay = Math.floor(selected / 28) * 28;
  const selectedDate = addDays(startDate, selected);

  return <section className="projection-calendar" aria-label="Projected chart and calendar">
    <h3>Chart and daily calendar</h3>
    <div className="settings__actions" role="group" aria-label="Chart zoom">
      <button className="chip" type="button" disabled={zoom === 0} onClick={() => setZoom(zoom - 1)}>Zoom in</button>
      <button className="chip" type="button" disabled={zoom === WINDOW.length - 1} onClick={() => setZoom(zoom + 1)}>Zoom out</button>
      <span className="num">{zoom === WINDOW.length - 1 ? 'Full projection' : `${span} days`}</span>
    </div>
    <figure className="draft-curve">
      <figcaption className="num">{labelDate(addDays(startDate, from))} – {labelDate(addDays(startDate, until))}</figcaption>
      <div className="draft-curve__plot">
        <svg viewBox="0 0 360 100" preserveAspectRatio="none" role="img" aria-label="Projected dose by date in the selected range">
          <path className="draft-curve__rule" d="M12 88H348" />
          <path className="draft-curve__line" vectorEffect="non-scaling-stroke" d={line} />
          <path className="elevation__cursor" vectorEffect="non-scaling-stroke" d={`M${x(selected)} 6V89`} />
        </svg>
      </div>
    </figure>
    <label className="path__pick">Inspect a day in the projection
      <input type="range" min="0" max={last} value={selected} aria-valuetext={labelDate(selectedDate)}
        onChange={event => setSelected(Number(event.target.value))} />
    </label>
    <p className="num" role="status">{labelDate(selectedDate)} · {fmtDose(doseOn(selected))} nominal</p>
    <div className="settings__actions">
      <button className="chip" type="button" disabled={firstDay === 0} onClick={() => setSelected(firstDay - 28)}>Previous dates</button>
      <button className="chip" type="button" disabled={firstDay + 28 > last} onClick={() => setSelected(firstDay + 28)}>Next dates</button>
    </div>
    <div className="calendar-grid" role="group" aria-label="Four-week dose calendar">
      {Array.from({ length: 7 }, (_, index) => {
        const date = addDays(startDate, firstDay + index);
        return <span className="calendar-weekday" key={date}>{weekdayLabel.format(new Date(date))}</span>;
      })}
      {Array.from({ length: Math.min(28, last - firstDay + 1) }, (_, index) => {
        const day = firstDay + index;
        const date = addDays(startDate, day);
        const cut = changes.find(change => change.day === day);
        return <button className="calendar-cell num" type="button" key={date} aria-pressed={day === selected}
          aria-label={`${labelDate(date)}, ${fmtDose(doseOn(day))}${cut ? ', dose change' : ''}`}
          onClick={() => setSelected(day)}>{date.slice(5).replace('-', '/')}{cut && <span aria-hidden="true">↘</span>}</button>;
      })}
    </div>
  </section>;
}
