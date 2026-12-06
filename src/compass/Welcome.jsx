import { DoorGrid } from './CompassIcons.jsx';
import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { cloudAvailable, signUp, signIn, sendReset, setNewPassword, friendly } from './auth.js';

/**
 * Welcome — the front door. No route is shown here; nothing about anyone's
 * taper appears until they've chosen how to come in.
 */

const EXPLORE_DOORS = [
  { id: 'library', icon: 'book', title: 'Field Guide & Library', description: 'Plain-language guides on symptoms, dysregulation, supplements, and recovery.' },
  { id: 'equivalents', icon: 'balance', title: 'Dose Equivalents Explorer', description: 'Compare VA/DoD and Ashton benzodiazepine equivalents side by side.' },
  { id: 'printables', icon: 'sheet', title: 'Doctor Visit & Printables', description: 'Pocket interaction card, pattern logs, and prescriber questions.' },
  { id: 'videos', icon: 'video', title: 'Curated Videos & Support', description: 'Topic-sorted clinician talks and human-led peer directories.' },
];

const COPY = {
  signup: { title: 'Create your account', cta: 'Create account' },
  signin: { title: 'Welcome back', cta: 'Sign in' },
  forgot: { title: 'Reset your password', cta: 'Send reset link' },
  reset: { title: 'Choose a new password', cta: 'Save password' },
};

function CompassDial() {
  const sheen = useId();
  return <svg className="landing__dial" viewBox="0 0 320 260" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id={sheen} x1="0%" y1="100%" x2="100%" y2="0%">
        <stop offset="35%" stopColor="currentColor" stopOpacity="0" />
        <stop offset="58%" stopColor="currentColor" />
        <stop offset="76%" stopColor="currentColor" stopOpacity="0" />
      </linearGradient>
    </defs>
    <g className="landing__dial-guides" strokeWidth="1">
      <path d="M24 130h272M160 16v228M67 37l186 186M67 223 253 37" />
      <circle cx="160" cy="130" r="112" />
      <circle cx="160" cy="130" r="80" />
      <circle cx="160" cy="130" r="47" />
    </g>
    <g className="landing__dial-ink" strokeWidth="1.25">
      <circle cx="160" cy="130" r="97" />
      <path d="M160 31v12m0 174v12M61 130h12m174 0h12" />
      <circle cx="160" cy="130" r="10" />
    </g>
    <circle className="landing__dial-sheen" cx="160" cy="130" r="97" stroke={`url(#${sheen})`} strokeWidth="1.75" />
    <g className="landing__dial-needle" strokeWidth="1.5" strokeLinejoin="round">
      <path className="landing__dial-needle-face" d="M160 53l16 77h-16z" />
      <path d="m160 53 16 77-16 77-16-77z" />
      <path d="M144 130h32m-16-77v154" />
      <circle cx="160" cy="130" r="3" />
    </g>
  </svg>;
}

export default function Welcome({ resume, onResume, onGuest, onSample, onCalculator, onExplore, onCreateAccount, onSignOut, notice }) {
  return (
    <main className="page welcome landing">
      <section className="landing__hero">
        <div className="landing__hero-copy">
          <div className="welcome__intro">
            <p className="editorial-kicker">Taper record &amp; calculator</p>
            <h1 className="welcome__title editorial-display">A quiet place to keep a taper.</h1>
            <p className="welcome__lede">
              Mark each day, watch the path take shape, and redraw the road ahead whenever you
              need to. The past always stays as written.
            </p>
          </div>
          <div className="welcome__actions">
            <button className="door door--primary" type="button" onClick={resume ? onResume : onGuest}>
              {resume ? 'Continue your route' : 'Start a taper record'}
            </button>
            <button className="door" type="button" onClick={onCalculator}>Open taper calculator</button>
          </div>
          <p className="welcome__fine--plain">{onSignOut
            ? 'Your account profiles are saved on this device and synced to Supabase.'
            : 'Your guest workspace is stored privately on this device. Use a Compass backup to move it between devices.'}</p>
        </div>
        <div className="landing__hero-art"><CompassDial /></div>
      </section>

      <section aria-labelledby="explore-home">
        <h2 id="explore-home" className="section-heading">Explore Resources to Help Along the Way</h2>
        <DoorGrid items={EXPLORE_DOORS} onOpen={onExplore} label="exploration doors" />
      </section>

      <div className="landing__account">
        {onSignOut && <button className="margin-link" type="button" onClick={onSignOut}>Sign out</button>}
        {onCreateAccount && <div className="welcome__account-links">
          <button className="margin-link" type="button" onClick={onCreateAccount}>Create an account</button>
        </div>}
        {notice && <p className="welcome__error" role="alert">{notice}</p>}
      </div>

      <footer className="welcome__fine">
        <p>
          Compass is a record and a planning aid, not medical advice. Decide changes to a
          taper with your prescriber or care team.
        </p>
        {onSample && !resume && (
          <button className="welcome__sample" onClick={onSample}>Look around with a sample route</button>
        )}
      </footer>
    </main>
  );
}

export function SignInDialog({ initialMode = 'signin', onClose, onGuest, footer }) {
  const dialog = useRef(null);
  const title = useId();
  useLayoutEffect(() => {
    const element = dialog.current;
    const previousFocus = document.activeElement;
    element.showModal();
    return () => {
      element.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  return <dialog className="sign-in-dialog" ref={dialog} aria-labelledby={title}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="sign-in-dialog__panel">
      <button className="sign-in-dialog__close chip" type="button" aria-label="Close sign-in" onClick={onClose}>×</button>
      <AccountForm initialMode={initialMode} titleId={title} onGuest={onGuest} />
      <footer>{footer}</footer>
    </div>
  </dialog>;
}

export function AccountForm({ initialMode, titleId, onGuest, onPasswordSaved }) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const go = (m) => { setMode(m); setError(''); setInfo(''); };

  async function submit(e) {
    e.preventDefault();
    setError(''); setInfo(''); setBusy(true);
    try {
      if (mode === 'signup') {
        const { needsConfirmation } = await signUp(email.trim(), password);
        if (needsConfirmation) {
          setInfo('Almost there — we sent a link to ' + email.trim() + '. Open it, then come back and sign in.');
          setMode('signin'); setPassword('');
        }
      } else if (mode === 'signin') {
        await signIn(email.trim(), password);
      } else if (mode === 'forgot') {
        await sendReset(email.trim());
        setInfo('If there’s an account for that email, a reset link is on its way.');
      } else if (mode === 'reset') {
        await setNewPassword(password);
        setInfo('Password saved.');
        await onPasswordSaved?.();
      }
    } catch (err) {
      setError(friendly(err));
    } finally {
      setBusy(false);
    }
  }

  const c = COPY[mode];
  const showEmail = mode !== 'reset';
  const showPassword = mode !== 'forgot';
  const Title = titleId ? 'h2' : 'h1';

  if (!cloudAvailable) return <>
    <Title className="welcome__title" id={titleId}>{c.title}</Title>
    <p>Cloud accounts aren’t enabled here. You can keep your taper record on this device and export a JSON backup anytime.</p>
    {onGuest && <button className="door sign-in-dialog__guest" type="button" onClick={onGuest}>Continue as guest</button>}
  </>;

  return (
    <>
      <section className="welcome__intro">
        <Title className="welcome__title" id={titleId}>{c.title}</Title>
      </section>

      <form className="welcome__form" onSubmit={submit}>
        {mode === 'signup' && <p>Account profiles sync to Supabase. To move an existing guest profile into your account, export a JSON backup and restore it after signing in.</p>}
        {showEmail && (
          <label className="welcome__field">
            <span>Email</span>
            <input type="email" autoComplete="email" required value={email}
              onChange={(e) => setEmail(e.target.value)} />
          </label>
        )}
        {showPassword && (
          <label className="welcome__field">
            <span>{mode === 'reset' ? 'New password' : 'Password'}</span>
            <input type="password" required minLength={mode === 'signin' ? undefined : 8}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              value={password} onChange={(e) => setPassword(e.target.value)} />
            {mode !== 'signin' && <small>At least 8 characters.</small>}
          </label>
        )}

        {error && <p className="welcome__error" role="alert">{error}</p>}
        {info && <p className="welcome__info" role="status">{info}</p>}

        <button className="door door--primary" type="submit" disabled={busy}>
          {busy ? 'One moment…' : c.cta}
        </button>
      </form>

      <div className="welcome__links">
        {mode === 'signin' && (
          <>
            <button onClick={() => go('forgot')}>Forgot your password?</button>
            <button onClick={() => go('signup')}>New here? Create an account</button>
          </>
        )}
        {mode === 'signup' && <button onClick={() => go('signin')}>Already have an account? Sign in</button>}
        {mode === 'forgot' && <button onClick={() => go('signin')}>Back to sign in</button>}
      </div>
      {onGuest && <button className="door sign-in-dialog__guest" type="button" onClick={onGuest} disabled={busy}>Continue as guest</button>}
    </>
  );
}
