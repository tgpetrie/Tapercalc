import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { cloudAvailable, signUp, signIn, sendReset, setNewPassword, friendly } from './auth.js';
import { HOME_READING } from './Library.jsx';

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

// A quiet paper-chart vignette: a hairline compass with a slender pointer,
// and the start of a pencilled course in the Path line's language (inked
// past steps, one open rest point, dotted steps ahead). Flat and still.
function CompassFace() {
  return <g className="landing__chart-compass">
    <circle className="landing__chart-ring" cx="290" cy="128" r="96" />
    <circle className="landing__chart-ring landing__chart-ring--inner" cx="290" cy="128" r="80" />
    <path className="landing__chart-ticks" d="M290 32v9M290 215v9M194 128h9M377 128h9" />
    <g className="landing__chart-cardinals">
      <text x="290" y="62" textAnchor="middle">N</text>
      <text x="352" y="133" textAnchor="middle">E</text>
      <text x="290" y="204" textAnchor="middle">S</text>
      <text x="228" y="133" textAnchor="middle">W</text>
    </g>
    <g className="landing__chart-pointer">
      <path className="landing__chart-pointer-north" d="M290 70 296 128h-12z" />
      <path className="landing__chart-pointer-south" d="M290 186 296 128h-12z" />
      <circle cx="290" cy="128" r="3" />
    </g>
  </g>;
}

// Wide screens show the compass beside a short dotted step line; phones show
// only a small compass next to the first action so the words lead.
function CompassMark() {
  return <div className="landing__hero-art" aria-hidden="true">
    <svg className="landing__chart landing__chart--wide" viewBox="0 0 420 300" fill="none">
      <g className="landing__chart-course">
        <path className="landing__chart-past" d="M28 262C78 250 118 236 150 220" />
        <path className="landing__chart-future" d="M150 220C190 200 214 186 236 172" />
        <circle className="landing__chart-step" cx="44" cy="258" r="3" />
        <circle className="landing__chart-step" cx="96" cy="244" r="3" />
        <circle className="landing__chart-rest" cx="150" cy="220" r="6.5" />
        <circle className="landing__chart-ahead" cx="196" cy="195" r="3" />
      </g>
      <CompassFace />
    </svg>
    <svg className="landing__chart landing__chart--compact" viewBox="188 26 204 204" fill="none">
      <CompassFace />
    </svg>
  </div>;
}

export default function Welcome({ resume, onResume, onStart, onSample, onExplore, onCreateAccount, onSignOut, notice }) {
  const [reading] = useState(() => {
    const date = new Date();
    const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
    const start = day % HOME_READING.length;
    return [...HOME_READING.slice(start), ...HOME_READING.slice(0, start)];
  });
  return (
    <main className="page welcome landing">
      <section className="landing__hero">
        <div className="landing__hero-copy">
          <div className="welcome__intro">
            <h1 className="welcome__title editorial-display">Plan and track your taper.</h1>
            <p className="welcome__lede">
              Draft a taper to discuss with your prescriber, then log the doses you take and how you feel.
            </p>
          </div>
          <div className="welcome__actions">
            <button className="door door--primary" type="button" onClick={resume ? onResume : onStart}>
              {resume ? 'Continue your taper' : 'Start a taper'}
            </button>
            {onCreateAccount && <button className="door" type="button" onClick={onCreateAccount}>Create account</button>}
          </div>
        </div>
        <CompassMark />
      </section>

      <section className="landing__reading" aria-labelledby="explore-home">
        <h2 id="explore-home" className="section-heading">Resources for your taper</h2>
        <ul className="landing__reading-rows">
          {reading.slice(0, 4).map(({ id, title, description }) => <li key={id}>
            <button className="landing__reading-row" type="button" onClick={() => onExplore(id)}>
              <span className="landing__reading-title">{title}</span>
              {description && <span className="landing__reading-description">{description}</span>}
            </button>
          </li>)}
        </ul>
        <button className="margin-link landing__reading-more" type="button" onClick={() => onExplore('library')}>Open the Library →</button>
      </section>

      {onSignOut && <button className="margin-link" type="button" onClick={onSignOut}>Sign out</button>}
      {notice && <p className="welcome__error" role="alert">{notice}</p>}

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
      <button className="sign-in-dialog__close chip" type="button" aria-label={initialMode === 'start' ? 'Close taper setup options' : 'Close sign-in'} onClick={onClose}>×</button>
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
