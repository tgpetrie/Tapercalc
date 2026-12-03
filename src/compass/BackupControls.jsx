import React, { useRef, useState } from 'react';
import { repository } from '../db/repository.js';
import { downloadRecord, todayISO } from './model.js';

export function BackupImport({ owner, onImported }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  return <>
    <button className="door" type="button" disabled={busy} onClick={() => input.current.click()}>Import Backup (.json)</button>
    <input ref={input} type="file" accept=".json,application/json" hidden onChange={async event => {
      const file = event.target.files[0];
      event.target.value = '';
      if (!file) return;
      setBusy(true);
      setStatus('');
      try {
        let backup;
        try { backup = JSON.parse(await file.text()); } catch { throw new Error('This file could not be read as JSON.'); }
        const ids = await repository.importBackup(owner, backup);
        if (ids.length) await onImported(ids[0]);
        setStatus(ids.length ? `Imported ${ids.length} ${ids.length === 1 ? 'profile' : 'profiles'}.` : 'This backup contains no profiles.');
      } catch (error) {
        setStatus(error.message || 'Compass could not import this file.');
      } finally {
        setBusy(false);
      }
    }} />
    <span role="status">{status}</span>
  </>;
}

export function BackupExport({ owner }) {
  const [status, setStatus] = useState('');
  return <>
    <button className="door" type="button" onClick={async () => {
      try {
        const backup = await repository.exportBackup(owner);
        downloadRecord(JSON.stringify(backup, null, 2), 'application/json', `compass-backup-${todayISO()}.json`);
        setStatus('');
      } catch { setStatus('Compass could not prepare this backup.'); }
    }}>Export Backup (.json)</button>
    {status && <span role="alert">{status}</span>}
  </>;
}
