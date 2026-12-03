export const ASAM_EQUIVALENTS_URL = 'https://downloads.asam.org/sitefinity-production-blobs/docs/default-source/guidelines/benzodiazepine-tapering-2025/benzodiazepine-dose-equivalents.pdf?sfvrsn=bf0924f8_1';

/** Approximate mg equivalents to 10 mg oral diazepam, ASAM Appendix H. */
export const ASAM_EQUIVALENTS = [
  ['alprazolam', 'Alprazolam', 'Anxiety', 'Anxiolytic', 1, 0.5, 0.5, true, 'Very potent per mg. Its short duration can cause between-dose dips.'],
  ['clonazepam', 'Clonazepam', 'Anxiety / Seizures', 'Antiepileptic', 1, 0.5, 0.5, true, 'Very potent per mg and longer-acting. Small tablet cuts can be hard to measure.'],
  ['lorazepam', 'Lorazepam', 'Anxiety', 'Anxiolytic', 2, 1, 1, true, 'Often taken multiple times daily. A commercial oral liquid concentrate exists.'],
  ['temazepam', 'Temazepam', 'Sleep', 'Sedative-Hypnotic', 15, 20, 20, true, 'Typically taken at bedtime. Ask a pharmacist about the capsule formulation.'],
  ['diazepam', 'Diazepam', 'Anxiety / Baseline', 'Anxiolytic', 10, 10, 10, true, 'Longer-acting reference medication. Available as 2 mg tablets and oral liquid.'],
  ['chlordiazepoxide', 'Chlordiazepoxide', 'Anxiety', 'Anxiolytic', 25, 25, 25, false, 'Longer-acting. Both sources give the same estimate.'],
  ['clorazepate', 'Clorazepate', 'Anxiety', 'Anxiolytic', 15, 15, 15, false, 'Longer-acting. Both sources give the same estimate.'],
  ['estazolam', 'Estazolam', 'Sleep', 'Sedative-Hypnotic', 1, 1, 2, false, 'Ashton gives a range.'],
  ['flurazepam', 'Flurazepam', 'Sleep', 'Sedative-Hypnotic', 15, 15, 30, false, 'Longer-acting and can accumulate over days.'],
  ['oxazepam', 'Oxazepam', 'Anxiety', 'Anxiolytic', 30, 20, 20, false, 'Shorter-acting. Estimates differ between sources.'],
  ['quazepam', 'Quazepam', 'Sleep', 'Sedative-Hypnotic', 10, 20, 20, false, 'The two estimates differ by a factor of two.'],
  ['triazolam', 'Triazolam', 'Sleep', 'Sedative-Hypnotic', 0.25, 0.5, 0.5, false, 'Very potent per mg and very short-acting.'],
].map(([id, name, plainRole, atcClass, vaDodMg, ashtonMinMg, ashtonMaxMg, commonDefault, plainContext]) =>
  ({ id, name, plainRole, atcClass, vaDodMg, ashtonMinMg, ashtonMaxMg, commonDefault, plainContext }));

export function convertEquivalent(source, target, dose) {
  if (!(dose > 0) || !Number.isFinite(dose)) return null;
  if (source.id === target.id) return { va: dose, ashtonMin: dose, ashtonMax: dose };
  return {
    va: dose * (target.vaDodMg / source.vaDodMg),
    ashtonMin: dose * (target.ashtonMinMg / source.ashtonMaxMg),
    ashtonMax: dose * (target.ashtonMaxMg / source.ashtonMinMg),
  };
}

export function dailyTier(diazepamMg) {
  if (diazepamMg <= 10) return 'Lower';
  if (diazepamMg <= 15) return 'Moderate';
  return 'Higher';
}
