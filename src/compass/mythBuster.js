export const MYTH_BUSTER_ID = 'myth-buster';
export const MYTH_BUSTER_TITLE = 'Myth Buster: Common Beliefs & What Evidence Says';
export const MYTH_BUSTER_KEYWORDS = 'myth urban legend vaccine covid flu diazepam cipro fluoroquinolone every other day addiction clozapine';

export const VERDICT_LABELS = {
  all: 'All',
  myth: 'Myth',
  partly: 'Partly True',
  true: 'Actually True',
};

const nice = ['NICE NG215 withdrawal recommendations', 'https://www.nice.org.uk/guidance/ng215/chapter/Recommendations'];
const asam = ['ASAM joint benzodiazepine tapering guideline', 'https://www.asam.org/quality-care/clinical-guidelines/benzodiazepine-tapering'];

export const FACT_CHECKS = [
  {
    id: 'vaccination',
    title: 'Vaccination While Tapering or Taking Psychiatric Medications (COVID-19, Flu, Routine Vaccines)',
    claim: '“I should skip vaccines while taking diazepam, other benzodiazepines, SSRIs or SNRIs, or while tapering.”',
    verdict: 'myth',
    bottomLine: 'Taking these medicines or tapering them is generally compatible with vaccination. If scheduling is flexible, having the shot on a different day from a planned dose cut can help you tell short-lived vaccine effects from a withdrawal wave.',
    why: 'A sore arm, fatigue, or aches after a shot can feel like part of a withdrawal wave. Most mild reactions after a COVID-19 shot settle in 1–3 days, and flu shot reactions usually settle within a few days.',
    guidance: [
      'CDC screening depends on the vaccine and your health history. A severe allergic reaction such as anaphylaxis to a previous dose or component can rule out that product, and moderate or severe acute illness is a precaution that can mean waiting until you recover. Diazepam, other benzodiazepines, SSRIs, SNRIs, and tapering are absent from CDC’s general screening criteria. Some vaccines have additional precautions.',
      'CDC advises against taking an antihistamine before a COVID-19 shot to prevent anaphylaxis. If a high fever develops on clozapine, check with your prescriber promptly. Inflammation can slow CYP1A2, an enzyme that clears clozapine, and raise clozapine levels. Fever also needs assessment for infection and low white blood cell counts.',
    ],
    question: '“Does my vaccine or allergy history affect screening, and can we schedule the shot away from my next dose cut?”',
    sources: [
      ['CDC general vaccine screening', 'https://www.cdc.gov/vaccines/hcp/imz-best-practices/contraindications-precautions.html'],
      ['CDC COVID-19 vaccine screening', 'https://www.cdc.gov/covid/hcp/vaccine-considerations/contraindications-precautions.html'],
      ['CDC COVID-19 vaccine reactions', 'https://www.cdc.gov/covid/hcp/vaccine-considerations/safety-considerations.html'],
      ['CDC flu vaccine safety', 'https://www.cdc.gov/flu/vaccine-safety/'],
      ['CDC guidance on antihistamines and anaphylaxis', 'https://archive.cdc.gov/www_cdc_gov/vaccines/covid-19/clinical-considerations/managing-anaphylaxis.html'],
      ['Clozapine prescribing information', 'https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=7c748f8a-73ce-4bd3-aa30-9c66657f06ec'],
      ['Observational study of clozapine levels and COVID-19 vaccination', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9111344/'],
    ],
    related: 'benzodiazepine-vaccination',
  },
  {
    id: 'fluoroquinolones',
    title: 'Fluoroquinolone antibiotics can affect the same receptor system as benzodiazepines',
    verdict: 'true',
    bottomLine: 'Antibiotics such as ciprofloxacin and levofloxacin can affect the brain’s calming signals, and some side effects overlap with withdrawal. Tell your prescriber you take a benzodiazepine or are tapering, and ask whether another antibiotic would treat your infection safely.',
    why: 'New anxiety, restlessness, or poor sleep after starting an antibiotic can feel familiar during a taper.',
    guidance: ['Studies suggest that some fluoroquinolones can interfere with signalling at GABA-A receptors, which benzodiazepines act on. The effect varies by drug and much of the receptor evidence comes from lab studies. A prescriber can weigh the antibiotic’s benefits and nervous system risks for your infection.'],
    question: '“Is a different antibiotic appropriate for this infection, and whom should I call if new symptoms start?”',
    sources: [
      ['Study of fluoroquinolones and the benzodiazepine–GABA-A receptor complex', 'https://pubmed.ncbi.nlm.nih.gov/2167717/'],
      ['Laboratory study of GABA-A effects across fluoroquinolones', 'https://www.jstage.jst.go.jp/article/dmpk/24/2/24_2_167/_article'],
      ['FDA fluoroquinolone safety communication', 'https://www.fda.gov/drugs/drug-safety-and-availability/fda-updates-warnings-oral-and-injectable-fluoroquinolone-antibiotics-due-disabling-side-effects'],
    ],
    related: 'interactions',
  },
  {
    id: 'dependence',
    title: 'Physical dependence means addiction',
    verdict: 'myth',
    bottomLine: 'Your body can adapt to a benzodiazepine even when you take it exactly as prescribed, so reducing it can cause withdrawal. Addiction involves a pattern such as difficulty controlling use despite harm, and withdrawal alone does not establish it.',
    why: 'In everyday conversation, “dependence” and “addiction” are often used to mean the same thing.',
    guidance: ['ASAM treats physical dependence as an expected outcome of regular benzodiazepine use and evaluates possible use disorder separately. A gradual taper can be appropriate for physical dependence alone.'],
    question: '“What signs tell us I’m physically dependent, and what support would make the taper safer?”',
    sources: [asam],
  },
  {
    id: 'skipping',
    title: 'Skipping doses or taking them every other day is a gentler taper',
    verdict: 'myth',
    bottomLine: 'Skipped doses can cause sharper drops in the amount of medicine in your body, especially with shorter-acting benzodiazepines. Ask your prescriber about smaller scheduled doses that keep the timing steady.',
    why: 'Counting fewer tablets per week can look like a small reduction on paper, even when the gaps between doses get much longer.',
    guidance: ['ASAM advises tailoring dose timing to how long the specific medicine lasts and considering how you responded to missed doses. NICE recommends gradual steps that can be reviewed and adjusted.'],
    question: '“Can we keep my dose times steady and use a smaller strength or a suitable liquid for the next reduction?”',
    sources: [asam, nice],
  },
  {
    id: 'linear',
    title: 'Equal cuts stay easy as the dose approaches 0 mg',
    verdict: 'myth',
    bottomLine: 'The same milligram cut takes away a larger share as the dose gets lower. For benzodiazepines, NICE suggests gradually making each cut smaller as the dose falls.',
    why: 'A fixed-size cut feels easy to plan, and tolerating it at a higher dose can make it seem like it will feel the same later.',
    guidance: ['NICE NG215 recommends reductions sized to the current dose for benzodiazepines, opioids, Z-drugs, and antidepressants, with flexibility for individual response and clinical risks.'],
    question: '“How can we measure smaller reductions near the end of my taper?”',
    sources: [nice],
  },
  {
    id: 'holding',
    title: 'Holding or stepping back means the taper failed',
    verdict: 'myth',
    bottomLine: 'A hold can give difficult symptoms time to settle, and a prescriber may also consider a smaller cut or a return to a previous dose. Review the symptoms and agree on any dose change together.',
    why: 'A taper written out by date can feel like a schedule you have to keep even when symptoms change.',
    guidance: ['NICE NG215 advises reviewing distressing symptoms after a reduction. If symptoms are new, the prescriber can consider postponing the next cut, trying a smaller cut, or returning to the prior dose.'],
    question: '“Which symptoms should prompt a hold or a review, and when should we check in again?”',
    sources: [nice],
  },
  {
    id: 'flares',
    title: 'Anxiety or insomnia after a cut means the original condition has returned permanently',
    verdict: 'partly',
    bottomLine: 'The original condition can recur, and withdrawal can cause the same symptoms even days after a cut. One flare cannot tell you what caused it or whether it will last.',
    why: 'A familiar symptom can feel exactly like the problem you first took the medicine for, especially when it starts after a delay.',
    guidance: ['NICE recognizes that withdrawal symptoms can start later and can change over time. The timing of a dose change, unfamiliar symptoms, or symptoms that feel different or stronger than before can help your prescriber assess what is happening.'],
    question: '“Could we review my dose and symptom timeline together and talk about what else might explain this flare?”',
    sources: [nice, asam],
  },
  {
    id: 'supplements',
    title: '“Natural” calming supplements like kava are automatically safe during a taper',
    verdict: 'myth',
    bottomLine: 'Kava can add to the sedating effects of benzodiazepines and has been linked to rare, serious liver injury. Ask your pharmacist or prescriber to check any over-the-counter product before you try it.',
    why: 'A product sold without a prescription can feel lower risk, especially when its label calls it natural.',
    guidance: ['The National Center for Complementary and Integrative Health advises against combining kava with sedatives such as benzodiazepines or alcohol. Bring the product name and ingredient list so your care team can check it against everything you take.'],
    question: '“Could anything in this product interact with my medicines, and what else can we try for sleep or anxiety?”',
    sources: [['NCCIH kava safety and interactions', 'https://www.nccih.nih.gov/health/kava/']],
    related: 'interactions',
  },
];

export function factChecksForVerdict(verdict) {
  return verdict === 'all' ? FACT_CHECKS : FACT_CHECKS.filter(card => card.verdict === verdict);
}
