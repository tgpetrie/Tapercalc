import React, { useLayoutEffect, useRef, useState } from 'react';
import { MICRO_DISCLOSURE, PACE_CAUTION } from './route.js';
import { SYMPTOM_TAGS } from './safetyData.js';
import { CLINICAL_RESOURCES } from '../data/resources.js';
import { delayedWaveRestPoint, openRestPoint, prettyDate } from './model.js';

export function CrisisSupport() {
  return <p className="crisis-support">
    <strong>24/7 human crisis support.</strong> U.S. Suicide &amp; Crisis Lifeline: <a href="tel:988?oai_link_source=model_response_hotline">call 988</a> or{' '}
    <a href="sms:988?oai_link_source=model_response_hotline">text 988</a>. In Canada, see the{' '}
    <a href="https://988.ca/" target="_blank" rel="noreferrer">9-8-8 Suicide Crisis Helpline</a>.
  </p>;
}

export function CheckInUrgentBanner({ historical = false }) {
  return <div className="urgent-guidance" role="alert">
    <p><strong>Urgent Warning Signs</strong></p>
    <p>{historical ? 'If you are experiencing these symptoms now, contact your prescriber or a crisis service immediately.'
      : 'Contact your prescriber or a crisis service immediately.'} If you or someone else is in immediate danger, call 911 in the U.S. or your local emergency number.</p>
    <CrisisSupport />
  </div>;
}

export function UrgentGuidance({ selected, alert = false }) {
  const includes = level => !selected || SYMPTOM_TAGS.some(tag => tag.level === level && selected.includes(tag.id));
  return <div className="urgent-guidance" role={alert ? 'alert' : undefined}>
    {includes('emergency') && <p><strong>Call 911 in the U.S. or go to the nearest emergency department immediately.</strong> Trouble breathing, including after taking opioids or alcohol, or a seizure.</p>}
    {includes('immediate') && <p><strong>Contact a healthcare professional or crisis service immediately.</strong> Thoughts of suicide or harming someone else, delirium tremens (which can involve shaking, chills, sweating, and an irregular heartbeat), hallucinations or psychosis, catatonia, mania, or severe worsening depression. If you or someone else is in immediate danger, call your local emergency number.</p>}
    {includes('prompt') && <p><strong>Seek prompt medical evaluation.</strong> Chest pain, heart palpitations, fast heartbeat, confusion, or severe agitation or restlessness.</p>}
    {selected?.includes('suicidal') && <CrisisSupport />}
  </div>;
}

export function SafetyAccess() {
  const dialog = useRef(null);
  const dialogId = React.useId();
  const title = `${dialogId}-title`;
  return <div className="safety-footer">
    <a className="safety-footer__link" href={`#${dialogId}`} aria-haspopup="dialog"
      onClick={event => {
        event.preventDefault();
        dialog.current.showModal();
      }}>Urgent warning signs &amp; 988</a>
    <dialog className="clinical-dialog" id={dialogId} ref={dialog} aria-labelledby={title}>
      <h2 id={title}>Urgent Warning Signs</h2>
      <UrgentGuidance />
      <CrisisSupport />
      <p><a href={CLINICAL_RESOURCES.fda} target="_blank" rel="noreferrer">FDA benzodiazepine safety communication</a> ·{' '}
        <a href={CLINICAL_RESOURCES.patient} target="_blank" rel="noreferrer">ASAM patient guide</a></p>
      <form method="dialog"><button className="door" type="submit">Close</button></form>
    </dialog>
  </div>;
}

export function RestPointForm({ onSave, onCancel, openAllowed = true, compact = false }) {
  const [mode, setMode] = useState('scheduled');
  const [days, setDays] = useState(14);
  const [note, setNote] = useState('');
  const [tags, setTags] = useState([]);
  const optionalDetails = <>
    <fieldset><legend>Symptoms (optional)</legend>
      {SYMPTOM_TAGS.map(tag => <label key={tag.id}><input type="checkbox" checked={tags.includes(tag.id)}
        onChange={event => setTags(previous => event.target.checked ? [...previous, tag.id] : previous.filter(id => id !== tag.id))} /> {tag.label}</label>)}
    </fieldset>
    {tags.length > 0 && <UrgentGuidance selected={tags} alert />}
    <label className="welcome__field">Note (optional)
      <textarea value={note} onChange={event => setNote(event.target.value)} rows={3} />
    </label>
  </>;
  return <form className="clinical-fields rest-point-form" onSubmit={event => {
    event.preventDefault();
    onSave({ lengthDays: mode === 'scheduled' ? Number(days) : null, symptomTags: tags, note: note.trim() });
  }}>
    <label className="welcome__field">Rest Point
      <select value={mode} onChange={event => setMode(event.target.value)}>
        <option value="scheduled">Scheduled Pause</option>
        <option value="open" disabled={!openAllowed}>Open-Ended Rest Point</option>
      </select>
    </label>
    {mode === 'scheduled' && <label className="welcome__field">Duration (days)
      <input type="number" min="1" max="1460" required value={days} onChange={event => setDays(event.target.value)} />
    </label>}
    {compact ? <details className="rest-point-details"><summary>Add symptoms or a note</summary>{optionalDetails}</details> : optionalDetails}
    <div className="maptable__actions">
      <button className="door" type="submit">Log Rest Point</button>
      <button className="door" type="button" onClick={onCancel}>Cancel</button>
    </div>
  </form>;
}

export function RestPointEntry({ state, onSave, compact }) {
  const [formOpen, setFormOpen] = useState(false);
  const [saveCount, setSaveCount] = useState(0);
  const confirmation = useRef(null);
  const rest = delayedWaveRestPoint(state);
  useLayoutEffect(() => {
    if (!saveCount || !confirmation.current) return;
    const message = confirmation.current;
    const bounds = message.getBoundingClientRect();
    const headerBottom = document.querySelector('.appbar')?.getBoundingClientRect().bottom ?? 0;
    if (bounds.top < headerBottom || bounds.bottom > window.innerHeight) message.scrollIntoView({ block: 'center' });
    message.focus({ preventScroll: true });
  }, [saveCount]);
  return <section className="day-section" aria-label="Rest Point">
    {rest && <div ref={confirmation} tabIndex={-1} role="status" className="rest-reassurance">
      <p className="num">Rest Point · <time dateTime={rest.date}>{prettyDate(rest.date)}</time></p>
      <p>Symptoms can take up to a week after a reduction to appear—holding here gives your nervous system time to catch up.</p>
    </div>}
    {formOpen ? <RestPointForm compact={compact} openAllowed={!openRestPoint(state)} onCancel={() => setFormOpen(false)}
      onSave={values => { onSave(values); setFormOpen(false); setSaveCount(count => count + 1); }} />
      : <button className="door" type="button" onClick={() => setFormOpen(true)}>Log a Rest Point</button>}
    {saveCount > 0 && !rest && <p ref={confirmation} tabIndex={-1} role="status">Rest Point logged.</p>}
  </section>;
}

export function CompoundingExplanation() {
  return <details><summary>Why doesn’t 4 × 2% equal 8%?</summary>
    <p className="num">Each reduction uses the latest dose. Starting at 28 units, 28 × (0.98)⁴ ≈ 25.83 units, a 7.76% total reduction. The absolute cuts get smaller each time.</p>
  </details>;
}

export const MicroDisclosure = () => <p className="micro-disclosure">{MICRO_DISCLOSURE}</p>;
export const PaceCaution = () => <p className="caution">{PACE_CAUTION}</p>;
