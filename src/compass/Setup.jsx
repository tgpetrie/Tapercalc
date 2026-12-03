import Logo from './Logo.jsx';
import { CLASSES, classify, SAMHSA } from './drugClasses.js';
import React, { useState } from 'react';
import { BENZODIAZEPINE_SCOPE, ConcurrentMedicationFields } from './ConcurrentMedications.jsx';

const SCHEDULES = {
  morning: ['morning'], evening: ['evening'],
  twice: ['morning', 'evening'], thrice: ['morning', 'midday', 'evening'],
  bedtime: ['bedtime'], four: ['morning', 'midday', 'evening', 'bedtime'],
  asNeeded: ['as needed'],
};
const CUSTOM_MEDICATION = 'custom';
const MEDICATION_GROUPS = Object.values(CLASSES).filter(group => group.names.length > 0);

function displayMedication(name) {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function Support({ children }) {
  return (
    <div className="setup__notice" role="note">
      {children}
      <p>
        Free, confidential help, any time: <a href={SAMHSA.tel}>{SAMHSA.phone}</a> ({SAMHSA.label}),{' '}
        <a href={SAMHSA.url} target="_blank" rel="noreferrer">samhsa.gov</a>.
        In an emergency, call your local emergency number.
      </p>
    </div>
  );
}

export default function Setup({ onDone, identity }) {
  const [medicationChoice, setMedicationChoice] = useState('');
  const [customMedication, setCustomMedication] = useState('');
  const [dose, setDose] = useState('');
  const [times, setTimes] = useState('morning');
  const [prescribed, setPrescribed] = useState('');
  const [override, setOverride] = useState('');
  const [plan, setPlan] = useState('record');
  const [exampleId, setExampleId] = useState('');
  const [concurrentMedications, setConcurrentMedications] = useState([]);

  const medication = (medicationChoice === CUSTOM_MEDICATION ? customMedication : medicationChoice).trim();
  const asNeeded = times === 'asNeeded';
  const doseNum = dose === '' && asNeeded && plan === 'record' ? 0 : parseFloat(dose);
  const detected = classify(medication);
  const classId = override || detected || (medication ? 'other' : null);
  const cls = classId ? CLASSES[classId] : null;
  const supervised = cls?.level === 'supervised';
  const presets = cls?.presets || [];
  const chosen = presets.find(example => example.id === exampleId);
  const ok = !supervised && Boolean(medication) && Number.isFinite(doseNum) &&
    (doseNum > 0 || (asNeeded && plan === 'record' && doseNum === 0)) &&
    (plan !== 'example' || Boolean(chosen));

  const resetPlan = () => { setPlan('record'); setExampleId(''); };
  const resetMedicationOptions = () => { setOverride(''); resetPlan(); };
  const pickClass = (v) => { setOverride(v); resetPlan(); };

  const submit = (e) => {
    e.preventDefault();
    if (!ok) return;
    let draft = null;
    if (plan === 'custom') draft = { dose: doseNum };
    if (plan === 'example') draft = { dose: doseNum, strategy: chosen.strategy, source: chosen.source, context: chosen.why };
    const baselineRecorded = !asNeeded || (plan === 'record' && dose !== '');
    onDone({
      medication, dose: baselineRecorded ? doseNum : 0,
      baselineRecorded, doseSchedule: SCHEDULES[times], drugClass: classId,
      concurrentMedications,
    }, draft);
  };

  return (
    <main className="page welcome welcome--sub">
      <header className="welcome__brand"><Logo size={40} /><span className="welcome__mark">Compass</span></header>
      <section className="welcome__intro">
        <h1 className="welcome__title">Where are you setting out from?</h1>
        <p className="welcome__lede">
          A few questions first, so Compass starts from your real situation. You can change
          any of this later.
        </p>
        <p className="welcome__fine--plain">{BENZODIAZEPINE_SCOPE}</p>
      </section>

      <form className="welcome__form" onSubmit={submit}>
        <label className="welcome__field">
          <span>Medication or substance</span>
          <select required value={medicationChoice}
            onChange={(e) => { setMedicationChoice(e.target.value); resetMedicationOptions(); }}>
            <option value="" disabled>Choose a medication or substance</option>
            <option value={CUSTOM_MEDICATION}>Enter my own</option>
            {MEDICATION_GROUPS.map(group => (
              <optgroup key={group.label} label={group.label}>
                {group.names.map(name => <option key={name}>{displayMedication(name)}</option>)}
              </optgroup>
            ))}
          </select>
        </label>

        {medicationChoice === CUSTOM_MEDICATION && (
          <label className="welcome__field">
            <span>Medication or substance name</span>
            <input type="text" required value={customMedication} placeholder="Enter the name"
              onChange={(e) => { setCustomMedication(e.target.value); resetMedicationOptions(); }} />
          </label>
        )}

        {cls && (
          <label className="welcome__field">
            <span>
              {override ? 'Type of medication' : detected ? `This looks like: ${cls.label}. Not right?` : 'What kind is it?'}
            </span>
            <select value={override || classId} onChange={(e) => pickClass(e.target.value)}>
              {Object.entries(CLASSES).map(([id, c]) => (
                <option key={id} value={id}>{id === 'other' ? 'Something else / not sure' : c.label}</option>
              ))}
            </select>
          </label>
        )}

        {supervised ? (
          <Support>
            <p><strong>Please don’t cut down alcohol on your own with a plan from an app.</strong></p>
            <p>
              Stopping or cutting back sharply after heavy, regular drinking can cause serious
              withdrawal, including seizures, and is best done with medical supervision. A
              doctor or a treatment service can help you do it safely.
            </p>
            <p>
              <a href={cls.source.url} target="_blank" rel="noreferrer">{cls.source.label}</a>
            </p>
            <p>If this isn’t what you meant, change the medication or type above.</p>
          </Support>
        ) : (
          <>
            <label className="welcome__field">
              <span>How do you take it?</span>
              <select value={times} onChange={(e) => setTimes(e.target.value)}>
                <option value="morning">Once a day, in the morning</option>
                <option value="evening">Once a day, in the evening</option>
                <option value="twice">Twice a day</option>
                <option value="thrice">Three times a day</option>
                <option value="asNeeded">As needed</option>
                <option value="bedtime">At bedtime</option>
                <option value="four">Morning, midday, evening, and bedtime</option>
              </select>
            </label>
            <label className="welcome__field">
              <span>{asNeeded
                ? plan === 'record' ? 'Starting amount for your record, in mg (optional)' : 'Starting amount for this draft, in mg'
                : 'Total daily dose, in mg'}</span>
              <input type="number" inputMode="decimal" min="0" step="any"
                required={!asNeeded || plan !== 'record'} value={dose}
                onChange={(e) => setDose(e.target.value)} />
            </label>

            <ConcurrentMedicationFields medications={concurrentMedications} onChange={setConcurrentMedications} />

            {cls && (
              <>
                <fieldset className="welcome__choices">
                  <legend>How would you like to start?</legend>
                  <label className={plan === 'record' ? 'is-picked' : ''}>
                    <input type="radio" name="plan" value="record" checked={plan === 'record'} onChange={() => setPlan('record')} />
                    <span>
                      <strong>Just keep a record</strong>
                      <em>Log the doses you take and how you feel.</em>
                    </span>
                  </label>
                  <label className={plan === 'custom' ? 'is-picked' : ''}>
                    <input type="radio" name="plan" value="custom" checked={plan === 'custom'} onChange={() => setPlan('custom')} />
                    <span>
                      <strong>Build my own draft</strong>
                      <em>Use your numbers to see a chart and a dated projection.</em>
                    </span>
                  </label>
                  {presets.length > 0 && (
                    <label className={plan === 'example' ? 'is-picked' : ''}>
                      <input type="radio" name="plan" value="example" checked={plan === 'example'} onChange={() => setPlan('example')} />
                      <span>
                        <strong>Start from an example</strong>
                        <em>Explore a source-linked example for this medication type. You can edit the numbers.</em>
                      </span>
                    </label>
                  )}
                </fieldset>
                {plan === 'example' && (
                  <>
                    <label className="welcome__field">
                      <span>Choose a draft example</span>
                      <select required value={exampleId} onChange={e => setExampleId(e.target.value)}>
                        <option value="" disabled>Select an example</option>
                        {presets.map(example => (
                          <option key={example.id} value={example.id}>{example.name}</option>
                        ))}
                      </select>
                    </label>
                    {chosen && <p className="welcome__fine welcome__fine--plain">{chosen.why}{' '}
                      <a href={chosen.source.url} target="_blank" rel="noreferrer">{chosen.source.label}</a>
                    </p>}
                  </>
                )}
                {cls.sources?.length > 0 ? (
                  <details className="setup__details">
                    <summary>Published guidance for {cls.label.toLowerCase()}</summary>
                    <p>{cls.intro}</p>
                    {cls.caution && <p>{cls.caution}</p>}
                    <ul>{cls.sources.map(source => (
                      <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.label}</a></li>
                    ))}</ul>
                  </details>
                ) : <p className="welcome__fine welcome__fine--plain">{cls.intro}</p>}
                <p className="welcome__fine welcome__fine--plain">
                  Drafts are for education and planning. Ask a prescriber to review any dose change before you make it.
                </p>
              </>
            )}

            <details className="setup__details">
              <summary>Was it prescribed to you? (optional)</summary>
              <fieldset className="welcome__choices" aria-label="Was it prescribed to you?">
                <p className="welcome__fine welcome__fine--plain">Your answer is kept off your record and all setup options stay available.</p>
                {[
                  ['yes', 'Yes, a prescriber gave it to me'],
                  ['no', 'No, or I take it differently from the prescription'],
                  ['skip', 'Prefer not to say'],
                ].map(([value, label]) => (
                  <label key={value} className={prescribed === value ? 'is-picked' : ''}>
                    <input type="radio" name="prescribed" value={value} checked={prescribed === value}
                      onChange={() => setPrescribed(value)} />
                    <span><strong>{label}</strong></span>
                  </label>
                ))}
                {prescribed === 'no' && (
                  <p className="welcome__fine welcome__fine--plain">
                    For confidential support in the U.S., contact the <a href={SAMHSA.url}
                      target="_blank" rel="noreferrer">{SAMHSA.label}</a> at <a href={SAMHSA.tel}>{SAMHSA.phone}</a>.
                  </p>
                )}
              </fieldset>
            </details>
          </>
        )}

        {!supervised && (
          <button className="door door--primary" type="submit" disabled={!ok}>
            {plan === 'record' ? 'Continue to my record' : 'Continue to calculator'}
          </button>
        )}
      </form>

      <footer className="welcome__fine">
        <p>
          {identity === 'guest'
            ? 'Saved on this device only. You can create an account later from Settings.'
            : 'Saved in your local workspace on this device. You can export a backup from Settings.'}
        </p>
      </footer>
    </main>
  );
}
