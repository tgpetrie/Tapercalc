import React, { useRef, useState } from 'react';
import { checkInCatalogs, checkInCount, checkInFor, CONTEXT_TRIGGERS, INTENSITIES, SYMPTOM_SWATCHES, urgentCheckInSymptoms, WINDOW_LABEL } from './dailyCheckIn.js';
import { InkMark, WindowGlyph } from './JournalMarks.jsx';
import { CheckInUrgentBanner } from './Safety.jsx';
import { todayISO } from './model.js';

export function SymptomDot({ color }) {
  return <span className="symptom-dot" style={{ '--symptom-color': color }} aria-hidden="true" />;
}

function TagForm({ kind, catalog, entry, onSave, onCancel }) {
  const [label, setLabel] = useState(entry?.label ?? '');
  const [color, setColor] = useState(SYMPTOM_SWATCHES[0][1]);
  const name = label.trim();
  const duplicate = catalog.some(tag => tag.id !== entry?.id && tag.label.toLocaleLowerCase() === name.toLocaleLowerCase());
  return <form className="check-in-edit" onSubmit={event => {
    event.preventDefault();
    if (name && !duplicate) onSave({ label: name, colorHex: color });
  }}>
    <label className="check-in-field">{kind === 'symptom' ? 'Symptom name' : kind === 'prn_med' ? 'Medication name' : 'Activity name'}
      <input value={label} maxLength={80} onChange={event => setLabel(event.target.value)} required />
    </label>
    {kind === 'symptom' && <fieldset className="check-in-colors"><legend>Dot color</legend>
      {SYMPTOM_SWATCHES.map(([title, hex]) => <label key={hex} title={title}>
        <input type="radio" name="check-in-swatch" checked={color === hex} aria-label={title} onChange={() => setColor(hex)} />
        <SymptomDot color={hex} />
      </label>)}
    </fieldset>}
    {duplicate && <p className="check-in-muted" role="status">A tag with that name already exists. Archived tags can be restored.</p>}
    <div className="settings__actions">
      <button className="door" type="submit" disabled={!name || duplicate}>{entry ? 'Save name' : 'Add & log'}</button>
      <button className="margin-link" type="button" onClick={onCancel}>Cancel</button>
    </div>
  </form>;
}

function CatalogManager({ kind, catalog, logs, onRename, onChange }) {
  const editable = catalog.filter(tag => tag.isCustom || kind !== 'symptom');
  if (!editable.length) return null;
  const used = new Set(Object.values(logs).flatMap(log => kind === 'symptom' ? log.symptomIds
    : kind === 'activity' ? log.activityIds : log.prnMedEntries.map(med => med.catalogId)));
  return <details className="check-in-manager">
    <summary>Manage {kind === 'symptom' ? 'custom symptoms' : kind === 'activity' ? 'activities' : 'meds'}</summary>
    <ul>
      {editable.map(tag => <li key={tag.id}>
        <span>{tag.label}{tag.archived && ' · Archived'}</span>
        <div className="check-in-links">
          {kind !== 'symptom' && <button type="button" className="margin-link" onClick={() => onRename(tag)}
            aria-label={`Rename ${tag.label}`}>Rename</button>}
          <button type="button" className="margin-link" aria-label={`${tag.archived ? 'Restore' : 'Archive'} ${tag.label}`}
            onClick={() => onChange(tag.id, tag.archived ? 'restore' : 'archive')}>{tag.archived ? 'Restore' : 'Archive'}</button>
          {tag.isCustom && !used.has(tag.id) && <button type="button" className="margin-link" aria-label={`Delete ${tag.label}`}
            onClick={() => onChange(tag.id, 'delete')}>Delete</button>}
        </div>
      </li>)}
    </ul>
  </details>;
}

function TagSection({ kind, label, catalog, logs, selected, date, actions, children }) {
  const [editing, setEditing] = useState(null);
  const shown = catalog.filter(tag => !tag.archived || selected.includes(tag.id));
  return <section className="check-in-section">
    <h3>{label}</h3>
    <div className="check-in-chips" role="group" aria-label={label}>
      {shown.map(tag => <button className="check-in-chip" type="button" key={tag.id} aria-pressed={selected.includes(tag.id)}
        onClick={() => actions.toggleCheckInTag(date, kind, tag.id)}>
        {kind === 'symptom' && <SymptomDot color={tag.colorHex} />}{tag.label}
      </button>)}
      <button className="margin-link" type="button"
        aria-label={kind === 'prn_med' ? 'Add med' : `Add custom ${kind}`}
        onClick={() => setEditing({})}>{kind === 'prn_med' ? '+ Add med' : '+ Custom'}</button>
    </div>
    {children}
    {editing && <TagForm key={editing.id || 'new'} kind={kind} catalog={catalog} entry={editing.id ? editing : null}
      onSave={fields => { actions.saveCheckInTag(kind, editing.id, fields, date); setEditing(null); }}
      onCancel={() => setEditing(null)} />}
    <CatalogManager kind={kind} catalog={catalog} logs={logs}
      onRename={setEditing} onChange={(id, operation) => actions.changeCheckInTag(kind, id, operation)} />
  </section>;
}

export default function DailyCheckIn({ state, date, actions, calendar = false }) {
  const log = checkInFor(state, date);
  const { symptomCatalog, dailySupportCatalog, dailyLogs } = checkInCatalogs(state);
  const firstSave = useRef(log.updatedAt);
  const justSaved = Boolean(log.updatedAt && log.updatedAt !== firstSave.current);
  const count = checkInCount(log) + Number(Boolean(log.intensity));
  const urgent = urgentCheckInSymptoms(state, log).length > 0;
  return <details className="daily-check-in">
    <summary>{calendar && dailyLogs[date] ? 'Edit daily check-in' : 'Daily Check-In (Optional)'}
      {count > 0 && <span className="check-in-count num" aria-label={`${count} logged items`}>{count}</span>}
      {log.updatedAt && <InkMark key={log.updatedAt} animate={justSaved} />}
    </summary>
    <div className="editorial-disclosure__inner">
      <div className="check-in-body">
        <div className="check-in-window">
          <button className="check-in-chip" type="button" aria-pressed={log.window === true}
            onClick={() => actions.toggleCheckInWindow(date)}>
            <WindowGlyph />{WINDOW_LABEL}
          </button>
        </div>
        <TagSection kind="symptom" label="Noticeable Symptoms" catalog={symptomCatalog} logs={dailyLogs}
          selected={log.symptomIds} date={date} actions={actions}>
          {urgent && <CheckInUrgentBanner historical={date !== todayISO()} />}
          {log.symptomIds.length > 0 && <label className="check-in-field">Intensity (optional)
            <select value={log.intensity} onChange={event => {
              const intensity = event.target.value;
              actions.updateCheckIn(date, previous => ({ ...previous, intensity }));
            }}>
              <option value="">Choose intensity</option>
              {INTENSITIES.map(level => <option key={level} value={level}>{level}</option>)}
            </select>
          </label>}
        </TagSection>
        <section className="check-in-section check-in-context">
          <h3 id={`context-${date}`}>Context (optional)</h3>
          <p className="check-in-muted">Other things that can shape a day, so a hard day is not blamed on the taper alone.</p>
          <div className="check-in-chips" role="group" aria-labelledby={`context-${date}`}>
            {CONTEXT_TRIGGERS.map(trigger => <button className="check-in-chip" type="button" key={trigger.id}
              aria-pressed={(log.triggerIds || []).includes(trigger.id)}
              onClick={() => actions.toggleCheckInTrigger(date, trigger.id)}>{trigger.label}</button>)}
          </div>
        </section>
        <TagSection kind="prn_med" label="As-Needed / Supplemental Meds" catalog={dailySupportCatalog.filter(tag => tag.type === 'prn_med')}
          logs={dailyLogs} selected={log.prnMedEntries.map(med => med.catalogId)} date={date} actions={actions}>
          {log.prnMedEntries.map(med => <label className="check-in-field" key={med.catalogId}>Dose or note for {med.label} (optional)
            <input defaultValue={med.doseNote || ''} maxLength={160} onBlur={event => {
              const doseNote = event.target.value.trim();
              if (doseNote === (med.doseNote || '')) return;
              actions.updateCheckIn(date, previous => ({ ...previous,
                prnMedEntries: previous.prnMedEntries.map(item => item.catalogId === med.catalogId ? { ...item, doseNote } : item) }));
            }} />
          </label>)}
        </TagSection>
        <TagSection kind="activity" label="What Helped / Activities" catalog={dailySupportCatalog.filter(tag => tag.type === 'activity')}
          logs={dailyLogs} selected={log.activityIds} date={date} actions={actions}>
          <label className="check-in-field">Daily note (optional)
            <input defaultValue={log.note} maxLength={240} onBlur={event => {
              const note = event.target.value.trim();
              if (note !== log.note) actions.updateCheckIn(date, previous => ({ ...previous, note }));
            }} />
          </label>
        </TagSection>
        {!dailyLogs[date] && <button className="margin-link" type="button"
          onClick={() => actions.updateCheckIn(date, previous => previous)}>Log a check-in without symptoms</button>}
        <p className={count === 0 && dailyLogs[date] ? 'check-in-muted' : 'check-in-announcement'} role="status">
          {(justSaved || (dailyLogs[date] && count === 0)) && 'Check-in saved.'}
        </p>
      </div>
    </div>
  </details>;
}
