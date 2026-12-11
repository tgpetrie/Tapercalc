import React, { useEffect, useRef, useState } from 'react';
import { ASAM_EQUIVALENTS, ASAM_EQUIVALENTS_URL, convertEquivalent, dailyTier } from './equivalents.js';
import { SourceAttribution } from './ClinicalGuide.jsx';
import { EquivalenceSpreadFigure } from './LibraryFigures.jsx';

const format = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 5 });
const range = (min, max) => min === max ? format.format(min) : `${format.format(min)}–${format.format(max)}`;
const diazepam = ASAM_EQUIVALENTS.find(entry => entry.id === 'diazepam');

export function ClinicNotes({ notes, onAdd, onDelete, onBack }) {
  const [draft, setDraft] = useState('');
  const [status, setStatus] = useState('');
  const dialog = useRef(null);
  const title = React.useId();
  useEffect(() => { if (!dialog.current.open) dialog.current.showModal(); }, []);
  return <dialog className="clinical-dialog clinical-drawer" ref={dialog} aria-labelledby={title} onClose={onBack}>
    <button className="back-link" onClick={() => dialog.current.close()}>Close notes</button>
    <h2 id={title}>Clinic Review Notes</h2>
    <p className="draft-watermark">UNREVIEWED DISCUSSION DRAFT</p>
    <form className="clinical-fields" onSubmit={event => {
      event.preventDefault();
      if (draft.trim()) { onAdd('manual', draft.trim()); setDraft(''); setStatus('Note added.'); }
    }}>
      <label className="welcome__field">Question or note for your care team
        <textarea value={draft} onChange={event => setDraft(event.target.value)} maxLength={2000} rows={3} required />
      </label>
      <button className="door">Add note</button>
    </form>
    <button className="door" disabled={!notes.length} onClick={async () => {
      try {
        await navigator.clipboard.writeText(['UNREVIEWED DISCUSSION DRAFT', ...notes.map(note => note.content)].join('\n\n'));
        setStatus('Copied to clipboard.');
      } catch { setStatus('Clipboard unavailable. You can select and copy the notes below.'); }
    }}>Copy to Clipboard</button>
    <p role="status">{status}</p>
    {notes.length ? <ul className="clinic-note-list">{notes.map(note => <li key={note.id}>
      <p>{note.content}</p>
      <button className="margin-link" onClick={() => { onDelete(note.id); setStatus('Note deleted.'); }}>Delete item</button>
    </li>)}</ul> : <p>No clinic notes yet.</p>}
  </dialog>;
}

export default function EquivalenceReference({ onBack, onAdd, onOpenNotes }) {
  const [all, setAll] = useState(false);
  const [from, setFrom] = useState('alprazolam');
  const [to, setTo] = useState('diazepam');
  const [dose, setDose] = useState('');
  const [status, setStatus] = useState('');
  const fromField = useRef(null);
  const source = ASAM_EQUIVALENTS.find(entry => entry.id === from);
  const target = ASAM_EQUIVALENTS.find(entry => entry.id === to);
  const converted = convertEquivalent(source, target, Number(dose));
  const daily = convertEquivalent(source, diazepam, Number(dose));
  const tiers = ['Lower', 'Moderate', 'Higher'];
  const ashtonTiers = daily ? tiers.slice(tiers.indexOf(dailyTier(daily.ashtonMin)), tiers.indexOf(dailyTier(daily.ashtonMax)) + 1) : [];
  const vaTier = daily ? dailyTier(daily.va) : '';
  const rows = all ? ASAM_EQUIVALENTS : ASAM_EQUIVALENTS.filter(entry => entry.commonDefault);
  const optionList = ASAM_EQUIVALENTS.map(entry => <option key={entry.id} value={entry.id}>{entry.name}</option>);

  function add(sourceKind, content) {
    onAdd(sourceKind, content);
    setStatus('Added to Clinic Review Notes.');
  }

  return <div className="reading">
    <button className="back-link" onClick={onBack}>← Back to Library</button>
    <h2>ASAM Dose-Equivalents Explorer</h2>
    <p><strong>A Map, Not a Calculator.</strong> Equivalent doses are approximate and vary by age, metabolism, and co-medications. When a crossover is appropriate, a prescriber may transition the dose over 1–2 weeks. Never switch on your own.</p>
    {onAdd && <button className="door" onClick={onOpenNotes}>Clinic Review Notes</button>}
    <p role="status">{status}</p>
    <section className="reference-card">
      <h3>Approximate explorer</h3>
      <div className="clinical-fields">
        <label className="welcome__field">Source medication<select ref={fromField} value={from} onChange={event => setFrom(event.target.value)}>{optionList}</select></label>
        <label className="welcome__field">Source daily dose (mg)<input type="number" min="0" step="any" value={dose}
          onChange={event => setDose(event.target.value)} /></label>
        <label className="welcome__field">Compare with<select value={to} onChange={event => setTo(event.target.value)}>{optionList}</select></label>
      </div>
      {converted && <div className="num" aria-live="polite">
        <p>{target.name} estimate</p>
        <dl className="equivalence-comparison">
          <div><dt>VA/DoD 2021</dt><dd>{format.format(converted.va)} mg</dd></div>
          <div><dt>Ashton 2002</dt><dd>{range(converted.ashtonMin, converted.ashtonMax)} mg</dd></div>
        </dl>
        <p>Approximate daily diazepam equivalent · VA/DoD {format.format(daily.va)} mg <strong>({vaTier})</strong> · Ashton {range(daily.ashtonMin, daily.ashtonMax)} mg <strong>({ashtonTiers.join('–')})</strong></p>
        <p>Lower ≤ 10 mg · Moderate &gt; 10 to 15 mg · Higher &gt; 15 mg</p>
        {(ashtonTiers.length > 1 || ashtonTiers[0] !== vaTier) && <p>The estimates span different ASAM dose tiers.</p>}
        {onAdd && <button className="door" onClick={() => add('explorer',
          `Discuss the approximate equivalence for ${dose} mg/day of ${source.name}. For ${target.name}, VA/DoD estimates ${format.format(converted.va)} mg and Ashton estimates ${range(converted.ashtonMin, converted.ashtonMax)} mg. Is any crossover appropriate?`)}>+ Add to Clinic Notes</button>}
      </div>}
    </section>
    <EquivalenceSpreadFigure />
    <h3>Approximate mg equivalents to 10 mg oral diazepam</h3>
    <div className="table-scroll"><table className="summary__table num">
      <thead><tr><th scope="col">Medication</th><th scope="col">VA/DoD 2021</th><th scope="col">Ashton 2002</th><th scope="col">Actions</th></tr></thead>
      <tbody>{rows.map(entry => <tr key={entry.id}>
        <th scope="row">{entry.name}<div>{entry.plainRole} · {entry.atcClass}</div><small>{entry.plainContext}</small></th>
        <td>{entry.vaDodMg} mg</td><td>{range(entry.ashtonMinMg, entry.ashtonMaxMg)} mg</td>
        <td><button className="margin-link" onClick={() => { setFrom(entry.id); setDose(''); fromField.current.focus(); }}>Load in Explorer</button>
          {onAdd && <button className="margin-link" onClick={() => add('table',
            `Discuss ${entry.name}: the ASAM reference lists ${entry.vaDodMg} mg (VA/DoD) and ${range(entry.ashtonMinMg, entry.ashtonMaxMg)} mg (Ashton) as approximate equivalents to 10 mg oral diazepam.`)}>+ Add to Clinic Notes</button>}</td>
      </tr>)}</tbody>
    </table></div>
    <button className="door" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show five common medications' : 'Show all 12 medications'}</button>
    <SourceAttribution links={[[ 'Official ASAM dose-equivalents table', ASAM_EQUIVALENTS_URL ]]} />
  </div>;
}
