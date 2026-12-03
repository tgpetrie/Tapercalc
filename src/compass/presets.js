/** Benzodiazepine references and examples for the hypothetical calculator. */

export const SOURCES = {
  asam: {
    label: 'ASAM-led joint guideline (2025)',
    url: 'https://link.springer.com/article/10.1007/s11606-025-09499-2',
  },
  ashton: {
    label: 'Ashton Manual example schedules (historical)',
    url: 'https://www.benzoinfo.com/ashtonmanual/chapter2b/',
  },
  research: {
    label: 'Research gaps in benzodiazepine tapering (2026)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/42160770/',
  },
};

export const PRESETS = [
  {
    id: 'asam-cautious',
    name: '5% of the current dose every 4 weeks',
    why: 'Illustrates a reduction at the lower end of the guideline’s usual starting range. The guideline calls for adjusting the pace to the person.',
    source: SOURCES.asam,
    strategy: { shape: 'percent', percent: 5, intervalDays: 28, distribution: 'step' },
  },
  {
    id: 'asam-standard',
    name: '10% of the current dose every 4 weeks',
    why: 'Illustrates another pace within the guideline’s usual starting range. Some people need smaller reductions, more time, or holds.',
    source: SOURCES.asam,
    strategy: { shape: 'percent', percent: 10, intervalDays: 28, distribution: 'step' },
  },
  {
    id: 'micro',
    name: 'Microtaper illustration: 5% over 4 weeks',
    why: 'Compass breaks each reduction into roughly weekly steps to illustrate the math. Evidence on microtapering schedules is limited.',
    source: SOURCES.research,
    strategy: { shape: 'percent', percent: 5, intervalDays: 28, distribution: 'micro' },
  },
];
