import React, { useEffect, useRef, useState } from 'react';
import { useMediaQuery, useTyping } from './mobileKeyboard.js';

/**
 * The page dock (DESIGN_SYSTEM.md §4.5).
 *
 * Desktop and tablet: the flush bottom bar, unchanged.
 * Phone (≤640px): one small dot resting at the right edge. It breathes a few
 * times after each screen change so it is easy to find again, then rests.
 * A tap opens a short hairline list of the pages beside it; choosing one
 * closes the list and the next screen settles in with a short zoom. While a
 * keyboard is open the dot steps aside.
 */

export const DOCK_COMPACT_QUERY = '(max-width: 640px)';
const ZOOM_MS = 360;

function zoomIntoNextScreen() {
  const root = document.documentElement;
  root.dataset.navZoom = 'in';
  clearTimeout(zoomIntoNextScreen.timer);
  zoomIntoNextScreen.timer = setTimeout(() => { delete root.dataset.navZoom; }, ZOOM_MS + 80);
}

export default function Dock({ tabs, current, onNavigate, onSettings, settingsCurrent, screenKey, hereLabel }) {
  const compact = useMediaQuery(DOCK_COMPACT_QUERY);
  const typing = useTyping();
  const [open, setOpen] = useState(false);
  const navRef = useRef(null);
  const toggleRef = useRef(null);
  const listId = 'dock-pages';

  // Close when the screen changes, the layout widens, or a keyboard opens.
  useEffect(() => { setOpen(false); }, [screenKey, compact]);
  useEffect(() => { if (typing) setOpen(false); }, [typing]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = event => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    const onOutside = event => { if (!navRef.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onOutside);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onOutside); };
  }, [open]);

  const go = action => {
    if (compact) {
      // The list closes under a keyboard user's focus; hand focus back to the dot.
      const fromList = navRef.current?.querySelector('.dock__list')?.contains(document.activeElement);
      setOpen(false);
      zoomIntoNextScreen();
      if (fromList) toggleRef.current?.focus({ preventScroll: true });
    }
    action();
  };

  const items = tabs.map(([id, label]) => <button key={id} type="button" className="dock__item"
    aria-current={current(id)} onClick={() => go(() => onNavigate(id))}>{label}</button>);
  if (onSettings) items.push(<button key="settings" className="dock__item dock__settings" type="button" aria-label="Settings"
    title="Settings" aria-current={settingsCurrent} onClick={() => go(onSettings)}>
    {compact ? 'Settings' : <span aria-hidden="true">◦</span>}</button>);

  if (!compact) return <nav className="dock" aria-label="Compass">{items}</nav>;

  const here = hereLabel ?? tabs.find(([id]) => current(id))?.[1] ?? (settingsCurrent ? 'Settings' : null);
  return <nav ref={navRef} className="dock dock--dot" aria-label="Compass"
    data-open={open || undefined} data-away={typing || undefined}>
    <button ref={toggleRef} type="button" className="dock__dot" aria-expanded={open} aria-controls={listId}
      aria-label={here ? `Pages, now on ${here}` : 'Pages'} tabIndex={typing ? -1 : undefined}
      onClick={() => setOpen(value => !value)}>
      <span key={screenKey} className="dock__dot-mark" aria-hidden="true" />
    </button>
    {/* After the dot in reading order, so Tab moves from the open dot into the choices. */}
    <ul id={listId} className="dock__list" hidden={!open}>
      {items.map(item => <li key={item.key}>{item}</li>)}
    </ul>
  </nav>;
}
