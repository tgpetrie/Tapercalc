export const SLOTS = ['Morning', 'Midday', 'Evening', 'Bedtime'];
export const SYRINGE_SIZES = [1, 3, 5, 10];
export const SYRINGE_GRADUATIONS = [0.01, 0.02, 0.05, 0.1];
export const FORMULATION_REVIEW = 'Requires Prescriber/Pharmacist Formulation Review';

export const tidy = value => Number(value.toFixed(9));
export const isHybrid = form => form?.type === 'hybrid';
export const isLiquid = form => form?.type === 'liquid' || form?.type === 'compounded' || isHybrid(form);

function tabletIncrement(form) {
  return Number.isFinite(form.strength) && form.strength > 0 && [1, 0.5].includes(form.scoring)
    ? form.strength * form.scoring : null;
}

export function incrementMg(form) {
  if (form?.type === 'tablet') return tabletIncrement(form);
  if (isHybrid(form) && !tabletIncrement(form)) return null;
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
  const dryUnit = isHybrid(form) ? tabletIncrement(form) : null;
  const round = (amount, floor = 0) => {
    // Round to the nearest measurable amount, but never below a nonzero floor:
    // a route that ends at 0.3 mg must not quietly measure out 0.25 mg.
    const dry = dryUnit ? tidy(Math.floor(amount / dryUnit + 1e-10) * dryUnit) : 0;
    let units = Math.round((amount - dry) / increment + 1e-10);
    if (floor > 0 && dry + units * increment < floor - 1e-9) units = Math.ceil((floor - dry) / increment - 1e-10);
    const extra = tidy(units * increment);
    if (dryUnit && (extra >= dryUnit || (dry + extra >= floor - 1e-9 &&
        dry + dryUnit - amount < Math.abs(dry + extra - amount)))) {
      // The next permitted tablet split is closer than a liquid pull beyond it.
      const tabletMg = tidy(dry + dryUnit);
      return { mg: tabletMg, tabletMg, ml: 0 };
    }
    return { mg: tidy(dry + extra), tabletMg: dry, ml: liquid ? tidy(units * form.graduation) : null };
  };
  const target = strategy?.targetDose > 0 ? strategy.targetDose : 0;
  const amounts = slots ? Object.values(slots) : [dose];
  const measured = amounts.map(amount => round(amount, slots ? 0 : target));
  const rounded = tidy(measured.reduce((total, amount) => total + amount.mg, 0));
  const previousSlots = slotAmounts(strategy, baseline, previousDose);
  const previousRounded = previousSlots
    ? tidy(Object.values(previousSlots).reduce((total, amount) => total + round(amount).mg, 0))
    : round(previousDose, target).mg;
  const cut = previousDose - dose;
  const ml = liquid ? tidy(measured.reduce((total, amount) => total + amount.ml, 0)) : null;
  const overCapacity = liquid && measured.some(amount => amount.ml > form.syringeSize + 1e-9);
  const unmeasurable = measured.some((amount, index) => amounts[index] > 0 && amount.mg === 0);
  const measuredCut = previousRounded - rounded;
  const exceedsRate = previousRounded > 0 && measuredCut / previousRounded > cut / previousDose + 1e-9;
  const offTarget = cut > 0 && (cut < increment - 1e-9 || measuredCut > cut + 1e-9 || exceedsRate);
  const belowTarget = rounded < target - 1e-9;
  const missesTarget = target > 0 && Math.abs(dose - target) < 1e-9 && Math.abs(rounded - target) > 1e-9;
  const tabletMg = dryUnit ? tidy(measured.reduce((total, amount) => total + amount.tabletMg, 0)) : null;
  return { rounded, ml, slots, tabletMg, review: overCapacity || unmeasurable || offTarget || belowTarget || missesTarget, overCapacity,
    slotsMl: liquid && slots ? Object.fromEntries(SLOTS.map((slot, index) => [slot, measured[index].ml])) : null,
    slotsTabletMg: dryUnit && slots ? Object.fromEntries(SLOTS.map((slot, index) => [slot, measured[index].tabletMg])) : null };
}
