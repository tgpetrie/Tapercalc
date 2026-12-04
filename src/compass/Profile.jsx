import React, { useEffect, useRef, useState } from 'react';
import { CARE_TEAM, cleanDossier, dossierStats, DOSSIER_LIMITS, DURATIONS, EMBLEMS, MOTTOS, TRIGGER_LIMIT, TRIGGERS } from './dossier.js';
import { InkMark } from './JournalMarks.jsx';
import './profile.css';

const ART = {
  'Compass Rose': <><circle cx="16" cy="16" r="10" /><path d="m16 4 3.2 8.8L28 16l-8.8 3.2L16 28l-3.2-8.8L4 16l8.8-3.2L16 4Zm0 8v8m-4-4h8" /></>,
  'Mountain Ridge': <path d="M3 25 12 9l5 8 4-5 8 13H3Zm6-11 3 2 3-2m4 3 2 1 2-2" />,
  'Fern Leaf': <path d="M8 28c4-7 7-14 15-24-1 5-2 9-4 12m-6 2c-5 0-7-3-7-6 4 0 7 1 9 3m-4 8c4 2 8 0 10-3-4-1-7 0-9 1m5-10c-3-1-4-4-3-7 3 1 5 3 5 5m-3 6c5 0 8-2 9-5-3 0-6 1-7 3" />,
  'Teacup': <path d="M5 14h19v5a7 7 0 0 1-7 7h-5a7 7 0 0 1-7-7v-5Zm19 1h2a3 3 0 0 1 0 6h-2M3 28h25M11 10c-2-2 2-3 0-5m6 5c-2-2 2-3 0-5" />,
  'Crescent Moon': <path d="M25 21A11 11 0 1 1 15 5a10 10 0 0 0 10 16Zm-2-12v6m-3-3h6" />,
  'Paper Boat': <path d="M4 20h24l-5 7H9l-5-7Zm4 0 8-13 8 13m-8-13v13M8 20l8-4 8 4M3 30h5m16 0h5" />,
};

function Emblem({ name }) {
  return <svg width="34" height="34" viewBox="0 0 32 32" fill="none" stroke="currentColor"
    strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ART[name]}</svg>;
}

export default function Profile({ state, today, onSave, onBack, onConcurrent, focusGrounding }) {
  const [draft, setDraft] = useState(() => cleanDossier(state.dossier));
  const [trigger, setTrigger] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const grounding = useRef(null);

  useEffect(() => {
    if (focusGrounding) grounding.current?.focus();
  }, [focusGrounding]);

  function update(key, value) {
    setDraft(previous => ({ ...previous, [key]: value }));
    setSaved(false);
    setError('');
  }

  function toggleTrigger(label) {
    update('triggers', draft.triggers.includes(label)
      ? draft.triggers.filter(item => item !== label) : [...draft.triggers, label]);
  }

  function addTrigger() {
    const label = trigger.trim();
    if (!label) return;
    const existing = [...TRIGGERS, ...draft.triggers].find(item => item.toLocaleLowerCase() === label.toLocaleLowerCase());
    if (!draft.triggers.includes(existing)) update('triggers', [...draft.triggers, existing || label]);
    setTrigger('');
  }

  async function save(event) {
    event.preventDefault();
    setSaved(false);
    setError('');
    setSaving(true);
    const next = cleanDossier(draft);
    try {
      await onSave(next);
      setDraft(next);
      setSaved(true);
    } catch {
      setError('Your profile could not be saved. Try again.');
    } finally {
      setSaving(false);
    }
  }

  const textField = (key, label) => <label className="welcome__field" key={key}>{label}
    <input value={draft[key]} onChange={event => update(key, event.target.value)} maxLength={DOSSIER_LIMITS[key]} />
  </label>;

  return <main className="page dossier">
    <button type="button" className="back-link" onClick={onBack}>← Back</button>
    <h1>Field Dossier</h1>
    <p className="dossier__intro">Keep the details you want to remember. Every field is optional.</p>

    <dl className="dossier-stats num">
      {dossierStats(state, today).map(([label, count]) => <div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}
    </dl>

    <form onSubmit={save}>
      <fieldset className="dossier-form" disabled={saving}>
        <section className="dossier-section">
          <h2>Make it yours</h2>
          {textField('alias', 'Display name or alias')}
          <p className="dossier-field-label" id="dossier-emblems">Ink-stamp emblem</p>
          <div className="dossier-emblems" role="group" aria-labelledby="dossier-emblems">
            {EMBLEMS.map(name => <button type="button" key={name} aria-pressed={draft.emblem === name}
              onClick={() => update('emblem', draft.emblem === name ? '' : name)}>
              <Emblem name={name} /><span>{name}</span>
            </button>)}
          </div>
          {textField('motto', 'Field motto')}
          <div className="dossier-chips" role="group" aria-label="Motto suggestions">
            {MOTTOS.map(motto => <button type="button" className="chip" key={motto} aria-pressed={draft.motto === motto}
              onClick={() => update('motto', draft.motto === motto ? '' : motto)}>{motto}</button>)}
          </div>
        </section>

        <section className="dossier-section">
          <h2>Clinical baseline &amp; care team</h2>
          <div className="dossier-fields">
            <label className="welcome__field">Duration of use
              <select value={draft.duration} onChange={event => update('duration', event.target.value)}>
                <option value="">Choose a duration</option>
                {DURATIONS.map(value => <option key={value}>{value}</option>)}
              </select>
            </label>
            <label className="welcome__field">Prior taper attempts
              <input type="number" min="0" step="1" max={Number.MAX_SAFE_INTEGER} value={draft.attempts ?? ''}
                onChange={event => update('attempts', event.target.value === '' ? null : Number(event.target.value))} />
            </label>
          </div>
          <button type="button" className="margin-link" onClick={onConcurrent}>Concurrent Medications →</button>
          {CARE_TEAM.map(([key, label]) => textField(key, label))}
          <label className="dossier-check"><input type="checkbox" checked={draft.includeCareTeam}
            onChange={event => update('includeCareTeam', event.target.checked)} /> Include care-team details on the Clinician Printout</label>
        </section>

        <section className="dossier-section">
          <h2>Nervous System Blueprint</h2>
          <p className="dossier-field-label" id="dossier-triggers">Known Triggers</p>
          <div className="dossier-chips" role="group" aria-labelledby="dossier-triggers">
            {[...new Set([...TRIGGERS, ...draft.triggers])].map(label => <button key={label} className="chip" type="button"
              aria-pressed={draft.triggers.includes(label)} onClick={() => toggleTrigger(label)}>{label}</button>)}
          </div>
          <div className="dossier-custom">
            <label className="welcome__field">Custom trigger
              <input value={trigger} maxLength={TRIGGER_LIMIT} onChange={event => setTrigger(event.target.value)}
                onKeyDown={event => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); addTrigger(); } }} />
            </label>
            <button type="button" className="door" disabled={!trigger.trim()} onClick={addTrigger}>Add trigger</button>
          </div>
          <label className="welcome__field">My Early Wave Tells
            <textarea rows={3} value={draft.earlyTells} maxLength={DOSSIER_LIMITS.earlyTells} onChange={event => update('earlyTells', event.target.value)} />
          </label>
          <label className="welcome__field">My Grounding Kit
            <textarea ref={grounding} rows={3} value={draft.groundingKit} maxLength={DOSSIER_LIMITS.groundingKit}
              onChange={event => update('groundingKit', event.target.value)} />
          </label>
        </section>
        <div className="dossier-save">
          <button className="door door--primary" type="submit">{saving ? 'Saving…' : 'Save profile'}</button>
          <span role="status">{saved && <><InkMark animate /> Profile saved ✓</>}</span>
        </div>
      </fieldset>
      {error && <p className="caution" role="alert">{error}</p>}
    </form>
  </main>;
}
