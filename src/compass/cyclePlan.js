/**
 * cyclePlan.js — a taper drawn as cycles: a few cuts, then a planned hold,
 * then the same again, until the goal. It reads the same route engine as
 * every other view (route.js) and only regroups what it draws, so the dates
 * here always match the projection, the calendar and Path.
 *
 * Nothing here is a recommendation. It is arithmetic on the numbers the
 * person chose, shown in plain words.
 */
import { addDays, daysBetween } from './model.js';
import { HORIZON_DAYS, projectRoute } from './route.js';

/** How far the long view looks. A plan this long is a rough sketch, and says so. */
export const LONG_VIEW_DAYS = 365 * 25;

const restEveryOf = strategy => {
  const every = Number(strategy.restEvery);
  return Number.isInteger(every) && every > 0 ? every : 0;
};
const restDaysOf = strategy => {
  const days = Number(strategy.restLengthDays);
  return Number.isInteger(days) && days > 0 ? days : 28;
};

/**
 * Group the projected cuts into cycles (when holds are planned) or yearly
 * milestones (when they are not). Returns null until there is enough to draw.
 */
export function cyclePlan(start, strategy, startISO, { horizonDays, firstCutISO } = {}) {
  if (!(start > 0) || !startISO || !Number.isFinite(Date.parse(startISO)) || !strategy) return null;
  const target = Math.max(Number(strategy.targetDose) || 0, 0);
  if (!(start > target)) return null;
  // A draft to 0 mg without a measurable step cannot be finished, so it keeps the usual four-year window.
  const pendingZero = strategy.shape === 'percent' && target === 0 && !(strategy.minStepFloor > 0);
  // A tracked route keeps its next cut date: the projection is anchored so the first cut lands there.
  const interval = Number(strategy.intervalDays);
  const anchorISO = firstCutISO && Number.isInteger(interval) && interval > 0 ? addDays(firstCutISO, -interval) : startISO;
  const run = projectRoute(start, { ...strategy, distribution: 'step' }, anchorISO, null, {
    decimals: 3, allowUnresolvedEndpoint: true, logCuts: true,
    horizonDays: horizonDays ?? (pendingZero ? HORIZON_DAYS : LONG_VIEW_DAYS),
  });
  if (run.issue) return { issue: run.issue };
  // Every nominal cut, including ones too small to show at 0.001 mg, so cycles and holds match the engine.
  const cuts = run.cutLog ?? [];
  const every = restEveryOf(strategy);
  const holdDays = restDaysOf(strategy);
  const cycles = [];
  if (every) {
    for (let index = 0; index < cuts.length; index += every) {
      const group = cuts.slice(index, index + every);
      const last = group[group.length - 1];
      const finished = index + every >= cuts.length;
      cycles.push({
        number: cycles.length + 1,
        cuts: group.length,
        from: index ? cuts[index - 1].dose : start,
        to: last.dose,
        firstISO: group[0].date,
        lastISO: last.date,
        // The hold after a cycle only appears when another cycle follows it.
        holdUntilISO: finished || group.length < every ? null : addDays(last.date, holdDays),
      });
    }
  }
  const milestones = [];
  if (cuts.length) {
    const lastISO = cuts[cuts.length - 1].date;
    // Milestone doses follow the chosen distribution, so smaller steps partway through a cut count.
    const doses = strategy.distribution === 'micro'
      ? projectRoute(start, strategy, anchorISO, null, { decimals: 3, allowUnresolvedEndpoint: true,
        horizonDays: horizonDays ?? (pendingZero ? HORIZON_DAYS : LONG_VIEW_DAYS) }).steps
      : cuts;
    for (let year = 1; addDays(startISO, 365 * year) < lastISO; year++) {
      const on = addDays(startISO, 365 * year);
      const reached = doses.findLast(step => step.date <= on);
      milestones.push({ year, date: on, dose: reached ? reached.dose : start });
    }
  }
  return {
    start,
    target,
    startISO,
    cuts: run.reductions,
    every,
    holdDays,
    cycles,
    milestones,
    arrivalISO: run.arrivalISO,
    endISO: run.arrivalISO ?? cuts[cuts.length - 1]?.date ?? null,
    endDose: cuts.length ? cuts[cuts.length - 1].dose : start,
    horizonExceeded: run.horizonExceeded,
    endpointPending: Boolean(run.endpointPending),
    limitedByPrecision: run.limitedByPrecision,
    finalReview: cuts.some(cut => cut.finalReview),
  };
}

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** A stretch of time in words: "9 weeks", "5 months", "2 years 3 months". */
export function spanWords(fromISO, toISO) {
  const days = Math.max(0, daysBetween(fromISO, toISO));
  if (days < 63) return plural(Math.max(1, Math.round(days / 7)), 'week');
  const months = Math.round(days / 30.4375);
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (!years) return plural(rest, 'month');
  return rest ? `${plural(years, 'year')} ${plural(rest, 'month')}` : plural(years, 'year');
}

/** How a what-if lands against the plan it started from, in words. */
export function compareWords(baseISO, nextISO) {
  if (!baseISO || !nextISO) return '';
  const difference = daysBetween(baseISO, nextISO);
  if (Math.abs(difference) < 14) return 'about the same time';
  const [earlier, later] = difference < 0 ? [nextISO, baseISO] : [baseISO, nextISO];
  return `${spanWords(earlier, later)} ${difference < 0 ? 'sooner' : 'later'}`;
}

/** The rhythm as one plain sentence. */
export function rhythmSentence(strategy, { linearStartPercent } = {}) {
  const weeks = strategy.intervalDays / 7;
  const gap = Number.isInteger(weeks) ? (weeks === 1 ? 'every week' : `every ${weeks} weeks`) : `every ${strategy.intervalDays} days`;
  const cut = strategy.shape === 'linear'
    ? `Take off the same amount${linearStartPercent ? ` (${linearStartPercent}% of the starting dose)` : ''} ${gap}`
    : strategy.shape === 'gentle' ? `Take a cut on a gentle curve ${gap}`
    : `Take ${trimNumber(strategy.percent)}% of the current dose off ${gap}`;
  const every = restEveryOf(strategy);
  if (!every) return `${cut}, with no planned holds.`;
  const holdWeeks = restDaysOf(strategy) / 7;
  const hold = Number.isInteger(holdWeeks) ? plural(holdWeeks, 'week') : plural(restDaysOf(strategy), 'day');
  return `${cut}. After ${plural(every, 'cut')}, hold for ${hold}, then start the next cycle.`;
}

function trimNumber(value) {
  return Number.isFinite(value) ? String(Math.round(value * 100) / 100) : '';
}
