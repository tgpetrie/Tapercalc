import WeatherIcon from './WeatherIcon.jsx';
import React, { useEffect, useState } from 'react';
import { FEELING_LABELS, formatClockTime, localClockTime } from './journalDisplay.js';
import { InkMark } from './JournalMarks.jsx';
import { DailyMeasurement } from './Measurement.jsx';
import { FINAL_STEP_REVIEW } from './route.js';
import { RestPointEntry } from './Safety.jsx';
import DailyCheckIn, { QuickContext } from './DailyCheckIn.jsx';
import { checkInFor, DOSE_SLOT_LABELS } from './dailyCheckIn.js';
import { FORMULATION_REVIEW, slotAmounts } from './measurement.js';
import { capitalize, doseLabel, formulationSummary, measureInWords, routePosition } from './doseContext.js';
import { DayStepper, longDate } from './NotebookFields.jsx';
import { FormulationFields } from './Measurement.jsx';
import { isExcludedTaperProfile } from './drugClasses.js';
import {
  DIALS, todayISO, fmtDose, dayNumber, currentDose, activeHold,
  nextChange, weekdayName, prettyDate, gapLength, stormyRun, daysBetween, projectFuture,
} from './model.js';
import './instrument.css';
import { LIBRARY_POINTER_IDS, libraryPointer } from './Library.jsx';
import { readerPicks, useReader } from './readerContext.js';

function composeSentence(state, today) {
  const dose = currentDose(state, today);
  const hold = activeHold(state, today);
  const next = nextChange(state, today);
  const recordOnly = state.routePlanned === false || isExcludedTaperProfile(state);

  // A route gives the dose its context elsewhere on the page; only a plain record keeps "recorded baseline".
  const doseLine = state.doseSchedule?.includes('as needed')
    ? 'As-needed dosing.'
    : state.baselineRecorded === false ? 'Add a dose when you’re ready.'
    : recordOnly ? `${fmtDose(dose)} recorded baseline.` : '';

  let phaseLine = '';
  if (hold?.isOpenEnded) {
    phaseLine = `Open-Ended Rest Point at ${fmtDose(hold.dose)}. The route waits until you end the Rest Point.`;
  } else if (state.pausedSince) {
    phaseLine = 'Paused — the route waits. Resume from the map table whenever you’re ready.';
  } else if (hold) {
    phaseLine = `Resting here until ${weekdayName(hold.endsOn)}, ${prettyDate(hold.endsOn)}. Nothing changes until then.`;
  } else if (next && daysBetween(today, next.date) <= 0) {
    phaseLine = 'Today is a step day.';
  } else if (recordOnly) {
    phaseLine = 'Keeping a record. No changes are planned.';
  } else if (!next) {
    phaseLine = 'Steady. Nothing changes today.';
  }
  return { doseLine, phaseLine };
}

/** Collapsed: one hairline row with the summary and Change. Expanded: the fields, indented, and Done. */
function HowYouMeasure({ state, dose, previousDose, baseline, onChange, onOpenGuide }) {
  const [open, setOpen] = useState(false);
  const summary = formulationSummary(state.strategy.formulation, state.medication);
  const hasPicture = state.baselineRecorded !== false && (state.strategy.formulation?.type || state.strategy.slots);
  return <div className={open ? 'measure-row is-open' : 'measure-row'}>
    <div className="measure-row__line">
      <span className="measure-row__label">How you measure it</span>
      <span className="measure-row__summary">{summary || 'not set yet'}</span>
      {onChange && <button type="button" className="margin-link" aria-expanded={open}
        aria-label={open ? 'Done changing how you measure it' : 'Change how you measure it'}
        onClick={() => setOpen(!open)}>{open ? 'Done' : summary ? 'Change' : 'Set it'}</button>}
    </div>
    {hasPicture && <DailyMeasurement strategy={state.strategy} dose={dose} previousDose={previousDose} baseline={baseline}
      medication={state.medication} onOpenGuide={onOpenGuide} />}
    {open && <div className="measure-row__fields">
      <FormulationFields value={state.strategy.formulation || {}} dose={dose} onChange={onChange} />
      <p className="measure-row__note">Only the measuring changes. Your doses and dates stay as they are. Confirm new measurements with your pharmacist.</p>
    </div>}
  </div>;
}

function DoseLog({ state, recordedDoses, actions, today, suggestedDose }) {
  const [date, setDate] = useState(today);
  const [earlier, setEarlier] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmed, setConfirmed] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const rows = recordedDoses.filter(entry => entry.date === date)
    .sort((a, b) => a.time.localeCompare(b.time));
  const taken = rows.some(entry => entry.actual != null);

  function edit(entry) {
    setError('');
    setEditing(entry);
  }

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    const medication = fields.get('medication').trim();
    const planned = fields.get('planned');
    const actual = fields.get('actual') ?? '';
    if (!medication || (planned === '' && actual === '')) {
      setError(!medication ? 'Enter a medication name.' : 'Enter the dose taken or a planned dose.');
      return;
    }
    const dose = {
      id: editing.id, date, medication, time: fields.get('time'),
      actual: actual === '' ? null : Number(actual),
      planned: planned === '' ? null : Number(planned),
      recordedAt: editing.recordedAt || new Date().toISOString(),
    };
    setSaving(true);
    setError('');
    try {
      await actions.saveDoseEntry(dose);
      setConfirmed(previous => ({ id: dose.id, revision: (previous?.revision || 0) + 1 }));
      setEditing(null);
    } catch {
      setError('The entry could not be saved. Try saving again.');
    } finally {
      setSaving(false);
    }
  }

  async function takeNow() {
    if (saving) return;
    const dose = {
      id: crypto.randomUUID(), date: today, medication: state.medication, time: localClockTime(),
      actual: suggestedDose, planned: suggestedDose, recordedAt: new Date().toISOString(),
    };
    setSaving(true);
    setError('');
    try {
      await actions.saveDoseEntry(dose);
      setConfirmed(previous => ({ id: dose.id, revision: (previous?.revision || 0) + 1, undoable: true }));
    } catch {
      setError('The dose could not be saved. Try again.');
    } finally {
      setSaving(false);
    }
  }

  const dayWord = date === today ? 'today' : longDate(date);
  const oneTap = date === today && !taken && Number.isFinite(suggestedDose) && suggestedDose > 0;
  const openForm = (extra = {}) => edit({
    id: crypto.randomUUID(), medication: state.medication, time: localClockTime(), isNew: true,
    ...(date === today && suggestedDose != null ? { actual: suggestedDose } : {}), ...extra,
  });
  return <section className="day-section dose-log" aria-labelledby="dose-log-title">
    <h2 id="dose-log-title">Dose log</h2>

    {earlier && <DayStepper label="Logging for" value={date} max={today} today={today} disabled={saving}
      onChange={next => { setDate(next); edit(null); }} />}

    {taken && date === today && <div className={`took-dose took-dose--done${confirmed?.undoable ? ' took-dose--fresh' : ''}`}
        key={confirmed?.revision || 'done'} aria-hidden="true">
        <svg className="took-dose__check" viewBox="0 0 24 24" width="22" height="22"><path d="M5 12.5l4.2 4.2L19 7" /></svg>
        <span>Taken today{Number.isFinite(rows.find(entry => entry.actual != null)?.actual) ? ` · ${fmtDose(rows.find(entry => entry.actual != null).actual)}` : ''}</span>
      </div>}
      {!editing && (oneTap ? <>
        <button type="button" className="took-dose" disabled={saving} onClick={takeNow}>
          {saving ? 'Saving…' : `I took ${fmtDose(suggestedDose)}`}
        </button>
        <p className="took-dose__note">Saves today’s dose with the time now. Tap once; you can edit or undo it.</p>
      </> : !taken || date !== today ? <button type="button" className="took-dose took-dose--quiet" disabled={saving}
        onClick={() => openForm()}>{date <= today ? `Log a dose for ${dayWord}` : 'Add planned dose'}</button> : null)}
    {rows.length > 0 && <ul className="dose-log__entries">
      {rows.map(entry => {
        const time = formatClockTime(entry.time, state.timeFormat);
        const saved = confirmed?.id === entry.id;
        return <li key={entry.id} className="dose-log__entry">
          <div role={saved ? 'status' : undefined} className="dose-log__label">
            {(entry.actual != null || saved) && <InkMark key={saved ? confirmed.revision : 'saved'} animate={saved} />}
            <strong>{entry.actual == null ? 'Planned dose logged' : 'Dose logged'}{time && <> at <time dateTime={entry.time}>{time}</time></>}</strong>
          </div>
          <p className="num">{entry.medication}
            {entry.actual != null && ` · Taken ${fmtDose(entry.actual)}`}
            {entry.planned != null && ` · Planned ${fmtDose(entry.planned)}`}
          </p>
          <span className="dose-log__entry-links">
            <button className="margin-link" type="button" disabled={saving} onClick={() => edit(entry)}
              aria-label={`Edit dose entry for ${entry.medication}${time ? ` at ${time}` : ''}`}>Edit</button>
            {saved && confirmed.undoable && <button className="margin-link" type="button" disabled={saving}
              onClick={() => { actions.removeDoseEntry(entry.id); setConfirmed(null); }}>Undo</button>}
          </span>
        </li>;
      })}
    </ul>}

    {editing ? <form key={editing.id} className="dose-entry-form notebook-rows" onSubmit={save}>
      <fieldset disabled={saving}>
        <label className="notebook-row"><span>Medication</span>
          <input name="medication" type="text" defaultValue={editing.medication} required />
        </label>
        <label className="notebook-row"><span>Dose time</span>
          <input name="time" type="time" defaultValue={editing.time || ''} required={editing.isNew}
            onClick={event => {
              try { event.currentTarget.showPicker?.(); } catch { /* The native control still supports typing. */ }
            }} />
        </label>
        {date <= today && <label className="notebook-row"><span>Actual dose (mg)</span>
          <input name="actual" type="number" inputMode="decimal" min="0" step="0.001" defaultValue={editing.actual ?? ''} autoFocus />
        </label>}
        <label className="notebook-row"><span>Planned dose (mg)</span>
          <input name="planned" type="number" inputMode="decimal" min="0" step="0.001" defaultValue={editing.planned ?? ''} />
        </label>
        {error && <p className="caution" role="alert">{error}</p>}
        <div className="notebook-actions">
          <button type="submit" className="margin-link margin-link--ink">{saving ? 'Saving…' : 'Save dose entry'}</button>
          <button type="button" className="margin-link" onClick={() => edit(null)}>Cancel</button>
          {!editing.isNew && <button type="button" className="margin-link" onClick={() => {
            actions.removeDoseEntry(editing.id);
            edit(null);
          }}>Remove entry</button>}
        </div>
      </fieldset>
    </form> : <>
      {error && <p className="caution" role="alert">{error}</p>}
      <p className="notebook-actions">
        {oneTap && <button type="button" className="margin-link" onClick={() => openForm()}>Different amount or time</button>}
        {taken && date === today && <button type="button" className="margin-link" onClick={() => openForm({ actual: undefined })}>Log another dose</button>}
        <button type="button" className="margin-link" aria-expanded={earlier} onClick={() => {
          if (earlier) setDate(today);
          setEarlier(!earlier);
          edit(null);
        }}>{earlier ? 'Back to today' : 'Log an earlier day'}</button>
      </p>
    </>}
  </section>;
}

/**
 * Split days: check off each scheduled dose and note when symptoms rise in
 * between, so interdose dips show up in the record instead of in memory.
 */
function DoseTimes({ state, today, dose, useRouteSlots, actions }) {
  const baseline = state.planAnchor?.dose ?? state.events[0]?.dose ?? dose;
  const amounts = useRouteSlots && Number.isFinite(dose) ? slotAmounts(state.strategy, baseline, dose) : null;
  const slots = amounts ? Object.keys(amounts).filter(slot => amounts[slot] > 0).map(slot => slot.toLowerCase())
    : (state.doseSchedule || []).filter(slot => DOSE_SLOT_LABELS[slot]);
  const log = checkInFor(state, today);
  const taken = log.dosesTaken || {};
  const spikes = log.interdose || [];
  if (slots.length < 2) return null;
  const lastTaken = slots.filter(slot => taken[slot]).sort((a, b) => taken[a].localeCompare(taken[b])).at(-1);
  return <section className="day-section dose-times" aria-labelledby="dose-times-title">
    <h2 id="dose-times-title">Today’s doses</h2>
    <ul className="dose-times__list">
      {slots.map(slot => {
        const label = DOSE_SLOT_LABELS[slot];
        const mg = amounts?.[label === 'Afternoon' ? 'Midday' : label];
        const time = taken[slot] && formatClockTime(taken[slot], state.timeFormat);
        return <li key={slot}>
          <button type="button" className="dose-times__check" aria-pressed={Boolean(taken[slot])}
            onClick={() => actions.toggleDoseTaken(today, slot, localClockTime())}>
            <span className="dose-times__box" aria-hidden="true">{taken[slot] ? '✓' : ''}</span>
            <span>{label}{mg != null && <span className="num"> · {fmtDose(mg)}</span>}</span>
            <span className="dose-times__time num">{time ? `Taken ${time}` : 'Not yet'}</span>
          </button>
        </li>;
      })}
    </ul>
    <button type="button" className="margin-link" onClick={() => actions.addInterdoseSpike(today,
      { time: localClockTime(), after: lastTaken || '' })}>Symptoms rising between doses? Log the time</button>
    {spikes.length > 0 && <ul className="dose-times__spikes">
      {spikes.map((spike, index) => <li key={`${spike.time}-${index}`} className="num">
        Between-dose rise at {formatClockTime(spike.time, state.timeFormat)}{spike.after && ` · after ${DOSE_SLOT_LABELS[spike.after]} dose`}
        <button type="button" className="margin-link" aria-label={`Remove between-dose note at ${formatClockTime(spike.time, state.timeFormat)}`}
          onClick={() => actions.removeInterdoseSpike(today, index)}>Remove</button>
      </li>)}
    </ul>}
  </section>;
}

function FeelingCheckIn({ feeling, onSave }) {
  const [feedback, setFeedback] = useState('');
  const [pending, setPending] = useState(null);

  async function save(value) {
    setFeedback('');
    setPending(value);
    try {
      await onSave(value);
      setFeedback('Saved');
    } catch {
      setFeedback('Could not save. Try again.');
    } finally {
      setPending(null);
    }
  }

  const selected = pending ?? feeling;
  return <section className="day-section feeling-check-in" aria-labelledby="feeling-title">
    <h2 id="feeling-title">How are you feeling today?</h2>
    <p className="today-section-hint">Tap to log how your body and nervous system feel.</p>
    <div className="weather-row" role="group" aria-labelledby="feeling-title">
      {Object.entries(FEELING_LABELS).map(([value, label]) => (
        <button key={value} type="button" className={`weather-word ${selected === value ? 'is-chosen' : ''}`}
          aria-pressed={selected === value} aria-disabled={Boolean(pending)} onClick={() => { if (!pending) save(value); }}>
          <WeatherIcon kind={value} size={27} /><span>{label}</span>
        </button>
      ))}
    </div>
    <p className="today-save-status" role="status">{feedback}</p>
  </section>;
}

function TodayNote({ note, onSave }) {
  const [draft, setDraft] = useState(null);
  const [original, setOriginal] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const dirty = draft !== null && draft.trim() !== original;

  useEffect(() => {
    if (feedback !== 'Note saved ✓') return undefined;
    const timeout = setTimeout(() => setFeedback(''), 4000);
    return () => clearTimeout(timeout);
  }, [feedback]);

  async function save(event) {
    event.preventDefault();
    if (!dirty || saving) return;
    setFeedback('');
    setSaving(true);
    try {
      await onSave(draft.trim());
      setDraft(null);
      setFeedback('Note saved ✓');
    } catch {
      setFeedback('Could not save your note. Try again.');
    } finally {
      setSaving(false);
    }
  }

  return <section className="day-section" aria-labelledby="today-note-title">
    <h2 id="today-note-title">Today’s note</h2>
    {draft !== null ? <form className="note-panel" onSubmit={save}>
      <textarea aria-labelledby="today-note-title" className="note-field" autoFocus rows={3}
        disabled={saving} value={draft} onChange={event => setDraft(event.target.value)} />
      <div className="settings__actions">
        <button className="door" type="submit" disabled={!dirty || saving}>
          {saving ? 'Saving…' : 'Save note'}
        </button>
        <button className="door" type="button" disabled={saving} onClick={() => {
          setDraft(null);
          setFeedback('');
        }}>Cancel</button>
      </div>
    </form> : <>
      {note && <p className="note-display">{note}</p>}
      <button className="margin-link" type="button" onClick={() => {
        setOriginal(note || '');
        setDraft(note || '');
        setFeedback('');
      }}>{note ? 'Edit note' : 'Add a note'}</button>
    </>}
    <p className="today-save-status" role="status">{feedback}</p>
  </section>;
}

export default function Today({ state, recordedState = state, actions, today = todayISO() }) {
  const iso = today;
  const entry = recordedState?.journal[iso] || {};
  const recordedDoses = recordedState?.doseLog || [];
  const doseCount = recordedDoses.filter(dose => dose.date === iso && dose.actual != null).length;
  const checkedIn = Boolean(recordedState?.dailyLogs?.[iso]);
  const feeling = FEELING_LABELS[entry.weather];
  const recorded = [
    doseCount > 0 && (doseCount === 1 ? 'Dose taken' : `${doseCount} doses taken`),
    feeling && `How you felt: ${feeling}`,
    checkedIn && 'Daily check-in',
    entry.note && 'Note',
  ].filter(Boolean);
  const { doseLine, phaseLine } = composeSentence(state, iso);
  const future = projectFuture(state, iso);
  const planned = state.routePlanned && !state.pausedSince && !future.issue && state.planAnchor?.date <= iso;
  const useRouteSlots = state.routePlanned && !state.pausedSince && !future.issue && (!state.planAnchor || planned);
  const todayStep = planned ? future.steps.find(step => step.date === iso) : null;
  const measurementDose = activeHold(state, iso)?.dose ?? (planned ? todayStep?.dose ?? future.plannedDose : currentDose(state, iso));
  const day = dayNumber(state, iso);
  const gap = gapLength(state, iso);
  const roughStretch = stormyRun(state, iso) >= DIALS.STORMY_RUN_LENGTH;
  const hasDailyDose = state.baselineRecorded !== false && !state.doseSchedule?.includes('as needed');
  const baseline = state.planAnchor?.dose ?? state.events[0]?.dose ?? measurementDose;
  const measured = hasDailyDose ? measureInWords(measurementDose, state.strategy, baseline, future.plannedDose ?? measurementDose, state.medication) : null;
  const shownDose = hasDailyDose && Number.isFinite(measurementDose) ? measured?.mg ?? measurementDose : null;
  const position = hasDailyDose ? routePosition(state, iso) : null;
  const [restOpen, setRestOpen] = useState(false);
  const routeLine = position && [
    position.start > shownDose && `Down from ${doseLabel(position.start)}`,
    position.total > 0 && (position.step > 0 ? `Step ${position.step} of ${position.total}` : `${position.total} steps planned`),
  ].filter(Boolean).join(' · ');
  const nextLine = position?.next && `Next step: ${doseLabel(measureInWords(position.next.dose, state.strategy, baseline)?.mg ?? position.next.dose)} on ${longDate(position.next.date)}${activeHold(state, iso) ? ', after the hold' : ''}.`;

  return (
    <main className="page today-page">
      <div className="today">
        <header className="today-masthead">
          <h1>Today</h1>
          <p className="today-coordinate num">
            <span>Day {day}</span>
            {feeling && <span>{feeling}</span>}
          </p>
        </header>
        {gap >= DIALS.GAP_SENTENCE_AFTER_DAYS && !doseCount && (
          <div className="welcome-back">Welcome back. Picking up from today.</div>
        )}

        <div className="today-workspace">
          <section className="today-instrument today-dose" aria-label="Today’s dose">
            <p className="today-dose__med">{state.medication}</p>
            {shownDose != null && <p className="today-dose__value num">{doseLabel(shownDose)} <span>today</span></p>}
            {measured?.text && <p className="today-dose__measure">{capitalize(measured.text)}</p>}
            {(routeLine || nextLine) && <p className="today-dose__route num">
              {routeLine && <span>{routeLine}</span>}
              {nextLine && <span>{nextLine}</span>}
            </p>}
            {(doseLine || phaseLine) && <div className="today__sentence">
              {doseLine && <p>{doseLine}</p>}
              {phaseLine && <p>{phaseLine}</p>}
            </div>}
            {todayStep?.finalReview && <p className="caution">{FINAL_STEP_REVIEW}</p>}
            {measured?.review && <p className="caution">{FORMULATION_REVIEW}</p>}
            <p className="today-dose__actions">
              {actions.openPath && <button type="button" className="margin-link" onClick={actions.openPath}>See full route on Path →</button>}
              {state.baselineRecorded !== false && actions.addRestPoint && <button type="button" className="margin-link" aria-expanded={restOpen}
                onClick={() => setRestOpen(!restOpen)}>Hold this dose longer</button>}
              {actions.openMapTable && <button type="button" className="margin-link" onClick={actions.openMapTable}>Adjust inputs on Plan →</button>}
            </p>
            <RestPointEntry compact state={state} open={restOpen} onOpenChange={setRestOpen} onSave={actions.addRestPoint} />
            {hasDailyDose && <HowYouMeasure state={state} dose={measurementDose} previousDose={future.plannedDose ?? measurementDose}
              baseline={baseline} onChange={actions.setFormulation} onOpenGuide={actions.openMeasuring} />}
            {hasDailyDose && <DoseTimes state={state} today={iso} dose={measurementDose} useRouteSlots={useRouteSlots} actions={actions} />}
            <DoseLog key={`dose-${iso}`} state={state} recordedDoses={recordedDoses} actions={actions} today={iso}
              suggestedDose={shownDose} />
          </section>
          <div className="today-quick-check-in">
            <FeelingCheckIn key={`feeling-${iso}`} feeling={entry.weather} onSave={actions.setWeather} />
            <QuickContext log={checkInFor(state, iso)} date={iso} onToggle={actions.toggleCheckInTrigger} />
            {entry.weather && entry.weather !== 'clear' && <button className="margin-link today-symptom-exercises"
              type="button" onClick={actions.openSymptomExercises}>Need relief right now? Open Symptom Exercises →</button>}
          </div>
          <div className="today-journal">
            <DailyCheckIn key={`check-in-${iso}`} state={state} date={iso} actions={actions} />
            {entry.weather === 'stormy' && recordedState?.dossier?.groundingKit && (
              <button className="margin-link today-grounding" type="button" onClick={actions.openGroundingKit}>Open my Grounding Kit</button>
            )}
            <TodayNote key={`note-${iso}`} note={entry.note} onSave={actions.setNote} />
            <TodayReading state={state} today={iso} onOpen={actions.openLibraryPage} />

            {roughStretch && (
              <div className="rough-stretch">
                Rough stretch. The Library has a page on waves, and support is a tap away.
              </div>
            )}
            <div className="support-line">
              <button className="margin-link" onClick={actions.openHardDay}>Having a hard day?</button>
              <span aria-hidden="true"> · </span>
              <button className="margin-link" onClick={actions.openSupport}>Need support? →</button>
            </div>
            <button className="margin-link today-calendar" type="button" onClick={actions.openCalendar}>Zoom out to Calendar →</button>
            {recorded.length > 0 && <section className="today-completion" aria-labelledby="today-completion-title">
              <div className="today-completion__heading"><InkMark size={22} /><h2 id="today-completion-title">Today is logged.</h2></div>
              <p className="num">{recorded.join(' · ')}</p>
              <button className="door" type="button" onClick={actions.openPath}>View on Path →</button>
            </section>}
          </div>
        </div>
      </div>
    </main>
  );
}

/** One quiet pointer into the Library, chosen by who is reading and where the route is. */
function TodayReading({ state, today, onOpen }) {
  const [reader] = useReader();
  if (!onOpen) return null;
  const [id] = readerPicks(reader, state, today, LIBRARY_POINTER_IDS, 1);
  const page = id && libraryPointer(id);
  if (!page) return null;
  return <p className="today-reading">
    <span>From the Library, for where you are</span>
    <button className="margin-link" type="button" onClick={() => onOpen(id)}>{page.title} →</button>
  </p>;
}
