import { useEffect, useState, useSyncExternalStore } from 'react';

/**
 * Phone keyboards stay open until something takes focus away from the field.
 * These helpers give the person three quiet ways to put it away, and tell the
 * page when a keyboard is likely open so the floating page dot can step aside.
 *
 * - The return key reads "Done" on number and text fields, and pressing it
 *   closes the keyboard (forms still submit as before).
 * - A tap on plain paper, away from any field, closes it. A drag to scroll
 *   does not, so the person can still scroll to read a label.
 */

const TYPING_FIELD = 'input:not([type="checkbox"], [type="radio"], [type="range"], [type="button"], [type="submit"], [type="reset"], [type="file"], [type="color"]), textarea, [contenteditable=""], [contenteditable="true"]';
const FIELD_OR_LABEL = `${TYPING_FIELD}, select, label, [role="slider"]`;

export function isTypingField(element) {
  return Boolean(element?.matches?.(TYPING_FIELD)) && !element.disabled && !element.readOnly;
}

let typingNow = false;
const listeners = new Set();
function setTyping(value) {
  if (value === typingNow) return;
  typingNow = value;
  if (typeof document !== 'undefined') {
    if (value) document.documentElement.dataset.typing = '';
    else delete document.documentElement.dataset.typing;
  }
  listeners.forEach(listener => listener());
}

/** Install once, near the root of the app. */
export function useKeyboardHelpers() {
  useEffect(() => {
    const taps = new Map();
    const onFocusIn = event => {
      const field = event.target;
      if (!isTypingField(field)) return;
      if (field.tagName === 'INPUT' && !field.hasAttribute('enterkeyhint')) field.setAttribute('enterkeyhint', 'done');
      setTyping(true);
    };
    // focusout fires before the next field's focusin, so check where focus landed.
    const onFocusOut = () => requestAnimationFrame(() => setTyping(isTypingField(document.activeElement)));
    const onKeyDown = event => {
      const field = event.target;
      if (event.key !== 'Enter' || event.isComposing || field.tagName !== 'INPUT' || !isTypingField(field)) return;
      // A field that handles Enter itself (add a custom trigger, then type the next) keeps its keyboard.
      if (event.defaultPrevented) return;
      // Let the form submit first, then put the keyboard away.
      // The submit may also unmount the field (Setup hands over to the app), and a removed
      // element fires no focusout in Chromium, so settle the typing state either way.
      setTimeout(() => {
        if (document.activeElement === field) field.blur();
        setTyping(isTypingField(document.activeElement));
      }, 0);
    };
    const onPointerDown = event => {
      if (event.pointerType !== 'mouse') taps.set(event.pointerId, { x: event.clientX, y: event.clientY });
    };
    const onPointerCancel = event => { taps.delete(event.pointerId); };
    const onPointerUp = event => {
      const start = taps.get(event.pointerId);
      taps.delete(event.pointerId);
      if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) return;
      const active = document.activeElement;
      // Also recovers if a focused field was removed without a focusout.
      if (!isTypingField(active)) { setTyping(false); return; }
      if (event.target.closest?.(FIELD_OR_LABEL)) return;
      active.blur();
    };
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('pointercancel', onPointerCancel, { passive: true });
    return () => {
      document.removeEventListener('pointercancel', onPointerCancel);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointerup', onPointerUp);
      setTyping(false);
    };
  }, []);
}

/** True while a text or number field has focus, so a phone keyboard is likely open. */
export function useTyping() {
  return useSyncExternalStore(
    listener => { listeners.add(listener); return () => listeners.delete(listener); },
    () => typingNow,
    () => false,
  );
}

export function useMediaQuery(query) {
  const read = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.(query).matches);
  const [matches, setMatches] = useState(read);
  useEffect(() => {
    const list = window.matchMedia?.(query);
    if (!list) return undefined;
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, [query]);
  return matches;
}
