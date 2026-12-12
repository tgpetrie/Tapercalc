import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { WhatIf } from './CyclePlan.jsx';
import { FEELING_LABELS, formatClockTime } from './journalDisplay.js';
import SymptomCalendar from './SymptomCalendar.jsx';
import { ClinicNotes } from './EquivalenceReference.jsx';
import ElevationLine from './ElevationLine.jsx';
import { WindowGlyph } from './JournalMarks.jsx';
import { settledRestDays } from './elevationGeometry.js';
import { WINDOW_LABEL } from './dailyCheckIn.js';
import { HORIZON_LABEL } from './route.js';
import { FORMULATION_REVIEW } from './measurement.js';
import { capitalize, doseLabel, formulationSummary, measureInWords, routePosition } from './doseContext.js';
import {
  activeHold, addDays, prettyDate, fmtDose, recordedReductionDates,
  currentDose, weatherSentence, daysBetween,
} from './model.js';
import { symptomSeverityByDate, triggerLabels } from './dailyCheckIn.js';
import { breakdownDose } from './pieces.js';
import { MeasureNotes } from './MeasureGuide.jsx';
import {
  W, TOP_PAD, PPD_PAST,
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
        triggerLabels(state.dailyLogs?.[iso]).length > 0 && `Context: ${triggerLabels(state.dailyLogs[iso]).join(', ')}.`,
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

function StepEditor({ step, holdDays, isLast, onSave, onCancel }) {
  const [dose, setDose] = useState(String(step.dose));
  const [hold, setHold] = useState(holdDays == null ? '' : String(holdDays));
  const [rest, setRest] = useState(String(step.restBefore || ''));
  const [error, setError] = useState('');
  return <form className="step-editor" onSubmit={event => {
    event.preventDefault();
    const patch = {
      ...(!isLast ? { dose: Number(dose) } : {}),
      ...(!isLast && hold !== '' ? { holdDays: Number(hold) } : {}),
      restDays: rest === '' ? 0 : Number(rest),
    };
    const problem = onSave(patch);
    if (problem) setError(problem);
  }}>
    {!isLast && <label className="welcome__field">Dose at this step (mg)
      <input type="number" inputMode="decimal" min="0" step="0.001" value={dose} onChange={event => setDose(event.target.value)} required />
    </label>}
    {!isLast && <label className="welcome__field">Hold at this dose (days)
      <input type="number" inputMode="numeric" min="1" step="1" value={hold} onChange={event => setHold(event.target.value)} required />
    </label>}
    <label className="welcome__field">Rest Point before this step (days, optional)
      <input type="number" inputMode="numeric" min="0" step="1" value={rest} placeholder="0" onChange={event => setRest(event.target.value)} />
    </label>
    {isLast && <p className="check-in-muted">This is the route’s endpoint. Its dose comes from the target in the map table.</p>}
    <p className="check-in-muted">Only this step changes. Later steps keep their doses and move with any new timing. Review changes with your prescriber.</p>
    {error && <p className="caution" role="alert">{error}</p>}
    <div className="settings__actions">
      <button type="submit" className="door door--primary">Save step</button>
      <button type="button" className="door" onClick={onCancel}>Cancel</button>
    </div>
  </form>;
}

function UpcomingSteps({ steps, actions, today, state, previousDose }) {
  const strategy = state.strategy;
  const baseline = state.planAnchor?.dose ?? state.events[0]?.dose;
  const measured = (dose, previous = dose) => measureInWords(dose, strategy, baseline, previous, state.medication);
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');
  const [showAll, setShowAll] = useState(false);
  if (!steps.length) return null;
  const visible = showAll ? steps : steps.slice(0, 8);
  return <section className="upcoming-steps" aria-labelledby="upcoming-steps-title">
    <h2 id="upcoming-steps-title" className="section-heading">Upcoming steps</h2>
    <p className="check-in-muted">Pencil, not ink. Edit a step to change its dose, how long it holds, or to rest before it.</p>
    <ol className="upcoming-steps__list">
      {visible.map((step, index) => {
        const next = steps[index + 1];
        const holdDays = next ? daysBetween(step.date, next.date) : null;
        const open = editing === step.routeIndex;
        const breakdown = state.baselineRecorded === false ? null
          : breakdownDose(step.dose, steps[index - 1]?.dose ?? previousDose, strategy, baseline ?? 0, state.medication);
        return <li key={step.routeIndex ?? step.date} className={open ? 'upcoming-step is-editing' : 'upcoming-step'}>
          <div className="upcoming-step__row num">
            <span className="upcoming-step__main">
              <span className="upcoming-step__title"><strong>{doseLabel(measured(step.dose)?.mg ?? step.dose)}</strong> · {prettyDate(step.date)}</span>
              <span className="upcoming-step__sub">
                <span className="upcoming-step__index">Step {index + 1}</span>
                {measured(step.dose, steps[index - 1]?.dose ?? previousDose)?.text && <> · <span className="upcoming-step__measure">{measured(step.dose, steps[index - 1]?.dose ?? previousDose).text}</span></>}
                {measured(step.dose, steps[index - 1]?.dose ?? previousDose)?.review && <> · <span className="upcoming-step__review">{FORMULATION_REVIEW}</span></>}
                {' · '}<span className="upcoming-step__hold">{holdDays ? `holds ${holdDays} days` : 'endpoint'}</span>
                {step.restBefore > 0 && <> · <span className="upcoming-step__tag">Rest Point {step.restBefore} d before</span></>}
                {step.edited && <> · <span className="upcoming-step__tag">Edited</span></>}
              </span>
            </span>
            <span className="upcoming-step__links">
            {step.date > today && !open && <button type="button" className="margin-link"
              aria-label={`Edit step ${index + 1} on ${prettyDate(step.date)}`}
              onClick={() => { setNotice(''); setEditing(step.routeIndex); }}>Edit step</button>}
            {step.edited && !open && <button type="button" className="margin-link"
              aria-label={`Undo edits to step ${index + 1}`}
              onClick={() => { actions.clearStepEdit(step.routeIndex); setNotice(`Step ${index + 1} is back to its planned values.`); }}>Undo</button>}
            </span>
          </div>
          {breakdown && <MeasureNotes breakdown={breakdown} onOpenGuide={actions.openMeasuring} />}
          {open && <StepEditor step={step} holdDays={holdDays} isLast={!next}
            onCancel={() => setEditing(null)}
            onSave={patch => {
              const error = actions.editStep(step.routeIndex, patch);
              if (!error) { setEditing(null); setNotice(`Step ${index + 1} saved. The rest of the route kept its doses.`); }
              return error;
            }} />}
        </li>;
      })}
    </ol>
    {steps.length > 8 && <button type="button" className="margin-link" aria-expanded={showAll}
      onClick={() => setShowAll(!showAll)}>{showAll ? 'Show fewer steps' : `Show all ${steps.length} steps`}</button>}
    <p className="today-save-status" role="status">{notice}</p>
  </section>;
}

export default function Path({ state, today, actions, view, onView, onOpenPlanning, onOpenSummary, onOpenJournal }) {
  const [notesOpen, setNotesOpen] = useState(false);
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
  const position = showBaseline ? routePosition(state, today) : null;
  // Same dose selection as Today: a hold's dose, else a step dated today, else the planned dose.
  const routeDose = hold?.dose ?? g.future.steps.find(step => step.date === today)?.dose ?? g.future.plannedDose ?? currentDose(state, today);
  const shownDose = showBaseline && position ? (measureInWords(routeDose, state.strategy)?.mg ?? routeDose) : currentDose(state, today);
  const baselineLabel = !showBaseline ? 'as-needed record'
    : position ? `${doseLabel(shownDose)} today` : `${fmtDose(shownDose)} recorded baseline`;
  const formulation = formulationSummary(state.strategy.formulation, state.medication);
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
      : g.todayDay + Math.round((y - nowY) / g.ppdFuture);
    if (day >= 1) setCaptionDay(Math.min(day, maxPick));
  };

  return (
    <main className="page path">
      <h1>Path</h1>
      <div className="path-horizon">
        <ElevationLine state={state} today={today} future={g.future} openEnded={openEnded}
          symptoms={symptomSeverityByDate(state, state.startDate, today)} />
      </div>
      <div className="path-view-choice" role="group" aria-label="Path view">
        <button className="chip" type="button" aria-pressed={view === 'timeline'} onClick={() => onView('timeline')}>Timeline</button>
        <button className="chip" type="button" aria-pressed={view === 'calendar'} onClick={() => onView('calendar')}>Calendar</button>
      </div>
      {view === 'calendar' ? <SymptomCalendar state={state} today={today} actions={actions} onJump={jumpToDay} /> : <>
      <div className="path__header num">
        <p className="path__where">{state.medication}{formulation && ` · ${formulation}`}</p>
        <p className="path__now">Day {g.todayDay} · {baselineLabel}
          {position?.start > shownDose && ` · down from ${doseLabel(position.start)}`}
          {position?.total > 0 && (position.step > 0 ? ` · step ${position.step} of ${position.total}` : ` · ${position.total} steps planned`)}.</p>
        <p className="path__ahead">{openEnded ? 'Open-Ended Rest Point.' : g.future.paused
          ? 'Paused — the road ahead waits.' : arrival && <>{HORIZON_LABEL} · {arrival}.</>}</p>
      </div>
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
              {index === 0 && (Math.abs(y - nowY) < 18
                ? <text x={x - 12} y={y + 12} textAnchor="end">{doseLabel(step.dose)}</text>
                : <text x={x + 14} y={y + 4}>{doseLabel(step.dose)}</text>)}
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

          <circle className="path__today-ring" cx={nowX} cy={nowY} r="11" />
          <circle className="path__node path__node--here" cx={nowX} cy={nowY} r="6" />
          <text className="path__now-label" x={nowX + 18} y={nowY + 4}>Today</text>
        </svg>

      </div>

      {!openEnded && !g.future.paused && actions?.editStep && <UpcomingSteps steps={futureNodes} actions={actions} today={today}
        state={state} previousDose={routeDose} />}

      {!openEnded && !g.future.paused && futureNodes.length > 0 && routeDose > 0 &&
        <WhatIf start={routeDose} startISO={today} strategy={state.strategy} firstCutISO={futureNodes[0].date}
          route={{ cuts: futureNodes.length, target: state.strategy.targetDose || 0, arrivalISO: g.future.arrivalISO,
            endISO: futureNodes[futureNodes.length - 1].date, endDose: futureNodes[futureNodes.length - 1].dose,
            horizonExceeded: g.future.horizonExceeded, limitedByPrecision: g.future.limitedByPrecision }} />}

      <div className="path__actions">
        <button className="margin-link margin-link--ink" type="button" onClick={onOpenPlanning}>Adjust the route on the map table →</button>
      </div>
      <nav className="path__record" aria-label="Your record">
        {onOpenJournal && <button className="margin-link" type="button" onClick={onOpenJournal}>Journal</button>}
        <button className="margin-link" type="button" onClick={onOpenSummary}>Clinician Printout</button>
        {actions?.addClinicNote && <button className="margin-link" type="button" onClick={() => setNotesOpen(true)}>Clinic Review Notes</button>}
      </nav>
      {notesOpen && <ClinicNotes notes={state.clinicNotes || []} onAdd={actions.addClinicNote}
        onDelete={actions.deleteClinicNote} onBack={() => setNotesOpen(false)} />}
      </>}
    </main>
  );
}
