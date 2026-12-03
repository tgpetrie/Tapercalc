/** Published references and optional calculator examples by medication class. */
import { PRESETS, SOURCES as BZD_SOURCES } from './presets.js';

export const SAMHSA = {
  label: 'SAMHSA National Helpline',
  url: 'https://www.samhsa.gov/find-help/national-helpline',
  phone: '1-800-662-4357',
  tel: 'tel:18006624357',
};

const S = {
  nice: { label: 'NICE guidance on stopping antidepressants (NG222)', url: 'https://www.nice.org.uk/guidance/ng222/chapter/Recommendations#stopping-antidepressant-medication' },
  bpac: { label: 'bpacnz guide to deprescribing gabapentinoids (2024)', url: 'https://bpac.org.nz/2024/deprescribing-gabapentin.aspx' },
  zDrug: { label: 'NICE guidance on withdrawing from Z-drugs (NG215)', url: 'https://www.nice.org.uk/guidance/ng215/chapter/recommendations#recommendation-1-5-11' },
};

export const TAPER_SCOPE = 'Compass supports taper planning for benzodiazepines, antidepressants, Z-drugs, and gabapentinoids.';
export const SCOPE_RECORD_ONLY = 'This medication profile is available as a record. ' + TAPER_SCOPE;

const pct = (percent, intervalDays) => ({ shape: 'percent', percent, intervalDays, distribution: 'step' });

export const CLASSES = {
  benzodiazepine: {
    label: 'Benzodiazepine',
    names: ['alprazolam', 'xanax', 'diazepam', 'valium', 'lorazepam', 'ativan', 'clonazepam', 'klonopin', 'temazepam', 'restoril', 'oxazepam', 'chlordiazepoxide', 'librium', 'clobazam'],
    intro: 'The ASAM-led guideline covers reductions, holds, and when a switch to a longer-acting benzodiazepine may be considered. The Ashton Manual gives historical schedules for specific medications. Research on very small, frequent reductions is still limited.',
    sources: [BZD_SOURCES.asam, BZD_SOURCES.ashton, BZD_SOURCES.research],
    presets: PRESETS,
  },
  antidepressant: {
    label: 'Antidepressant',
    names: ['sertraline', 'zoloft', 'fluoxetine', 'prozac', 'escitalopram', 'lexapro', 'citalopram', 'celexa', 'paroxetine', 'paxil', 'venlafaxine', 'effexor', 'duloxetine', 'cymbalta', 'desvenlafaxine', 'pristiq', 'mirtazapine', 'remeron', 'amitriptyline', 'nortriptyline', 'bupropion', 'wellbutrin', 'trazodone', 'fluvoxamine'],
    intro: 'NICE describes reducing in steps based on the previous dose, considering smaller reductions at low doses, and adjusting the pace with the person based on withdrawal symptoms.',
    sources: [S.nice],
    presets: [
      { id: 'ad-10', name: '10% of the current dose every 4 weeks', why: 'Compass picked these numbers to illustrate the proportional steps described by NICE. Ask a prescriber what pace fits your medication and situation.', source: S.nice, strategy: pct(10, 28) },
    ],
  },
  zDrug: {
    label: 'Z-drug',
    names: ['zolpidem', 'ambien', 'intermezzo', 'edluar', 'zolpimist', 'zopiclone', 'imovane', 'zimovane', 'eszopiclone', 'lunesta', 'zaleplon', 'sonata'],
    intro: 'Review any proposed Z-drug reduction with your prescriber. The NICE guide covers gradual withdrawal and adjusting the plan as symptoms change.',
    sources: [S.zDrug],
  },
  gabapentinoid: {
    label: 'Gabapentinoid',
    names: ['gabapentin', 'neurontin', 'gralise', 'pregabalin', 'lyrica'],
    intro: 'The bpacnz guide discusses reducing by a percentage of the current daily dose and gives different limits on step size for gabapentin and pregabalin. The calculator lets you enter the numbers you want to explore.',
    sources: [S.bpac],
  },
};

// Keep old labels recognizable for existing records and free-text medication entry.
const excludedNames = [
  'opioid', 'opioids', 'oxycodone', 'oxycontin', 'percocet', 'hydrocodone', 'vicodin', 'norco', 'morphine',
  'codeine', 'tramadol', 'ultram', 'hydromorphone', 'dilaudid', 'oxymorphone', 'tapentadol', 'fentanyl',
  'methadone', 'buprenorphine', 'suboxone', 'subutex', 'heroin', 'opium', 'kratom', 'butrans',
  'stimulant', 'stimulants', 'adderall', 'amphetamine', 'dextroamphetamine', 'dexedrine', 'methylphenidate',
  'ritalin', 'concerta', 'focalin', 'vyvanse', 'lisdexamfetamine', 'evekeo', 'mydayis', 'dexmethylphenidate',
  'modafinil', 'armodafinil', 'methamphetamine', 'cocaine', 'alcohol', 'beer', 'wine', 'liquor', 'vodka',
  'whiskey', 'whisky', 'drinking', 'ethanol', 'spirits', 'hard seltzer',
];

const normalizedName = name => ' ' + name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
const matches = (words, names) => names.some(known => words.includes(' ' + known + ' '));
export const isExcludedMedication = (name = '') => matches(normalizedName(name), excludedNames);

/** Best guess from the name as typed; null if nothing matches. */
export function classify(name = '') {
  const words = normalizedName(name);
  for (const [id, c] of Object.entries(CLASSES)) {
    if (matches(words, c.names)) return id;
  }
  return null;
}

export function taperClassFor(name, declaredClass) {
  if (isExcludedMedication(name) || ['opioid', 'stimulant', 'alcohol'].includes(declaredClass)) return null;
  return classify(name) || (Object.hasOwn(CLASSES, declaredClass) ? declaredClass : null);
}

export function isRecordOnlyProfile({ medication, drugClass }) {
  return !taperClassFor(medication, drugClass);
}

export function isExcludedTaperProfile({ medication, drugClass }) {
  return isExcludedMedication(medication) || Boolean(drugClass && !taperClassFor(medication, drugClass));
}
