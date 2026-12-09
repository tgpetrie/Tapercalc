/**
 * Neuroplasticity & psychedelic science — a six-article Library group.
 *
 * These articles are mechanism-level education for people tapering
 * psychiatric medication. They cite peer-reviewed primary sources, say where
 * the evidence is early or mixed, and give no dosing or how-to-use guidance.
 * Anything about a person's own medicines belongs with their prescriber.
 *
 * Article fields:
 * - lede: the opening sentence or two, set in the serif at lede size
 * - plate: the inline ink plate drawn under the lede (see NeuroPlates.jsx)
 * - sections: [{ id, title, paragraphs, status? }]; `status` prints
 *   "early evidence" or "mixed evidence" above the section
 * - matrix: the hairline interaction table (the atlas only)
 * - care: a calm escalation note, rendered with the --care tokens
 * - sources: [{ title, journal, year, pmid }] or [{ title, publisher, url }]
 */

const pubmed = pmid => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;

export function sourceLink(source) {
  return source.url || pubmed(source.pmid);
}

export function sourceMeta(source) {
  return [source.journal || source.publisher, source.year].filter(Boolean).join(' · ');
}

const STUDIES = {
  ly: { title: 'Psychedelics promote structural and functional neural plasticity', journal: 'Cell Reports', year: 2018, pmid: '29898390' },
  moliner: { title: 'Psychedelics promote plasticity by directly binding to BDNF receptor TrkB', journal: 'Nature Neuroscience', year: 2023, pmid: '37280397' },
  shao: { title: 'Psilocybin induces rapid and persistent growth of dendritic spines in frontal cortex in vivo', journal: 'Neuron', year: 2021, pmid: '34228959' },
  nardou: { title: 'Psychedelics reopen the social reward learning critical period', journal: 'Nature', year: 2023, pmid: '37316665' },
  carhartHarris2012: { title: 'Neural correlates of the psychedelic state as determined by fMRI studies with psilocybin', journal: 'PNAS', year: 2012, pmid: '22308440' },
  siegel: { title: 'Psilocybin desynchronizes the human brain', journal: 'Nature', year: 2024, pmid: '39020167' },
  gattuso: { title: 'Default mode network modulation by psychedelics: a systematic review', journal: 'International Journal of Neuropsychopharmacology', year: 2023, pmid: '36272145' },
  bonson: { title: 'Chronic administration of serotonergic antidepressants attenuates the subjective effects of LSD in humans', journal: 'Neuropsychopharmacology', year: 1996, pmid: '8726753' },
  gukasyan: { title: 'Attenuation of psychedelic drug effects during and after SSRI or SNRI use', journal: 'Journal of Psychopharmacology', year: 2023, pmid: '37291890' },
  barbutSiva: { title: 'Prospective study of psychedelic use among people taking serotonin reuptake inhibitors', journal: 'Journal of Psychopharmacology', year: 2024, pmid: '38281075' },
  becker: { title: 'Acute effects of psilocybin after escitalopram or placebo pretreatment', journal: 'Clinical Pharmacology & Therapeutics', year: 2022, pmid: '34743319' },
  goodwinAdjunct: { title: 'Psilocybin for treatment-resistant depression in patients taking a concomitant SSRI', journal: 'Neuropsychopharmacology', year: 2023, pmid: '37443386' },
  goodwinTrial: { title: 'Single-dose psilocybin for a treatment-resistant episode of major depression', journal: 'New England Journal of Medicine', year: 2022, pmid: '36322843' },
  carhartHarris2021: { title: 'Trial of psilocybin versus escitalopram for depression', journal: 'New England Journal of Medicine', year: 2021, pmid: '33852780' },
  meyer: { title: 'The effect of paroxetine on 5-HT2A receptors in depression: a PET study', journal: 'American Journal of Psychiatry', year: 2001, pmid: '11136637' },
  blunting: { title: 'Emotional blunting with antidepressant treatment: a survey among depressed patients', journal: 'Journal of Affective Disorders', year: 2017, pmid: '28628765' },
  langley: { title: 'Chronic escitalopram in healthy volunteers has specific effects on reinforcement sensitivity', journal: 'Neuropsychopharmacology', year: 2023, pmid: '36683090' },
  halman: { title: 'Drug–drug interactions involving classic psychedelics: a systematic review', journal: 'Journal of Psychopharmacology', year: 2024, pmid: '37982394' },
  li: { title: 'mTOR-dependent synapse formation underlies the rapid antidepressant effects of NMDA antagonists', journal: 'Science', year: 2010, pmid: '20724638' },
  modaSava: { title: 'Sustained rescue of prefrontal circuit dysfunction by antidepressant-induced spine formation', journal: 'Science', year: 2019, pmid: '30975859' },
  miller: { title: 'GluN2B-containing NMDA receptors regulate depression-like behavior and are critical for ketamine action', journal: 'eLife', year: 2014, pmid: '25340958' },
  andrashko: { title: 'The antidepressant effect of ketamine is related to benzodiazepine dose', journal: 'Frontiers in Psychiatry', year: 2020, pmid: '33005153' },
  feeney: { title: 'Benzodiazepine use and the antidepressant response to ketamine', journal: 'Journal of Clinical Psychiatry', year: 2022, pmid: '36383742' },
  allison: { title: 'Neuroadaptive processes in GABAergic and glutamatergic systems in benzodiazepine dependence', journal: 'Pharmacology & Therapeutics', year: 2003, pmid: '12725868' },
  szigeti: { title: 'Self-blinding citizen science to explore psychedelic microdosing', journal: 'eLife', year: 2021, pmid: '33648632' },
  cavanna: { title: 'Microdosing with psilocybin mushrooms: a double-blind placebo-controlled study', journal: 'Translational Psychiatry', year: 2022, pmid: '35918311' },
  murphy: { title: 'Acute mood-elevating properties of microdosed LSD: a review of controlled studies', journal: 'Biological Psychiatry: Cognitive Neuroscience and Neuroimaging', year: 2024, pmid: '38280630' },
  bershad: { title: 'Acute subjective and behavioral effects of microdoses of LSD in healthy human volunteers', journal: 'Biological Psychiatry', year: 2019, pmid: '31331617' },
  holze: { title: 'Acute dose-dependent effects of LSD in healthy subjects', journal: 'Neuropsychopharmacology', year: 2021, pmid: '33059356' },
  raison: { title: 'Single-dose psilocybin treatment for major depressive disorder: a randomized clinical trial', journal: 'JAMA', year: 2023, pmid: '37651119' },
  malcolm: { title: 'Serotonin toxicity of serotonergic psychedelics', journal: 'Psychopharmacology', year: 2022, pmid: '34251464' },
  gillman: { title: 'Monoamine oxidase inhibitors, opioid analgesics and serotonin toxicity', journal: 'British Journal of Anaesthesia', year: 2005, pmid: '16051647' },
  werneke: { title: 'Serotonin syndrome: a clinical review of current controversies', journal: 'Journal of Integrative Neuroscience', year: 2020, pmid: '33378846' },
  britoDaCosta: { title: 'Toxicokinetics and toxicodynamics of ayahuasca alkaloids', journal: 'Pharmaceuticals', year: 2020, pmid: '33114119' },
  callaway: { title: 'Ayahuasca preparations and serotonin reuptake inhibitors: a potential combination for severe adverse interactions', journal: 'Journal of Psychoactive Drugs', year: 1998, pmid: '9924842' },
  liechti: { title: 'Acute psychological effects of MDMA are attenuated by the serotonin uptake inhibitor citalopram', journal: 'Neuropsychopharmacology', year: 2000, pmid: '10731626' },
  pilgrim: { title: 'Serotonin toxicity involving MDMA and moclobemide: four fatal cases', journal: 'Forensic Science International', year: 2011, pmid: '21570786' },
  duloxetine: { title: 'Duloxetine inhibits effects of MDMA in humans', journal: 'PLOS ONE', year: 2012, pmid: '22574166' },
  lithium: { title: 'Classic psychedelic coadministration with lithium, but not lamotrigine, is associated with seizures', journal: 'Pharmacopsychiatry', year: 2021, pmid: '34348413' },
  gabapentinoids: { title: 'FDA warns about serious breathing problems with gabapentin and pregabalin', publisher: 'U.S. Food and Drug Administration', year: 2019, url: 'https://www.fda.gov/drugs/drug-safety-and-availability/fda-warns-about-serious-breathing-problems-seizure-and-nerve-pain-medicines-gabapentin-neurontin' },
  esketamine: { title: 'Esketamine prescribing information', publisher: 'DailyMed', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=d81a6a79-a74a-44b7-822c-0dfa3036eaed' },
  fdaTrials: { title: 'Psychedelic drugs: considerations for clinical investigations', publisher: 'U.S. Food and Drug Administration', year: 2023, url: 'https://www.fda.gov/regulatory-information/search-fda-guidance-documents/psychedelic-drugs-considerations-clinical-investigations' },
  safetyGuidelines: { title: 'Human hallucinogen research: guidelines for safety', publisher: 'Journal of Psychopharmacology', year: 2008, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3056407/' },
  taperGuideline: { title: 'Joint clinical practice guideline on benzodiazepine tapering', publisher: 'ASAM and partner societies', year: 2025, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12463801/' },
  nice: { title: 'NICE NG215: medicines associated with dependence or withdrawal symptoms', publisher: 'NICE', year: 2022, url: 'https://www.nice.org.uk/guidance/ng215/chapter/recommendations' },
};

const ARTICLES = [
  {
    id: 'psychedelics-critical-period',
    title: 'Reopening the Critical Period: Psychedelics & Neuroplasticity',
    hint: 'BDNF and TrkB, mTOR, dendritic spines, and what a loosened default mode network means',
    category: 'Medication / Taper Education',
    evidence: 'research',
    plate: 'dendrite',
    tags: ['psychedelics', 'psilocybin', 'lsd', 'neuroplasticity', 'bdnf', 'trkb', 'mtor', 'dendritic spines',
      'default mode network', 'critical period', 'how to change your mind', 'pollan'],
    lede: 'Psychedelics appear to put the cortex into a brief state where connections form more readily. Most of what is known in detail comes from animals, and the window is a condition for change, not a change in itself.',
    intro: 'Psychedelics appear to put the cortex into a brief state where connections form more readily. Most of what is known in detail comes from animals, and the window is a condition for change, not a change in itself.',
    sections: [
      { id: 'growth-signal', title: 'The growth signal', paragraphs: [
        'In cortical cultures and in rodents, psilocin, LSD and DMT increase the number and density of dendritic spines, the small protrusions where one neuron receives contact from another. Ly and colleagues reported in Cell Reports that these changes depend on BDNF signalling through its TrkB receptor and on mTOR, the same pathway that ketamine recruits. Blocking either one removed the effect.',
        'Moliner and colleagues then reported in Nature Neuroscience that LSD and psilocin bind TrkB directly, at an affinity they measured as roughly a thousand times higher than that of several established antidepressants. In their mice the plasticity-related effects depended on TrkB rather than on the serotonin 2A receptor, while the head-twitch response that tracks the psychedelic effect itself depended on 5-HT2A. The two threads may come apart: the growth signal and the subjective experience are not obviously the same mechanism.',
      ] },
      { id: 'spines', title: 'What grows, and for how long', status: 'early', paragraphs: [
        'Shao and colleagues watched the frontal cortex of living mice before and after a single dose of psilocybin and saw spine growth within a day that was still measurable a month later. That is a structural change, imaged directly, and it is the clearest evidence of persistence. It is also a mouse cortex, under a microscope, in an animal that cannot be asked how it feels.',
        'There is no comparable imaging in people. Human work rests on function and on self-report, so the honest summary is that the structural story is strong in rodents and inferred in us.',
      ] },
      { id: 'critical-period', title: 'The critical period idea', status: 'early', paragraphs: [
        'Critical periods are stretches of development when experience shapes circuits unusually strongly, and which normally close. Nardou and colleagues, working in Gül Dölen’s laboratory, reported in Nature that several psychedelics reopened a critical period for social reward learning in adult mice, through oxytocin-dependent long-term depression in the nucleus accumbens, with changes in the extracellular matrix that usually holds circuits in place.',
        'The detail that drew attention: how long each drug held the window open tracked how long its acute effect lasts, which in people ranges from hours to much longer. If that carries across species, the open state outlasts the experience, and what happens inside it matters. The study is in mice and about social reward learning, not about human therapy, and it has not been replicated in people.',
      ] },
      { id: 'network', title: 'A loosened network', status: 'mixed', paragraphs: [
        'The default mode network is a set of regions more active during rest and self-referential thought. Carhart-Harris and colleagues reported in PNAS that psilocybin reduced activity and coupling in these regions. Siegel and colleagues later reported in Nature that psilocybin desynchronized brain activity, most strongly across the default mode network, and that reduced coupling between the hippocampus and that network persisted for weeks after the acute effects had gone.',
        'A systematic review by Gattuso and colleagues found the network changes reliable but their therapeutic role unclear: it is not established that loosening the default mode network is what makes anyone better. Treat the network story as a well-measured correlate, not a mechanism of benefit.',
      ] },
      { id: 'what-this-does-not-say', title: 'What this does not say', paragraphs: [
        'None of this research tests psychedelics as a way through benzodiazepine, antidepressant or gabapentinoid withdrawal, and none of it describes a treatment for withdrawal symptoms. Benzodiazepines act at GABA-A receptors, a different system, and a gradual taper agreed with a prescriber remains the thing with evidence behind it.',
        'A plasticity window also has no preferred direction. In animal work it makes circuits more responsive to what happens next, which is as true of a frightening experience as of a helpful one.',
      ] },
    ],
    related: ['psilocybin-and-antidepressants', 'ketamine-glutamate-gaba', 'psychedelic-timing-and-integration', 'nervous-system'],
    sources: [STUDIES.ly, STUDIES.moliner, STUDIES.shao, STUDIES.nardou, STUDIES.carhartHarris2012, STUDIES.siegel,
      STUDIES.gattuso, STUDIES.taperGuideline],
  },
  {
    id: 'psilocybin-and-antidepressants',
    title: 'Psilocybin & Antidepressants: Blunting, Washout & Post-Taper Recovery',
    hint: 'why long-term SSRIs change the picture, what the trials actually showed, and what recovers after zero',
    category: 'Medication / Taper Education',
    evidence: 'research',
    plate: 'receptor',
    tags: ['psilocybin', 'ssri', 'snri', 'antidepressant', 'escitalopram', 'blunting', 'washout', '5-ht2a',
      'receptor downregulation', 'compass pathways'],
    lede: 'People on long-term serotonergic antidepressants often report that psychedelics do less. The receptor explanation is plausible and the human measurements of it are mixed.',
    intro: 'People on long-term serotonergic antidepressants often report that psychedelics do less. The receptor explanation is plausible and the human measurements of it are mixed.',
    sections: [
      { id: 'attenuation', title: 'The attenuation signal', paragraphs: [
        'Bonson and colleagues reported in 1996 that people taking SSRIs or MAOIs for weeks described weaker responses to LSD than they had before. Two recent surveys point the same way. Gukasyan and colleagues found reduced psychedelic effects both during SSRI or SNRI use and, for some people, after stopping. Barbut Siva and colleagues followed people prospectively and found weaker subjective effects in those taking a serotonin reuptake inhibitor, while improvements in wellbeing and depression were similar in both groups.',
        'Surveys cannot separate drug pharmacology from expectation, dose or setting, and the people who answer them are not a random sample. The direction is consistent; the size is not established.',
      ] },
      { id: 'receptors', title: 'The receptor account, and where it is unsettled', status: 'mixed', paragraphs: [
        'Classic psychedelics act largely at the serotonin 2A receptor. The usual explanation for attenuation is that long-term SSRI treatment reduces the availability of those receptors. Human PET studies disagree: Meyer and colleagues found about a 10% decrease in 5-HT2A binding in younger adults taking paroxetine and no change in an older group, and other PET work has reported increases or no change. So receptor downregulation is a reasonable hypothesis rather than a measured fact in people.',
        'What recovers after a taper, and how quickly, has not been measured directly either. Reports of effects returning over weeks to months after stopping are self-reports, not receptor imaging.',
      ] },
      { id: 'trial-nuance', title: 'What the trials showed, including the escitalopram comparison', paragraphs: [
        'Goodwin and colleagues ran the trial most often cited for psilocybin in treatment-resistant depression, published in the New England Journal of Medicine, which compared a 25 mg dose against a very low comparator. Participants had tapered off antidepressants before dosing, so it says nothing about taking the two together.',
        'The escitalopram comparison is a different trial. Carhart-Harris and colleagues compared psilocybin against escitalopram in people with depression and found no significant difference on the primary outcome, with several secondary measures favouring psilocybin. That is a cautious result, often reported as a win in either direction depending on who is reporting it.',
        'Two studies looked at the combination directly. Becker and colleagues gave healthy volunteers escitalopram for two weeks before psilocybin and found positive mood effects largely unchanged while anxious and unpleasant effects and cardiovascular effects were reduced, with no change in psilocin pharmacokinetics. Goodwin and colleagues then ran a small open-label study in which psilocybin was given alongside an ongoing SSRI and reported improvement on the depression scale they used. Nineteen people, no control group: it argues that the combination was not obviously ruinous, and nothing more.',
      ] },
      { id: 'blunting', title: 'Emotional blunting, during treatment and after', status: 'mixed', paragraphs: [
        'Blunting is its own problem, separate from psychedelics. In a survey of treated depressed patients by Goodwin and colleagues, close to half described emotional blunting, and a later meta-analysis of pooled studies put the figure near two in five. Langley and colleagues gave healthy volunteers escitalopram for three weeks or more and found reduced sensitivity to reinforcement on a learning task, which is a laboratory analogue of the same complaint.',
        'Whether blunting persists after a full taper is genuinely unresolved. There is no controlled study that follows people to zero and measures emotional responsiveness over time, so anyone claiming a timeline is going beyond the evidence. If flatness is a reason you want to come off, it is worth naming plainly to your prescriber as a treatment outcome, not as a side issue.',
      ] },
      { id: 'washout-risk', title: 'The washout trap', paragraphs: [
        'A trial’s requirement to be medication-free is a protocol rule, written for a screened population under supervision. It is not a schedule for an individual, and the interval between a last dose and a study visit is often mistaken for the time the study allowed for tapering. A rushed antidepressant stop can produce withdrawal symptoms that are hard to tell apart from the condition being treated.',
        'Halman and colleagues, reviewing interactions involving classic psychedelics, noted that discontinuing a serotonergic antidepressant to restore psychedelic effects carries its own withdrawal and relapse risk. Any change to an antidepressant belongs with the prescriber who knows the history.',
      ] },
    ],
    related: ['psychedelic-interaction-atlas', 'psychedelic-timing-and-integration', 'psychedelics-critical-period', 'descent', 'myth-buster'],
    sources: [STUDIES.bonson, STUDIES.gukasyan, STUDIES.barbutSiva, STUDIES.meyer, STUDIES.goodwinTrial,
      STUDIES.carhartHarris2021, STUDIES.becker, STUDIES.goodwinAdjunct, STUDIES.blunting, STUDIES.langley,
      STUDIES.halman, STUDIES.nice],
  },
  {
    id: 'ketamine-glutamate-gaba',
    title: 'Ketamine, Glutamate & the GABA Balance',
    hint: 'an NMDA block, a glutamate burst, and why benzodiazepines and benzodiazepine tapers complicate it',
    category: 'Medication / Taper Education',
    evidence: 'research',
    plate: 'balance',
    tags: ['ketamine', 'esketamine', 'glutamate', 'gaba', 'nmda', 'ampa', 'synaptogenesis', 'benzodiazepine taper',
      'mtor'],
    lede: 'Ketamine works through the excitatory system rather than the serotonin system, which is why it acts quickly and why the GABA side of the balance matters during a benzodiazepine taper.',
    intro: 'Ketamine works through the excitatory system rather than the serotonin system, which is why it acts quickly and why the GABA side of the balance matters during a benzodiazepine taper.',
    sections: [
      { id: 'mechanism', title: 'Block, burst, build', paragraphs: [
        'Ketamine blocks NMDA receptors. In rodents this reduces the firing of inhibitory interneurons, which releases a short burst of glutamate onto AMPA receptors; Li and colleagues reported in Science that this leads to mTOR-dependent synapse formation in prefrontal cortex within hours. Miller and colleagues showed that GluN2B-containing NMDA receptors are central to the effect.',
        'Moda-Sava and colleagues then showed, in mice, that the new spines are what sustain the behavioural change: eliminating them selectively reversed the effect while leaving the immediate response intact. The sequence is a block, a burst, then building, and it is faster than anything that works by slowly changing serotonin signalling.',
      ] },
      { id: 'difference', title: 'How this differs from the serotonergics', paragraphs: [
        'Psilocybin and LSD reach plasticity largely through 5-HT2A and, on the evidence of Moliner and colleagues, through TrkB directly. Ketamine arrives at an overlapping endpoint, BDNF–TrkB and mTOR signalling, from the glutamate side. Both converge on synaptic growth, which is why they get discussed together, and the route in is different enough that an interaction with one says little about the other.',
        'Ketamine is also the one of these with an approved clinical form: esketamine nasal spray is licensed for treatment-resistant depression under direct supervision.',
      ] },
      { id: 'benzodiazepines', title: 'Why benzodiazepines may dampen the response', status: 'mixed', paragraphs: [
        'Benzodiazepines increase GABA-A inhibition, which is the opposite side of the balance ketamine tips. Two clinical studies looked at whether that blunts the antidepressant response. Andrashko and colleagues found weaker responses on days three and seven in people taking more than the equivalent of 8 mg of diazepam. Feeney and colleagues found attenuation on day one that had gone by day three.',
        'So the signal exists and its duration is uncertain. These are observational analyses in people prescribed benzodiazepines for their own reasons, which is not the same as a trial that assigned them. Separately, and not in doubt, the esketamine prescribing information warns that benzodiazepines and other central nervous system depressants add to sedation.',
      ] },
      { id: 'taper-sensitivity', title: 'Glutamate sensitivity during a benzodiazepine taper', paragraphs: [
        'Long-term benzodiazepine use produces adaptations on both sides of the balance. Allison and Pratt reviewed evidence that GABA-A receptor function is reduced while glutamatergic signalling is up-regulated, and that removing the drug leaves the excitatory side temporarily unopposed. That is the pharmacology behind the hyperarousal, sensory sensitivity and insomnia people describe during a taper, and behind the seizure risk of abrupt withdrawal.',
        'Adding a drug that produces a glutamate burst to a nervous system already in that state has not been studied. There is no evidence that ketamine eases benzodiazepine withdrawal, and the mechanisms give a plain reason for caution rather than a measured risk. The medicine with evidence for withdrawal is a gradual taper agreed with a prescriber.',
      ] },
    ],
    care: {
      label: 'Get checked today',
      text: 'A seizure, trouble breathing, or confusion during a benzodiazepine taper needs urgent medical care, whatever else is going on. Abrupt withdrawal carries seizure risk; contact your prescriber before changing a dose.',
    },
    related: ['psychedelics-critical-period', 'psychedelic-interaction-atlas', 'nervous-system', 'crossover-restoration'],
    sources: [STUDIES.li, STUDIES.miller, STUDIES.modaSava, STUDIES.moliner, STUDIES.andrashko, STUDIES.feeney,
      STUDIES.allison, STUDIES.esketamine, STUDIES.taperGuideline],
  },
  {
    id: 'microdosing-vs-macrodosing',
    title: 'Microdosing vs. Macrodosing: Clinical Signal, Expectancy & Nervous-System Load',
    hint: 'what controlled trials found, where expectancy explains the rest, and why sub-perceptual stimulation can feel jittery',
    category: 'Medication / Taper Education',
    evidence: 'research',
    plate: 'dose-curve',
    tags: ['microdosing', 'macrodosing', 'placebo', 'expectancy', 'psilocybin', 'lsd', 'self-blinding', 'withdrawal wave'],
    lede: 'The controlled microdosing studies have mostly failed to separate microdosing from placebo, while the trials that found clear clinical effects used single large supervised doses.',
    intro: 'The controlled microdosing studies have mostly failed to separate microdosing from placebo, while the trials that found clear clinical effects used single large supervised doses.',
    sections: [
      { id: 'microdose-trials', title: 'What the controlled microdose studies found', paragraphs: [
        'Szigeti and colleagues ran a self-blinding citizen-science study in which nearly two hundred people who were already microdosing followed a procedure that randomised them, without their knowing, to their own substance or to placebo. Both groups improved on psychological measures and the difference between them was not significant. Cavanna and colleagues then ran a double-blind placebo-controlled study with psilocybin mushrooms and found that differences tracked which condition participants believed they were in rather than what they had received, with no evidence of improved wellbeing or creativity and small signals of reduced performance on some cognitive measures.',
        'Murphy and colleagues, reviewing the controlled laboratory studies, concluded that low doses do produce measurable acute changes, including effects on mood, blood pressure and sleep, and that the evidence for sustained benefit is weak. Bershad and colleagues had already shown that low LSD doses produce dose-related subjective effects, so something is happening pharmacologically; it has not translated into a demonstrated clinical benefit.',
      ] },
      { id: 'macrodose-trials', title: 'Where the clinical signal is', paragraphs: [
        'The positive trials used single high doses with preparation, a supervised session lasting most of a day, and follow-up. Goodwin and colleagues reported a response advantage over a very low comparator dose in treatment-resistant depression. Raison and colleagues reported that a single dose of psilocybin outperformed an active placebo in major depressive disorder over six weeks.',
        'Holze and colleagues mapped LSD across doses in healthy people and found the effects rising with dose, including blood pressure and heart rate, with significant anxiety at the highest dose studied. More is not simply better: it is a bigger acute load with more support required.',
      ] },
      { id: 'expectancy', title: 'Taking expectancy seriously', paragraphs: [
        'Expectancy is not a dismissal. People who microdose generally hope it will help, notice their own state more carefully while doing it, and often change other things at the same time. The self-blinding and double-blind studies are the tools that separate those effects from the drug, and when they are applied the drug-specific difference mostly disappears.',
        'Blinding is also hard to maintain at higher doses, where participants can usually tell what they received, so the large trials carry their own expectancy problem. That is a known limitation of the whole field, acknowledged in the trial reports themselves.',
      ] },
      { id: 'withdrawal-load', title: 'Why a sub-perceptual dose can feel jittery mid-taper', paragraphs: [
        'During an acute withdrawal wave, the nervous system is already running toward overexcitation: reduced GABA-A inhibition, up-regulated glutamate signalling, and the hyperarousal and sensory sensitivity that follow. A mildly stimulating serotonergic dose adds to that load rather than settling it, which fits the restlessness, sleep disruption and raised heart rate people describe when they try microdosing during a difficult stretch.',
        'This has not been studied in people who are tapering, so the account is mechanistic rather than measured. The practical point is that a dose small enough to seem inconsequential is not inconsequential to a sensitised system, and nothing in the research supports microdosing as a way to manage withdrawal.',
      ] },
    ],
    related: ['psychedelic-timing-and-integration', 'psychedelics-critical-period', 'waves', 'behavioral-tools'],
    sources: [STUDIES.szigeti, STUDIES.cavanna, STUDIES.murphy, STUDIES.bershad, STUDIES.holze, STUDIES.goodwinTrial,
      STUDIES.raison, STUDIES.allison],
  },
  {
    id: 'psychedelic-interaction-atlas',
    title: 'The Pharmacology & Interaction Atlas',
    hint: 'mechanism by mechanism, across SSRIs and SNRIs, benzodiazepines, gabapentinoids and sleep medicines',
    category: 'Medication / Taper Education',
    evidence: 'research',
    plate: 'atlas',
    measure: 'wide',
    tags: ['interactions', 'maoi', 'serotonin toxicity', 'serotonin syndrome', 'ayahuasca', 'mdma', 'ketamine',
      'psilocybin', 'lsd', 'lithium', 'drug interactions'],
    lede: 'Four substance families, four medicine groups, and what is documented where they meet. One combination is dangerous rather than merely uncertain: an MAOI with a serotonergic drug.',
    intro: 'Four substance families, four medicine groups, and what is documented where they meet. One combination is dangerous rather than merely uncertain: an MAOI with a serotonergic drug.',
    sections: [
      { id: 'how-to-read', title: 'How to read this', paragraphs: [
        'Each cell says what has been documented and by what mechanism. Blank evidence is common: many of these pairs have never been studied, and "not studied" is not the same as safe. The table is here so that the dangerous combinations are visible as pharmacology rather than as a warning you are asked to take on trust.',
        'Bring your full list of prescriptions, over-the-counter medicines and supplements to a clinician or pharmacist who can check it against what you are considering. Interactions depend on specific drugs and doses, which is exactly what a list cannot settle.',
      ] },
      { id: 'serotonin-toxicity', title: 'The MAOI problem, stated plainly', paragraphs: [
        'Serotonin toxicity is caused by too much serotonin signalling, and its severe form comes overwhelmingly from combining mechanisms. Gillman’s review identified an MAOI together with a serotonin reuptake inhibitor as the commonest cause of life-threatening cases: one mechanism blocks the enzyme that clears serotonin while the other blocks its reuptake, and the result is a kind that can kill.',
        'This matters for ayahuasca specifically. Brito-da-Costa and colleagues describe the harmala alkaloids in ayahuasca as monoamine oxidase A inhibitors, which is how the brew makes oral DMT active. Combined with an SSRI, SNRI or other serotonergic medicine, that is the MAOI-plus-reuptake-inhibitor combination, and Callaway and Grob documented a severe reaction in exactly that situation. MDMA with an MAOI has produced fatalities, reported by Pilgrim and colleagues in a series of four deaths involving moclobemide.',
        'Psilocybin and LSD act mainly as receptor agonists rather than by raising synaptic serotonin, and Malcolm and Thomas conclude that serotonin toxicity from a classic psychedelic alone is unlikely. The risk is a matter of combinations, not of psychedelics as a category.',
      ] },
      { id: 'warning-signs', title: 'What serotonin toxicity looks like', paragraphs: [
        'Werneke and colleagues describe the recognised pattern: agitation or confusion, sweating, shivering, fast heartbeat, muscle twitching or rigidity, overactive reflexes, and rising temperature. It can come on within hours of a combination and get worse quickly.',
      ] },
      { id: 'other-pairs', title: 'The rest of the table, briefly', status: 'mixed', paragraphs: [
        'Reuptake inhibitors blunt rather than endanger. Liechti and colleagues showed that citalopram reduced MDMA’s psychological effects, and a later study found duloxetine inhibited them; Halman and colleagues found that two weeks or more of an SSRI, or of trazodone, attenuated LSD, and that serious events in the reviewed interaction literature were rare outside the MAOI combinations.',
        'Lithium is the outlier in the mood-stabiliser column. Nayak and colleagues analysed online experience reports and found seizures described in close to half of the lithium-plus-psychedelic accounts and in none of the lamotrigine accounts. Self-reported anonymous accounts are weak evidence about frequency and reasonable evidence that the combination can go badly wrong.',
        'The depressant column is about sedation and breathing rather than serotonin. The esketamine prescribing information warns of additive sedation with benzodiazepines and other central nervous system depressants, and the FDA warns that gabapentin and pregabalin can cause serious breathing problems when combined with opioids or other depressants or when lung function is already reduced. Sleep medicines belong in the same column for the same reason.',
      ] },
    ],
    matrix: {
      label: 'Documented interactions by mechanism',
      columns: ['SSRIs / SNRIs', 'Benzodiazepines', 'Gabapentinoids', 'Sleep medicines'],
      rows: [
        ['Psilocybin / LSD',
          'Blunted effects after weeks of use; receptor agonists, so serotonin toxicity unlikely on their own',
          'Sedation blunts the experience; no serotonin interaction described',
          'Not studied; added sedation is the plausible effect',
          'Not studied; sedation and sleep disruption both reported'],
        ['MDMA',
          'Effects reduced by citalopram and duloxetine; fatal serotonin toxicity with an MAOI',
          'Sedation; no serotonin interaction described',
          'Not studied',
          'Not studied'],
        ['Ayahuasca (contains an MAOI)',
          'Serious risk: harmala MAO-A inhibition plus reuptake inhibition can cause severe serotonin toxicity',
          'Not studied; MAO inhibition can prolong other drugs',
          'Not studied',
          'Not studied; MAO inhibition can prolong other drugs'],
        ['Ketamine / esketamine',
          'No serotonin toxicity mechanism; used alongside antidepressants in trials',
          'Additive sedation, labelled; weaker antidepressant response at higher benzodiazepine doses in two studies',
          'Additive sedation and respiratory risk',
          'Additive sedation'],
      ],
      footnote: 'Blank cells would be "not studied". Nothing here is a dosing instruction or a clearance to combine anything.',
    },
    care: {
      label: 'Emergency care now',
      text: 'Agitation or confusion with sweating, shivering, a fast heartbeat, muscle twitching or rigidity and a rising temperature can be serotonin toxicity. Get emergency medical care immediately; in the U.S. call 911.',
    },
    related: ['psilocybin-and-antidepressants', 'ketamine-glutamate-gaba', 'interactions', 'myth-buster'],
    sources: [STUDIES.gillman, STUDIES.malcolm, STUDIES.werneke, STUDIES.britoDaCosta, STUDIES.callaway,
      STUDIES.liechti, STUDIES.pilgrim, STUDIES.duloxetine, STUDIES.halman, STUDIES.lithium, STUDIES.andrashko,
      STUDIES.esketamine, STUDIES.gabapentinoids],
  },
  {
    id: 'psychedelic-timing-and-integration',
    title: 'Timing, Readiness & Integration Around a Taper',
    hint: 'active wave, stable plateau or after zero, supervised pathways, and how to raise it with a prescriber',
    category: 'Medication / Taper Education',
    evidence: 'research',
    plate: 'timeline',
    tags: ['timing', 'readiness', 'integration', 'clinical trial', 'ketamine-assisted therapy', 'prescriber',
      'psychedelics', 'taper'],
    lede: 'Three states of a taper carry different loads, and none of the research tells you which to choose. What it does tell you is what a supervised pathway includes and what the window after a session seems to need.',
    intro: 'Three states of a taper carry different loads, and none of the research tells you which to choose. What it does tell you is what a supervised pathway includes and what the window after a session seems to need.',
    sections: [
      { id: 'three-states', title: 'Active wave, stable plateau, after zero', paragraphs: [
        'In an active wave, the nervous system is already overexcited and sensory tolerance is low. Nothing has been studied here, and the pharmacology of withdrawal gives a plain reason to expect an acute psychedelic experience to be harder to tolerate than it would otherwise be.',
        'On a stable plateau, where a dose has been held long enough that symptoms have settled, the picture is calmer, but any change to a medicine is still a change to the taper. If you are taking a serotonergic antidepressant, the attenuation and interaction questions apply, and those answers depend on the specific drug.',
        'After zero, the interaction questions mostly fall away and the recovery questions arrive. How long receptor and emotional recovery takes after a long taper has not been measured, so there is no evidence-based waiting period to quote. Some clinicians suggest allowing time for the nervous system to settle before adding a new psychoactive experience; that is clinical judgement rather than a study result.',
      ] },
      { id: 'pathways', title: 'Supervised and legal pathways', paragraphs: [
        'There are three realistic routes: a clinical trial, which screens carefully and provides monitoring; esketamine under direct supervision for treatment-resistant depression, where it is approved; and ketamine-assisted psychotherapy where it is lawfully available. The FDA’s guidance for psychedelic clinical investigations describes what regulators expect of trial conduct, including the role of monitors during sessions, and is a reasonable yardstick for what adequate supervision looks like.',
        'The long-standing safety guidelines for human hallucinogen research set out screening, preparation, a supported session and follow-up contact. A service that offers none of that is not offering what the trials tested.',
      ] },
      { id: 'integration', title: 'The window afterwards', status: 'early', paragraphs: [
        'If the animal work on plasticity carries over, the weeks after a session are when circuits are unusually responsive. Siegel and colleagues found reduced hippocampus–default-mode coupling persisting for weeks in people. Nardou and colleagues found the open state outlasting the acute effect in mice.',
        'That is the argument for treating the following weeks as the work rather than the afterthought: steady sleep, therapy already arranged, people who know what you are doing, and no other changes in flight. The trials paired every session with preparation and integration contact, and the results belong to the package, not to the dose.',
      ] },
      { id: 'prescriber', title: 'Talking with a prescriber', paragraphs: [
        'Say what you are considering and why, bring your full medicine list, and ask the questions a careful prescriber would ask anyway: whether anything on the list interacts, what this would mean for the taper schedule, what the monitoring and follow-up would be, and what the plan is if symptoms get worse. If you would rather not start the conversation cold, writing down your symptom record and timeline first tends to make it a shorter conversation.',
        'Both the joint benzodiazepine tapering guideline and NICE recommend an individualised, staged taper with regular review. A psychedelic question does not change that advice; it adds something to review alongside it. Keep taking your medicines as prescribed while the conversation happens.',
      ] },
    ],
    actions: [
      { open: 'questions', label: 'Questions to ask your prescriber or pharmacist' },
      { open: 'print-appointment', label: 'Prescriber worksheet' },
    ],
    related: ['psychedelics-critical-period', 'psilocybin-and-antidepressants', 'microdosing-vs-macrodosing', 'prescriber'],
    sources: [STUDIES.fdaTrials, STUDIES.safetyGuidelines, STUDIES.siegel, STUDIES.nardou, STUDIES.goodwinAdjunct,
      STUDIES.gukasyan, STUDIES.taperGuideline, STUDIES.nice],
  },
];

// Every Library page carries a `categories` list of external resource
// categories; these articles cite their sources directly and list none.
export const NEUROPLASTICITY_GUIDES = ARTICLES.map(guide => ({ categories: [], ...guide }));

export const NEURO_GROUP_TITLE = 'Neuroplasticity & psychedelic science';
export const NEURO_GROUP_IDS = NEUROPLASTICITY_GUIDES.map(guide => guide.id);
export const NEURO_GUIDE_BY_ID = Object.fromEntries(NEUROPLASTICITY_GUIDES.map(guide => [guide.id, guide]));
