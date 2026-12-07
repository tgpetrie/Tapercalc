import { DoorGrid } from './CompassIcons.jsx';
import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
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

// The dial lies flat like a compass on a tabletop. The pointer tips the table
// a few degrees and the needle swings toward it with a little inertia, so
// small movements read as calm rather than twitchy.
const DIAL_TILT_MAX = 7;        // degrees the tabletop can tip each way
const DIAL_PLANE = 56;          // how far the face lies back from upright
const NEEDLE_PULL = 0.012;      // spring stiffness per frame
const NEEDLE_DRAG = 0.09;       // damping per frame; lower swings more
const NEEDLE_MAX_SPEED = 1;     // degrees per frame (about 60° a second)
const TILT_PULL = 0.03;
const TILT_DRAG = 0.2;

function CompassDial({ needle = 'b' }) {
  const sheen = useId();
  const art = useRef(null);
  const state = useRef({
    bearing: 0, bearingV: 0, bearingTarget: 0,
    tiltX: 0, tiltY: 0, tiltXV: 0, tiltYV: 0, tiltXTarget: 0, tiltYTarget: 0,
    frame: 0, tracking: false,
  });

  useEffect(() => {
    const face = art.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const s = state.current;
    function step() {
      s.bearingV = (s.bearingV + (s.bearingTarget - s.bearing) * NEEDLE_PULL) * (1 - NEEDLE_DRAG);
      s.bearingV = Math.max(-NEEDLE_MAX_SPEED, Math.min(NEEDLE_MAX_SPEED, s.bearingV));
      s.bearing += s.bearingV;
      s.tiltXV = (s.tiltXV + (s.tiltXTarget - s.tiltX) * TILT_PULL) * (1 - TILT_DRAG);
      s.tiltYV = (s.tiltYV + (s.tiltYTarget - s.tiltY) * TILT_PULL) * (1 - TILT_DRAG);
      s.tiltX += s.tiltXV;
      s.tiltY += s.tiltYV;
      face.style.setProperty('--dial-bearing', `${s.bearing.toFixed(2)}deg`);
      face.style.setProperty('--dial-tilt-x', `${s.tiltX.toFixed(2)}deg`);
      face.style.setProperty('--dial-tilt-y', `${s.tiltY.toFixed(2)}deg`);
      const settled = Math.abs(s.bearingV) < 0.01 && Math.abs(s.bearingTarget - s.bearing) < 0.05
        && Math.abs(s.tiltXV) + Math.abs(s.tiltYV) < 0.005
        && Math.abs(s.tiltXTarget - s.tiltX) + Math.abs(s.tiltYTarget - s.tiltY) < 0.02;
      s.frame = settled ? 0 : requestAnimationFrame(step);
    }
    s.kick = () => { if (!motion.matches && !s.frame) s.frame = requestAnimationFrame(step); };
    return () => cancelAnimationFrame(s.frame);
  }, []);

  function move(event) {
    if (event.pointerType === 'touch') return;
    const s = state.current;
    const bounds = event.currentTarget.getBoundingClientRect();
    const nx = Math.max(-1, Math.min(1, (event.clientX - (bounds.left + bounds.width / 2)) / (bounds.width / 2)));
    const ny = Math.max(-1, Math.min(1, (event.clientY - (bounds.top + bounds.height / 2)) / (bounds.height / 2)));
    // The near edge of the table dips toward the pointer.
    s.tiltXTarget = -ny * DIAL_TILT_MAX;
    s.tiltYTarget = nx * DIAL_TILT_MAX;
    // Read the bearing on the flat face: undo the foreshortening of the plane.
    const y = ny / Math.cos(DIAL_PLANE * Math.PI / 180);
    if (Math.hypot(nx, y) > 0.12) {
      const next = Math.atan2(nx, -y) * 180 / Math.PI;
      s.bearingTarget = next + 360 * Math.round((s.bearing - next) / 360);
    }
    if (!s.tracking) { s.tracking = true; event.currentTarget.dataset.tracking = 'true'; }
    s.kick?.();
  }

  function center(event) {
    const s = state.current;
    s.bearingTarget = Math.round(s.bearing / 360) * 360;
    s.tiltXTarget = 0;
    s.tiltYTarget = 0;
    s.tracking = false;
    delete event.currentTarget.dataset.tracking;
    s.kick?.();
  }

  return <div className="landing__hero-art" aria-hidden="true" ref={art}
    style={{ '--dial-plane': `${DIAL_PLANE}deg` }}
    onPointerMove={move} onPointerLeave={center} onPointerCancel={center}>
    <svg className="landing__dial" viewBox="0 0 320 260" fill="none">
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
      <g className="landing__dial-bearing">
        {needle === 'diamond'
          ? <g className="landing__dial-needle" strokeWidth="1.5" strokeLinejoin="round">
            <path className="landing__dial-needle-face" d="M160 53l16 77h-16z" />
            <path d="m160 53 16 77-16 77-16-77z" />
            <path d="M144 130h32m-16-77v154" />
            <circle cx="160" cy="130" r="3" />
          </g>
          : <g className="landing__dial-needle landing__dial-needle--b" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
            {/* A tall B for the hand: its stem is the axis, the tip marks north. */}
            <path className="landing__dial-needle-face" d="M150 62h12a20 32 0 0 1 0 64h-12zM150 126h15a23 37 0 0 1 0 74h-15z" />
            <path d="M150 62h12a20 32 0 0 1 0 64h-12M150 126h15a23 37 0 0 1 0 74h-15V62" />
            <path className="landing__dial-needle-tip" d="M142 62 150 40l8 22z" />
            <circle cx="160" cy="130" r="3" />
          </g>}
      </g>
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
        <CompassDial needle={new URLSearchParams(window.location.search).get('needle') === 'diamond' ? 'diamond' : 'b'} />
      </section>

      <section aria-labelledby="explore-home">
        <div className="landing__resources-heading">
          <h2 id="explore-home" className="section-heading">Resources for your taper</h2>
          <button className="door" type="button" onClick={() => onExplore('library')}>Browse Field Guide &amp; Library</button>
        </div>
        <DoorGrid items={reading} onOpen={onExplore} label="resources" wrap />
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
