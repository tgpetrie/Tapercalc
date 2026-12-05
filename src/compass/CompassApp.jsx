import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  loadGuestState, getGuestMode, setGuestMode, eraseGuest,
  freshState, sampleState, markDay, setWeather, setNote, commitStrategy,
  activeHold, setMedication, setDoseSchedule, editOrigin,
  adjustDoseToday, addRestPoint, pauseRoute, resumeRoute, restoreRoute,
  addClinicQuestion, setConcurrentMedications,
  saveDoseEntry, removeDoseEntry, editStep, clearStepEdit,
  todayISO, migrate, currentDose,
} from './model.js';
import Today from './Today.jsx';
import Profile from './Profile.jsx';
import { taperClassFor } from './drugClasses.js';
import { addInterdoseSpike, changeCheckInTag, removeInterdoseSpike, saveCheckInTag, toggleCheckInTag, toggleCheckInTrigger, toggleCheckInWindow,
  toggleDoseTaken, updateCheckIn } from './dailyCheckIn.js';
import Path from './Path.jsx';
import MapTable from './MapTable.jsx';
import Calculator from './Calculator.jsx';
import Library from './Library.jsx';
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
import { BackupImport } from './BackupControls.jsx';
import {
  getSession, onAuthChange, signOut, loadCloudState, deleteCloudState,
} from './auth.js';
import { repository, LOCAL_OWNER } from '../db/repository.js';
import './compass.css';
import './editorial-shell.css';

/**
 * Compass — one object, four altitudes.
 * Today (ground) · Path (hilltop) · Plan (the map table) ·
 * Library (the pack) · Settings (a door).
 */

const MAIN_TABS = [['today', 'Today'], ['path', 'Path'], ['plan', 'Calculator'], ['library', 'Library']];

function CopyrightNotice() {
  return <p className="copyright-notice">
    © 2026 <span aria-hidden="true">★</span> TomsTech <span aria-hidden="true">★</span> Tom Petrie
  </p>;
}

function ShellHeader({ tab, resting, theme, onTheme, onHome, onNavigate, onSignIn, signInLabel = 'Sign in', onSettings, settingsOpen, onProfile, profileOpen, publicTools }) {
  const selected = tab === 'calendar' ? 'path' : tab;
  const tabs = onNavigate ? (publicTools ? MAIN_TABS.slice(2) : MAIN_TABS) : [];
  const nextTheme = THEMES[(THEMES.findIndex(option => option.id === theme) + 1) % THEMES.length];
  const themeLabel = `Switch to ${nextTheme.title.toLowerCase()} mode`;
  return <header className={tabs.length > 2 ? 'appbar appbar--with-pages' : 'appbar'}>
    <button className="appbar__home" type="button" onClick={onHome} aria-label="Compass home"
      aria-description={resting ? 'Resting steadily' : undefined}>
      <CompassMark direction={selected || 'home'} resting={resting} />
      <span>Compass</span>
    </button>
    <nav className="tabbar" aria-label="Compass">
      {tabs.length > 0 && <div className="tabbar__pages">{tabs.map(([id, label]) => <button key={id} type="button" title={label} aria-label={label}
        aria-current={!settingsOpen && !profileOpen && selected === id ? 'page' : undefined} onClick={() => onNavigate(id)}>
        <CompassIcon name={id === 'library' ? 'book' : id} /><span>{label}</span>
      </button>)}</div>}
      <div className="tabbar__tools">
      {onSignIn && <button className="appbar__sign-in" type="button" aria-label={signInLabel} title={signInLabel} onClick={onSignIn}>
        <CompassIcon name="sign-in" /><span>{signInLabel}</span>
      </button>}
      {onProfile && <button className="appbar__profile" type="button" aria-label="Profile" title="Profile"
        aria-current={profileOpen ? 'page' : undefined} onClick={onProfile}><CompassIcon name="account" /></button>}
      <button className="appbar__theme" type="button" aria-label={themeLabel} title={themeLabel}
        onClick={() => onTheme(nextTheme.id)}><CompassIcon name={nextTheme.icon} /></button>
      {onSettings && <button className="appbar__settings" type="button" aria-label="Settings" title="Settings"
        aria-current={settingsOpen && !profileOpen ? 'page' : undefined} onClick={onSettings}><CompassIcon name="settings" /></button>}
      </div>
    </nav>
  </header>;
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
  storageError, profiles, profileId, onSwitchProfile, onNewProfile, theme, onTheme, children }) {
  const [today, setToday] = useState(todayISO);
  const [hardDayOpen, setHardDayOpen] = useState(false);
  const [tab, setTab] = useState(calculatorDraft ? 'plan' : 'today');
  const [planView, setPlanView] = useState('calculator');
  const [reviewDraft, setReviewDraft] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [focusConcurrent, setFocusConcurrent] = useState(false);
  const [profileView, setProfileView] = useState(null);
  const [librarySection, setLibrarySection] = useState(null);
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
    openCalendar: () => navigate('calendar'),
    openGroundingKit: () => setProfileView('grounding'),
    openHardDay: () => setHardDayOpen(true),
    openSupport: () => openLibrarySection('support'),
    openSymptomExercises: () => openLibrarySection('symptom-exercises'),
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
        onAccount={onAccount} onSignOut={onSignOut} onEraseAll={onEraseAll}
        onClose={() => setSettingsOpen(false)} onOpenProfile={() => setProfileView('dossier')}
        focusConcurrent={focusConcurrent} theme={theme} onTheme={selectTheme} />;
  } else if (tab === 'today') {
    surface = <Today state={state} recordedState={recordedState} actions={actions} today={today} />;
  } else if (tab === 'path' || tab === 'calendar') {
    surface = <Path state={state} today={today} actions={actions}
      view={tab === 'calendar' ? 'calendar' : 'timeline'} onView={view => navigate(view === 'calendar' ? 'calendar' : 'path')}
      onOpenSummary={() => openLibrarySection('summary')}
      onOpenPlanning={() => { setReviewDraft(null); setPlanView('route'); setTab('plan'); }} />;
  } else if (tab === 'plan') {
    surface = !showCalculator
      ? <MapTable state={state} today={today} actions={actions} reviewDraft={reviewDraft}
          onOpenCalculator={() => setPlanView('calculator')} />
      : null;
  } else {
    surface = <Library state={state} actions={actions} openSection={librarySection} onOpenSection={setLibrarySection} onNavigate={navigate}
      showEquivalents={taperClassFor(state.medication, state.drugClass) === 'benzodiazepine'} />;
  }

  return (
    <>
      <ShellHeader tab={tab} resting={resting} onHome={onHome} onNavigate={navigate}
        theme={theme} onTheme={selectTheme}
        onSignIn={identity.kind === 'user' ? undefined : onSignIn}
        signInLabel={identity.kind === 'sample' ? 'Leave sample' : 'Sign in'}
        onProfile={() => setProfileView('dossier')} profileOpen={Boolean(profileView)}
        onSettings={() => openSettings()} settingsOpen={settingsOpen} />
      {storageError && <p className="storage-error caution" role="alert">{storageError}</p>}
      {surface}
      <div hidden={!showCalculator}>
        <Calculator initialDraft={state.calculatorDraft || calculatorDraft} medication={state.medication}
          currentDose={state.doseSchedule?.includes('as needed') ? undefined : currentDose(state, today)}
          drugClass={taperClassFor(state.medication, state.drugClass)}
          onSaveDraft={draft => setState(s => ({ ...s, calculatorDraft: draft }))}
          onReviewDraft={draft => { setReviewDraft(draft); setPlanView('route'); }}
          onOpenRoute={() => { setReviewDraft(null); setPlanView('route'); }}
          onOpenEquivalents={() => openLibrarySection('equivalents')}
          onOpenLiquids={() => openLibrarySection('liquid-supplies')}
          onOpenSupport={() => openLibrarySection('taper-support')} />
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
          onOpenSupport={() => openLibrary('taper-support')}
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
  const [{ state, receipt }, setRecord] = useState({ state: null, receipt: 0 });
  const [savedRecord, setSavedRecord] = useState(null);
  const nextReceipt = useRef(0);
  const pendingWrites = useRef(new Map());
  const setState = useCallback(update => setRecord(current => ({
    ...current, state: typeof update === 'function' ? update(current.state) : update,
  })), []);
  const [profiles, setProfiles] = useState([]);
  const [profileId, setProfileId] = useState(null);
  const [storageError, setStorageError] = useState('');
  const [calculatorDraft, setCalculatorDraft] = useState(null);
  const [notice, setNotice] = useState('');
  const [accountMode, setAccountMode] = useState(null);
  const [publicView, setPublicView] = useState(() => window.location.hash === '#calculator' ? 'calculator' : null);

  const enterGuest = async () => {
    setGuestMode(true);
    setIdentity({ kind: 'guest' });
    try {
      const plans = await repository.list(LOCAL_OWNER);
      if (plans.length) {
        const planId = plans[0].id;
        setState(await repository.load(LOCAL_OWNER, planId));
        setProfileId(planId);
        setProfiles(plans);
        setPhase('app');
        return;
      }
      const legacy = loadGuestState();
      if (legacy) {
        const planId = crypto.randomUUID();
        await repository.save(LOCAL_OWNER, planId, legacy);
        setProfileId(planId);
        setState(legacy);
        setPhase('app');
        return;
      }
      setPhase('setup');
    } catch {
      setNotice('Compass could not open local storage. Check whether your browser allows site storage.');
      setPhase('welcome');
    }
  };

  const enterUser = async (session) => {
    const user = { kind: 'user', userId: session.user.id, email: session.user.email };
    try {
      const plans = await repository.list(user.userId);
      const planId = plans[0]?.id || crypto.randomUUID();
      const cloud = plans.length ? await repository.load(user.userId, planId) : await loadCloudState(user.userId);
      if (cloud && !plans.length) await repository.save(user.userId, planId, migrate(cloud));
      setGuestMode(false);
      setIdentity(user);
      setAccountMode(null);
      closePublic();
      setProfiles(plans);
      setProfileId(cloud ? planId : null);
      if (cloud) { setState(migrate(cloud)); setPhase('app'); } else { setPhase('setup'); }
    } catch {
      setNotice('We couldn’t load your route just now. Check your connection and sign in again.');
      await signOut();
      setPhase('welcome');
    }
  };

  useEffect(() => {
    let alive = true;
    let handled = null;
    const take = (session) => {
      if (!alive || !session || handled === session.user.id) return;
      handled = session.user.id;
      setTimeout(() => { if (alive) enterUser(session); }, 0);
    };
    const off = onAuthChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') { handled = null; setPhase('recovery'); return; }
      if (event === 'SIGNED_OUT') { handled = null; return; }
      if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') take(session);
    });
    getSession().then((session) => {
      if (!alive) return;
      if (session) take(session);
      else if (getGuestMode()) enterGuest();
      else setPhase('welcome');
    });
    return () => { alive = false; off(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { window.scrollTo(0, 0); }, [phase]);

  const owner = identity?.kind === 'user' ? identity.userId : LOCAL_OWNER;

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
    let active = true;
    const settle = error => {
      for (const [id, request] of pendingWrites.current) {
        if (id > receipt || request.profileId !== profileId || request.owner !== owner) continue;
        pendingWrites.current.delete(id);
        if (error) request.reject(error);
        else request.resolve();
      }
    };
    repository.save(owner, profileId, state).then(() => {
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
    setGuestMode(false);
    setState(null); setIdentity(null); setNotice('');
    setProfileId(null); setProfiles([]);
    setCalculatorDraft(null);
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
    setAccountMode(null);
    // An open local record or its setup remains exactly where the guest left it.
    if (identity?.kind === 'guest' && phase !== 'welcome') return;
    closePublic();
    if (resumeKind === 'guest') setPhase('app');
    else enterGuest();
  }

  const openSignIn = identity?.kind === 'user' ? undefined : () => setAccountMode('signin');
  const accountDialog = accountMode && <SignInDialog key={accountMode} initialMode={accountMode}
    onClose={() => setAccountMode(null)} onGuest={continueAsGuest} footer={<CopyrightNotice />} />;
  const publicHeader = <ShellHeader theme={theme} onTheme={onTheme} onHome={goHome} onSignIn={openSignIn} />;

  async function switchProfile(id) {
    if (state && profileId) await repository.save(owner, profileId, state);
    const record = await repository.load(owner, id);
    if (!record) throw new Error('Compass could not open that profile.');
    setCalculatorDraft(null);
    setState(record);
    setProfileId(id);
    setPhase('app');
  }

  if (phase === 'loading') return <main className="page" aria-busy="true" />;

  if (phase === 'recovery') {
    return <>
      {publicHeader}
      <main className="page welcome welcome--sub"><AccountForm initialMode="reset" /></main>
      {accountDialog}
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
        {publicHeader}
        <Welcome
          resume={resumeKind}
          onResume={() => setPhase('app')}
          notice={notice}
          onCalculator={() => setPublicView('calculator')}
          onExplore={setPublicView}
          onCreateAccount={identity?.kind === 'user' ? undefined : () => setAccountMode('signup')}
          onGuest={() => resumeKind === 'guest' ? setPhase('app') : enterGuest()}
          onSample={() => {
            setGuestMode(false);
            setIdentity({ kind: 'sample' });
            setProfileId(null);
            setState(sampleState());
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
      <Setup identity={identity.kind} onDone={finishSetup} onExploreCalculator={() => setPublicView('calculator')}
        backupTools={<>
          <BackupImport owner={owner} onImported={id => switchProfile(id)} />
          {profileId && <button className="door" onClick={() => setPhase('app')}>Return to current profile</button>}
        </>} />
      {accountDialog}
    </>;
  }

  const recordedState = identity.kind === 'sample' ? state
    : savedRecord?.profileId === profileId && savedRecord.owner === owner ? savedRecord.state : null;

  // A sample route is never saved anywhere; leaving it returns to the welcome page.
  return (
    <Compass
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
      onSwitchProfile={switchProfile}
      onNewProfile={() => setPhase('setup')}
      onAccount={openSignIn}
      onHome={goHome}
      onSignIn={identity.kind === 'sample' ? leaveToWelcome : openSignIn}
      theme={theme}
      onTheme={onTheme}
      onSignOut={async () => { await signOut(); leaveToWelcome(); }}
      onEraseAll={async () => {
        try {
          if (identity.kind === 'user') await deleteCloudState(identity.userId);
          await repository.erase(owner);
          if (identity.kind === 'guest') eraseGuest();
          leaveToWelcome();
        } catch { setStorageError('Compass could not finish deleting this workspace. Please try again.'); }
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
