import React from 'react';

export const BENZODIAZEPINE_SCOPE = 'COMPASS v1 is designed specifically for benzodiazepines. Other medications (such as antidepressants, Z-drugs, or gabapentinoids) follow different reduction rules and safety warnings—always consult your prescriber before planning a taper for another drug class.';

const emptyMedication = { name: '', purposeOrNotes: '', isDependenceForming: false };

export function ConcurrentMedicationFields({ medications, onChange, onCommit }) {
  const edit = (index, patch) => onChange(medications.map((entry, row) => row === index ? { ...entry, ...patch } : entry));
  return <fieldset className="clinical-fields">
    <legend>Concurrent Medications (optional)</legend>
    <p className="welcome__fine--plain">Include other prescriptions, over-the-counter medicines, and supplements you want your care team to review.</p>
    {medications.map((entry, index) => <div className="clinical-fields concurrent-medication" key={index}>
      <label className="welcome__field">Medication name
        <input value={entry.name} onChange={event => edit(index, { name: event.target.value })} maxLength={100} />
      </label>
      <label className="welcome__field">Purpose or notes
        <input value={entry.purposeOrNotes} onChange={event => edit(index, { purposeOrNotes: event.target.value })} maxLength={240} />
      </label>
      <label><input type="checkbox" checked={entry.isDependenceForming}
        onChange={event => edit(index, { isDependenceForming: event.target.checked })} /> Also a dependence-forming medicine?</label>
      <button className="margin-link" type="button" aria-label={`Remove concurrent medication ${entry.name || index + 1}`}
        onClick={() => onChange(medications.filter((_, row) => row !== index))}>Remove medication</button>
    </div>)}
    {medications.some(entry => entry.isDependenceForming) && <p className="caution">
      If you and your prescriber plan to reduce more than one dependence-forming medicine, NICE NG215 advises deciding which to reduce first. Bring this list to your prescriber to agree on the safest order.
    </p>}
    <div className="settings__actions">
      <button className="door" type="button" onClick={() => onChange([...medications, { ...emptyMedication }])}>Add concurrent medication</button>
      {onCommit && <button className="door door--primary" type="button" onClick={onCommit}>Save medicine list</button>}
    </div>
  </fieldset>;
}

export function ConcurrentMedicationList({ medications = [] }) {
  return medications.length ? <ul className="concurrent-list">{medications.map((entry, index) => <li key={index}>
    <strong>{entry.name}</strong>{entry.purposeOrNotes && ` · ${entry.purposeOrNotes}`}
    {entry.isDependenceForming && ' · Marked as dependence-forming'}
  </li>)}</ul> : <p>No concurrent medications recorded.</p>;
}
