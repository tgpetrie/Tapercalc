import React, { useEffect, useRef, useState } from 'react';
import { calendarDate, calendarMonth, symptomMarkers } from './symptomCalendar.js';
import { FEELING_LABELS, formatClockTime } from './journalDisplay.js';
import DailyCheckIn, { SymptomDot } from './DailyCheckIn.jsx';
import PatternStats from './PatternStats.jsx';
import { checkInCatalogs, checkInFor, checkInLabels, DOSE_SLOT_LABELS, triggerLabels, WINDOW_LABEL } from './dailyCheckIn.js';
import { activeHold, currentDose, fmtDose, recordedReductionDates, toISO } from './model.js';
import { isLiquid } from './measurement.js';

const MONTH = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const DATE = new Intl.DateTimeFormat('en-US', { dateStyle: 'long' });
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const compact = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });

function recordedDose(state, date) {
  const actuals = (state.doseLog || []).filter(entry => entry.date === date && Number.isFinite(entry.actual) &&
    entry.medication.trim().toLocaleLowerCase() === state.medication.trim().toLocaleLowerCase());
  if (actuals.length) return { dose: actuals.reduce((total, entry) => total + entry.actual, 0), label: 'Logged doses totaled' };
  if (date < state.startDate || state.baselineRecorded === false || state.doseSchedule?.includes('as needed')) return null;
  return { dose: currentDose(state, date), label: 'Recorded daily dose' };
}

function formulationOn(state, date) {
  if (!state.planEffectiveOn || state.planEffectiveOn <= date) return state.strategy.formulation;
  return state.routeHistory?.findLast(version => version.anchor && version.anchor.date <= date &&
    (!version.effectiveOn || version.effectiveOn <= date) && date < version.retiredOn)?.strategy.formulation;
}

function DayDrawer({ state, date, actions, cut, onClose }) {
  const dialog = useRef(null);
  const titleId = React.useId();
  useEffect(() => { if (!dialog.current.open) dialog.current.showModal(); }, []);
  const log = checkInFor(state, date);
  const { symptoms, medications, activities } = checkInLabels(state, log);
  const dose = recordedDose(state, date);
  const form = formulationOn(state, date);
  const rest = activeHold(state, date);
  const volume = dose && isLiquid(form) && form.concentration > 0 ? dose.dose / form.concentration : null;

  return <dialog className="clinical-dialog clinical-drawer calendar-drawer" ref={dialog} onClose={onClose} aria-labelledby={titleId}>
    <button className="back-link" type="button" onClick={() => dialog.current.close()}>Close day</button>
    <h2 id={titleId} className="num">{DATE.format(calendarDate(date))}</h2>
    <p className="num">{dose ? `${dose.label} · ${fmtDose(dose.dose)}` : 'No daily dose recorded.'}
      {volume != null && ` · approximately ${compact.format(volume)} mL at ${form.concentration} mg/mL`}</p>
    {(cut || rest) && <p>{[cut && 'Recorded dose reduction', rest && 'Rest Point'].filter(Boolean).join(' · ')}</p>}
    <dl className="calendar-day-details">
      <div><dt>Noticeable symptoms</dt><dd>{symptoms.map(tag => tag.label).join(' · ') || 'None logged'}{log.intensity && ` · ${log.intensity}`}</dd></div>
      <div><dt>As-needed / supplemental meds</dt><dd>{medications.map(med => med.doseNote ? `${med.label} (${med.doseNote})` : med.label).join(' · ') || 'None logged'}</dd></div>
      <div><dt>Activities &amp; supports</dt><dd>{activities.map(tag => tag.label).join(' · ') || 'None logged'}</dd></div>
      {log.window === true && <div><dt>Daily observation</dt><dd>{WINDOW_LABEL}</dd></div>}
      {log.note && <div><dt>Daily note</dt><dd>{log.note}</dd></div>}
    </dl>
    <DailyCheckIn key={date} state={state} date={date} actions={actions} calendar />
  </dialog>;
}

function DaySummary({ state, date, today, cut, onJump, onEdit, summaryRef }) {
  const log = checkInFor(state, date);
  const { symptoms } = checkInLabels(state, log);
  const journal = state.journal[date] || {};
  const dose = date <= today ? recordedDose(state, date) : null;
  const rest = date <= today && activeHold(state, date);
  const titleId = React.useId();

  return <section className="calendar-day-card" ref={summaryRef} aria-labelledby={titleId}>
    <h3 id={titleId} className="num">{DATE.format(calendarDate(date))}</h3>
    <dl className="calendar-day-details">
      <div><dt>Dose</dt><dd className="num">{dose ? `${dose.label} · ${fmtDose(dose.dose)}` : 'No dose recorded'}</dd></div>
      <div><dt>How you felt</dt><dd>{FEELING_LABELS[journal.weather] || 'No feeling logged'}{log.window && ` · ${WINDOW_LABEL}`}</dd></div>
      <div><dt>Symptoms</dt><dd>{symptoms.length ? <ul className="calendar-day-card__tags">
        {symptoms.map(tag => <li key={tag.id}><SymptomDot color={tag.colorHex} />{tag.label}</li>)}
      </ul> : 'No symptoms logged'}</dd></div>
      {triggerLabels(log).length > 0 && <div><dt>Context</dt><dd>{triggerLabels(log).join(' · ')}</dd></div>}
      {Object.keys(log.dosesTaken || {}).length > 0 && <div><dt>Doses checked off</dt><dd className="num">
        {Object.entries(log.dosesTaken).map(([slot, time]) => `${DOSE_SLOT_LABELS[slot]} ${formatClockTime(time, state.timeFormat)}`).join(' · ')}</dd></div>}
      {(log.interdose || []).length > 0 && <div><dt>Between-dose rises</dt><dd className="num">
        {log.interdose.map(spike => formatClockTime(spike.time, state.timeFormat)).join(' · ')}</dd></div>}
      <div><dt>Note</dt><dd>{journal.note || log.note || 'No note kept'}{journal.note && log.note &&
        journal.note !== log.note && <p>Check-in note · {log.note}</p>}</dd></div>
    </dl>
    {(cut || rest) && <p className="calendar-key">{[cut && 'Recorded reduction', rest && 'Rest Point'].filter(Boolean).join(' · ')}</p>}
    <div className="settings__actions">
      <button className="door" type="button" onClick={() => onJump(date)}>Jump to this day →</button>
      {date <= today && <button className="margin-link" type="button" onClick={onEdit}>Edit day check-in</button>}
    </div>
  </section>;
}

export default function SymptomCalendar({ state, today, actions, onJump }) {
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(false);
  const summary = useRef(null);
  useEffect(() => {
    if (selected) summary.current?.scrollIntoView({ block: 'nearest' });
  }, [selected]);
  const [symptom, setSymptom] = useState(null);
  const [prn, setPrn] = useState(false);
  const [activity, setActivity] = useState(false);
  const cuts = new Set(recordedReductionDates(state));
  const { symptomCatalog, dailyLogs } = checkInCatalogs(state);
  const { first, dates, symptomIds } = calendarMonth(month, dailyLogs);
  const visibleTags = symptomCatalog.filter(tag => symptomIds.has(tag.id));

  function selectMonth(value, date = null) {
    setMonth(value);
    setSelected(date);
    setSymptom(null);
  }

  const shift = amount => selectMonth(toISO(new Date(first.getFullYear(), first.getMonth() + amount, 1, 12)).slice(0, 7));

  return <section className="calendar-view" aria-labelledby="symptom-calendar-title">
    <h2 id="symptom-calendar-title">Symptom calendar</h2>
    <div className="calendar-month">
      <button type="button" className="door" onClick={() => shift(-1)} aria-label="Previous month">‹ Prev</button>
      <h3 className="num" aria-live="polite">{MONTH.format(first)}</h3>
      <button type="button" className="door" onClick={() => shift(1)} disabled={month >= today.slice(0, 7)}
        aria-label="Next month">Next ›</button>
    </div>
    <button className="margin-link calendar-jump" type="button" onClick={() => selectMonth(today.slice(0, 7), today)}>Today</button>
    {visibleTags.length > 0 && <div className="calendar-legend" role="group" aria-label="Filter by symptom">
      {visibleTags.map(tag => <button className="check-in-chip" type="button" key={tag.id} aria-pressed={symptom === tag.id}
        onClick={() => setSymptom(symptom === tag.id ? null : tag.id)}><SymptomDot color={tag.colorHex} />{tag.label}</button>)}
    </div>}
    <div className="calendar-filters">
      <label><input type="checkbox" checked={prn} onChange={event => setPrn(event.target.checked)} /> Show PRN med days</label>
      <label><input type="checkbox" checked={activity} onChange={event => setActivity(event.target.checked)} /> Show activity days</label>
    </div>
    <div className="calendar-grid num" aria-label={`${MONTH.format(first)} calendar`}>
      {WEEK.map(day => <span key={day} className="calendar-weekday">{day}</span>)}
      {Array.from({ length: first.getDay() }, (_, index) => <span className="calendar-blank" key={`blank-${index}`} aria-hidden="true" />)}
      {dates.map(date => {
        const pastOrToday = date <= today;
        const log = checkInFor(state, date);
        const labels = checkInLabels(state, log);
        const { dots, overflow } = symptomMarkers(labels.symptoms);
        const window = log.window === true;
        const hasMed = labels.medications.length > 0;
        const hasActivity = labels.activities.length > 0;
        const rest = pastOrToday && Boolean(activeHold(state, date));
        const cut = pastOrToday && cuts.has(date);
        const matches = (!symptom || labels.symptoms.some(tag => tag.id === symptom)) &&
          ((!prn && !activity) || (prn && hasMed) || (activity && hasActivity));
        const description = [DATE.format(calendarDate(date)), rest && 'Rest Point', window && 'Steady Window', cut && 'recorded reduction',
          ...labels.symptoms.map(tag => tag.label), ...triggerLabels(log), hasMed && 'as-needed meds', hasActivity && 'activities'].filter(Boolean).join(', ');
        return <button className={`calendar-cell${rest ? ' calendar-cell--rest' : ''}${window ? ' calendar-cell--window' : ''}${!matches ? ' calendar-cell--dim' : ''}`}
          aria-label={description} aria-current={date === today ? 'date' : undefined} aria-pressed={selected === date}
          title={description} type="button" key={date} onClick={() => setSelected(date)}>
          <span className="calendar-number">{Number(date.slice(-2))}{cut && <span className="calendar-cut" aria-hidden="true">↓</span>}</span>
          <span className="calendar-dots" aria-hidden="true">
            {dots.map(tag => <SymptomDot color={tag.colorHex} key={tag.id} />)}
            {overflow > 0 && <span className="calendar-overflow">+{overflow}</span>}
          </span>
          {(hasMed || hasActivity) && <span className="calendar-support" aria-hidden="true" />}
        </button>;
      })}
    </div>
    {selected && <DaySummary state={state} date={selected} today={today} cut={cuts.has(selected)}
      onJump={onJump} summaryRef={summary} onEdit={() => setEditing(true)} />}
    {symptomIds.size === 0 && <div className="calendar-empty">
      <svg viewBox="0 0 112 44" width="112" height="44" fill="none" strokeWidth="1.25"
        strokeLinecap="round" aria-hidden="true">
        <path className="calendar-empty__horizon" d="M3 25h21l20-12 17 8 15-5 19 9h14" />
        <path className="calendar-empty__path" d="M54 25c3 4-16 6-12 10 3 3 22 2 24 7" />
      </svg>
      <p>No symptoms logged this month.</p>
    </div>}
    <p className="calendar-key">↓ Recorded reduction ·{' '}
      <span className="calendar-key__sample calendar-key__sample--rest" aria-hidden="true" /> Rest Point ·{' '}
      <span className="calendar-key__sample calendar-key__sample--window" aria-hidden="true" /> Steady Window · underline med or activity
    </p>
    <PatternStats state={state} today={today} />
    {selected && editing && <DayDrawer key={selected} state={state} date={selected} cut={cuts.has(selected)} actions={actions}
      onClose={() => setEditing(false)} />}
  </section>;
}
