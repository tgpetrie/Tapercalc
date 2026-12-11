/**
 * route.js — the taper domain. What Compass understands about tapering.
 *
 * This app is not a dose countdown. A route through a taper is a shape
 * drawn over time, and that shape can include reductions, holds, rest
 * points, pauses, corrections, and redraws. The words below are the
 * app's working vocabulary; every screen should speak this language.
 *
 * ── The glossary ──────────────────────────────────────────────────────────
 *
 * CURRENT DOSE   — what the person is actually taking now. The only dose
 *                  the future is ever drawn from.
 * STARTING DOSE  — where this route began. Context for how far someone has
 *                  come; never a stick to measure them against.
 * TARGET DOSE    — where this route is headed. Often zero, but a partial
 *                  target (28 mg down to 24 mg) is a complete route too.
 *
 * CUT            — one planned decrease. Cuts can be a fixed amount
 *                  (linear), a share of the current dose (percentage),
 *                  or drawn on a gentle curve (see shapes below).
 * HOLD           — the dose stays level for a stretch. A hold is not a
 *                  failure. A hold is part of the route, and the line
 *                  shows it as an intentional flat section.
 * REST POINT     — a hold that was planned in advance: reduce for a few
 *                  cuts, then stop and let things settle. Rest points are
 *                  designed places to stabilize, not setbacks.
 * PAUSE          — an unplanned hold. Something came up; reductions stop
 *                  until the person chooses to resume. The route waits
 *                  without judgment.
 * UPDOSE         — a step back up after a hard stretch. Recorded as part
 *                  of the route's history in plain words, never as a
 *                  relapse or a failure.
 *
 * STORM DAY      — a hard day, recorded in the journal. Storms are
 *                  context, not commands: they never change the route by
 *                  themselves.
 * DAILY MARK     — "this day was recorded." It does not mean perfect
 *                  adherence, and a missed mark is silence, not censure.
 *
 * RECALCULATE FROM TODAY — when the route changes, the past is preserved
 *                  exactly as it was walked; only the road ahead is
 *                  redrawn, always starting from the current dose.
 *
 * ── Route shapes ──────────────────────────────────────────────────────────
 *
 * LINEAR         — the same absolute amount comes off each time.
 *                  28 → 27.5 → 27 → 26.5. Predictable; the steps feel
 *                  relatively bigger as the dose gets lower.
 * PERCENT        — each cut is a share of the *current* dose, so cuts
 *                  shrink as the dose shrinks. 2% of 28 mg is 0.56 mg;
 *                  2% of 27.44 mg is a little less.
 * GENTLE         — a deliberately soft curve chosen by pace rather than
 *                  arithmetic: the lower the dose gets, the smaller the
 *                  steps become, down to a minimum step size. This is a
 *                  route shape option, not a medical claim.
 *
 * DISTRIBUTION   — how a cut lands on the calendar:
 *                  'step'  — the whole cut at once, then level until the
 *                            next one (a step taper).
 *                  'micro' — the same overall pace spread into small
 *                            weekly slices (a microtaper). Nothing about
 *                            the destination changes; the stairs become
 *                            a ramp.
 *
 * Everything this module produces is a DRAFT ROUTE — a shape to look at
 * and to review with a prescriber or care team. It is never advice.
 */

export const HORIZON_DAYS = 1460;

export const ROUTE_SHAPES = {
  linear: {
    title: 'Linear',
    term: 'Fixed amount',
    description: 'The same amount comes off each time, so each cut is a larger share of the remaining dose as you approach zero.',
  },
  percent: {
    title: 'Percent of current dose',
    term: 'Proportional',
    description: 'Use the same percentage of the latest dose, so the amount gets smaller as the dose falls.',
  },
  gentle: {
    title: 'Gentle curve',
    term: 'Hyperbolic-style',
    description: 'Use a percentage of the latest dose with a minimum cut until the final step.',
  },
};

function shiftISO(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(y, m - 1, d + n);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

/** The gentle curve's paces, in plain words. A pace is a starting share
 *  of the current dose; the curve does the shrinking from there. */
export const GENTLE_PACES = {
  verySlow: { label: 'very slow', percent: 3 },
  slow: { label: 'slow', percent: 5 },
  moderate: { label: 'moderate', percent: 8 },
};

/** A complete strategy, with every dial at a sane default. */
export const STRATEGY_DEFAULTS = {
  shape: 'percent',        // 'linear' | 'percent' | 'gentle'
  percent: 9,              // percent shape: share of current dose per cut
  amount: 0.5,             // linear shape: mg per cut
  pace: 'slow',            // gentle shape: which curve
  minCut: 0.1,             // gentle shape: the smallest step it will draw (mg)
  minStepFloor: 0,         // proportional zero-target routes require a declared measurement floor
  intervalDays: 21,        // the rhythm: days between cuts
  distribution: 'step',    // 'step' | 'micro'
  sliceEveryDays: 7,
  restEvery: 0,            // planned rest point after every N cuts (0 = none)
  restLengthDays: 28,      // how long each planned rest runs
  initialHoldDays: 0,      // hold-first: stay level this long before the first cut
  targetDose: 0,           // where this route ends (0 = all the way down)
};

/** Older strategies ({id, percent, intervalDays}) become full ones.
 *  History is data; we read it, we never rewrite it. */
export function normalizeStrategy(s = {}) {
  const shape = s.shape || (s.id === 'linear' ? 'linear' : 'percent');
  return { ...STRATEGY_DEFAULTS, ...s, shape };
}

export const HORIZON_LABEL = 'Earliest Projected Horizon (Assuming Zero Pauses — Not a Clinical Target)';
export const PACE_CAUTION = 'ASAM’s 2025 guideline generally suggests starting at 5%–10% and staying at or below 25% every 2 weeks. Discuss faster paces with your prescriber.';
export const MICRO_DISCLOSURE = 'Clinical consensus & lived experience — no direct randomized trials. Requires pharmacist- or prescriber-verified liquid or compounded measurements.';
export const MEASURABLE_FLOOR_REQUIRED = 'Enter a lower nonzero target or a pharmacist-verified minimum measurable step.';
export const FINAL_STEP_REVIEW = 'Final step to zero requires prescriber review.';
export const startingPercentToMg = (dose, percent) => dose * percent / 100;

export function strategyFromCalculator(inputs) {
  const reduction = Number(inputs.reduction);
  return {
    shape: inputs.shape,
    amount: inputs.shape === 'linear' && inputs.linearUnit === 'percent'
      ? startingPercentToMg(Number(inputs.start), reduction) : reduction,
    percent: reduction,
    intervalDays: Number(inputs.interval),
    distribution: inputs.distribution,
    sliceEveryDays: inputs.sliceEveryDays ?? 7,
    restEvery: Number(inputs.restEvery || 0),
    restLengthDays: Number(inputs.restLength || 0),
    targetDose: Number(inputs.target),
    minStepFloor: Number(inputs.minStepFloor || 0),
    formulation: inputs.formulation,
    slots: inputs.slots,
    targetSlot: inputs.targetSlot,
  };
}

export function routeIssue(fromDose, strategy, target = strategy.targetDose || 0) {
  if (!Number.isFinite(fromDose) || fromDose < 0 || !Number.isFinite(target) || target < 0) {
    return 'Enter valid starting and target doses.';
  }
  if (fromDose <= 0 || target >= fromDose) return '';
  const cut = nextCut(fromDose, strategy, target);
  if (!Number.isFinite(cut) || !(cut > 0)) return 'Enter a reduction greater than zero.';
  const finalAtFloor = strategy.shape === 'percent' && target === 0 &&
    strategy.minStepFloor > 0 && cut <= strategy.minStepFloor;
  if (target === 0 && (cut >= fromDose || finalAtFloor)) {
    return 'A single step to zero can be unsafe. Discuss a gradual taper with your prescriber.';
  }
  if (strategy.shape === 'percent' && target === 0 && !(strategy.minStepFloor > 0)) {
    return MEASURABLE_FLOOR_REQUIRED;
  }
  return '';
}

/** How much the next cut takes, given where the dose stands now. */
function nextCut(dose, strat, floor) {
  let cut;
  if (strat.shape === 'linear') {
    cut = strat.amount;
  } else if (strat.shape === 'gentle') {
    const pace = GENTLE_PACES[strat.pace] || GENTLE_PACES.slow;
    // the curve: a share of the current dose, but never below the minimum
    // step — that's what keeps a gentle route from stretching forever
    cut = Math.max(dose * (pace.percent / 100), strat.minCut || 0.05);
  } else {
    cut = dose * ((strat.percent || 0) / 100);
  }
  return Math.min(cut, dose - floor);
}

/**
 * Draw the road ahead: from a dose, along a strategy, starting on a date.
 * The past is never an input here — that is the point. Recalculation from
 * today falls out of the design: call this again, from wherever you are.
 *
 * Returns { steps: [{date, dose}], arrivalISO, reductions, horizonExceeded }
 * where `reductions` counts cuts (a micro-sliced cut is still one cut).
 */
export function projectRoute(fromDose, strategy, startISO, floorOverride = null, { decimals = 2, allowUnresolvedEndpoint = false, horizonDays = HORIZON_DAYS, logCuts = false } = {}) {
  const strat = normalizeStrategy(strategy);
  const floor = floorOverride ?? Math.max(strat.targetDose || 0, 0);
  const intervalDays = strat.intervalDays;
  if (!Number.isInteger(intervalDays) || intervalDays < 1) {
    return { steps: [], arrivalISO: null, reductions: 0, horizonExceeded: false, limitedByPrecision: false };
  }
  const scale = 10 ** decimals;
  const roundDose = value => Math.round(value * scale) / scale;
  const sliceDays = [1, 3, 7].includes(strat.sliceEveryDays) ? strat.sliceEveryDays : 7;
  const sliceCount = strat.distribution === 'micro' ? Math.max(1, Math.round(intervalDays / sliceDays)) : 1;
  const restEvery = Number.isInteger(strat.restEvery) && strat.restEvery > 0 ? strat.restEvery : 0;
  const restLength = Number.isInteger(strat.restLengthDays) && strat.restLengthDays > 0 ? strat.restLengthDays : 28;
  const issue = routeIssue(fromDose, strat, floor);
  const endpointPending = allowUnresolvedEndpoint && issue === MEASURABLE_FLOOR_REQUIRED;
  if (issue && !endpointPending) return { steps: [], arrivalISO: null, reductions: 0, horizonExceeded: false,
    limitedByPrecision: false, issue };

  const steps = [];
  // Every nominal cut, even one too small to change the rounded dose, so callers can count cuts and holds exactly.
  const cutLog = [];
  let dose = fromDose;
  let nominalDose = fromDose;
  let day = Number.isInteger(strat.initialHoldDays) ? Math.max(0, strat.initialHoldDays) : 0;
  let cuts = 0;
  let arrivalISO = null;
  let limitedByPrecision = false;
  let horizonExceeded = false;

  while (dose > floor) {
    if (day + Math.round(intervalDays / sliceCount) > horizonDays) {
      horizonExceeded = true;
      break;
    }
    const cut = nextCut(nominalDose, strat, floor);
    const finalReview = !endpointPending && strat.shape === 'percent' && floor === 0 && cut <= strat.minStepFloor;
    const nextNominal = finalReview ? 0 : Math.max(floor, nominalDose - cut);
    if (!(cut > 0) || nextNominal >= nominalDose) {
      limitedByPrecision = true;
      break;
    }
    nominalDose = nextNominal;
    const rounded = roundDose(nominalDose);
    if (endpointPending && rounded <= floor) {
      limitedByPrecision = true;
      break;
    }
    const endDose = nominalDose === floor ? floor : rounded <= floor ? dose : rounded;

    const startDose = dose;
    const dropUnits = Math.round((startDose - endDose) * scale);
    const count = finalReview ? 1 : sliceCount;
    for (let slice = 1; slice <= count; slice++) {
      const stepDay = day + Math.round(intervalDays * slice / count);
      if (stepDay > horizonDays) {
        horizonExceeded = true;
        break;
      }
      // Allocate the whole reduction across the interval, carrying fractional
      // units forward so a small slice cannot lose part of the intended cut.
      const drop = Math.floor(dropUnits * slice / count);
      const nextDose = slice === count ? endDose : Math.max(endDose, roundDose(startDose - drop / scale));
      if (nextDose >= dose) continue;
      dose = nextDose;
      steps.push({ date: shiftISO(startISO, stepDay), dose, ...(finalReview ? { finalReview: true } : {}) });
    }

    if (horizonExceeded) break;
    day += intervalDays;
    cuts += 1;
    if (logCuts) cutLog.push({ cut: cuts, date: shiftISO(startISO, day), dose, ...(finalReview ? { finalReview: true } : {}) });
    if (dose === floor) {
      arrivalISO = steps[steps.length - 1].date;
      break;
    }
    if (restEvery && cuts % restEvery === 0) {
      day += restLength;
    }
  }

  if (!steps.length && dose > floor && !arrivalISO && !horizonExceeded) limitedByPrecision = true;
  return {
    steps,
    arrivalISO,
    reductions: cuts,
    ...(logCuts ? { cutLog } : {}),
    ...(endpointPending ? { endpointPending } : {}),
    horizonExceeded,
    limitedByPrecision,
  };
}

export function paceCaution(start, steps) {
  if (!(start > 0) || !steps.length) return false;
  if ((start - steps[0].dose) / start > 0.1 + 1e-9) return true;
  let first = 0;
  return steps.some((step, index) => {
    const date = Date.parse(step.date);
    while (first < index && date - Date.parse(steps[first].date) >= 14 * 86400000) first++;
    const base = first ? steps[first - 1].dose : start;
    return base > 0 && (base - step.dose) / base > 0.25 + 1e-9;
  });
}

/** The rest-point rhythm as one plain sentence, or nothing. */
export function restSentence(strategy) {
  const s = normalizeStrategy(strategy);
  const parts = [];
  if (s.initialHoldDays > 0) {
    parts.push(`Holds level for ${Math.round(s.initialHoldDays / 7)} weeks before the first step.`);
  }
  if (s.restEvery > 0) {
    parts.push(`A planned rest point every ${s.restEvery} cuts, ${Math.round(s.restLengthDays / 7)} weeks each.`);
  }
  return parts.join(' ');
}

/** One route shape, described the way Compass talks. */
export function shapeSentence(strategy) {
  const s = normalizeStrategy(strategy);
  return (ROUTE_SHAPES[s.shape] || ROUTE_SHAPES.percent).description;
}
