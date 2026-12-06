import React, { useEffect, useState } from 'react';
import { ConcurrentMedicationList } from './ConcurrentMedications.jsx';
import { activeHold, addDays, currentDose, fmtDose, prettyDate, todayISO } from './model.js';
import { visitReport } from './visitReport.js';
import { classify } from './drugClasses.js';

export const PRINTABLE_TOOLS = [
  { id: 'print-appointment', label: 'Prescriber Worksheet', title: 'Prescriber Discussion & Taper Plan Worksheet',
    format: 'US Letter', description: 'Bring a visit agenda, a summary of your recent record, and an optional dated dose history.' },
  { id: 'print-pocket', label: 'Doctor Visit Pocket Card', title: 'My Full Medicine & Interaction Check',
    format: 'US Letter · Cut & fold', description: 'Carry your recorded dose and medication list to a pharmacy or appointment.' },
  { id: 'print-journal', label: '30-Day Journal Sheet', title: '30-Day Taper Journal',
    format: 'US Letter · 30 rows', description: 'Keep a paper record of dose amounts, sleep, symptoms, and what helped.' },
  { id: 'print-micro', label: 'Micro-Taper Log', title: 'Daily Micro-Taper Measurement Log',
    format: 'US Letter · 7 rows', description: 'Write down target amounts, drawn volumes, and actual amounts for the week.' },
];

const JOURNAL_COLUMNS = ['Day', 'Date', 'Actual dose (mg or mL)', 'Sleep, symptoms, and context', 'What helped or what to ask'];
const MICRO_COLUMNS = ['Date and dose slot', 'Target dose (mg)', 'Drawn volume (mL)', 'Actual dose (mg)', 'Checked □'];

function PocketCard({ state, heading, medicine }) {
  const hold = state && activeHold(state);
  const benzodiazepine = state && (state.drugClass || classify(state.medication)) === 'benzodiazepine';
  const dose = !state || state.baselineRecorded === false ? 'Not recorded' : state.doseSchedule.includes('as needed')
    ? 'As-needed dosing' : fmtDose(hold?.dose ?? currentDose(state));
  return <div className="pocket-card num">
    {heading}
    <p><strong>Primary medication</strong> {medicine || '________________'}</p>
    <p><strong>Recorded daily dose</strong> {state ? dose : '________ mg'}</p>
    <p><strong>Active Rest Point</strong> {hold ? hold.isOpenEnded ? 'Open-ended' : `Scheduled until ${prettyDate(hold.endsOn)}` : state ? 'None active' : '________'}</p>
    <strong>Concurrent Medications</strong>
    {state ? <ConcurrentMedicationList medications={state.concurrentMedications} /> : <p>________________________________</p>}
    <p>{benzodiazepine && state.routePlanned ? 'I am gradually tapering a benzodiazepine. ' : ''}
      Before prescribing a new medication, especially opioids, sedatives, or fluoroquinolone antibiotics, please check for interactions or side effects that could overlap with withdrawal.</p>
    <p className="draft-watermark">Patient discussion card · Confirm with care team</p>
  </div>;
}

function DoseLogSheet({ micro, medicine, value, startDate }) {
  const columns = micro ? MICRO_COLUMNS : JOURNAL_COLUMNS;
  const rows = micro ? 7 : 30;
  return <>
    <p>Medication {medicine || '____________________'} &nbsp; Start date {startDate ? prettyDate(startDate) : '____________________'}</p>
    {micro ? <p>Pharmacy-confirmed concentration {value || '______'} mg/mL &nbsp; Syringe graduation ______ mL</p>
      : <p>Last dose change ____________________ &nbsp; Rest Point dates ____________________</p>}
    <table className={`summary__table pattern-sheet${micro ? '' : ' pattern-sheet--month'}`} aria-label={micro ? 'Micro-taper measurement log' : 'Daily dose and symptom log'}>
      <thead><tr>{columns.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{Array.from({ length: rows }, (_, row) => {
        const date = startDate ? addDays(startDate, row) : null;
        return <tr key={row}>{columns.map(label => <td key={label} className="num">
          {label === 'Day' && row + 1}
          {date && (label === 'Date' || label === 'Date and dose slot') && <time dateTime={date}>{prettyDate(date)}</time>}
        </td>)}</tr>;
      })}</tbody>
    </table>
    <p>Follow-up questions __________________________________________________</p>
  </>;
}

const BLANK = '___________________________________________';

function ReportLine({ label, value, fallback = BLANK }) {
  return <p><strong>{label}</strong> {Array.isArray(value) ? value.join(' · ') : value || fallback}</p>;
}

function AppointmentSheet({ medicine, dose, pace, symptoms, report, fromCalculator, historyDays, visitDate, agenda, savedQuestions }) {
  const doseHistory = report?.doseHistory[historyDays];
  return <>
    {report ? <p className="printable-tool__source">Record through {prettyDate(todayISO())}.</p>
      : fromCalculator ? <p className="printable-tool__source">Plan lines come from your calculator draft. It is a draft to discuss, not a record of doses taken. The record lines stay blank to fill in by hand.</p>
      : <p className="printable-tool__source">No record on this device yet. Fill in the lines by hand, or start a record to fill them automatically.</p>}
    <h3>Visit agenda</h3>
    <ReportLine label="Appointment date" value={visitDate ? prettyDate(visitDate) : ''} fallback="____________" />
    <p className="print-visit-agenda"><strong>What I want to discuss</strong>{'\n'}{agenda || BLANK}</p>
    <h3>Medication &amp; plan</h3>
    <ReportLine label="Medication" value={medicine} fallback="____________________" />
    <ReportLine label="Current daily dose" value={dose} fallback="____________" />
    <ReportLine label="Current taper pace" value={pace} fallback="____________________" />
    <ReportLine label="Last dose change" value={report?.lastChange} fallback="____________" />
    <h3>What the record shows</h3>
    <ReportLine label="Logged doses, last 30 days" value={report?.doses30} />
    <ReportLine label="Logged doses, last 90 days" value={report?.doses90} />
    <ReportLine label="Rest Points, last 90 days" value={report?.restPoints} />
    <ReportLine label="Top symptoms, last 30 days" value={symptoms} />
    <ReportLine label="Sleep & context, last 30 days" value={report?.triggers} />
    {report?.sleepNotes && <ReportLine label="Poor-sleep notes" value={report.sleepNotes} />}
    <ReportLine label="Between-dose rises" value={report?.interdose} />
    <ReportLine label="Check-ins" value={report?.days} />
    <h3>Questions for the visit</h3>
    <ul>
      <li>Looking at this record, should we hold, slow down, or continue at this pace?</li>
      <li>How should we review worsening symptoms, and when should we follow up?</li>
      <li>Can a commercial liquid meet my needs, or should we discuss a compounded product?</li>
      <li>What concentration, syringe size, and graduations should I use? Can we verify the smallest planned amount together?</li>
      <li>Which medicines or supplements should the pharmacist check for interactions?</li>
    </ul>
    {savedQuestions.length > 0 && <>
      <h3>My saved questions</h3>
      <ul>{savedQuestions.map(question => <li key={question.id}>{question.content}</li>)}</ul>
    </>}
    <p><strong>Decisions and next steps</strong> ___________________________________________________</p>
    <p>___________________________________________________________________________</p>
    {doseHistory?.length > 0 && <>
      <h3>Daily dose history · last {historyDays} days</h3>
      <p>Recorded amounts for {report.medication}. Days without an amount are left out. A logged day may be incomplete.</p>
      <table className="summary__table printable-dose-history" aria-label="Recorded daily doses">
        <thead><tr><th scope="col">Date</th><th scope="col">Logged amount</th><th scope="col">Dose entries</th></tr></thead>
        <tbody>{doseHistory.map(day => <tr key={day.date}>
          <td><time dateTime={day.date}>{prettyDate(day.date)}</time></td><td>{fmtDose(day.total)}</td><td>{day.entries}</td>
        </tr>)}</tbody>
      </table>
    </>}
  </>;
}

export default function PrintableTools({ selected, state, calculatorDraft, drafts, setDrafts, onBack, onOpen, onQuestions }) {
  const [printNext, setPrintNext] = useState(null);
  const tool = PRINTABLE_TOOLS.find(item => item.id === selected);
  const draft = drafts[selected] || {};
  // With no record on this device, the public calculator's draft fills the plan lines.
  const fromCalculator = !state && calculatorDraft?.dose ? calculatorDraft : null;
  const report = selected === 'print-appointment' ? visitReport(state, todayISO()) : null;
  const medicine = draft.medicine ?? state?.medication ?? fromCalculator?.medicine ?? '';
  const dose = draft.dose ?? report?.dose ?? fromCalculator?.dose ?? '';
  const pace = draft.pace ?? report?.pace ?? fromCalculator?.pace ?? '';
  const symptoms = draft.symptoms ?? report?.topSymptoms?.join(' · ') ?? '';
  const historyDays = draft.historyDays ?? '30';
  const savedQuestions = (state?.clinicNotes || []).filter(note => note.questionId);
  useEffect(() => {
    if (!printNext || printNext !== selected) return;
    const frame = requestAnimationFrame(() => {
      setPrintNext(null);
      window.print();
    });
    return () => cancelAnimationFrame(frame);
  }, [printNext, selected]);
  function setField(name, value) {
    setDrafts(previous => ({
      ...previous, [selected]: { ...previous[selected], [name]: value },
    }));
  }

  function field(name, label, value = draft[name] ?? '', type = 'text') {
    const multiline = type === 'textarea';
    const Tag = multiline ? 'textarea' : 'input';
    return <label className="welcome__field">{label}<Tag value={value}
      type={multiline ? undefined : type} maxLength={type === 'date' ? undefined : multiline ? 240 : 90}
      rows={multiline ? 2 : undefined} onChange={event => setField(name, event.target.value)} /></label>;
  }
  if (!tool) return <div className="reading">
    <button className="back-link" onClick={onBack}>← Back to Library</button>
    <h2>Print Studio</h2>
    <p>{state ? 'The visit tools can fill in details from your current record. Preview a sheet to choose what goes on paper.'
      : 'Prepare a worksheet or print a blank log. You can fill in the fields on screen or by hand.'}</p>
    <div className="print-studio-grid">{PRINTABLE_TOOLS.map(item => <article className="print-studio-card" key={item.id}>
      <h3>{item.label}</h3>
      <p>{item.description}</p>
      <span className="num print-studio-format">{item.format}</span>
      <div className="settings__actions">
        <button className="door" type="button" aria-label={`Preview & Customize ${item.label}`} onClick={() => onOpen(item.id)}>Preview &amp; Customize</button>
        <button className="margin-link" type="button" aria-label={`Print / Save PDF ${item.label}`} onClick={() => {
          setPrintNext(item.id);
          onOpen(item.id);
        }}>Print / Save PDF</button>
      </div>
    </article>)}</div>
  </div>;

  const heading = <header className="printable-tool__header"><p>COMPASS {tool.label}</p><h2>{tool.title}</h2></header>;
  return <article className={`reading printable-tool ${selected === 'print-pocket' ? 'printable-tool--pocket' : ''}`}>
    <div className="printable-tool__controls settings__actions">
      <button className="back-link" onClick={onBack}>← Back to Library</button>
      <button className="back-link" onClick={() => onOpen('printables')}>← printable tools</button>
      <button className="door door--primary" type="button" onClick={() => window.print()}>Print / Save PDF</button>
    </div>
    <div className="printable-tool__controls print-customization">
      {field('medicine', 'Medication on this sheet', medicine)}
      {selected === 'print-appointment' && <>
        {field('visitDate', 'Appointment date', undefined, 'date')}
        {field('agenda', 'What I want to discuss', undefined, 'textarea')}
        {field('dose', 'Current daily dose', dose)}{field('pace', 'Taper pace', pace, 'textarea')}
        {field('symptoms', 'Top symptoms', symptoms, 'textarea')}
        {report?.doseHistory[90].length > 0 && <label className="welcome__field">Dated dose history on this sheet
          <select value={historyDays} onChange={event => setField('historyDays', event.target.value)}>
            <option value="omit">Omit dated doses</option>
            <option value="30">Last 30 days</option><option value="90">Last 90 days</option>
          </select>
        </label>}
        {savedQuestions.length > 0 && <label className="summary__check">
          <input type="checkbox" checked={Boolean(draft.includeSavedQuestions)}
            onChange={event => setField('includeSavedQuestions', event.target.checked)} />
          Include my saved questions
        </label>}
        <button type="button" className="door" onClick={onQuestions}>Questions to Ask Your Prescriber or Pharmacist</button>
      </>}
      {(selected === 'print-journal' || selected === 'print-micro') && field('startDate', 'First log date', undefined, 'date')}
      {selected === 'print-micro' && field('concentration', 'Pharmacy-confirmed concentration (mg/mL)')}
    </div>
    {selected === 'print-pocket' ? <PocketCard state={state} heading={heading} medicine={medicine} />
      : <>{heading}{selected === 'print-appointment'
        ? <AppointmentSheet medicine={medicine} dose={dose} pace={pace} symptoms={symptoms}
            report={report} fromCalculator={Boolean(fromCalculator)} historyDays={historyDays}
            visitDate={draft.visitDate} agenda={draft.agenda} savedQuestions={draft.includeSavedQuestions ? savedQuestions : []} />
        : <DoseLogSheet micro={selected === 'print-micro'} medicine={medicine} value={draft.concentration} startDate={draft.startDate} />}</>}
  </article>;
}
