import { CARE_TEAM, cleanDossier } from './dossier.js';
import { FEELING_LABELS, formatClockTime } from './journalDisplay.js';
import React, { useState } from 'react';
import { DISCUSSION_DRAFT, activeHold, addDays, dayNumber, daysBetween, fmtDose, currentDose, prettyDate,
  projectFuture, scheduleRows, exportSchedule, todayISO } from './model.js';
import { FINAL_STEP_REVIEW, GENTLE_PACES, normalizeStrategy } from './route.js';
import { FORMULATION_REVIEW, SLOTS, incrementMg, isHybrid, isLiquid, measureDose, tidy } from './measurement.js';
import { symptomLabels } from './safetyData.js';
import { mayNotSplit, releaseKind } from './pieces.js';
import { ConcurrentMedicationList } from './ConcurrentMedications.jsx';
import { RecentPatterns } from './PatternStats.jsx';
import { isExcludedTaperProfile } from './drugClasses.js';
import WeatherIcon from './WeatherIcon.jsx';

/**
 * Summary — one printable page: the record, set out plainly for a prescriber,
 * a care team, or a trusted person. Notes are private unless included.
 */

const fullDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const kindLabel = (e) =>
  e.kind === 'start' ? 'Started'
  : e.kind === 'hold' ? e.isOpenEnded ? 'Open-Ended Rest Point' : `Scheduled Pause for ${e.lengthDays} days`
  : e.kind === 'updose' ? 'Route Restoration'
  : 'Stepped down';

/** True when a measured dose would mean cutting a tablet that must not be split. */
function needsForbiddenSplit(measurement, form, medication) {
  if (!mayNotSplit(releaseKind(form, medication)) || !(form?.strength > 0)) return false;
  const amounts = measurement?.slots
    ? Object.values(measurement.slotsTabletMg || measurement.slots)
    : [measurement?.tabletMg ?? (form.type === 'tablet' ? measurement?.rounded : null)];
  return amounts.some(mg => mg > 0 && Math.abs(mg / form.strength - Math.round(mg / form.strength)) > 1e-9);
}

function dispenseEstimate(state, strategy, today, baseline) {
  const form = strategy.formulation;
  if (!incrementMg(form) || state.baselineRecorded === false || state.doseSchedule.includes('as needed')) return 'Review with pharmacist';
  const future = projectFuture(state, today);
  let dose = future.plannedDose ?? currentDose(state, today);
  let tablets = 0;
  let ml = 0;
  const steps = new Map(future.steps.map(step => [step.date, step]));
  for (let day = 0; day < 30; day++) {
    const step = steps.get(addDays(today, day));
    const next = step?.dose ?? dose;
    const measurement = measureDose(next, dose, strategy, baseline);
    if (measurement.review || step?.finalReview || needsForbiddenSplit(measurement, form, state.medication)) {
      return 'Review measurement flags with pharmacist';
    }
    dose = next;
    ml += measurement.ml ?? 0;
    if (isHybrid(form)) tablets += measurement.tabletMg / form.strength;
    if (form.type === 'tablet') tablets += measurement.rounded / form.strength;
  }
  if (isHybrid(form)) return `${tidy(tablets)} tablets + ${tidy(ml)} mL liquid`;
  return isLiquid(form) ? `${tidy(ml)} mL` : `${tidy(tablets)} tablets`;
}

function formula(strategy) {
  const target = fmtDose(strategy.targetDose);
  const cut = strategy.shape === 'linear' ? fmtDose(strategy.amount)
    : strategy.shape === 'gentle' ? `the larger of ${GENTLE_PACES[strategy.pace]?.percent ?? 5}% of the current dose or ${fmtDose(strategy.minCut)}`
      : `${strategy.percent}% of the current dose`;
  const micro = strategy.distribution === 'micro' ? `, divided into steps about every ${strategy.sliceEveryDays} days` : '';
  return `Subtract ${cut} every ${strategy.intervalDays} days${micro}. Target ${target}.`;
}

export default function Summary({ state, onBack, backLabel = '← Back to Library', readOnly = false, sharedNotes = null }) {
  // Owner chooses whether notes are included; a shared view is told by the sender.
  const [withNotes, setWithNotes] = useState(false);
  const [withSchedule, setWithSchedule] = useState(false);
  const includeNotes = readOnly ? !!sharedNotes : withNotes;
  const dossier = cleanDossier(state.dossier);
  const [withCareTeam, setWithCareTeam] = useState(!readOnly && dossier.includeCareTeam);
  const careTeam = readOnly ? [] : CARE_TEAM.filter(([key]) => dossier[key]);
  const schedule = !readOnly && withSchedule ? scheduleRows(state) : [];

  const days = Object.entries(state.journal).filter(([, v]) => v.marked);
  const weather = { clear: 0, unsettled: 0, foggy: 0, stormy: 0 };
  Object.values(state.journal).forEach((v) => { if (v.weather in weather) weather[v.weather] += 1; });
  const notes = Object.entries(state.journal).filter(([, v]) => v.note).sort(([a], [b]) => (a < b ? 1 : -1));
  const changes = state.events.filter(event => event.kind !== 'start' || state.baselineRecorded !== false);
  const today = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const iso = todayISO();
  const strategy = normalizeStrategy(state.strategy);
  const form = strategy.formulation;
  const baseline = state.planAnchor?.dose ?? state.events[0]?.dose ?? 0;
  const dose = currentDose(state);
  const measurement = measureDose(dose, dose, strategy, baseline);
  const hold = activeHold(state);
  const restsWithSymptoms = state.events.filter(event => event.kind === 'hold' && event.symptomTags?.length);
  const symptoms = symptomLabels([...new Set(restsWithSymptoms.flatMap(event => event.symptomTags))]);
  const revisions = (state.revisionHistory || []).slice(-5).reverse();
  const clinicNotes = state.clinicNotes || [];
  const clinicQuestions = clinicNotes.filter(note => note.questionId);
  const otherNotes = clinicNotes.filter(note => !note.questionId);
  const upcoming = readOnly ? [] : scheduleRows(state).filter(row => row.relative || row.date >= iso);
  const formulationReview = upcoming.some(row => row.measurement?.review);
  const finalReview = upcoming.some(row => row.finalReview);

  return (
    <div className="reading summary">
      <div className="summary__controls">
        {onBack && <button className="back-link" onClick={onBack}>{backLabel}</button>}
        {!readOnly && (
          <>
            <label className="summary__check">
              <input type="checkbox" checked={withNotes} onChange={(e) => setWithNotes(e.target.checked)} />
              <span>include my daily notes</span>
            </label>
            <label className="summary__check">
              <input type="checkbox" checked={withSchedule} onChange={event => setWithSchedule(event.target.checked)} />
              <span>Include dose schedule</span>
            </label>
            {careTeam.length > 0 && <label className="summary__check">
              <input type="checkbox" checked={withCareTeam} onChange={event => setWithCareTeam(event.target.checked)} />
              <span>Include care-team details</span>
            </label>}
            <button className="door" onClick={() => exportSchedule(state)}>Download schedule CSV</button>
            <button className="door door--primary" onClick={() => window.print()}>print or save as PDF</button>
          </>
        )}
      </div>

      <p className="draft-watermark">{DISCUSSION_DRAFT}</p>
      <h2>{readOnly ? 'Taper summary' : 'Clinician Printout'}</h2>
      <p className="summary__meta">
        {state.medication} · started {fullDate(state.startDate)} · prepared {today}
      </p>
      {!readOnly && <div className="clinician-overview num">
        <section aria-label="Concurrent Medications">
          <strong>Concurrent Medications</strong>
          <ConcurrentMedicationList medications={state.concurrentMedications} />
        </section>
        <p><strong>Active Workspace Draft</strong></p>
        {symptoms.length > 0 && <div className="urgent-guidance">
          <strong>Logged urgent symptom triggers</strong><p>{symptoms.join(' · ')}</p>
        </div>}
        <p><strong>Rest Points</strong> {hold ? hold.isOpenEnded
          ? `Open-ended at ${fmtDose(hold.dose)} since ${fullDate(hold.date)} (${daysBetween(hold.date, iso)} days so far). Upcoming steps follow stabilization.`
          : `Scheduled Pause for ${daysBetween(hold.date, hold.endsOn)} days. Pause ends ${fullDate(hold.endsOn)}.` : 'No active Rest Point.'}</p>
        <RecentPatterns state={state} today={iso} />
        <p><strong>Formulation</strong> {isLiquid(form) ? `${form.type} oral preparation · ${form.concentration} mg/mL · ${form.syringeSize} mL syringe`
          : form?.type === 'tablet' ? `${form.strength} mg tablets · ${mayNotSplit(releaseKind(form, state.medication))
            ? 'do not split unless the prescriber or pharmacist approves' : form.scoring === 0.5 ? 'scored halves' : 'whole only'}` : 'Unspecified'}</p>
        <dl className="slot-grid">
          {SLOTS.map(slot => <div key={slot}><dt>{slot}</dt><dd>{measurement.slots ? fmtDose(measurement.slots[slot]) : '—'}</dd></div>)}
          <div><dt>Daily total</dt><dd>{state.baselineRecorded === false ? '—' : fmtDose(dose)}</dd></div>
          <div><dt>Estimated 30-day dispense</dt><dd>{dispenseEstimate(state, strategy, iso, baseline)}</dd></div>
        </dl>
        <p><strong>Calculation assumptions</strong> {state.routePlanned && !isExcludedTaperProfile(state) ? `${formula(strategy)} Baseline ${fmtDose(baseline)}.` : 'Record only.'}
          {incrementMg(form) != null && ` Measurement increment ${isLiquid(form) ? `${form.graduation} mL` : fmtDose(incrementMg(form))}.`}
          {strategy.targetDose === 0 && strategy.minStepFloor > 0 && ` Minimum measurable step ${fmtDose(strategy.minStepFloor)}.`}</p>
        {formulationReview && <p className="review-flag">{FORMULATION_REVIEW}. See schedule rows or CSV for details.</p>}
        {finalReview && <p className="review-flag">{FINAL_STEP_REVIEW}</p>}
        {revisions.length > 0 && <><strong>Recent revisions</strong>
          <ul>{revisions.map((revision, index) => <li key={index}>{prettyDate(revision.timestamp.slice(0, 10))} · {revision.eventType === 'route_restoration' ? 'Route Restoration · ' : ''}{revision.summary}</li>)}</ul></>}
        <p><strong>Clinic Review Notes</strong> {otherNotes.length ? <>{otherNotes[0].content.slice(0, 180)}{otherNotes[0].content.length > 180 ? '…' : ''}
          {(otherNotes.length > 1 || otherNotes[0].content.length > 180) && ' · Full notes follow.'}</> : !clinicQuestions.length && 'No clinic notes recorded.'}</p>
        {clinicQuestions.length > 0 && <ul className="clinic-questions-print">
          {clinicQuestions.map(note => <li key={note.id}>{note.content}</li>)}
        </ul>}
        {withCareTeam && careTeam.length > 0 && <section className="clinician-review" aria-label="Care team">
          <h3>Care team</h3>
          <dl className="calendar-day-details">
            {careTeam.map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{dossier[key]}</dd></div>)}
          </dl>
        </section>}
        <section className="clinician-review">
          <strong>Clinician &amp; Pharmacist Review</strong>
          <div className="slot-grid">{['Reviewed With', 'Date', 'Agreed Modifications', 'Next Check-In'].map(label =>
            <span key={label}>{label} __________________</span>)}</div>
        </section>
      </div>}

      {!readOnly && clinicNotes.length > 0 && <section className="summary__clinic-notes">
        <h3>Clinic Review Notes</h3>
        <p>UNREVIEWED DISCUSSION DRAFT</p>
        <ul className="clinic-note-list">{clinicNotes.map(note => <li key={note.id}>{note.content}</li>)}</ul>
      </section>}

      <dl className="summary__facts">
        <div><dt>Recorded baseline</dt><dd>{state.baselineRecorded === false ? '—' : fmtDose(currentDose(state))}</dd></div>
        <div><dt>Days since starting</dt><dd>{Math.max(0, dayNumber(state) - 1).toLocaleString()}</dd></div>
        <div><dt>Days marked</dt><dd>{days.length.toLocaleString()}</dd></div>
      </dl>

      <h3>Dose changes</h3>
      <table className="summary__table">
        <thead><tr><th>Date</th><th>Dose</th><th>What happened</th></tr></thead>
        <tbody>
          {changes.map((e, i) => (
            <tr key={i}>
              <td>{fullDate(e.date)}</td>
              <td>{fmtDose(e.dose)}</td>
              <td>{kindLabel(e)}{e.symptomTags?.length ? ` · ${symptomLabels(e.symptomTags).join(' · ')}` : ''}
                {includeNotes && e.note ? ` — ${e.note}` : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {!readOnly && withSchedule && <>
        <h3>Planned and actual doses</h3>
        <p>Route totals are projected changes. Individual dose entries contain the amounts you logged.</p>
        {schedule.length > 0 ? (
          <table className="summary__table">
            <thead><tr><th>Date or relative step</th><th>Medication / time</th><th>Nominal</th><th>Measurable</th><th>Actual</th></tr></thead>
            <tbody>{schedule.map((row, index) => (
              <tr key={row.id || index}>
                <td>{row.date ? fullDate(row.date) : row.relative}</td>
                <td>{row.medication}{row.kind && ` · ${row.kind}`}{row.time &&
                  <> · <time dateTime={row.time}>{formatClockTime(row.time, state.timeFormat)}</time></>}</td>
                <td>{row.planned == null ? '—' : fmtDose(row.planned)}</td>
                <td>{row.measurement?.rounded == null ? '—' : fmtDose(row.measurement.rounded)}
                  {row.measurement?.tabletMg != null && ` · ${row.measurement.tabletMg} mg from tablet`}
                  {row.measurement?.ml != null && ` · ${row.measurement.ml} mL liquid`}
                  {row.measurement?.review && <div className="review-flag">{FORMULATION_REVIEW}</div>}
                  {needsForbiddenSplit(row.measurement, form, state.medication) && <div className="review-flag">Needs a split · ask first</div>}
                  {row.finalReview && <div className="review-flag">{FINAL_STEP_REVIEW}</div>}
                </td>
                <td>{row.actual == null ? '—' : fmtDose(row.actual)}</td>
              </tr>
            ))}</tbody>
          </table>
        ) : <p>No schedule entries yet.</p>}
      </>}

      <h3>How the days felt</h3>
      <ul className="summary__weather">
        {Object.entries(weather).map(([w, n]) => (
          <li key={w}><WeatherIcon kind={w} size={26} /><span>{FEELING_LABELS[w]} · {n} {n === 1 ? 'day' : 'days'}</span></li>
        ))}
      </ul>

      {includeNotes && notes.length > 0 && (
        <>
          <h3>Notes</h3>
          <ul className="summary__notes">
            {notes.map(([iso, v]) => (
              <li key={iso}><strong>{prettyDate(iso)}</strong> — {v.note}</li>
            ))}
          </ul>
        </>
      )}

      <p className="summary__foot">
        Kept in Compass, a personal record and planning aid. It is not medical advice, and any
        change to a taper is best decided with a prescriber or care team.
      </p>
    </div>
  );
}
