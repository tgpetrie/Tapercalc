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
// a few degrees and the needle leans slightly toward it, slowly. It never
// turns round: it is a quiet acknowledgement, not something to play with.
const DIAL_TILT_MAX = 4;        // degrees the tabletop can tip each way
const NEEDLE_LEAN_MAX = 10;     // degrees the needle can lean from north
const DIAL_PLANE = 56;          // how far the face lies back from upright
const NEEDLE_PULL = 0.004;      // spring stiffness per frame
const NEEDLE_DRAG = 0.12;       // damping per frame
const NEEDLE_MAX_SPEED = 0.15;  // degrees per frame (about 9° a second)
const TILT_PULL = 0.008;
const TILT_DRAG = 0.16;

// Quiet allusions to the route line on Path: dashed future, inked past
// nodes, open future nodes and one open rest point. ?trail=arc,ring,eyebrow
// shows only the named ones, for comparing; the default shows all three.
function trailFlags() {
  const value = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('trail');
  const on = value ? value.split(',') : ['arc', 'ring', 'eyebrow'];
  return { arc: on.includes('arc'), ring: on.includes('ring'), eyebrow: on.includes('eyebrow') };
}

function TrailRule() {
  return <svg className="landing__trail-rule" viewBox="0 0 96 10" width="96" height="10" aria-hidden="true">
    <path className="landing__trail-past" d="M2 5h26" />
    <path className="landing__trail-future" d="M28 5h66" />
    <circle className="landing__trail-node" cx="4" cy="5" r="1.6" />
    <circle className="landing__trail-node" cx="18" cy="5" r="1.6" />
    <circle className="landing__trail-rest" cx="34" cy="5" r="3" />
    <circle className="landing__trail-open" cx="58" cy="5" r="1.6" />
    <circle className="landing__trail-open" cx="82" cy="5" r="1.6" />
  </svg>;
}

function CompassDial({ trail = trailFlags() }) {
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
    s.bearingTarget = nx * NEEDLE_LEAN_MAX;
    if (!s.tracking) { s.tracking = true; event.currentTarget.dataset.tracking = 'true'; }
    s.kick?.();
  }

  function center(event) {
    const s = state.current;
    s.bearingTarget = 0;
    s.tiltXTarget = 0;
    s.tiltYTarget = 0;
    s.tracking = false;
    delete event.currentTarget.dataset.tracking;
    s.kick?.();
  }

  const id = sheen.replace(/:/g, '');
  return <div className="landing__hero-art" aria-hidden="true" ref={art}
    style={{ '--dial-plane': `${DIAL_PLANE}deg` }}
    onPointerMove={move} onPointerLeave={center} onPointerCancel={center}>
    <svg className="landing__dial" viewBox="0 0 400 400" fill="none">
      <defs>
        <radialGradient id={`${id}-bezel`} cx="50%" cy="38%" r="62%">
          <stop offset="0%" style={{ stopColor: 'var(--dial-face-hi)' }} />
          <stop offset="100%" style={{ stopColor: 'var(--dial-face-lo)' }} />
        </radialGradient>
        <linearGradient id={sheen} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="35%" stopColor="currentColor" stopOpacity="0" />
          <stop offset="58%" stopColor="currentColor" />
          <stop offset="76%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Bezel: a degree ring with ticks every 5° and numerals every 30°. */}
      {trail.arc && <g className="landing__trail-arc">
        {/* A course pencilled on the chart under the instrument. */}
        <path className="landing__trail-past" d="M-70 360C0 340 50 314 110 286" />
        <path className="landing__trail-future" d="M110 286C210 240 330 150 560 60" />
        <circle className="landing__trail-node" cx="-30" cy="345" r="3" />
        <circle className="landing__trail-node" cx="40" cy="316" r="3" />
        <circle className="landing__trail-rest" cx="110" cy="286" r="6" />
        <circle className="landing__trail-open" cx="330" cy="152" r="3" />
        <circle className="landing__trail-open" cx="460" cy="98" r="3" />
      </g>}
      <circle className="landing__dial-bezel" cx="200" cy="200" r="192" fill={`url(#${id}-bezel)`} />
      <g className="landing__dial-ticks">
        {Array.from({ length: 72 }, (_, i) => {
          const inner = i % 6 === 0 ? 168 : i % 2 === 0 ? 174 : 179;
          return <line key={i} x1="200" y1={200 - 186} x2="200" y2={200 - inner}
            strokeWidth={i % 6 === 0 ? 1.4 : 0.8} transform={`rotate(${i * 5} 200 200)`} />;
        })}
      </g>
      <g className="landing__dial-numerals">
        {Array.from({ length: 12 }, (_, i) => <text key={i} x="200" y={200 - 154} textAnchor="middle"
          transform={`rotate(${i * 30} 200 200)`}>{String(i * 30).padStart(3, '0')}</text>)}
      </g>
      <g className="landing__dial-guides">
        <circle cx="200" cy="200" r="146" />
        {!trail.ring && <circle cx="200" cy="200" r="98" />}
      </g>
      {trail.ring && <g className="landing__trail-ring">
        <path className="landing__trail-past" d="M200 102A98 98 0 0 0 130.7 130.7" />
        <path className="landing__trail-future" d="M130.7 130.7A98 98 0 1 0 200 102" />
        {[0, 315].map(angle => <circle key={angle} className="landing__trail-node" cx="200" cy="102" r="2.4"
          transform={`rotate(${angle} 200 200)`} />)}
        <circle className="landing__trail-rest" cx="200" cy="102" r="4.5" transform="rotate(270 200 200)" />
        {[45, 90, 135, 180, 225].map(angle => <circle key={angle} className="landing__trail-open" cx="200" cy="102" r="2.4"
          transform={`rotate(${angle} 200 200)`} />)}
      </g>}
      <circle className="landing__dial-face" cx="200" cy="200" r="140" />

      {/* Compass rose: four long and four short faceted points. */}
      <g className="landing__dial-rose">
        {[0, 90, 180, 270].map(angle => <g key={angle} transform={`rotate(${angle} 200 200)`}>
          <path className="landing__dial-rose-lit" d="M200 104 207 193 200 200z" />
          <path className="landing__dial-rose-shade" d="M200 104 193 193 200 200z" />
        </g>)}
        {[45, 135, 225, 315].map(angle => <g key={angle} transform={`rotate(${angle} 200 200)`}>
          <path className="landing__dial-rose-lit" d="M200 146 204 195 200 200z" />
          <path className="landing__dial-rose-shade" d="M200 146 196 195 200 200z" />
        </g>)}
      </g>
      <g className="landing__dial-cardinals">
        <text x="200" y="88" textAnchor="middle">N</text>
        <text x="316" y="204" textAnchor="middle">E</text>
        <text x="200" y="320" textAnchor="middle">S</text>
        <text x="84" y="204" textAnchor="middle">W</text>
      </g>
      <circle className="landing__dial-sheen" cx="200" cy="200" r="192" stroke={`url(#${sheen})`} strokeWidth="1.75" />

      {/* The needle: a north arrow on one long shaft, with a B wrapped round it. */}
      <g className="landing__dial-bearing">
        <g className="landing__dial-needle">
          <path className="landing__dial-needle-tip" d="M200 52 208 88 200 84 192 88z" />
          <path className="landing__dial-needle-shaft" d="M199.4 84h1.2l.8 250-1.4 8-1.4-8z" />
          <path className="landing__dial-b" d="M200 116h20c32 0 32 80 0 80h-20M200 196h25c37 0 37 92 0 92h-25"
            strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
          <circle className="landing__dial-cap" cx="200" cy="200" r="6" />
        </g>
      </g>
    </svg>
  </div>;
}

export default function Welcome({ resume, onResume, onStart, onSample, onExplore, onCreateAccount, onSignOut, notice }) {
  const [trail] = useState(trailFlags);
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
            <p className={`editorial-kicker${trail.eyebrow ? ' editorial-kicker--trail' : ''}`}>
              A record and a planning aid{trail.eyebrow && <TrailRule />}
            </p>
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
        <CompassDial trail={trail} />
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
