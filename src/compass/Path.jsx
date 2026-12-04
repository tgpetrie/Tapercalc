import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { FEELING_LABELS, formatClockTime } from './journalDisplay.js';
import SymptomCalendar from './SymptomCalendar.jsx';
import ElevationLine from './ElevationLine.jsx';
import { WindowGlyph } from './JournalMarks.jsx';
import { settledRestDays } from './elevationGeometry.js';
import { WINDOW_LABEL } from './dailyCheckIn.js';
import { HORIZON_LABEL } from './route.js';
import {
  activeHold, addDays, prettyDate, fmtDose, recordedReductionDates,
  currentDose, weatherSentence,
} from './model.js';
import {
  W, TOP_PAD, PPD_PAST, PPD_FUTURE,
  buildGeometry, doseOnDay, inkPath, pencilPath, journalRuns,
} from './lineGeometry.js';

/**
 * Path — the hilltop. One continuous line: ink above, pencil below,
 * you at the seam. Doses appear only where they change. No chart chrome.
 */

function captionFor(state, g, day, settled) {
  const iso = addDays(state.startDate, day - 1);
  const entries = (state.doseLog || []).filter(entry => entry.date === iso)
    .sort((a, b) => a.time.localeCompare(b.time));
  const observation = state.journal[iso];
  const feeling = FEELING_LABELS[observation?.weather];
  if (day < 1) return {
    date: prettyDate(iso),
    text: [feeling && `Felt ${feeling.toLowerCase()}.`, observation?.note,
      !observation && entries.length === 0 && 'No entry for this date.'].filter(Boolean).join(' '),
    entries,
  };
  if (day <= g.todayDay) {
    // the past, retold
    let sentence = '';
    for (const e of state.events) {
      if (Math.abs(g.isoToDay(e.date) - day) <= 2) {
        if (e.kind === 'start') sentence = state.baselineRecorded === false ? 'Record started.' : e.note;
        else if (e.kind === 'hold') sentence = e.note || 'A rest point, honored.';
        else if (e.kind === 'updose') sentence = e.note || `Stepped back up to ${fmtDose(e.dose)}.`;
        else sentence = `Stepped down to ${fmtDose(e.dose)}.`;
      }
    }
    if (!sentence && state.baselineRecorded !== false) sentence = `${fmtDose(doseOnDay(state, day))}, holding the line.`;
    const weather = weatherSentence(state, iso);
    const note = observation?.note;
    return {
      date: `${prettyDate(iso)} · Day ${day}`,
      text: [sentence, state.dailyLogs?.[iso]?.window === true && `${WINDOW_LABEL}.`,
        settled.has(iso) && 'Settled Rest Point.', feeling ? `Felt ${feeling.toLowerCase()}.` : weather, note && `“${note}”`].filter(Boolean).join(' '),
      entries,
    };
  }
  // the future, honestly provisional
  if (g.future.openEnded) return { date: 'After stabilization', text: 'Open-Ended Rest Point. The route waits here.' };
  let dose = g.future.plannedDose ?? currentDose(state);
  for (const s of g.future.steps) {
    if (g.isoToDay(s.date) <= day) dose = s.dose;
  }
  if (state.routePlanned === false) {
    return { date: `${prettyDate(iso)} · ahead`, text: 'No changes planned. You are keeping a record.' };
  }
  return {
    date: `Around ${prettyDate(iso)} · pencil`,
    text: `${fmtDose(dose)} planned, if the current pace holds.`,
  };
}

function PauseMark({ x, y }) {
  return <g transform={`translate(${x} ${y})`}>
    <rect className="path__hold-wash" x="-8" y="-8" width="16" height="16" rx="8" />
    <path className="path__hold-ink" d="M-2 -3v6m4 -6v6" />
  </g>;
}

function CutMark({ x, y, future = false }) {
  return <path className={future ? 'path__cut path__cut--future' : 'path__cut'}
    d={`M${x + 5} ${y - 1.5}l2.5 2.5 2.5-2.5`} />;
}

export default function Path({ state, today, actions, view, onView, onOpenPlanning, onOpenSummary }) {
  const g = useMemo(() => buildGeometry(state, today), [state, today]);
  const fade = useId();
  const [captionDay, setCaptionDay] = useState(null);
  const reader = useRef(null);
  const focusReader = useRef(false);
  const [pick, setPick] = useState(g.todayDay);
  const hold = activeHold(state, today);
  const openEnded = Boolean(hold?.isOpenEnded);
  const runs = useMemo(() => journalRuns(state, g), [state, g]);
  const nowX = g.doseToX(currentDose(state, today));
  const nowY = g.dayToY(g.todayDay);
  const showBaseline = state.baselineRecorded !== false;
  const baselineLabel = showBaseline ? `${fmtDose(currentDose(state, today))} recorded baseline` : 'as-needed record';
  const todayHasRecord = state.journal[today]?.weather || state.journal[today]?.note || state.dailyLogs?.[today] ||
    state.doseLog?.some(entry => entry.date === today);
  const maxPick = Math.max(1, g.todayDay + (openEnded ? 0 : 120));
  const selectedDay = Math.max(1, Math.min(pick, maxPick));

  const recorded = state.events.filter(event => event.date <= today);
  const routeRecord = { ...state, events: recorded };
  const cuts = new Set(recordedReductionDates(routeRecord));
  const settled = settledRestDays(recorded, today);
  const readDay = captionDay ?? (todayHasRecord ? g.todayDay : null);
  const dayRecord = readDay === null ? null : readDay > maxPick
    ? { date: prettyDate(addDays(state.startDate, readDay - 1)), text: 'No day record is available yet.' }
    : captionFor(state, g, readDay, settled);
  useEffect(() => {
    if (view === 'timeline' && focusReader.current) {
      focusReader.current = false;
      reader.current?.focus();
    }
  }, [view]);
  const jumpToDay = date => {
    const day = g.isoToDay(date);
    setPick(day);
    setCaptionDay(day);
    focusReader.current = true;
    onView('timeline');
  };
  const windows = Object.keys(state.dailyLogs || {}).filter(date =>
    date >= state.startDate && date <= today && state.dailyLogs[date].window === true);
  const doseChanges = recorded.filter((event, index) =>
    event.kind === 'hold' || (index === 0 ? showBaseline : event.dose !== recorded[index - 1].dose));
  const annotations = doseChanges.map(event => {
    const x = g.doseToX(event.dose);
    const y = g.dayToY(g.isoToDay(event.date));
    const markerY = event.kind === 'hold' && event.date === today ? y + 20 : y;
    return { event, x, y, markerY, side: x > W / 2 ? 'left' : 'right' };
  });
  // Keep recent labels clear on dense stretches. Every date stays in the day reader.
  const visibleLabels = new Set();
  const nearestLabel = { left: Infinity, right: Infinity };
  for (const annotation of [...annotations].sort((a, b) => b.markerY - a.markerY)) {
    const { markerY, side } = annotation;
    if (side === 'right' && Math.abs(markerY - nowY) < 13) continue;
    if (nearestLabel[side] - markerY < 13) continue;
    nearestLabel[side] = markerY;
    visibleLabels.add(annotation.event);
  }
  const loggedDays = [...new Set([
    ...Object.keys(state.journal).filter(date => state.journal[date].marked),
    ...Object.keys(state.dailyLogs || {}),
    ...(state.doseLog || []).map(entry => entry.date),
    ...doseChanges.map(event => event.date),
  ])].filter(date => state.startDate <= date && date < today);

  const arrival = g.future.earliestISO ? prettyDate(g.future.earliestISO) : null;
  const futureNodes = g.future.steps.filter(step => step.date > today);

  const scrub = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const y = ((event.clientY - rect.top) / rect.height) * g.height;
    const day = y <= nowY
      ? Math.round((y - TOP_PAD) / PPD_PAST) + 1
      : g.todayDay + Math.round((y - nowY) / PPD_FUTURE);
    if (day >= 1) setCaptionDay(Math.min(day, maxPick));
  };

  return (
    <main className="page path">
      <h1>Path</h1>
      <div className="path-horizon">
        <ElevationLine state={state} today={today} future={g.future} openEnded={openEnded} />
      </div>
      <div className="path-view-choice" role="group" aria-label="Path view">
        <button className="chip" type="button" aria-pressed={view === 'timeline'} onClick={() => onView('timeline')}>Timeline</button>
        <button className="chip" type="button" aria-pressed={view === 'calendar'} onClick={() => onView('calendar')}>Calendar</button>
      </div>
      {view === 'calendar' ? <SymptomCalendar state={state} today={today} actions={actions} onJump={jumpToDay} /> : <>
      <p className="path__header num">
        Day {g.todayDay} · {baselineLabel}.{' '}
        {openEnded ? 'Open-Ended Rest Point.' : g.future.paused
          ? 'Paused — the road ahead waits.' : arrival && `${HORIZON_LABEL} · ${arrival}.`}
      </p>
      <label className="path__pick">
        <span>Look at a day</span>
        <input type="range" min="1" max={maxPick} value={selectedDay}
          aria-valuetext={`Day ${selectedDay}`}
          onChange={event => {
            const day = Number(event.target.value);
            setPick(day);
            setCaptionDay(day);
          }} />
        <small className="num">Day {selectedDay}{selectedDay === g.todayDay ? ' · today' : selectedDay > g.todayDay ? ' · ahead, in pencil' : ''}</small>
      </label>

      {dayRecord && <div className="path-day-record num" ref={reader} tabIndex={-1} role="status" aria-label="Path day record">
        <div className="path-caption__date">{dayRecord.date}</div>
        {dayRecord.text && <p>{dayRecord.text}</p>}
        {dayRecord.entries?.length > 0 && <ul>
          {dayRecord.entries.map(entry => <li key={entry.id}>
            {entry.medication}{entry.actual != null && ` · Taken ${fmtDose(entry.actual)}`}
            {entry.planned != null && ` · Planned ${fmtDose(entry.planned)}`}
            {entry.time && <> · <time dateTime={entry.time}>{formatClockTime(entry.time, state.timeFormat)}</time></>}
          </li>)}
        </ul>}
      </div>}
      <div className="path__svg-wrap">
        <svg className="path__svg num" role="img"
          aria-label={`Your route: day ${g.todayDay}, ${baselineLabel}. Use the Look at a day slider to hear about any day.`}
          viewBox={`0 0 ${W} ${g.height}`} onPointerDown={scrub}
          onPointerMove={event => { if (event.buttons || event.pointerType === 'mouse') scrub(event); }}>
          {openEnded && <defs>
            <linearGradient id={fade} x1="0" x2="0" y1={nowY} y2={nowY + 64} gradientUnits="userSpaceOnUse">
              <stop className="path__fade-stop" offset="0" />
              <stop className="path__fade-stop" offset="1" stopOpacity="0" />
            </linearGradient>
          </defs>}

          {showBaseline && runs.storms.map(({ start, end }) => {
            const x = g.doseToX(doseOnDay(state, start));
            return <rect key={start} x={x - 9} y={g.dayToY(start)} width="18"
              height={g.dayToY(end) - g.dayToY(start)} rx="8" fill="var(--storm-wash)" opacity="0.14" />;
          })}
          {showBaseline && recorded.length > 0 && <path className="path__ink" pathLength="1" d={inkPath(routeRecord, g)} />}

          {openEnded && <path className="path__future" style={{ stroke: `url(#${fade})` }} d={`M${nowX} ${nowY}v64`} />}
          {!openEnded && g.future.steps.length > 0 &&
            <path className="path__future" d={pencilPath(state, g)} />}
          {hold && !openEnded && hold.endsOn && <path className="path__hold-ink"
            d={`M${nowX} ${nowY}V${g.dayToY(g.isoToDay(hold.endsOn))}`} />}

          {loggedDays.map(date => {
            const day = g.isoToDay(date);
            return <circle key={date} className="path__node" cx={g.doseToX(doseOnDay(routeRecord, day))}
              cy={g.dayToY(day)} r="3" />;
          })}

          {annotations.map(({ event, x, y, markerY, side }, index) => {
            const label = event.kind === 'hold' ? event.isOpenEnded
              ? 'Open-Ended Rest Point' : `Rest Point · ${event.lengthDays} days`
              : fmtDose(event.dose);
            const left = side === 'left';
            return <g key={index}>
              {event.kind === 'hold' ? <PauseMark x={x} y={markerY} />
                : cuts.has(event.date) && <CutMark x={x} y={y} />}
              {visibleLabels.has(event) && <text x={left ? x - 12 : x + 14} y={markerY + 4}
                textAnchor={left ? 'end' : 'start'}>{label}</text>}
            </g>;
          })}

          {!openEnded && futureNodes.map((step, index) => {
            const x = g.doseToX(step.dose);
            const y = g.dayToY(g.isoToDay(step.date));
            return <g key={step.date}>
              <circle className="path__future-node" cx={x} cy={y} r="3" />
              <CutMark x={x} y={y} future />
              {index === 0 && <text x={x + 14} y={y + 4}>{fmtDose(step.dose)}</text>}
            </g>;
          })}

          {windows.map(date => {
            const day = g.isoToDay(date);
            const x = g.doseToX(doseOnDay(routeRecord, day));
            const side = x > W / 2 && date !== today ? 1 : -1;
            const offset = 14 + (day % 4) * 7;
            return <g key={date} className="path__window" transform={`translate(${x + side * offset - 7} ${g.dayToY(day) - 6})`}>
              <title>{`${prettyDate(date)} · ${WINDOW_LABEL}`}</title>
              <WindowGlyph size={14} />
            </g>;
          })}
          {[...settled].filter(date => date >= state.startDate).map(date => {
            const day = g.isoToDay(date);
            const x = g.doseToX(doseOnDay(routeRecord, day));
            const side = x > W / 2 && date !== today ? 1 : -1;
            const y = g.dayToY(day);
            const markerX = x + side * (windows.includes(date) ? 46 : 12);
            return <path key={date} className="path__settled" vectorEffect="non-scaling-stroke"
              d={`M${Math.max(7, markerX) - 2} ${y - 3}v6m4 -6v6`}>
              <title>{`${prettyDate(date)} · Settled Rest Point`}</title>
            </path>;
          })}

          <circle className="path__today-ring" cx={nowX} cy={nowY} r="8" />
          <circle className="path__node" cx={nowX} cy={nowY} r="5" />
          <text className="path__now-label" x={nowX + 14} y={nowY + 4}>Today</text>
        </svg>

      </div>

      <div className="path__actions">
        <button className="door" onClick={onOpenSummary}>Clinician Printout</button>
        <button className="door door--primary" onClick={onOpenPlanning}>Open the map table</button>
      </div>
      </>}
    </main>
  );
}
