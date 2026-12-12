import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { cloudAvailable, signUp, signIn, sendReset, setNewPassword, friendly } from './auth.js';
import { HOME_READING } from './Library.jsx';
import { LIBRARY_GUIDE_COUNT } from './LibraryIndex.jsx';
import { CompassMark } from './Logo.jsx';

/**
 * Welcome — the front door. No route is shown here; nothing about anyone's
 * taper appears until they've chosen how to come in.
 */

const COPY = {
  signup: { title: 'Create your account', cta: 'Create account' },
  signin: { title: 'Welcome back', cta: 'Sign in' },
  forgot: { title: 'Reset your password', cta: 'Send reset link' },
  reset: { title: 'Choose a new password', cta: 'Save password' },
};

// The route, drawn as Path draws it: an inked stepped past, today as a sage
// dot in its ring, and the road ahead in pencil. Phones show it smaller,
// get a smaller one under the hero.
function RouteMark() {
  return <div className="landing__hero-art" aria-hidden="true">
    <svg className="landing__route" viewBox="0 0 340 300">
      <path className="landing__route-past" d="M70 20 V58 H104 V96 H136 V150 H166 V184" />
      <path className="landing__route-ahead" d="M172 196 C196 226 236 254 300 276" />
      <circle className="landing__route-ring" cx="166" cy="188" r="11" />
      <circle className="landing__route-here" cx="166" cy="188" r="6" />
      <text x="80" y="16">where you set out</text>
      <text x="186" y="192">today</text>
      <text x="236" y="296">in pencil</text>
    </svg>
  </div>;
}

export default function Welcome({ reading = HOME_READING, resume, onResume, onStart, onSample, onExplore, onCreateAccount, onSignOut, notice }) {
  return (
    <main className="page welcome landing">
      <section className="landing__hero">
        <div className="landing__hero-copy">
          <div className="welcome__intro">
            <h1 className="welcome__title editorial-display">Plan and track your taper.</h1>
            <p className="welcome__lede">
              Compass draws a slow route down from the dose you take today. You set the pace, every day you take is kept,
              and nothing changes until you say so.
            </p>
          </div>
          <div className="welcome__actions">
            <button className="door door--primary" type="button" onClick={resume ? onResume : onStart}>
              {resume ? 'Continue your taper' : 'Start a taper'}
            </button>
            {onCreateAccount && <button className="margin-link" type="button" onClick={onCreateAccount}>Create account</button>}
            {onSample && !resume && <button className="margin-link welcome__sample" type="button" onClick={onSample}>Look around with a sample route</button>}
          </div>
          <p className="welcome__fine landing__fine">A route draft, not medical advice. Review changes with your prescriber or care team.</p>
        </div>
        <RouteMark />
      </section>

      <section className="landing__reading" aria-labelledby="explore-home">
        <h2 id="explore-home" className="landing__reading-heading">From the library</h2>
        <ul className="landing__reading-rows">
          {reading.map(({ id, title, description }) => <li key={id}>
            <button className="landing__reading-row" type="button" onClick={() => onExplore(id)}>
              <span className="landing__reading-title">{title}</span>
              {description && <span className="landing__reading-description">{description}</span>}
            </button>
          </li>)}
        </ul>
        <button className="margin-link landing__reading-more" type="button" onClick={() => onExplore('library')}>All {LIBRARY_GUIDE_COUNT} guides →</button>
      </section>

      {onSignOut && <button className="margin-link" type="button" onClick={onSignOut}>Sign out</button>}
      {notice && <p className="welcome__error" role="alert">{notice}</p>}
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
      <button className="sign-in-dialog__close chip" type="button" aria-label={initialMode === 'start' ? 'Close taper setup options' : 'Close sign-in'} onClick={onClose}>×</button>
      <CompassMark size={56} draw />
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

  if (mode === 'start') return <div className="taper-entry">
    <Title className="welcome__title" id={titleId}>Start a taper</Title>
    <p>{cloudAvailable
      ? 'Create an account to sync your taper and check-ins across devices. Guest records stay in this browser.'
      : 'Guest records stay in this browser. You can export a backup from Settings.'}</p>
    <div className="taper-entry__actions">
      {cloudAvailable && <>
        <button className="door door--primary" type="button" onClick={() => go('signup')}>Create account</button>
        <button className="door" type="button" onClick={() => go('signin')}>Sign in</button>
      </>}
      <button className={cloudAvailable ? 'margin-link' : 'door door--primary'} type="button" onClick={onGuest}>Continue as guest</button>
    </div>
  </div>;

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
