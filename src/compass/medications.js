/**
 * Specific medicines for the calculator's quick-pick chips.
 *
 * Half-lives are approximate adult ranges (parent drug, with long-lived
 * active metabolites noted) drawn from the Ashton Manual's benzodiazepine
 * table and U.S. prescribing information. They describe pharmacology, not a
 * person's experience, and are used only to choose a gentle *example* pace.
 *
 * Starting examples are illustrations inside each class's published range,
 * never a recommendation: shorter-acting or higher-withdrawal-risk medicines
 * start at the gentle end so the first draft errs slow.
 */

const GENTLE = { percent: 5, days: 28 };
const STEADY = { percent: 10, days: 28 };

const med = (id, generic, brand, drugClass, halfLife, pace, paceNote, strengths = []) =>
  ({ id, generic, brand, drugClass, halfLife, pace, paceNote, strengths, label: brand ? `${generic} (${brand})` : generic });

const SHORT_BENZO = 'Shorter-acting, so levels can dip between doses. The example starts at the gentle end of ASAM’s 5%–10% range.';
const LONG_BENZO = 'Longer-acting, so levels change more smoothly. The example uses 10% every 4 weeks, still inside ASAM’s usual starting range.';
const SHORT_AD = 'Short half-life and a higher reported risk of discontinuation symptoms, so the example starts with smaller steps.';
const STANDARD_AD = 'The example uses 10% of the current dose every 4 weeks, the proportional pattern NICE describes.';

export const MEDICATIONS = [
  med('alprazolam', 'Alprazolam', 'Xanax', 'benzodiazepine', '6–12 h', GENTLE, SHORT_BENZO, [0.25, 0.5, 1, 2]),
  med('clonazepam', 'Clonazepam', 'Klonopin', 'benzodiazepine', '18–50 h', STEADY, LONG_BENZO, [0.5, 1, 2]),
  med('diazepam', 'Diazepam', 'Valium', 'benzodiazepine', '20–100 h (active metabolite 36–200 h)', STEADY, LONG_BENZO, [2, 5, 10]),
  med('lorazepam', 'Lorazepam', 'Ativan', 'benzodiazepine', '10–20 h', GENTLE, SHORT_BENZO, [0.5, 1, 2]),
  med('temazepam', 'Temazepam', 'Restoril', 'benzodiazepine', '8–22 h', GENTLE, SHORT_BENZO, [7.5, 15, 30]),
  med('oxazepam', 'Oxazepam', '', 'benzodiazepine', '4–15 h', GENTLE, SHORT_BENZO, [10, 15, 30]),
  med('chlordiazepoxide', 'Chlordiazepoxide', 'Librium', 'benzodiazepine', '5–30 h (active metabolite 36–200 h)', STEADY, LONG_BENZO, [5, 10, 25]),
  med('clorazepate', 'Clorazepate', 'Tranxene', 'benzodiazepine', '36–200 h (as desmethyldiazepam)', STEADY, LONG_BENZO, [3.75, 7.5, 15]),

  med('zolpidem', 'Zolpidem', 'Ambien', 'zDrug', '2–3 h', GENTLE, 'Very short-acting. The example starts with small steps spaced 4 weeks apart.', [5, 10]),
  med('eszopiclone', 'Eszopiclone', 'Lunesta', 'zDrug', 'about 6 h', GENTLE, 'Short-acting. The example starts with small steps spaced 4 weeks apart.', [1, 2, 3]),
  med('zaleplon', 'Zaleplon', 'Sonata', 'zDrug', 'about 1 h', GENTLE, 'Very short-acting. The example starts with small steps spaced 4 weeks apart.', [5, 10]),

  med('gabapentin', 'Gabapentin', 'Neurontin', 'gabapentinoid', '5–7 h', STEADY, 'Short-acting and usually split through the day. The example uses 10% every 4 weeks.', [100, 300, 400, 600]),
  med('pregabalin', 'Pregabalin', 'Lyrica', 'gabapentinoid', 'about 6 h', STEADY, 'Short-acting and usually split through the day. The example uses 10% every 4 weeks.', [25, 50, 75, 150]),

  med('sertraline', 'Sertraline', 'Zoloft', 'antidepressant', 'about 26 h', STEADY, STANDARD_AD, [25, 50, 100]),
  med('escitalopram', 'Escitalopram', 'Lexapro', 'antidepressant', '27–32 h', STEADY, STANDARD_AD, [5, 10, 20]),
  med('citalopram', 'Citalopram', 'Celexa', 'antidepressant', 'about 35 h', STEADY, STANDARD_AD, [10, 20, 40]),
  med('fluoxetine', 'Fluoxetine', 'Prozac', 'antidepressant', '1–4 days (active metabolite 7–15 days)', STEADY, 'Very long-acting, which smooths changes between doses. ' + STANDARD_AD, [10, 20, 40]),
  med('paroxetine', 'Paroxetine', 'Paxil', 'antidepressant', 'about 21 h', GENTLE, SHORT_AD, [10, 20, 30, 40]),
  med('venlafaxine', 'Venlafaxine', 'Effexor XR', 'antidepressant', 'about 5 h (active metabolite about 11 h)', GENTLE, SHORT_AD, [37.5, 75, 150]),
  med('duloxetine', 'Duloxetine', 'Cymbalta', 'antidepressant', 'about 12 h', GENTLE, SHORT_AD, [20, 30, 60]),
  med('mirtazapine', 'Mirtazapine', 'Remeron', 'antidepressant', '20–40 h', STEADY, STANDARD_AD, [7.5, 15, 30]),
];

export const MEDICATION_BY_ID = Object.fromEntries(MEDICATIONS.map(entry => [entry.id, entry]));

/** Find a catalog medicine from free text such as "Xanax", "alprazolam 1 mg", or "Clonazepam (Klonopin)". */
export function findMedication(name) {
  const text = String(name || '').toLowerCase();
  if (!text) return null;
  return MEDICATIONS.find(entry => text.includes(entry.generic.toLowerCase()) ||
    (entry.brand && text.includes(entry.brand.toLowerCase().split(' ')[0]))) || null;
}

export const medicationsForClass = drugClass => MEDICATIONS.filter(entry => entry.drugClass === drugClass);
