import WeatherIcon from './WeatherIcon.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { InkMark } from './JournalMarks.jsx';
import { DailyMeasurement } from './Measurement.jsx';
import { FINAL_STEP_REVIEW } from './route.js';
import { RestPointEntry } from './Safety.jsx';
import DailyCheckIn from './DailyCheckIn.jsx';
import { isExcludedTaperProfile } from './drugClasses.js';
import {
  DIALS, todayISO, fmtDose, dayNumber, currentDose, activeHold,
  nextChange, weekdayName, prettyDate, gapLength, stormyRun, daysBetween, projectFuture,
} from './model.js';

/**
 * Today — ground level. One purpose: receive the day's mark.
 * The screen is a sentence, not a layout. After the mark, the day's
 * weather and note wait quietly below — a field journal, never a form.
 */

function composeSentence(state) {
  const dose = currentDose(state);
  const hold = activeHold(state);
  const next = nextChange(state);

  const doseLine = state.doseSchedule?.includes('as needed')
    ? 'As-needed dosing.'
    : state.baselineRecorded === false ? 'Add a dose when you’re ready.' : `${fmtDose(dose)} recorded baseline.`;

  let phaseLine = '';
  if (hold?.isOpenEnded) {
    phaseLine = `Open-Ended Rest Point at ${fmtDose(hold.dose)}. The route waits until you end the Rest Point.`;
  } else if (state.pausedSince) {
    phaseLine = 'Paused — the route waits. Resume from the map table whenever you’re ready.';
  } else if (hold) {
    phaseLine = `Hold week — nothing changes until ${weekdayName(hold.endsOn)}.`;
  } else if (next) {
    const inDays = daysBetween(todayISO(), next.date);
    phaseLine =
      inDays <= 0 ? `Today’s tracked step is ${fmtDose(next.dose)}.`
      : inDays <= 3 ? `A step down is coming ${weekdayName(next.date)}.`
      : `Steady until ${prettyDate(next.date)}, then ${fmtDose(next.dose)}.`;
  } else if (state.routePlanned === false || isExcludedTaperProfile(state)) {
    phaseLine = 'Keeping a record. No changes are planned.';
  } else {
    phaseLine = 'Steady. Nothing changes today.';
  }
  return { doseLine, phaseLine };
}

/** The daymark: press and hold. Release early, and nothing happens. */
function Daymark({ marked, onMark }) {
  const [holding, setHolding] = useState(false);
  const [sealed, setSealed] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const seal = () => {
    clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
    setSealed(true);
    onMark();
  };
  const begin = (event) => {
    if (marked || timer.current !== null || (event.button != null && event.button !== 0)) return;
    event.preventDefault();
    setHolding(true);
    timer.current = setTimeout(seal, DIALS.DAYMARK_HOLD_MS);
  };

  const cancel = () => {
    clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };

  return (
    <div className="daymark-entry">
      <button
        className={`daymark ${holding ? 'is-holding' : ''} ${marked ? 'is-marked' : ''}`}
        onPointerDown={begin}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !marked && !e.repeat) begin(e); }}
        onKeyUp={cancel}
        onBlur={cancel}
        aria-label={marked ? 'Day marked' : 'Press and hold to mark the day'}
      >
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <circle className="daymark__paper" cx="32" cy="32" r="29" />
          <circle className="daymark__ring" cx="32" cy="32" r="30" />
        </svg>
        {marked && <InkMark animate={sealed} size={40} />}
      </button>
      {!marked && <div className="daymark__hint">hold to mark the day</div>}
      {!marked && (
        <button
          type="button"
          className="margin-link daymark__alt"
          onClick={seal}
        >
          or mark today with one tap
        </button>
      )}
    </div>
  );
}

function DoseLog({ state, actions, today }) {
  const [date, setDate] = useState(today);
  const [editing, setEditing] = useState(null);
  const [confirmed, setConfirmed] = useState(null);
  const rows = (state.doseLog || []).filter(entry => entry.date === date)
    .sort((a, b) => a.time.localeCompare(b.time));

  function save(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const medication = fields.get('medication').trim();
    const planned = fields.get('planned');
    const actual = fields.get('actual') ?? '';
    if (!medication || (planned === '' && actual === '')) return;
    const id = editing.id || crypto.randomUUID();
    setConfirmed(previous => date === today && actual !== '' ? { id, revision: (previous?.revision || 0) + 1 } : null);
    actions.saveDoseEntry({
      id, date, medication, time: fields.get('time'),
      planned: planned === '' ? null : Number(planned),
      actual: actual === '' ? null : Number(actual),
    });
    setEditing(null);
  }

  return (
    <details className="day-section setup__details">
      <summary>Dose log</summary>
      <p>Record each dose separately, with a planned amount, an amount taken, or both. Add a separate entry for each medication during a crossover.</p>
      <label className="welcome__field">
        <span>Log date</span>
        <input type="date" value={date} required onChange={event => {
          if (event.target.value) setDate(event.target.value);
          setEditing(null);
        }} />
      </label>
      {rows.length > 0 && (
        <ul>
          {rows.map(entry => (
            <li key={entry.id}>
              <button className="margin-link" type="button" onClick={() => setEditing(entry)}>
                {entry.medication}{entry.time && ` at ${entry.time}`}
                {entry.planned != null && ` · Planned ${fmtDose(entry.planned)}`}
                {entry.actual != null && ` · Taken ${fmtDose(entry.actual)}`} · Edit
              </button>
              {date === today && entry.actual != null && <InkMark key={confirmed?.id === entry.id ? confirmed.revision : 'saved'}
                animate={confirmed?.id === entry.id} />}
            </li>
          ))}
        </ul>
      )}
      {editing ? (
        <form key={editing.id || 'new'} className="welcome__form dose-entry-form" onSubmit={save}>
          <label className="welcome__field"><span>Medication</span>
            <input name="medication" type="text" defaultValue={editing.medication} required />
          </label>
          <label className="welcome__field"><span>Time (optional)</span>
            <input name="time" type="time" defaultValue={editing.time || ''} />
          </label>
          <label className="welcome__field"><span>Planned dose (mg)</span>
            <input name="planned" type="number" min="0" step="0.001" defaultValue={editing.planned ?? ''} />
          </label>
          {date <= today && <label className="welcome__field"><span>Actual dose (mg)</span>
            <input name="actual" type="number" min="0" step="0.001" defaultValue={editing.actual ?? ''} />
          </label>}
          <div className="calculator-header__actions">
            <button type="submit" className="door door--primary">Save dose entry</button>
            <button type="button" className="door" onClick={() => setEditing(null)}>Cancel</button>
            {editing.id && <button type="button" className="margin-link" onClick={() => {
              actions.removeDoseEntry(editing.id);
              setEditing(null);
            }}>Remove entry</button>}
          </div>
        </form>
      ) : (
        <button type="button" className="door" onClick={() => setEditing({ medication: state.medication })}>Add dose entry</button>
      )}
    </details>
  );
}

export default function Today({ state, actions, today = todayISO() }) {
  const iso = today;
  const entry = state.journal[iso] || {};
  const marked = !!entry.marked;
  const { doseLine, phaseLine } = composeSentence(state);
  const future = projectFuture(state, iso);
  const planned = state.routePlanned && !state.pausedSince && !future.issue && state.planAnchor?.date <= iso;
  const todayStep = planned ? future.steps.find(step => step.date === iso) : null;
  const measurementDose = activeHold(state, iso)?.dose ?? (planned ? todayStep?.dose ?? future.plannedDose : currentDose(state));
  const day = dayNumber(state, iso);
  const gap = gapLength(state);
  const evening = new Date().getHours() >= 18;
  const roughStretch = stormyRun(state) >= DIALS.STORMY_RUN_LENGTH;
  const [noteOpen, setNoteOpen] = useState(false);
  const [weatherOpen, setWeatherOpen] = useState(false);

  // the day's record waits below the mark — visible once the day is
  // sealed, or when the person reaches for it early
  const showWeather = marked || weatherOpen || !!entry.weather;
  const showNote = marked || noteOpen || !!entry.note;

  return (
    <main className="page today-page">
      <div className="today">
        <h1>Today</h1>
        {gap >= DIALS.GAP_SENTENCE_AFTER_DAYS && !marked && (
          <div className="welcome-back">Welcome back. Picking up from today.</div>
        )}

        <div className="today__sentence voice">
          <div className="voice--day num">Day {day}</div>
          {marked ? (
            <div className="marked-sentence">
              <p className="marked-primary">Marked.</p>
              <p className="marked-secondary">{evening ? 'Rest well.' : 'See you tomorrow.'}</p>
            </div>
          ) : (
            <>
              {state.strategy.formulation?.type !== 'liquid' && state.strategy.formulation?.type !== 'compounded' && <p className="num">{doseLine}</p>}
              <p className="quiet num">{phaseLine}</p>
            </>
          )}
        </div>
        {todayStep?.finalReview && <p className="caution">{FINAL_STEP_REVIEW}</p>}
        {state.baselineRecorded !== false && (state.strategy.formulation?.type || state.strategy.slots) && <>
          <h2>{planned && !future.openEnded ? 'Tracked discussion draft' : 'Recorded dose measurement'}</h2>
          <DailyMeasurement strategy={state.strategy} dose={measurementDose} previousDose={future.plannedDose ?? measurementDose}
            baseline={state.planAnchor?.dose ?? state.events[0]?.dose ?? measurementDose} />
        </>}

        <Daymark key={`daymark-${iso}`} marked={marked} onMark={actions.markToday} />
        <DoseLog state={state} actions={actions} today={iso} />
        <DailyCheckIn key={iso} state={state} date={iso} actions={actions} />
        <RestPointEntry state={state} onSave={actions.addRestPoint} />

        {showWeather && (
          <div className="day-section">
            <div className="day-section__label">Today’s weather</div>
            <div className="weather-row">
              {DIALS.WEATHER_WORDS.map((w) => (
                <button
                  key={w}
                  className={`weather-word ${entry.weather === w ? 'is-chosen' : ''}`}
                  onClick={() => actions.setWeather(entry.weather === w ? null : w)}
                >
                  <WeatherIcon kind={w} size={36} />
                  <span>{w}</span>
                </button>
              ))}
            </div>
            {!entry.weather && (
              <div className="day-section__hint">A simple way to mark how the day felt.</div>
            )}
          </div>
        )}

        {showNote && (
          <div className="day-section">
            <div className="day-section__label">Today’s note</div>
            {noteOpen ? (
              <div className="note-panel">
                <textarea
                  className="note-field"
                  autoFocus
                  rows={3}
                  placeholder="a few lines, if you want them — this stays with today"
                  defaultValue={entry.note || ''}
                  onBlur={(e) => { actions.setNote(e.target.value); setNoteOpen(false); }}
                />
                <div className="note-panel__hint">saved when you tap away · kept with Day {day}</div>
              </div>
            ) : entry.note ? (
              <>
                <div className="note-display">{entry.note}</div>
                <div className="day-section__tools">
                  <button className="margin-link" onClick={() => setNoteOpen(true)}>edit note</button>
                </div>
              </>
            ) : (
              <div className="day-section__tools">
                <button className="margin-link" onClick={() => setNoteOpen(true)}>add a note</button>
              </div>
            )}
          </div>
        )}

        {!showWeather && !showNote && (
          <div className="margin-row" style={{ marginTop: '1.6rem' }}>
            <button className="margin-link" onClick={() => setWeatherOpen(true)}>weather</button>
            <button className="margin-link" onClick={() => setNoteOpen(true)}>note</button>
          </div>
        )}

        {roughStretch && (
          <div className="rough-stretch">
            Rough stretch. The Library has a page on waves, and support is a tap away.
          </div>
        )}

        <div className="support-line">
          <button className="margin-link" onClick={actions.openHardDay}>
            Having a hard day?
          </button>
          <span aria-hidden="true"> · </span>
          <button className="margin-link" onClick={actions.openSupport}>
            Need support? →
          </button>
        </div>
      </div>
    </main>
  );
}
