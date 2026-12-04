import React, { useEffect, useState } from 'react';
import {
  loadGuestState, getGuestMode, setGuestMode, eraseGuest,
  freshState, sampleState, markDay, setWeather, setNote, commitStrategy,
  claimMilestones, setMedication, setDoseSchedule, editOrigin,
  adjustDoseToday, addRestPoint, pauseRoute, resumeRoute, restoreRoute,
  addClinicQuestion, setConcurrentMedications,
  saveDoseEntry, removeDoseEntry,
  todayISO, migrate,
} from './model.js';
import Today from './Today.jsx';
import CalendarView from './CalendarView.jsx';
import { taperClassFor } from './drugClasses.js';
import { changeCheckInTag, saveCheckInTag, toggleCheckInTag, updateCheckIn } from './dailyCheckIn.js';
import Celebration from './Celebration.jsx';
import Path from './Path.jsx';
import MapTable from './MapTable.jsx';
import Calculator from './Calculator.jsx';
import Library from './Library.jsx';
import Settings from './Settings.jsx';
import HardDay from './HardDay.jsx';
import Logo from './Logo.jsx';
import SharedView from './SharedView.jsx';
import './install.js';
import Welcome from './Welcome.jsx';
import Setup from './Setup.jsx';
import { UrgentWarningLink } from './Safety.jsx';
import { BackupImport } from './BackupControls.jsx';
import {
  getSession, onAuthChange, signOut, loadCloudState, deleteCloudState,
} from './auth.js';
import { repository, LOCAL_OWNER } from '../db/repository.js';
import './compass.css';

/**
 * Compass — one object, four altitudes.
 * Today (ground) · Path (hilltop) · Plan (the map table) ·
 * Library (the pack) · Settings (a door).
 */

/** The thin sliver of the Line on desktop Today — ground level stays connected. */
function TodaySliver() {
  const x = 30;
  return (
    <div className="today-sliver" aria-hidden="true">
      <svg viewBox="0 0 60 400" width="60" height="100%">
        <line x1={x} y1="0" x2={x} y2="200" stroke="var(--ink)" strokeWidth="2" opacity="0.55" />
        <line x1={x} y1="200" x2={x} y2="400" stroke="var(--pencil)"
          strokeWidth="1.6" strokeDasharray="3 5" />
        <circle cx={x} cy="200" r="5" fill="var(--accent)" />
      </svg>
    </div>
  );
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
function Compass({ state, setState, calculatorDraft, identity, onAccount, onSignOut, onEraseAll, onHome, onSignIn,
  storageError, profiles, profileId, onSwitchProfile, onNewProfile }) {
  const [today, setToday] = useState(todayISO);
  const [hardDayOpen, setHardDayOpen] = useState(false);
  const [tab, setTab] = useState(calculatorDraft ? 'plan' : 'today');
  const [planView, setPlanView] = useState('calculator');
  const [reviewDraft, setReviewDraft] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [librarySection, setLibrarySection] = useState(null);
  const [celebrating, setCelebrating] = useState(null);
  const showCalculator = tab === 'plan' && planView === 'calculator' && !settingsOpen && !hardDayOpen;

  useEffect(() => {
    const updateDate = () => setToday(todayISO());
    const interval = setInterval(updateDate, 30_000);
    window.addEventListener('focus', updateDate);
    return () => { clearInterval(interval); window.removeEventListener('focus', updateDate); };
  }, []);

  function navigate(id) {
    setTab(id);
    setReviewDraft(null);
    if (id === 'plan') setPlanView('calculator');
    if (id !== 'library') setLibrarySection(null);
  }

  function openLibrarySection(section) {
    setSettingsOpen(false);
    setLibrarySection(section);
    setTab('library');
  }

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
  }, [state.theme]);

  useEffect(() => { applyTextSize(state.textSize || 'normal'); }, [state.textSize]);

  // each screen starts at its top
  useEffect(() => { window.scrollTo(0, 0); }, [tab, planView, settingsOpen, hardDayOpen]);

  useEffect(() => {
    document.documentElement.dataset.mode = tab === 'plan' ? 'planning' : 'living';
  }, [tab]);

  const actions = {
    markToday: () => {
      // computed outside the updater: claiming has a side effect (the moment)
      const { state: next, milestone } = claimMilestones(markDay(state));
      setState(next);
      if (milestone) {
        // let the daymark's ink settle before the moment begins
        setTimeout(() => setCelebrating(milestone), 900);
      }
    },
    setWeather: (w) => setState(s => setWeather(s, w)),
    setNote: (n) => setState(s => setNote(s, n)),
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
    resumeRoute: () => setState(s => resumeRoute(s)),
    saveDoseEntry: entry => setState(s => saveDoseEntry(s, entry)),
    removeDoseEntry: id => setState(s => removeDoseEntry(s, id)),
    toggleCheckInTag: (date, kind, id) => {
      const now = new Date().toISOString();
      setState(s => toggleCheckInTag(s, date, kind, id, now));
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
    setTheme: (t) => setState(s => ({ ...s, theme: t })),
    setTextSize: (t) => setState(s => ({ ...s, textSize: t })),
    openHardDay: () => setHardDayOpen(true),
    openSupport: () => openLibrarySection('support'),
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
  if (hardDayOpen) {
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
        onClose={() => setSettingsOpen(false)} />;
  } else if (tab === 'today') {
    surface = (
      <>
        <TodaySliver state={state} />
        <Today state={state} actions={actions} today={today} />
      </>
    );
  } else if (tab === 'path') {
    surface = <Path state={state} today={today} onOpenSummary={() => openLibrarySection('summary')}
      onOpenCalendar={() => navigate('calendar')}
      onOpenPlanning={() => { setReviewDraft(null); setPlanView('route'); setTab('plan'); }} />;
  } else if (tab === 'calendar') {
    surface = <CalendarView state={state} today={today} actions={actions} onBack={() => navigate('path')} />;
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
    <div className="compass">
      <header className="appbar">
        <button className="appbar__home" onClick={onHome} aria-label="Compass home">
          <Logo size={30} />
          <span>Compass</span>
        </button>
        <UrgentWarningLink />
        {identity.kind === 'user' ? (
          <button className="appbar__account" onClick={() => setSettingsOpen(true)} aria-label="Account and settings">
            {(identity.email || '?').slice(0, 1).toUpperCase()}
          </button>
        ) : (
          <button className="appbar__signin" onClick={onSignIn}>
            {identity.kind === 'sample' ? 'Leave sample' : 'Sign in'}
          </button>
        )}
      </header>

      {storageError && <p className="storage-error caution" role="alert">{storageError}</p>}
      {surface}
      <div hidden={!showCalculator}>
        <Calculator initialDraft={state.calculatorDraft || calculatorDraft} medication={state.medication}
          drugClass={taperClassFor(state.medication, state.drugClass)}
          onSaveDraft={draft => setState(s => ({ ...s, calculatorDraft: draft }))}
          onReviewDraft={draft => { setReviewDraft(draft); setPlanView('route'); }}
          onOpenRoute={() => { setReviewDraft(null); setPlanView('route'); }}
          onOpenEquivalents={() => openLibrarySection('equivalents')}
          onOpenSupport={() => openLibrarySection('taper-support')} />
      </div>

      {celebrating && (
        <Celebration
          state={state}
          milestone={celebrating}
          onDone={() => setCelebrating(null)}
        />
      )}

      {!settingsOpen && !hardDayOpen && (
        <nav className="tabbar" aria-label="Compass">
          {[['today', 'Today'], ['path', 'Path'], ['plan', 'Plan'], ['library', 'Library']].map(([id, label]) => (
            <button
              key={id}
              className={tab === id || tab === 'calendar' && id === 'path' ? 'is-active' : ''}
              onClick={() => navigate(id)}
            >
              {label}
            </button>
          ))}
          <button
            className="tabbar__settings"
            aria-label="Settings"
            onClick={() => setSettingsOpen(true)}
          >
            ◦
          </button>
        </nav>
      )}
    </div>
  );
}

function PublicTools({ onClose }) {
  const [showLibrary, setShowLibrary] = useState(false);
  const [librarySection, setLibrarySection] = useState('taper-support');
  const [publicClass, setPublicClass] = useState('benzodiazepine');

  useEffect(() => {
    document.documentElement.dataset.mode = showLibrary ? 'living' : 'planning';
    window.scrollTo(0, 0);
    return () => { document.documentElement.dataset.mode = 'living'; };
  }, [showLibrary]);

  return (
    <div className="compass">
      <header className="appbar">
        <button className="appbar__home" type="button" onClick={onClose} aria-label="Compass home">
          <Logo size={30} />
          <span>Compass</span>
        </button>
        <UrgentWarningLink />
        {showLibrary && (
          <button className="appbar__signin" type="button" onClick={() => setShowLibrary(false)}>Calculator</button>
        )}
      </header>
      <div hidden={showLibrary}>
        <Calculator publicClass={publicClass} onPublicClassChange={setPublicClass}
          onOpenSupport={() => { setLibrarySection('taper-support'); setShowLibrary(true); }}
          onOpenEquivalents={() => { setLibrarySection('equivalents'); setShowLibrary(true); }} />
      </div>
      {showLibrary && (
        <Library openSection={librarySection} onOpenSection={setLibrarySection} onNavigate={() => setShowLibrary(false)}
          showEquivalents={publicClass === 'benzodiazepine'} />
      )}
    </div>
  );
}

/**
 * The front door. Decides, before anything of anyone's route is shown,
 * whether this is a visitor (welcome), a new route (setup), or a returning
 * guest or account (their own record).
 */
function CompassGate() {
  // phase: loading | welcome | recovery | setup | app
  const [phase, setPhase] = useState('loading');
  const [identity, setIdentity] = useState(null);
  const [state, setState] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [profileId, setProfileId] = useState(null);
  const [storageError, setStorageError] = useState('');
  const [calculatorDraft, setCalculatorDraft] = useState(null);
  const [notice, setNotice] = useState('');
  const [welcomeMode, setWelcomeMode] = useState('home');
  const [showPublicTools, setShowPublicTools] = useState(() => window.location.hash === '#calculator');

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

  useEffect(() => {
    if (!state) document.documentElement.dataset.theme = 'paper';
  }, [state]);

  useEffect(() => { window.scrollTo(0, 0); }, [phase, welcomeMode]);

  const owner = identity?.kind === 'user' ? identity.userId : LOCAL_OWNER;
  useEffect(() => {
    if (!state || !profileId || !identity || identity.kind === 'sample') return undefined;
    let active = true;
    repository.save(owner, profileId, state)
      .then(() => repository.list(owner))
      .then(plans => { if (active) { setProfiles(plans); setStorageError(''); } })
      .catch(() => { if (active) setStorageError('Compass could not save your latest changes to this device.'); });
    return () => { active = false; };
  }, [state, profileId, identity, owner]);

  const finishSetup = (answers, draft) => {
    const fresh = freshState(answers);
    setProfileId(crypto.randomUUID());
    setState(fresh);
    setCalculatorDraft(draft);
    setPhase('app');
  };

  // Back to the front door without losing the route in memory: "Continue" returns to it.
  const goHome = (mode = 'home') => {
    setNotice('');
    setCalculatorDraft(null);
    setWelcomeMode(mode);
    setPhase('welcome');
  };

  // Leaving for good (sign out, leave a sample): the route is let go of.
  const leaveToWelcome = () => {
    setGuestMode(false);
    setState(null); setIdentity(null); setNotice('');
    setProfileId(null); setProfiles([]);
    setCalculatorDraft(null);
    setWelcomeMode('home');
    setPhase('welcome');
  };

  const resumeKind = state && identity && identity.kind !== 'sample' ? identity.kind : null;

  async function switchProfile(id) {
    if (state && profileId) await repository.save(owner, profileId, state);
    const record = await repository.load(owner, id);
    if (!record) throw new Error('Compass could not open that profile.');
    setCalculatorDraft(null);
    setState(record);
    setProfileId(id);
    setPhase('app');
  }

  if (phase === 'loading') return <div className="compass" aria-busy="true" />;

  if (phase === 'recovery') {
    return <div className="compass"><header className="appbar front-urgent"><UrgentWarningLink /></header><Welcome initialMode="reset" /></div>;
  }

  if (showPublicTools) {
    return <PublicTools onClose={() => {
      if (window.location.hash === '#calculator') {
        window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
      }
      setShowPublicTools(false);
    }} />;
  }

  if (phase === 'welcome') {
    return (
      <div className="compass">
        <header className="appbar front-urgent"><UrgentWarningLink /></header>
        <Welcome
          key={welcomeMode + (resumeKind || '')}
          initialMode={welcomeMode}
          resume={resumeKind}
          onResume={() => setPhase('app')}
          notice={notice}
          onCalculator={() => setShowPublicTools(true)}
          onGuest={() => resumeKind === 'guest' ? setPhase('app') : enterGuest()}
          onSample={() => {
            setGuestMode(false);
            setIdentity({ kind: 'sample' });
            setProfileId(null);
            setState(sampleState());
            setPhase('app');
          }}
        />
      </div>
    );
  }

  if (phase === 'setup') {
    return <div className="compass"><header className="appbar front-urgent"><UrgentWarningLink /></header>
      <Setup identity={identity.kind} onDone={finishSetup} />
      <div className="setup-backup"><BackupImport owner={owner} onImported={id => switchProfile(id)} />
        {profileId && <button className="door" onClick={() => setPhase('app')}>Return to current profile</button>}</div>
    </div>;
  }

  // A sample route is never saved anywhere; leaving it returns to the welcome page.
  return (
    <Compass
      key={profileId || identity.kind}
      state={state}
      setState={setState}
      calculatorDraft={calculatorDraft}
      identity={identity}
      profiles={profiles}
      profileId={profileId}
      storageError={storageError}
      onSwitchProfile={switchProfile}
      onNewProfile={() => setPhase('setup')}
      onAccount={() => goHome('signin')}
      onHome={() => goHome('home')}
      onSignIn={() => (identity.kind === 'sample' ? leaveToWelcome() : goHome('signin'))}
      onSignOut={async () => { await signOut(); leaveToWelcome(); }}
      onEraseAll={async () => {
        try {
          if (identity.kind === 'user') await deleteCloudState(identity.userId);
          await repository.erase(owner);
          if (identity.kind === 'guest') eraseGuest();
          leaveToWelcome();
        } catch { setStorageError('Compass could not finish deleting this workspace. Please try again.'); }
      }}
    />
  );
}

export default function CompassApp() {
  const token = new URLSearchParams(window.location.search).get('share');
  if (token) return <SharedView token={token} />;
  return <CompassGate />;
}
