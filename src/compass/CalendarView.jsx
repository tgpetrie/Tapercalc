import React, { useEffect, useRef, useState } from 'react';
import DailyCheckIn, { SymptomDot } from './DailyCheckIn.jsx';
import PatternStats from './PatternStats.jsx';
import { checkInCatalogs, checkInFor, checkInLabels, WINDOW_LABEL } from './dailyCheckIn.js';
import { activeHold, currentDose, fmtDose, recordedReductionDates, toISO } from './model.js';
import { isLiquid } from './measurement.js';

const MONTH = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const DATE = new Intl.DateTimeFormat('en-US', { dateStyle: 'long' });
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const asDate = iso => new Date(`${iso}T12:00:00`);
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
    <h2 id={titleId} className="num">{DATE.format(asDate(date))}</h2>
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

export default function CalendarView({ state, today, actions, onBack }) {
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [selected, setSelected] = useState(null);
  const [symptom, setSymptom] = useState(null);
  const [prn, setPrn] = useState(false);
  const [activity, setActivity] = useState(false);
  const [year, monthNumber] = month.split('-').map(Number);
  const first = new Date(year, monthNumber - 1, 1, 12);
  const dayCount = new Date(year, monthNumber, 0, 12).getDate();
  const cuts = new Set(recordedReductionDates(state));
  const { symptomCatalog, dailyLogs } = checkInCatalogs(state);
  const historicalTags = new Set(Object.values(dailyLogs).flatMap(log => log.symptomIds));
  const visibleTags = symptomCatalog.filter(tag => !tag.archived || historicalTags.has(tag.id));
  const shift = amount => setMonth(toISO(new Date(year, monthNumber - 1 + amount, 1, 12)).slice(0, 7));

  return <main className="page calendar-view">
    <button type="button" className="back-link" onClick={onBack}>← Path</button>
    <h1>Check-in calendar</h1>
    <div className="calendar-month">
      <button type="button" className="door" onClick={() => shift(-1)} aria-label="Previous month">←</button>
      <h2 className="num" aria-live="polite">{MONTH.format(first)}</h2>
      <button type="button" className="door" onClick={() => shift(1)} disabled={month >= today.slice(0, 7)}
        aria-label="Next month">→</button>
    </div>
    <div className="calendar-legend" role="group" aria-label="Filter by symptom">
      {visibleTags.map(tag => <button className="check-in-chip" type="button" key={tag.id} aria-pressed={symptom === tag.id}
        onClick={() => setSymptom(symptom === tag.id ? null : tag.id)}><SymptomDot color={tag.colorHex} />{tag.label}</button>)}
    </div>
    <div className="calendar-filters">
      <label><input type="checkbox" checked={prn} onChange={event => setPrn(event.target.checked)} /> Show PRN med days</label>
      <label><input type="checkbox" checked={activity} onChange={event => setActivity(event.target.checked)} /> Show activity days</label>
    </div>
    <div className="calendar-grid num" aria-label={`${MONTH.format(first)} calendar`}>
      {WEEK.map(day => <span key={day} className="calendar-weekday">{day}</span>)}
      {Array.from({ length: first.getDay() }, (_, index) => <span className="calendar-blank" key={`blank-${index}`} aria-hidden="true" />)}
      {Array.from({ length: dayCount }, (_, index) => {
        const date = toISO(new Date(year, monthNumber - 1, index + 1, 12));
        const pastOrToday = date <= today;
        const labels = checkInLabels(state, checkInFor(state, date));
        const hasMed = labels.medications.length > 0;
        const hasActivity = labels.activities.length > 0;
        const rest = pastOrToday && Boolean(activeHold(state, date));
        const cut = pastOrToday && cuts.has(date);
        const matches = (!symptom || labels.symptoms.some(tag => tag.id === symptom)) &&
          ((!prn && !activity) || (prn && hasMed) || (activity && hasActivity));
        const description = [DATE.format(asDate(date)), rest && 'Rest Point', cut && 'recorded reduction',
          ...labels.symptoms.map(tag => tag.label), hasMed && 'as-needed meds', hasActivity && 'activities'].filter(Boolean).join(', ');
        return <button className={`calendar-cell${rest ? ' calendar-cell--rest' : ''}${!matches ? ' calendar-cell--dim' : ''}`}
          aria-label={description} aria-current={date === today ? 'date' : undefined}
          disabled={!pastOrToday} type="button" key={date} onClick={() => setSelected(date)}>
          <span className="calendar-number">{index + 1}{cut && <span className="calendar-cut" aria-hidden="true">↓</span>}</span>
          <span className="calendar-dots" aria-hidden="true">
            {labels.symptoms.slice(0, 4).map(tag => <SymptomDot color={tag.colorHex} key={tag.id} />)}
            {labels.symptoms.length > 4 && <span className="calendar-overflow">+{labels.symptoms.length - 4}</span>}
          </span>
          {(hasMed || hasActivity) && <span className="calendar-support" aria-hidden="true" />}
        </button>;
      })}
    </div>
    {historicalTags.size === 0 && <div className="calendar-empty">
      <svg viewBox="0 0 112 44" width="112" height="44" fill="none" strokeWidth="1.25"
        strokeLinecap="round" aria-hidden="true">
        <path className="calendar-empty__horizon" d="M3 25h21l20-12 17 8 15-5 19 9h14" />
        <path className="calendar-empty__path" d="M54 25c3 4-16 6-12 10 3 3 22 2 24 7" />
      </svg>
      <p>No symptoms logged yet.</p>
    </div>}
    <p className="calendar-key">↓ Recorded reduction · shaded day Rest Point · underline med or activity</p>
    <PatternStats state={state} today={today} />
    {selected && <DayDrawer key={selected} state={state} date={selected} cut={cuts.has(selected)} actions={actions}
      onClose={() => setSelected(null)} />}
  </main>;
}
