export const SLOTS = ['Morning', 'Midday', 'Evening', 'Bedtime'];
export const SYRINGE_SIZES = [1, 3, 5, 10];
export const SYRINGE_GRADUATIONS = [0.01, 0.02, 0.05, 0.1];
export const FORMULATION_REVIEW = 'Requires Prescriber/Pharmacist Formulation Review';

export const tidy = value => Number(value.toFixed(9));
export const isLiquid = form => form?.type === 'liquid' || form?.type === 'compounded';

export function incrementMg(form) {
  if (form?.type === 'tablet' && Number.isFinite(form.strength) && form.strength > 0 && [1, 0.5].includes(form.scoring)) {
    return form.strength * form.scoring;
  }
  if (isLiquid(form) && Number.isFinite(form.concentration) && form.concentration > 0 && SYRINGE_SIZES.includes(form.syringeSize) &&
    SYRINGE_GRADUATIONS.includes(form.graduation)) return form.concentration * form.graduation;
  return null;
}

export function formulationIssue(strategy, baseline) {
  const { formulation, slots, targetSlot, targetDose = 0 } = strategy;
  if (formulation?.type && !incrementMg(formulation)) return 'Complete the formulation measurements.';
  if (strategy.shape === 'percent' && targetDose === 0 && strategy.minStepFloor > 0 &&
    incrementMg(formulation) > strategy.minStepFloor + 1e-9) {
    return 'The minimum measurable step must be at least the selected formulation’s measurement increment.';
  }
  if (strategy.distribution === 'micro' && strategy.sliceEveryDays < 7 &&
    (!isLiquid(formulation) || !formulation.verified || !incrementMg(formulation))) {
    return 'Confirm pharmacist- or prescriber-verified liquid or compounded measurements before projecting microtapering.';
  }
  if (!slots) return '';
  const amounts = SLOTS.map(slot => slots[slot] ?? 0);
  if (amounts.some(amount => !Number.isFinite(amount) || amount < 0) || Math.abs(amounts.reduce((a, b) => a + b, 0) - baseline) > 1e-8) {
    return 'Enter dose slots that add up to the starting daily dose.';
  }
  if (!SLOTS.includes(targetSlot) || baseline - targetDose > (slots[targetSlot] ?? 0) + 1e-8) {
    return 'Select a dose slot that can cover the planned reduction without changing the other slots.';
  }
  return '';
}

export function slotAmounts(strategy, baseline, dose) {
  if (!strategy?.slots || !strategy.targetSlot) return null;
  return Object.fromEntries(SLOTS.map(slot => [slot, slot === strategy.targetSlot
    ? tidy(Math.max(0, (strategy.slots[slot] || 0) - (baseline - dose)))
    : strategy.slots[slot] || 0]));
}

export function measureDose(dose, previousDose, strategy, baseline) {
  const form = strategy?.formulation;
  const increment = incrementMg(form);
  const slots = slotAmounts(strategy, baseline, dose);
  if (!increment) return { slots, rounded: null, ml: null, review: false };
  const liquid = isLiquid(form);
  const round = amount => {
    if (!liquid) return tidy(Math.round(amount / increment + 1e-10) * increment);
    const exactMl = amount / form.concentration;
    const ml = tidy(Math.round(exactMl / form.graduation + 1e-10) * form.graduation);
    return tidy(ml * form.concentration);
  };
  const amounts = slots ? Object.values(slots) : [dose];
  const measured = amounts.map(round);
  const rounded = tidy(measured.reduce((a, b) => a + b, 0));
  const previousSlots = slotAmounts(strategy, baseline, previousDose);
  const previousRounded = previousSlots
    ? tidy(Object.values(previousSlots).reduce((total, amount) => total + round(amount), 0))
    : round(previousDose);
  const cut = previousDose - dose;
  const ml = liquid ? tidy(rounded / form.concentration) : null;
  const overCapacity = liquid && measured.some(amount => amount / form.concentration > form.syringeSize + 1e-9);
  const unmeasurable = measured.some((amount, index) => amounts[index] > 0 && amount === 0);
  const measuredCut = previousRounded - rounded;
  const exceedsRate = previousRounded > 0 && measuredCut / previousRounded > cut / previousDose + 1e-9;
  const offTarget = cut > 0 && (cut < increment - 1e-9 || measuredCut > cut + 1e-9 || exceedsRate);
  return { rounded, ml, slots, review: overCapacity || unmeasurable || offTarget, overCapacity,
    slotsMl: liquid && slots ? Object.fromEntries(SLOTS.map((slot, index) => [slot, tidy(measured[index] / form.concentration)])) : null };
}
