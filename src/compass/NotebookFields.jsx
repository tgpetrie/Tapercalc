import React from 'react';
import { addDays, todayISO } from './model.js';

/**
 * Field-notebook form primitives (design-system/DESIGN_SYSTEM.md §5,
 * "Form primitives"). No browser date pickers: a date is written out in words
 * with quiet text actions to move it.
 */

export function longDate(iso, { weekday = true, year = false } = {}) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    ...(weekday ? { weekday: 'long' } : {}), month: 'long', day: 'numeric', ...(year ? { year: 'numeric' } : {}),
  });
}

/** A date in words with day and (optionally) week steps. */
export function DayStepper({ value, onChange, label, min, max, weeks = false, disabled = false, today = todayISO() }) {
  const move = days => {
    let next = addDays(value, days);
    if (min && next < min) next = min;
    if (max && next > max) next = max;
    onChange(next);
  };
  const relative = value === today ? 'Today, ' : value === addDays(today, -1) ? 'Yesterday, ' : value === addDays(today, 1) ? 'Tomorrow, ' : '';
  return <div className="day-stepper" role="group" aria-label={label}>
    <span className="day-stepper__label">{label}</span>
    <output className="day-stepper__date num" aria-live="polite">{relative}{longDate(value, { weekday: !relative, year: value.slice(0, 4) !== today.slice(0, 4) })}</output>
    <span className="day-stepper__moves">
      {weeks && <button type="button" className="margin-link" disabled={disabled || (min && value <= min)}
        aria-label="One week earlier" onClick={() => move(-7)}>← week</button>}
      <button type="button" className="margin-link" disabled={disabled || (min && value <= min)}
        aria-label="One day earlier" onClick={() => move(-1)}>← day</button>
      <button type="button" className="margin-link" disabled={disabled || (max && value >= max)}
        aria-label="One day later" onClick={() => move(1)}>day →</button>
      {weeks && <button type="button" className="margin-link" disabled={disabled || (max && value >= max)}
        aria-label="One week later" onClick={() => move(7)}>week →</button>}
      {value !== today && (!min || today >= min) && (!max || today <= max) && <button type="button" className="margin-link"
        disabled={disabled} onClick={() => onChange(today)}>back to today</button>}
    </span>
  </div>;
}
