import { formatClockTime } from './journalDisplay.js';
import React, { useEffect, useRef, useState } from 'react';
import { canPromptInstall, promptInstall, isStandalone, isIOS, downloadReminder } from './install.js';
import { getShare, createShare, deleteShare, saveSharedSnapshot } from './auth.js';
import { daysWalked, fmtDose, currentDose } from './model.js';
import { BackupExport, BackupImport } from './BackupControls.jsx';
import { LOCAL_OWNER } from '../db/repository.js';
import { ConcurrentMedicationFields } from './ConcurrentMedications.jsx';
import { CompassIcon } from './CompassIcons.jsx';
import { THEMES } from './appearance.js';
import ReaderContext from './ReaderContext.jsx';

const DOSE_SPLITS = [[1, ['morning']], [2, ['morning', 'evening']], [3, ['morning', 'midday', 'evening']],
  [4, ['morning', 'midday', 'evening', 'bedtime']]];

/**
 * Settings — a door, not a destination. One flat list.
 * Data dignity is a headline here, not fine print.
 */

function InstallRow() {
  const [, bump] = useState(0);
  if (isStandalone()) return null;
  const native = canPromptInstall();
  return (
    <div className="settings__row">
      <span className="settings__label">Keep Compass on your home screen</span>
      {native ? (
        <button className="door" onClick={async () => { await promptInstall(); bump(n => n + 1); }}>add</button>
      ) : (
        <span className="settings__value">
          {isIOS()
            ? 'Tap the Share button, then “Add to Home Screen”.'
            : 'Open your browser’s menu, then choose “Add to Home screen” or “Install app”.'}
        </span>
      )}
    </div>
  );
}

function ShareRow({ userId, state }) {
  const [share, setShare] = useState(undefined); // undefined = loading, null = none
  const [includeNotes, setIncludeNotes] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    getShare(userId).then((s) => alive && setShare(s)).catch(() => alive && setShare(null));
    return () => { alive = false; };
  }, [userId]);

  const url = share ? `${window.location.origin}/?share=${share.token}` : '';
  const run = async (fn) => {
    setBusy(true); setError('');
    try { await fn(); } catch { setError('That didn’t work just now. Please try again.'); }
    setBusy(false);
  };
  const publish = include => {
    const events = state.events.map(({ date, dose, kind, endsOn, lengthDays, isOpenEnded, note }) => ({
      date, dose, kind, endsOn, lengthDays, isOpenEnded,
      ...(include && kind !== 'hold' && note ? { note } : {}),
    }));
    const journal = Object.fromEntries(Object.entries(state.journal).map(([date, { marked, weather, note }]) =>
      [date, { marked, weather, ...(include && note ? { note } : {}) }]));
    return saveSharedSnapshot(userId, { medication: state.medication, startDate: state.startDate, events, journal });
  };

  return (
    <div className="settings__block">
      <div className="settings__label">A trusted person can see your summary</div>
      <p className="settings__value">
        A private link to a read-only snapshot of the current profile. Use Update snapshot to publish later changes.
        {' '}Anyone with the link can see it, so share it only with someone you trust. You can stop any time.
      </p>
      {share === undefined ? null : share ? (
        <>
          <input className="settings__linkbox" readOnly value={url} aria-label="Your private link"
            onFocus={(e) => e.target.select()} />
          <p className="settings__value">
            {share.include_notes ? 'Your daily notes are included.' : 'Your daily notes are not included.'}
          </p>
          <div className="settings__actions">
            <button className="door" onClick={() => navigator.clipboard?.writeText(url)}>copy link</button>
            <button className="door" disabled={busy} onClick={() => run(() => publish(share.include_notes))}>Update snapshot</button>
            <button className="door" disabled={busy}
              onClick={() => run(async () => { await deleteShare(userId); setShare(null); })}>stop sharing</button>
          </div>
        </>
      ) : (
        <>
          <label className="summary__check">
            <input type="checkbox" checked={includeNotes} onChange={(e) => setIncludeNotes(e.target.checked)} />
            <span>include my daily notes</span>
          </label>
          <div className="settings__actions">
            <button className="door" disabled={busy}
              onClick={() => run(async () => {
                await publish(includeNotes);
                setShare(await createShare(userId, includeNotes));
              })}>
              create a private link
            </button>
          </div>
        </>
      )}
      {error && <p className="welcome__error" role="alert">{error}</p>}
    </div>
  );
}

export default function Settings({ state, actions, identity, profileId, profiles, onSwitchProfile, onNewProfile,
  onAccount, onSignOut, onEraseAll, onClose, onOpenProfile, onRetrySync, focusConcurrent, theme, onTheme }) {
  const [confirmErase, setConfirmErase] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [medicineDraft, setMedicineDraft] = useState(state.concurrentMedications || []);
  const [medicineSaved, setMedicineSaved] = useState(false);
  const concurrent = useRef(null);
  useEffect(() => {
    if (focusConcurrent) concurrent.current?.focus();
  }, [focusConcurrent]);
  const walked = daysWalked(state);
  const owner = identity.userId || LOCAL_OWNER;

  return (
    <div className="page settings">
      <button className="back-link" onClick={onClose}>← back</button>
      <h1>Settings</h1>
      <div className="settings__row">
        <span className="settings__label">Optional profile</span>
        <button className="door" type="button" onClick={onOpenProfile}>Open Field Dossier</button>
      </div>

      <div className="settings__row">
        <span className="settings__label">Account</span>
        {identity.kind === 'user' ? (
          <span className="settings__value" style={{ display: 'flex', gap: '0.8rem', alignItems: 'center', flexWrap: 'wrap' }}>
            {identity.email}
            <button className="door" onClick={onSignOut}>sign out</button>
            <button className="door" onClick={onRetrySync}>Sync now</button>
          </span>
        ) : identity.kind === 'sample' ? (
          <span className="settings__value" style={{ display: 'flex', gap: '0.8rem', alignItems: 'center', flexWrap: 'wrap' }}>
            sample route — nothing here is saved
            <button className="door" onClick={onAccount}>leave sample</button>
          </span>
        ) : (
          <span className="settings__value" style={{ display: 'flex', gap: '0.8rem', alignItems: 'center', flexWrap: 'wrap' }}>
            guest — saved on this device only
            {onAccount && <button className="door" onClick={onAccount}>create account or sign in</button>}
          </span>
        )}
      </div>

      {identity.kind !== 'sample' && <div className="settings__block">
        <h2 className="settings__label">Profiles on this device</h2>
        <label className="welcome__field">Current profile
          <select value={profileId || ''} onChange={event => {
            setProfileError('');
            onSwitchProfile(event.target.value).catch(error => setProfileError(error.message));
          }}>
            {profiles.map(profile => <option key={profile.id} value={profile.id}>{profile.label}</option>)}
          </select>
        </label>
        {profileError && <p role="alert">{profileError}</p>}
        <label className="welcome__field">Profile label
          <input key={profileId} defaultValue={state.profileLabel || state.medication} maxLength={100}
            onBlur={event => { if (event.target.value.trim()) actions.renameProfile(event.target.value.trim()); }} />
        </label>
        <div className="settings__actions">
          <button className="door" onClick={onNewProfile}>Add profile</button>
        </div>
      </div>}

      {identity.kind !== 'sample' && <section className="settings__block settings-backup" aria-labelledby="settings-backup-title">
        <h2 className="settings__label" id="settings-backup-title">Local backup</h2>
        <p className="settings-backup__trust">{identity.kind === 'user'
          ? 'Your account logs are saved here and synced to Supabase. Export a copy anytime.'
          : 'Your logs stay on this device—export a backup anytime.'}</p>
        <div className="settings__actions">
          <BackupExport owner={owner} />
          <BackupImport owner={owner} onImported={onSwitchProfile} />
        </div>
        <p className="settings__value">The backup is one .json file with every profile in this workspace. Restoring adds its profiles as copies and never overwrites what is here.</p>
      </section>}

      {identity.kind !== 'sample' && <div className="settings__row">
        <span className="settings__label settings__danger">
          {confirmErase ? 'Erase every trace? This cannot be undone.' : 'Delete everything'}
        </span>
        {confirmErase ? (
          <span style={{ display: 'flex', gap: '0.6rem' }}>
            <button className="door" onClick={() => setConfirmErase(false)}>keep my record</button>
            <button className="door" onClick={onEraseAll}>
              erase
            </button>
          </span>
        ) : (
          <button className="door" onClick={() => setConfirmErase(true)}>delete…</button>
        )}
      </div>}

      <div className="settings__row">
        <span className="settings__label">Medication</span>
        <span className="settings__value">
          {state.medication} · currently {fmtDose(currentDose(state))}
        </span>
      </div>
      {!state.doseSchedule?.includes('as needed') && <div className="settings__row">
        <span className="settings__label" id="dose-split-label">Doses per day</span>
        <div className="settings__actions" role="group" aria-labelledby="dose-split-label">
          {DOSE_SPLITS.map(([count, times]) => <button type="button" className="chip" key={count}
            aria-pressed={(state.doseSchedule?.length || 1) === count}
            onClick={() => actions.setDoseSchedule(count === 1 && state.doseSchedule?.length === 1 ? state.doseSchedule : times)}>
            {count === 1 ? 'Once' : `${count} doses`}
          </button>)}
        </div>
        <span className="settings__value">{state.routePlanned && !state.pausedSince && state.strategy?.slots
          ? 'Today uses the dose amounts and times in your tracked route. This setting applies when the route has no dose slots.'
          : 'Split days show a check-off for each dose on Today.'}</span>
      </div>}
      <div id="concurrent-medications" tabIndex={-1} ref={concurrent}>
        <ConcurrentMedicationFields medications={medicineDraft}
          onChange={entries => { setMedicineDraft(entries); setMedicineSaved(false); }}
          onCommit={() => { actions.setConcurrentMedications(medicineDraft); setMedicineSaved(true); }} />
        {medicineSaved && <p role="status">Medicine list updated.</p>}
      </div>

      <div className="settings__row">
        <span className="settings__label" id="time-format-label">Time format</span>
        <div className="settings__actions" role="group" aria-labelledby="time-format-label">
          <button type="button" className="chip" aria-pressed={state.timeFormat !== '24h'}
            onClick={() => actions.setTimeFormat('12h')}>12-hour (2:30 PM)</button>
          <button type="button" className="chip" aria-pressed={state.timeFormat === '24h'}
            onClick={() => actions.setTimeFormat('24h')}>24-hour (14:30)</button>
        </div>
      </div>

      <div className="settings__row">
        <span className="settings__label">Evening invitation</span>
        <select
          value={state.reminderHour}
          onChange={(e) => actions.setReminderHour(parseInt(e.target.value, 10))}
        >
          {[18, 19, 20, 21, 22].map(h => (
            <option key={h} value={h}>{formatClockTime(`${h}:00`, state.timeFormat)}</option>
          ))}
          <option value={-1}>never — I'll come on my own</option>
        </select>
      </div>

      {state.reminderHour >= 0 && (
        <div className="settings__row">
          <span className="settings__label">Remind me every day</span>
          <button className="door" onClick={() => downloadReminder(state.reminderHour)}>add to my calendar</button>
        </div>
      )}

      <InstallRow />

      {identity.kind === 'user' && <ShareRow userId={identity.userId} state={state} />}

      <div className="settings__row">
        <span className="settings__label">Text size</span>
        <select value={state.textSize || 'normal'} onChange={(e) => actions.setTextSize(e.target.value)}>
          <option value="normal">standard</option>
          <option value="large">large</option>
          <option value="larger">largest</option>
        </select>
      </div>

      <div className="settings__row settings__row--reader">
        <span className="settings__label">Library</span>
        <ReaderContext state={state} />
      </div>

      <div className="settings__row">
        <span className="settings__label">Appearance</span>
        <div className="theme-choices" role="group" aria-label="Appearance">
          {THEMES.map(option => <button className="chip" type="button" key={option.id}
            aria-pressed={theme === option.id} onClick={() => onTheme(option.id)}>
            <CompassIcon name={option.icon} size={17} />{option.title}
          </button>)}
        </div>
      </div>

      {state.routeHistory.length > 0 && (
        <div className="settings__row">
          <span className="settings__label">Roads not taken</span>
          <span className="settings__value">
            {state.routeHistory.length} earlier {state.routeHistory.length === 1 ? 'route' : 'routes'}, kept quietly
          </span>
        </div>
      )}

      <div className="inscription">
        {walked.toLocaleString()} days walked together.
      </div>
    </div>
  );
}
