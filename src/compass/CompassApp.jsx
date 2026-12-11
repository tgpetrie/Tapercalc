import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  loadGuestState, getGuestMode, setGuestMode, eraseGuest,
  freshState, markDay, migrate, setWeather, setNote, commitStrategy,
  activeHold, setMedication, setDoseSchedule, editOrigin,
  adjustDoseToday, addRestPoint, pauseRoute, resumeRoute, restoreRoute,
  addClinicQuestion, setConcurrentMedications,
  saveDoseEntry, removeDoseEntry, editStep, clearStepEdit,
  todayISO, currentDose,
} from './model.js';
import Today from './Today.jsx';
import Profile from './Profile.jsx';
import { taperClassFor } from './drugClasses.js';
import { addInterdoseSpike, changeCheckInTag, removeInterdoseSpike, saveCheckInTag, toggleCheckInTag, toggleCheckInTrigger, toggleCheckInWindow,
  toggleDoseTaken, updateCheckIn } from './dailyCheckIn.js';
import Path from './Path.jsx';
import MapTable from './MapTable.jsx';
import Calculator from './Calculator.jsx';
import Library, { LIBRARY_POINTER_IDS, libraryPointer } from './Library.jsx';
import Settings from './Settings.jsx';
import HardDay from './HardDay.jsx';
import { CompassIcon } from './CompassIcons.jsx';
import { CompassMark } from './Logo.jsx';
import SharedView from './SharedView.jsx';
import './install.js';
import Welcome, { AccountForm, SignInDialog } from './Welcome.jsx';
import Setup from './Setup.jsx';
import { THEMES, VARIANTS, applyAppearance, designReviewEnabled, preferredTheme, preferredVariant, savePreference } from './appearance.js';
import { SafetyAccess } from './Safety.jsx';
import { readerChosen, readerPicks, useReader } from './readerContext.js';
import { BackupImport } from './BackupControls.jsx';
import { buildSample, DEFAULT_SAMPLE, SAMPLE_ROUTES, sampleRoute } from './samples.js';
import {
  cloudAvailable, getSession, onAuthChange, signOut, deleteCloudState,
} from './auth.js';
import { downloadProfiles, uploadProfiles, withCloudWorkspace } from './cloudSync.js';
import { repository, LOCAL_OWNER } from '../db/repository.js';
import './compass.css';
import './editorial-shell.css';
import './screens.css';

/**
 * Compass — one object, four altitudes.
 * Today (ground) · Path (hilltop) · Plan (the map table) ·
 * Library (the pack) · Settings (a door).
 */

const MAIN_TABS = [['today', 'Today'], ['path', 'Path'], ['plan', 'Plan'], ['library', 'Library']];
const PUBLIC_TABS = [['plan', 'Calculator'], ['library', 'Library']];
const WELCOME_LINKS = [['library', 'Library'], ['how-compass-calculates', 'How it calculates']];

function CopyrightNotice() {
  return <p className="copyright-notice">
    <span aria-hidden="true">☆</span> © 2026 Tom's Tech <span aria-hidden="true">☆</span>
  </p>;
}

function ShellHeader({ tab, resting, theme, onTheme, onHome, onNavigate, onSignIn, signInLabel = 'Sign in', onSettings, settingsOpen, onProfile, profileOpen, publicTools, links }) {
  const selected = tab === 'calendar' ? 'path' : tab;
  const nextTheme = THEMES[(THEMES.findIndex(option => option.id === theme) + 1) % THEMES.length];
  const themeLabel = `Switch to ${nextTheme.title.toLowerCase()} mode`;
  const inApp = Boolean(onNavigate) && !publicTools && !links;
  const publicLinks = onNavigate && (links || (publicTools ? PUBLIC_TABS : [])) || [];
  const current = id => !settingsOpen && !profileOpen && selected === id ? 'page' : undefined;
  return <>
    <header className={inApp ? 'appbar appbar--in-app' : 'appbar'}>
      <button className="appbar__home" type="button" onClick={onHome} aria-label="Compass home"
        aria-description={resting ? 'Resting steadily' : undefined}><CompassMark />Compass</button>
      <div className="appbar__links">
        {publicLinks.length > 0 && <nav className={links ? "appbar__pages appbar__pages--welcome" : "appbar__pages"} aria-label={links ? "Explore" : "Compass"}>
          {publicLinks.map(([id, label]) => <button key={id} type="button" className="appbar__link"
            aria-current={current(id)} onClick={() => onNavigate(id)}>{label}</button>)}
        </nav>}
        {onProfile && <button className="appbar__link appbar__profile" type="button"
          aria-current={profileOpen ? 'page' : undefined} onClick={onProfile}>Profile</button>}
        {onSignIn && <button className="appbar__link appbar__sign-in" type="button" onClick={onSignIn}>{signInLabel}</button>}
        <button className="appbar__link appbar__theme" type="button" aria-label={themeLabel} title={themeLabel}
          onClick={() => onTheme(nextTheme.id)}>{nextTheme.title.toLowerCase()}</button>
      </div>
    </header>
    {inApp && <nav className="dock" aria-label="Compass">
      {MAIN_TABS.map(([id, label]) => <button key={id} type="button" className="dock__item"
        aria-current={current(id)} onClick={() => onNavigate(id)}>{label}</button>)}
      {onSettings && <button className="dock__item dock__settings" type="button" aria-label="Settings" title="Settings"
        aria-current={settingsOpen && !profileOpen ? 'page' : undefined} onClick={onSettings}><span aria-hidden="true">◦</span></button>}
    </nav>}
  </>;
}


/** One quiet hairline line above every sample screen: which sample, others to try, and the way out. */
function SampleBar({ current, onPick, onMapOwn, onLeave }) {
  const route = sampleRoute(current);
  return <aside className="sample-bar" aria-label="Sample route">
    <p className="sample-bar__now">
      <span><span className="sample-bar__tag">Sample route</span> <span className="sample-bar__summary">{route.summary} </span>Nothing here is saved.</span>
      <span className="sample-bar__exits">
        <button type="button" className="margin-link margin-link--ink" onClick={onMapOwn}>Map your own taper →</button>
        <button type="button" className="margin-link" onClick={onLeave}>Leave sample</button>
      </span>
    </p>
    <p className="sample-bar__try" role="group" aria-label="Try another sample">
      {SAMPLE_ROUTES.map((option, index) => <React.Fragment key={option.id}>
        {index > 0 && <span aria-hidden="true"> · </span>}
        <button type="button" className="sample-bar__pick" aria-pressed={option.id === route.id}
          onClick={() => onPick(option.id)}>{option.label}</button>
      </React.Fragment>)}
    </p>
  </aside>;
}

/** Text size is also kept on the device so the welcome page honors it before sign-in. */
function applyTextSize(size) {
  document.documentElement.dataset.text = size;
  try { localStorage.setItem('compass.text.v1', size); } catch { /* ignore */ }
}
(function restoreTextSize() {
  try {
    const saved = localStorage.getItem('compass.text.v1');
    if (saved) document.documentElement.dataset.text = saved;
  } catch { /* ignore */ }
})();

/**
 * The route itself. `identity` is { kind: 'guest' | 'user', userId?, email? };
 * guests persist to this device, accounts to the cloud (debounced).
 */
function Compass({ state, recordedState, setState, persistChange, calculatorDraft, identity, onAccount, onSignOut, onEraseAll, onHome, onSignIn,
  storageError, cloudError, onRetrySync, profiles, profileId, onSwitchProfile, onNewProfile, theme, onTheme, sampleBar, children }) {
  const [today, setToday] = useState(todayISO);
  const [hardDayOpen, setHardDayOpen] = useState(false);
  const [tab, setTab] = useState(calculatorDraft ? 'plan' : identity.kind === 'sample' ? 'path' : 'today');
  const [planView, setPlanView] = useState('calculator');
  const [reviewDraft, setReviewDraft] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [focusConcurrent, setFocusConcurrent] = useState(false);
  const [profileView, setProfileView] = useState(null);
  const [librarySection, setLibrarySection] = useState(null);
  // Back from a Library page returns to the screen it was opened from.
  const [sectionOrigin, setSectionOrigin] = useState('library');
  const resting = tab === 'today' && !settingsOpen && !profileView && !hardDayOpen && Boolean(activeHold(state, today));
  const showCalculator = tab === 'plan' && planView === 'calculator' && !settingsOpen && !profileView && !hardDayOpen;

  useEffect(() => {
    const updateDate = () => setToday(todayISO());
    const interval = setInterval(updateDate, 30_000);
    window.addEventListener('focus', updateDate);
    return () => { clearInterval(interval); window.removeEventListener('focus', updateDate); };
  }, []);

  function navigate(id) {
    setSettingsOpen(false);
    setProfileView(null);
    setHardDayOpen(false);
    setTab(id);
    setReviewDraft(null);
    if (id === 'plan') setPlanView('calculator');
    setLibrarySection(null);
  }

  function openLibrarySection(section) {
    setSettingsOpen(false);
    setSectionOrigin(tab === 'library' ? 'library' : tab);
    setLibrarySection(section);
    setTab('library');
  }

  useEffect(() => { applyTextSize(state.textSize || 'normal'); }, [state.textSize]);

  // each screen starts at its top
  useEffect(() => {
    if (profileView === 'grounding' || (settingsOpen && focusConcurrent && !profileView)) return;
    window.scrollTo(0, 0);
  }, [tab, planView, settingsOpen, hardDayOpen, profileView, focusConcurrent]);

  useEffect(() => {
    document.documentElement.dataset.mode = tab === 'plan' ? 'planning' : 'living';
  }, [tab]);

  function openSettings(concurrent = false) {
    setProfileView(null);
    setHardDayOpen(false);
    setFocusConcurrent(concurrent);
    setSettingsOpen(true);
  }

  function selectTheme(value) {
    onTheme(value);
    setState(current => ({ ...current, theme: value }));
  }

  const actions = {
    setWeather: feeling => persistChange(s => setWeather(s, feeling, today)),
    setNote: note => persistChange(s => setNote(s, note, today)),
    commitStrategy: (strat) => {
      setState(s => commitStrategy(s, strat));
      setReviewDraft(null);
    },
    setMedication: (name) => setState(s => setMedication(s, name)),
    setDoseSchedule: (times) => setState(s => setDoseSchedule(s, times)),
    setConcurrentMedications: entries => setState(s => setConcurrentMedications(s, entries)),
    editOrigin: (patch) => setState(s => editOrigin(s, patch)),
    adjustDoseToday: (mg) => setState(s => adjustDoseToday(s, mg)),
    addRestPoint: (days) => setState(s => addRestPoint(s, days)),
    restoreRoute: dose => setState(s => restoreRoute(s, dose)),
    pauseRoute: () => setState(s => pauseRoute(s)),
    editStep: (routeIndex, patch) => {
      const { error } = editStep(state, routeIndex, patch, today);
      if (!error) setState(s => editStep(s, routeIndex, patch, today).state);
      return error;
    },
    clearStepEdit: routeIndex => setState(s => clearStepEdit(s, routeIndex)),
    resumeRoute: () => setState(s => resumeRoute(s)),
    saveDoseEntry: entry => persistChange(s => saveDoseEntry(
      entry.date === today && entry.actual != null ? markDay(s, today) : s, entry
    )),
    removeDoseEntry: id => setState(s => removeDoseEntry(s, id)),
    toggleCheckInTag: (date, kind, id) => {
      const now = new Date().toISOString();
      setState(s => toggleCheckInTag(s, date, kind, id, now));
    },
    toggleCheckInTrigger: (date, id) => {
      const now = new Date().toISOString();
      setState(s => toggleCheckInTrigger(s, date, id, now));
    },
    toggleDoseTaken: (date, slot, time) => {
      const now = new Date().toISOString();
      setState(s => toggleDoseTaken(s, date, slot, time, now));
    },
    addInterdoseSpike: (date, spike) => {
      const now = new Date().toISOString();
      setState(s => addInterdoseSpike(s, date, spike, now));
    },
    removeInterdoseSpike: (date, index) => {
      const now = new Date().toISOString();
      setState(s => removeInterdoseSpike(s, date, index, now));
    },
    toggleCheckInWindow: date => {
      const now = new Date().toISOString();
      setState(s => toggleCheckInWindow(s, date, now));
    },
    updateCheckIn: (date, change) => {
      const now = new Date().toISOString();
      setState(s => updateCheckIn(s, date, change, now));
    },
    saveCheckInTag: (kind, existingId, fields, date) => {
      const id = existingId || crypto.randomUUID();
      const now = new Date().toISOString();
      setState(s => {
        const next = saveCheckInTag(s, { ...fields, id, kind, type: kind === 'symptom' ? undefined : kind });
        if (next === s || existingId) return next;
        return toggleCheckInTag(next, date, kind, id, now);
      });
    },
    changeCheckInTag: (kind, id, action) => setState(s => changeCheckInTag(s, kind, id, action)),
    setReminderHour: (h) => setState(s => ({ ...s, reminderHour: h })),
    setTimeFormat: format => persistChange(s => ({ ...s, timeFormat: format })).catch(() => {}),
    setTextSize: (t) => setState(s => ({ ...s, textSize: t })),
    openPath: () => navigate('path'),
    openMapTable: () => { navigate('plan'); setPlanView('route'); },
    setFormulation: formulation => persistChange(s => ({ ...s, strategy: { ...s.strategy, formulation } })).catch(() => {}),
    openCalendar: () => navigate('calendar'),
    openGroundingKit: () => setProfileView('grounding'),
    openHardDay: () => setHardDayOpen(true),
    openSupport: () => openLibrarySection('support'),
    openMeasuring: () => openLibrarySection('measuring-doses'),
    openSymptomExercises: () => openLibrarySection('symptom-exercises'),
    openLibraryPage: id => openLibrarySection(id),
    addClinicNote: (source, content) => setState(s => ({ ...s, clinicNotes: [...(s.clinicNotes || []),
      { id: crypto.randomUUID(), source, content, createdAt: new Date().toISOString() }] })),
    addClinicQuestion: questionId => {
      const id = crypto.randomUUID();
      const createdAt = new Date().toISOString();
      setState(s => addClinicQuestion(s, questionId, id, createdAt));
    },
    deleteClinicNote: id => setState(s => ({ ...s, clinicNotes: (s.clinicNotes || []).filter(note => note.id !== id) })),
    renameProfile: label => setState(s => ({ ...s, profileLabel: label })),
  };

  let surface;
  if (profileView) {
    surface = <Profile state={{ ...state, dossier: recordedState?.dossier ?? state.dossier }} today={today}
      focusGrounding={profileView === 'grounding'}
      onSave={dossier => persistChange(s => ({ ...s, dossier }))}
      onBack={() => setProfileView(null)} onConcurrent={() => openSettings(true)} />;
  } else if (hardDayOpen) {
    surface = (
      <HardDay
        state={state}
        actions={actions}
        onClose={() => setHardDayOpen(false)}
        onRead={() => { setHardDayOpen(false); setLibrarySection('waves'); setTab('library'); }}
        onSupport={() => { setHardDayOpen(false); setLibrarySection('people'); setTab('library'); }}
      />
    );
  } else if (settingsOpen) {
    surface = <Settings state={state} actions={actions} identity={identity} profileId={profileId}
        profiles={profiles} onSwitchProfile={onSwitchProfile} onNewProfile={onNewProfile}
        onAccount={onAccount} onSignOut={onSignOut} onEraseAll={onEraseAll} onRetrySync={onRetrySync}
        onClose={() => setSettingsOpen(false)} onOpenProfile={() => setProfileView('dossier')}
        focusConcurrent={focusConcurrent} theme={theme} onTheme={selectTheme} />;
  } else if (tab === 'today') {
    surface = <Today key={state.sampleId || 'today'} state={state} recordedState={recordedState} actions={actions} today={today} />;
  } else if (tab === 'path' || tab === 'calendar') {
    surface = <Path key={state.sampleId || 'path'} state={state} today={today} actions={actions}
      view={tab === 'calendar' ? 'calendar' : 'timeline'} onView={view => navigate(view === 'calendar' ? 'calendar' : 'path')}
      onOpenSummary={() => openLibrarySection('summary')} onOpenJournal={() => openLibrarySection('journal')}
      onOpenPlanning={() => { setReviewDraft(null); setPlanView('route'); setTab('plan'); }} />;
  } else if (tab === 'plan') {
    surface = !showCalculator
      ? <MapTable state={state} today={today} actions={actions} reviewDraft={reviewDraft}
          onOpenCalculator={() => setPlanView('calculator')} />
      : null;
  } else {
    surface = <Library state={state} actions={actions} openSection={librarySection} sectionOrigin={sectionOrigin}
      onOpenSection={section => { setSectionOrigin('library'); setLibrarySection(section); }} onNavigate={navigate}
      showEquivalents={taperClassFor(state.medication, state.drugClass) === 'benzodiazepine'} />;
  }

  return (
    <>
      <ShellHeader tab={tab} resting={resting} onHome={onHome} onNavigate={navigate}
        theme={theme} onTheme={selectTheme}
        onSignIn={identity.kind === 'user' || sampleBar ? undefined : onSignIn}
        signInLabel={identity.kind === 'sample' ? 'Leave sample' : 'Sign in'}
        onProfile={() => setProfileView('dossier')} profileOpen={Boolean(profileView)}
        onSettings={() => openSettings()} settingsOpen={settingsOpen} />
      {sampleBar}
      {storageError && <p className="storage-error caution" role="alert">{storageError}</p>}
      {cloudError && <p className="storage-error caution" role="status">{cloudError}</p>}
      {surface}
      <div hidden={!showCalculator}>
        <Calculator key={state.sampleId || 'calculator'} initialDraft={state.calculatorDraft || calculatorDraft} medication={state.medication}
          currentDose={state.doseSchedule?.includes('as needed') ? undefined : currentDose(state, today)}
          drugClass={taperClassFor(state.medication, state.drugClass)}
          onSaveDraft={draft => setState(s => ({ ...s, calculatorDraft: draft }))}
          onReviewDraft={draft => { setReviewDraft(draft); setPlanView('route'); }}
          onOpenRoute={() => { setReviewDraft(null); setPlanView('route'); }}
          onOpenEquivalents={() => openLibrarySection('equivalents')}
          onOpenLiquids={() => openLibrarySection('liquid-supplies')}
          onOpenGuide={() => openLibrarySection('measuring-doses')}
          onOpenSupport={() => openLibrarySection('people')} />
      </div>
      {children}
    </>
  );
}

function PublicTools({ initialView, onClose, onSignIn, theme, onTheme, children }) {
  const [showLibrary, setShowLibrary] = useState(initialView !== 'calculator');
  const [librarySection, setLibrarySection] = useState(initialView === 'library' ? null : initialView);
  const openLibrary = section => { setLibrarySection(section); setShowLibrary(true); };
  const [publicClass, setPublicClass] = useState('benzodiazepine');
  const [calculatorDraft, setCalculatorDraft] = useState(null);

  useEffect(() => {
    document.documentElement.dataset.mode = showLibrary ? 'living' : 'planning';
    window.scrollTo(0, 0);
    return () => { document.documentElement.dataset.mode = 'living'; };
  }, [showLibrary]);

  return (
    <>
      <ShellHeader tab={showLibrary ? 'library' : 'plan'} publicTools onHome={onClose} onSignIn={onSignIn}
        theme={theme} onTheme={onTheme} onNavigate={id => id === 'library' ? openLibrary(null) : setShowLibrary(false)} />
      <div hidden={showLibrary}>
        <Calculator publicClass={publicClass} onPublicClassChange={setPublicClass}
          onOpenSupport={() => openLibrary('people')}
          onOpenLiquids={() => openLibrary('liquid-supplies')}
          onOpenEquivalents={() => openLibrary('equivalents')} onDraftChange={setCalculatorDraft} />
      </div>
      {showLibrary && (
        <Library openSection={librarySection} onOpenSection={setLibrarySection} onNavigate={() => setShowLibrary(false)}
          showEquivalents={publicClass === 'benzodiazepine'} calculatorDraft={calculatorDraft} />
      )}
      {children}
    </>
  );
}

/**
 * The front door. Decides, before anything of anyone's route is shown,
 * whether this is a visitor (welcome), a new route (setup), or a returning
 * guest or account (their own record).
 */
function CompassGate({ theme, onTheme }) {
  // phase: loading | welcome | recovery | setup | app
  const [phase, setPhase] = useState('loading');
  const [identity, setIdentity] = useState(null);
  const [reader] = useReader();
  const [{ state, receipt }, setRecord] = useState({ state: null, receipt: 0 });
  const [savedRecord, setSavedRecord] = useState(null);
  const nextReceipt = useRef(0);
  const pendingWrites = useRef(new Map());
  const openedRecord = useRef(null);
  const localWrite = useRef(Promise.resolve());
  const authWorkspace = useRef(null);
  const syncPaused = useRef(false);
  const setState = useCallback(update => setRecord(current => ({
    ...current, state: typeof update === 'function' ? update(current.state) : update,
  })), []);
  const [profiles, setProfiles] = useState([]);
  const [profileId, setProfileId] = useState(null);
  const [storageError, setStorageError] = useState('');
  const [cloudReadError, setCloudReadError] = useState(false);
  const [cloudWriteError, setCloudWriteError] = useState(false);
  const [calculatorDraft, setCalculatorDraft] = useState(null);
  const [notice, setNotice] = useState('');
  const [accountMode, setAccountMode] = useState(null);
  const startingTaper = useRef(false);
  const [publicView, setPublicView] = useState(() => window.location.hash === '#calculator' ? 'calculator' : null);

  function openSavedRecord(owner, id, record) {
    const saved = record ? { state: record, owner, profileId: id } : null;
    openedRecord.current = saved;
    setSavedRecord(saved);
    setProfileId(record ? id : null);
    setState(record);
    setPhase(record ? 'app' : 'setup');
  }

  const enterGuest = async (isCurrent = () => !authWorkspace.current) => {
    setGuestMode(true);
    setIdentity({ kind: 'guest' });
    setPhase('loading');
    try {
      const plans = await repository.list(LOCAL_OWNER);
      if (!isCurrent()) return;
      if (plans.length) {
        const planId = plans[0].id;
        const record = await repository.load(LOCAL_OWNER, planId);
        if (!isCurrent()) return;
        setProfiles(plans);
        openSavedRecord(LOCAL_OWNER, planId, record);
        return;
      }
      const legacy = loadGuestState();
      if (legacy) {
        const planId = crypto.randomUUID();
        await repository.save(LOCAL_OWNER, planId, legacy);
        if (!isCurrent()) return;
        setProfiles(await repository.list(LOCAL_OWNER));
        if (isCurrent()) openSavedRecord(LOCAL_OWNER, planId, legacy);
        return;
      }
      if (isCurrent()) openSavedRecord(LOCAL_OWNER, null, null);
    } catch {
      if (!isCurrent()) return;
      setNotice('Compass could not open local storage. Check whether your browser allows site storage.');
      setPhase('welcome');
    }
  };

  const enterUser = async (session, workspace) => {
    const user = { kind: 'user', userId: session.user.id, email: session.user.email };
    const isCurrent = () => authWorkspace.current === workspace;
    setPhase('loading');
    setAccountMode(null);
    setNotice('');
    setCalculatorDraft(null);
    setStorageError('');
    setCloudWriteError(false);
    closePublic();
    let readFailed = false;
    try {
      await withCloudWorkspace(user.userId, () => downloadProfiles(user.userId, isCurrent));
    } catch {
      readFailed = true;
    }
    try {
      const plans = await repository.list(user.userId);
      const planId = plans[0]?.id;
      const record = planId ? await repository.load(user.userId, planId) : null;
      if (!isCurrent()) return;
      setIdentity(user);
      setCloudReadError(readFailed);
      setProfiles(plans);
      if (record) onTheme(record.theme);
      openSavedRecord(user.userId, planId, record);
      if (startingTaper.current) setPhase('setup');
      startingTaper.current = false;
    } catch {
      if (!isCurrent()) return;
      setNotice('Compass could not open this browser’s storage. Check your site storage settings and reload.');
      startingTaper.current = false;
      setState(null);
      setProfileId(null);
      setIdentity(user);
      setPhase('welcome');
    }
  };

  useEffect(() => {
    let alive = true;
    const openLocal = () => {
      if (getGuestMode()) enterGuest(() => alive && !authWorkspace.current);
      else setPhase('welcome');
    };
    if (!cloudAvailable) {
      openLocal();
      return () => { alive = false; };
    }
    const off = onAuthChange((event, session) => {
      if (!alive) return;
      if (event === 'SIGNED_OUT') {
        if (authWorkspace.current) {
          authWorkspace.current = null;
          leaveToWelcome();
        }
        return;
      }
      if (event === 'INITIAL_SESSION' && !session && !authWorkspace.current) {
        openLocal();
        return;
      }
      if (event === 'PASSWORD_RECOVERY' && session) {
        authWorkspace.current = { userId: session.user.id };
        setAccountMode(null);
        setPhase('recovery');
        return;
      }
      if (!session || !['SIGNED_IN', 'INITIAL_SESSION'].includes(event) ||
          authWorkspace.current?.userId === session.user.id) return;
      const workspace = { userId: session.user.id };
      authWorkspace.current = workspace;
      // Supabase dispatches auth events while it holds its session lock.
      setTimeout(() => {
        if (alive && authWorkspace.current === workspace) enterUser(session, workspace);
      }, 0);
    });
    return () => { alive = false; authWorkspace.current = null; off(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { window.scrollTo(0, 0); }, [phase]);

  const owner = identity?.kind === 'user' ? identity.userId : LOCAL_OWNER;
  const accountOwner = identity?.kind === 'user' ? owner : null;

  const syncNow = useCallback(async () => {
    const workspace = authWorkspace.current;
    const isCurrent = () => Boolean(accountOwner && workspace?.userId === accountOwner &&
      authWorkspace.current === workspace && !syncPaused.current);
    if (!isCurrent()) return;
    try {
      await withCloudWorkspace(accountOwner, () => uploadProfiles(accountOwner, isCurrent));
      if (isCurrent()) setCloudWriteError(false);
    } catch {
      if (isCurrent()) setCloudWriteError(true);
    }
  }, [accountOwner]);

  useEffect(() => {
    if (!accountOwner || phase === 'loading' || phase === 'recovery') return undefined;
    const timer = setTimeout(syncNow, 450);
    window.addEventListener('online', syncNow);
    return () => { clearTimeout(timer); window.removeEventListener('online', syncNow); };
  }, [accountOwner, phase, savedRecord, syncNow]);

  function persistChange(update) {
    if (identity?.kind === 'sample') {
      setState(update);
      return Promise.resolve();
    }
    if (!profileId) return Promise.reject(new Error('Compass could not find this profile.'));
    const id = ++nextReceipt.current;
    return new Promise((resolve, reject) => {
      pendingWrites.current.set(id, { owner, profileId, resolve, reject });
      setRecord(current => ({ state: update(current.state), receipt: id }));
    });
  }

  useEffect(() => {
    if (!state || !profileId || !identity || identity.kind === 'sample') return undefined;
    if (openedRecord.current?.state === state && openedRecord.current?.profileId === profileId &&
        openedRecord.current?.owner === owner) return undefined;
    let active = true;
    const settle = error => {
      for (const [id, request] of pendingWrites.current) {
        if (id > receipt || request.profileId !== profileId || request.owner !== owner) continue;
        pendingWrites.current.delete(id);
        if (error) request.reject(error);
        else request.resolve();
      }
    };
    const write = repository.save(owner, profileId, state);
    localWrite.current = write;
    write.then(() => {
      if (active) setSavedRecord({ state, owner, profileId });
      settle();
      if (!active) return;
      setStorageError('');
      repository.list(owner).then(plans => {
        if (active) setProfiles(plans);
      }).catch(() => {
        if (active) setStorageError('Compass saved your changes but could not refresh the profile list.');
      });
    }).catch(error => {
      settle(error);
      if (!active) return;
      setStorageError('Compass could not save your latest changes to this device.');
    });
    return () => { active = false; };
  }, [state, receipt, profileId, identity, owner]);

  const finishSetup = (answers, draft) => {
    const fresh = freshState(answers);
    setProfileId(crypto.randomUUID());
    setState(fresh);
    setCalculatorDraft(draft);
    setPhase('app');
  };

  // Back to the front door without losing the route in memory: "Continue" returns to it.
  const goHome = () => {
    setNotice('');
    setCalculatorDraft(null);
    setPhase('welcome');
  };

  // Leaving for good (sign out, leave a sample): the route is let go of.
  const leaveToWelcome = () => {
    startingTaper.current = false;
    setGuestMode(false);
    setState(null); setIdentity(null); setNotice('');
    setProfileId(null); setProfiles([]);
    setCalculatorDraft(null);
    setSavedRecord(null);
    setStorageError('');
    setCloudReadError(false);
    setCloudWriteError(false);
    setAccountMode(null);
    setPhase('welcome');
  };

  const resumeKind = state && identity && identity.kind !== 'sample' ? identity.kind : null;

  function closePublic() {
    if (window.location.hash === '#calculator') {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    }
    setPublicView(null);
  }

  function continueAsGuest() {
    const start = startingTaper.current;
    startingTaper.current = false;
    setAccountMode(null);
    // An open local record or its setup remains exactly where the guest left it.
    if (identity?.kind === 'guest' && phase !== 'welcome') {
      if (start) setPhase('setup');
      return;
    }
    closePublic();
    if (resumeKind === 'guest') setPhase('app');
    else enterGuest();
  }

  function startTaper() {
    if (accountOwner) {
      setPhase('setup');
      return;
    }
    startingTaper.current = true;
    setAccountMode('start');
  }

  const openSignIn = identity?.kind === 'user' ? undefined : () => setAccountMode('signin');
  const accountDialog = accountMode && <SignInDialog key={accountMode} initialMode={accountMode}
    onClose={() => { startingTaper.current = false; setAccountMode(null); }}
    onGuest={continueAsGuest} footer={<CopyrightNotice />} />;
  const publicHeader = <ShellHeader theme={theme} onTheme={onTheme} onHome={goHome} onSignIn={openSignIn} />;

  async function switchProfile(id) {
    const workspace = authWorkspace.current;
    if (state && profileId) await localWrite.current;
    const record = await repository.load(owner, id);
    if (!record) throw new Error('Compass could not open that profile.');
    const plans = await repository.list(owner);
    if (authWorkspace.current !== workspace) return;
    setCalculatorDraft(null);
    setProfiles(plans);
    if (accountOwner) onTheme(record.theme);
    openSavedRecord(owner, id, record);
  }

  async function exitAccount() {
    try {
      await localWrite.current.catch(() => {});
      syncPaused.current = true;
      await signOut();
    } catch {
      setStorageError('Compass could not sign out. Check your connection and try again.');
    } finally { syncPaused.current = false; }
  }

  const cloudError = cloudReadError
    ? 'Compass couldn’t load your cloud profiles. Reload when you have a connection to check for them.'
    : cloudWriteError ? 'Cloud sync paused. Changes saved on this device will sync when you reconnect or retry in Settings.' : '';

  if (phase === 'loading') return <main className="page" aria-busy="true" />;

  if (phase === 'recovery') {
    return <>
      <main className="page welcome welcome--sub">
        <AccountForm initialMode="reset" onPasswordSaved={async () => {
          const session = await getSession();
          if (session && authWorkspace.current?.userId === session.user.id) {
            await enterUser(session, authWorkspace.current);
          }
        }} />
        <button className="door" onClick={exitAccount}>Cancel and sign out</button>
        {storageError && <p role="alert">{storageError}</p>}
      </main>
    </>;
  }

  if (publicView) {
    return <PublicTools initialView={publicView} onClose={closePublic} onSignIn={openSignIn}
      theme={theme} onTheme={onTheme}>
      {accountDialog}
    </PublicTools>;
  }

  if (phase === 'welcome') {
    return (
      <>
        <ShellHeader theme={theme} onTheme={onTheme} onHome={goHome} onSignIn={openSignIn}
          links={WELCOME_LINKS} onNavigate={setPublicView} />
        <Welcome
          reading={resumeKind || readerChosen(reader)
            ? readerPicks(reader, resumeKind ? state : null, todayISO(), LIBRARY_POINTER_IDS, 4).map(libraryPointer)
            : undefined}
          resume={resumeKind}
          onResume={() => setPhase('app')}
          notice={notice}
          onStart={startTaper}
          onExplore={setPublicView}
          onSignOut={accountOwner ? exitAccount : undefined}
          onCreateAccount={cloudAvailable && identity?.kind !== 'user' ? () => setAccountMode('signup') : undefined}
          onSample={accountOwner ? undefined : () => {
            setGuestMode(false);
            setIdentity({ kind: 'sample' });
            setProfileId(null);
            setState(migrate(buildSample(DEFAULT_SAMPLE, todayISO())));
            setPhase('app');
          }}
        />
        {accountDialog}
      </>
    );
  }

  if (phase === 'setup') {
    return <>
      {publicHeader}
      {cloudError && <p className="storage-error caution" role="status">{cloudError}</p>}
      <Setup identity={identity.kind} onDone={finishSetup} onExploreCalculator={() => setPublicView('calculator')}
        backupTools={<>
          <BackupImport owner={owner} onImported={id => switchProfile(id)} />
          {profileId && <button className="door" onClick={() => setPhase('app')}>Return to current profile</button>}
          {accountOwner && <button className="door" onClick={exitAccount}>Sign out</button>}
          {storageError && <p role="alert">{storageError}</p>}
        </>} />
      {accountDialog}
    </>;
  }

  const recordedState = identity.kind === 'sample' ? state
    : savedRecord?.profileId === profileId && savedRecord.owner === owner ? savedRecord.state : null;

  // A sample route is never saved anywhere; leaving it returns to the welcome page.
  const sampleBar = identity.kind === 'sample' && <SampleBar current={state.sampleId}
    onPick={id => setState(migrate(buildSample(id, todayISO())))}
    onMapOwn={() => { leaveToWelcome(); startingTaper.current = true; setAccountMode('start'); }}
    onLeave={leaveToWelcome} />;
  return (
    <Compass
      sampleBar={sampleBar}
      key={profileId || identity.kind}
      state={state}
      recordedState={recordedState}
      setState={setState}
      persistChange={persistChange}
      calculatorDraft={calculatorDraft}
      identity={identity}
      profiles={profiles}
      profileId={profileId}
      storageError={storageError}
      cloudError={cloudError}
      onRetrySync={syncNow}
      onSwitchProfile={switchProfile}
      onNewProfile={startTaper}
      onAccount={identity.kind === 'sample' ? leaveToWelcome : cloudAvailable ? openSignIn : undefined}
      onHome={goHome}
      onSignIn={identity.kind === 'sample' ? leaveToWelcome : openSignIn}
      theme={theme}
      onTheme={onTheme}
      onSignOut={exitAccount}
      onEraseAll={async () => {
        syncPaused.current = true;
        setPhase('loading');
        try {
          await localWrite.current.catch(() => {});
          if (identity.kind === 'user') {
            await withCloudWorkspace(owner, async () => {
              await deleteCloudState(owner);
              await repository.erase(owner);
            });
            openSavedRecord(owner, null, null);
            setProfiles([]);
            setCloudReadError(false);
            setCloudWriteError(false);
            setStorageError('');
            return;
          }
          await repository.erase(owner);
          if (identity.kind === 'guest') eraseGuest();
          leaveToWelcome();
        } catch {
          setStorageError('Compass could not finish deleting this workspace. Please try again.');
          if (authWorkspace.current?.userId === accountOwner || !accountOwner) setPhase('app');
        } finally { syncPaused.current = false; }
      }}
    >
      {accountDialog}
    </Compass>
  );
}

export default function CompassApp() {
  const [theme, setTheme] = useState(preferredTheme);
  const [variant, setVariant] = useState(preferredVariant);
  useLayoutEffect(() => { applyAppearance(theme, variant); }, [theme, variant]);

  function selectTheme(value) {
    setTheme(value);
    savePreference('theme', value);
  }

  function selectVariant(value) {
    setVariant(value);
    savePreference('variant', value);
  }

  const token = new URLSearchParams(window.location.search).get('share');
  const [showVariants] = useState(designReviewEnabled);
  return <>
    <div className="compass">
      {token
        ? <SharedView token={token} header={<ShellHeader theme={theme} onTheme={selectTheme}
            onHome={() => window.location.assign(window.location.pathname)} />} />
        : <CompassGate theme={theme} onTheme={selectTheme} />}
      <footer className="compass-footer">
        <SafetyAccess />
        <CopyrightNotice />
      </footer>
    </div>
    {showVariants && <div className="variant-switcher" role="group" aria-label="Visual variation">
      {VARIANTS.map(option => <button type="button" key={option.id} aria-pressed={variant === option.id}
        aria-label={`${option.id.toUpperCase()}: ${option.title}`} onClick={() => selectVariant(option.id)}>
        <span aria-hidden="true">{option.id.toUpperCase()}</span>
        <span className="variant-switcher__label">{option.title}</span>
      </button>)}
    </div>}
  </>;
}
