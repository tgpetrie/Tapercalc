/** Published references and optional calculator examples by medication class. */
import { PRESETS, SOURCES as BZD_SOURCES } from './presets.js';

export const SAMHSA = {
  label: 'SAMHSA National Helpline',
  url: 'https://www.samhsa.gov/find-help/national-helpline',
  phone: '1-800-662-4357',
  tel: 'tel:18006624357',
};

const S = {
  cdc: { label: 'CDC guideline for opioid prescribing for pain (2022)', url: 'https://www.cdc.gov/mmwr/volumes/71/rr/rr7103a1.htm' },
  nice: { label: 'NICE guidance on stopping antidepressants (NG222)', url: 'https://www.nice.org.uk/guidance/ng222/chapter/Recommendations#stopping-antidepressant-medication' },
  bpac: { label: 'bpacnz guide to deprescribing gabapentinoids (2024)', url: 'https://bpac.org.nz/2024/deprescribing-gabapentin.aspx' },
  stim: { label: 'Review of stimulant discontinuation in young people with ADHD (2021)', url: 'https://www.frontiersin.org/journals/psychiatry/articles/10.3389/fpsyt.2021.642798/full' },
  alcohol: { label: 'MedlinePlus: alcohol withdrawal', url: 'https://medlineplus.gov/ency/article/000764.htm' },
};

const pct = (percent, intervalDays) => ({ shape: 'percent', percent, intervalDays, distribution: 'step' });

export const CLASSES = {
  benzodiazepine: {
    label: 'Benzodiazepine',
    names: ['alprazolam', 'xanax', 'diazepam', 'valium', 'lorazepam', 'ativan', 'clonazepam', 'klonopin', 'temazepam', 'restoril', 'oxazepam', 'chlordiazepoxide', 'librium', 'clobazam'],
    level: 'guideline',
    intro: 'The ASAM-led guideline covers reductions, holds, and when a switch to a longer-acting benzodiazepine may be considered. The Ashton Manual gives historical schedules for specific medications. Research on very small, frequent reductions is still limited.',
    sources: [BZD_SOURCES.asam, BZD_SOURCES.ashton, BZD_SOURCES.research],
    presets: PRESETS,
  },
  opioid: {
    label: 'Opioid pain medicine',
    names: ['oxycodone', 'oxycontin', 'percocet', 'hydrocodone', 'vicodin', 'norco', 'morphine', 'codeine', 'tramadol', 'ultram', 'hydromorphone', 'dilaudid', 'oxymorphone', 'tapentadol', 'fentanyl patch'],
    level: 'guideline',
    intro: 'The CDC describes gradual, individualized reductions for people prescribed opioids for pain. It discusses a slower pace after long-term use, including pauses and smaller changes at low doses.',
    caution: 'If you take methadone or buprenorphine for opioid use disorder, talk with your treatment team before changing your dose.',
    sources: [S.cdc],
    presets: [
      { id: 'cdc-10', name: '10% of the current dose every 30 days', why: 'Illustrates the CDC’s benchmark of about 10% per month or slower for people taking prescribed opioids for pain for at least a year.', source: S.cdc, strategy: pct(10, 30) },
    ],
  },
  antidepressant: {
    label: 'Antidepressant',
    names: ['sertraline', 'zoloft', 'fluoxetine', 'prozac', 'escitalopram', 'lexapro', 'citalopram', 'celexa', 'paroxetine', 'paxil', 'venlafaxine', 'effexor', 'duloxetine', 'cymbalta', 'desvenlafaxine', 'pristiq', 'mirtazapine', 'remeron', 'amitriptyline', 'nortriptyline', 'bupropion', 'wellbutrin', 'trazodone', 'fluvoxamine'],
    level: 'guideline',
    intro: 'NICE describes reducing in steps based on the previous dose, considering smaller reductions at low doses, and adjusting the pace with the person based on withdrawal symptoms.',
    sources: [S.nice],
    presets: [
      { id: 'ad-10', name: '10% of the current dose every 4 weeks', why: 'Compass picked these numbers to illustrate the proportional steps described by NICE. Ask a prescriber what pace fits your medication and situation.', source: S.nice, strategy: pct(10, 28) },
    ],
  },
  gabapentinoid: {
    label: 'Gabapentin or pregabalin',
    names: ['gabapentin', 'neurontin', 'gralise', 'pregabalin', 'lyrica'],
    level: 'guideline',
    intro: 'The bpacnz guide discusses reducing by a percentage of the current daily dose and gives different limits on step size for gabapentin and pregabalin. The calculator lets you enter the numbers you want to explore.',
    sources: [S.bpac],
  },
  stimulant: {
    label: 'Stimulant (ADHD medicine)',
    names: ['adderall', 'amphetamine', 'dextroamphetamine', 'dexedrine', 'methylphenidate', 'ritalin', 'concerta', 'focalin', 'vyvanse', 'lisdexamfetamine', 'evekeo', 'mydayis'],
    level: 'limited',
    intro: 'This review covers children and adolescents with ADHD. For guidance on changing a stimulant in your own situation, ask a prescriber.',
    sources: [S.stim],
  },
  alcohol: {
    label: 'Alcohol',
    names: ['alcohol', 'beer', 'wine', 'liquor', 'vodka', 'whiskey', 'whisky', 'drinking'],
    level: 'supervised',
    source: S.alcohol,
  },
  other: {
    label: 'Something else',
    names: [],
    level: 'none',
    intro: 'Compass has no medication-specific reference for this entry. You can still keep a record or explore a projection with your own numbers.',
  },
};

/** Best guess from the name as typed; null if nothing matches. */
export function classify(name = '') {
  const words = ' ' + name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
  for (const [id, c] of Object.entries(CLASSES)) {
    if (c.names.some(known => words.includes(' ' + known + ' '))) return id;
  }
  return null;
}
