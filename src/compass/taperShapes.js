/**
 * Illustrative numbers for the How Tapering Works charts. They describe
 * shapes, not doses: every amount is a percent of a starting dose, and the
 * effect curve is a textbook hyperbola, not a model of any one medicine.
 */

// Half of the effect at a quarter of the starting dose, so the starting dose
// sits at 80% of the maximum effect. A simple Emax / Hill (n = 1) shape.
export const HALF_EFFECT_DOSE = 25;

export const effectAt = dose => (dose <= 0 ? 0 : (100 * dose) / (dose + HALF_EFFECT_DOSE));
export const doseForEffect = effect => (effect <= 0 ? 0 : (HALF_EFFECT_DOSE * effect) / (100 - effect));

// Ten steps from the starting dose to zero, taking off the same amount each time.
export function linearRoute(steps = 10) {
  return Array.from({ length: steps + 1 }, (_, i) => 100 - (100 * i) / steps);
}

// Ten steps from the starting dose to zero, each changing the effect by the
// same amount. The doses fall quickly at first and then by smaller and smaller amounts.
export function hyperbolicRoute(steps = 10) {
  const start = effectAt(100);
  return Array.from({ length: steps + 1 }, (_, i) => doseForEffect(start * (1 - i / steps)));
}

// Amounts are unrounded; the charts round them for display.

// Each step takes a share of the latest dose.
export function proportionalRoute(share = 10, steps = 20) {
  return Array.from({ length: steps + 1 }, (_, i) => 100 * (1 - share / 100) ** i);
}

// How much of the dose just before each step that step removes, as a percent.
export function shareRemoved(route) {
  return route.slice(1).map((dose, i) => {
    const before = route[i];
    return before > 0 ? (100 * (before - dose)) / before : 0;
  });
}

export const effectRoute = route => route.map(effectAt);
