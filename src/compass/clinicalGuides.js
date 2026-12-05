export const CLINICAL_GUIDES = [
  {
    id: 'guide-nice-ng215', title: 'NICE NG215', hint: 'Flexible tapering and shared decisions across five medication classes',
    kicker: 'Clinical Guideline // NICE NG215',
    heading: 'What NICE NG215 Actually Says About Safe Tapering',
    intro: 'This UK national guideline helps adults and their prescribers agree on how to reduce a medicine safely. It explains how to adjust the plan when symptoms change and what to discuss before the next step.',
    tags: ['UK', 'National Institute for Health and Care Excellence', '2022', 'proportional', 'withdrawal'],
    scope: ['Benzodiazepines', 'Z-Drugs', 'Antidepressants', 'Gabapentinoids', 'Opioids'],
    figures: ['pacing', 'reductions'],
    takeaways: [
      ['Work without a fixed deadline', 'Agree on a pace you can tolerate and review it as you go. For four of the five medicine classes, NICE generally suggests taking smaller steps as the dose falls. For gabapentinoids, it generally advises a fixed amount per step.'],
      ['Avoid stopping suddenly', 'NICE advises gradual withdrawal in most cases. Exceptional medical circumstances, such as a serious side effect, can call for faster action and closer clinical follow-up.'],
      ['Make the plan together', 'Agree on when to check in, whom to contact, and what to do if symptoms flare. Your prescriber can help assess whether symptoms are withdrawal, a return of the original problem, or something new.'],
      ['Ask how to measure smaller steps', 'If your tablet cannot deliver the agreed step, ask a prescriber or pharmacist whether a smaller strength or suitable liquid is available. NICE also suggests considering a longer-acting option for some shorter-acting benzodiazepines.'],
    ],
    appointmentHeading: 'Bring This to Your Appointment',
    questions: [
      'What pace makes sense for my medication, and when will we review how I’m doing?',
      'If new symptoms show up after a step, who should I contact and when might we hold or slow down?',
      'Could a different strength or a pharmacy-prepared formulation help us measure the smaller steps?',
    ],
    source: {
      title: 'Medicines associated with dependence or withdrawal symptoms: safe prescribing and withdrawal management for adults',
      by: 'National Institute for Health and Care Excellence (NICE)', year: '2022',
      url: 'https://www.nice.org.uk/guidance/ng215',
    },
  },
  {
    id: 'guide-asam-benzodiazepine', title: 'ASAM Benzodiazepine Tapering Guideline', hint: 'Balance the risks, agree on a pace, and review medication options',
    kicker: 'Clinical Guideline // ASAM', heading: 'A Benzodiazepine Taper That Fits the Person',
    intro: 'ASAM and its partner societies explain when tapering may make sense, how clinicians judge withdrawal risk, and when more support may be needed. The plan starts with your health, medication history, and priorities.',
    tags: ['2025', 'joint clinical practice guideline', 'interdose withdrawal', 'dose equivalents'],
    scope: ['Benzodiazepines', 'Adults', 'U.S. joint guideline'], figures: ['risk'],
    takeaways: [
      ['Review both sides of the decision', 'Ask what the medicine still helps with, what risks come with continuing it, and what risks a change might bring. Bring your full medication list and tell your clinician about prior withdrawal or seizures.'],
      ['Adjust the pace as you go', 'For clinicians planning a gradual taper, ASAM gives a general starting range of 5–10% every 2–4 weeks and advises ordinarily keeping reductions at or below 25% every two weeks. Some people need smaller steps, longer waits, or a pause. Review what you can tolerate with your prescriber.'],
      ['Tell your clinician if symptoms come before a dose', 'Note when symptoms start and when your doses are due. A clinician can weigh whether the medicine’s duration of action or another explanation fits, and review timing or a longer-acting option if appropriate.'],
      ['Treat equivalent doses as estimates', 'Conversion tables give clinicians a starting point for discussion. Liver function, age, other medicines, and your response can all affect whether a switch is suitable and how it should be carried out.'],
    ],
    questions: [
      'What are the benefits and risks of staying on this dose compared with a gradual reduction?',
      'What should I record if symptoms show up between doses, and when should I contact you?',
      'If we consider a switch, what would make the conversion safe to review in my case?',
    ],
    source: {
      title: 'Joint Clinical Practice Guideline on Benzodiazepine Tapering: Considerations When Risks Outweigh Benefits',
      by: 'American Society of Addiction Medicine (ASAM) and partner societies', year: '2025',
      url: 'https://www.asam.org/quality-care/clinical-guidelines/benzodiazepine-tapering',
    },
  },
  {
    id: 'guide-maudsley-hyperbolic', title: 'The Maudsley Deprescribing Guidelines', hint: 'Why the size of a dose change can matter more near the end',
    kicker: 'Clinical Reference // Maudsley', heading: 'Why Smaller Steps Can Matter at Lower Doses',
    intro: 'Horowitz and Taylor explain hyperbolic tapering, an approach that aims for smaller, more even changes in a medicine’s effect on its targets. It gives you and your prescriber a way to discuss why the last part of a taper can feel harder.',
    tags: ['2024', 'receptor occupancy', 'dose response', 'hyperbolic tapering', 'proportionate'],
    scope: ['Antidepressants', 'Benzodiazepines', 'Gabapentinoids', 'Z-Drugs'], figures: ['occupancy'],
    takeaways: [
      ['Dose and receptor occupancy move differently', 'Receptor occupancy means the share of a drug’s target sites it binds to. For some medicines and targets, occupancy rises quickly at lower doses, then levels off. A fixed milligram reduction can therefore change occupancy more at lower doses.'],
      ['Smaller steps can help limit change', 'As the dose falls, smaller reductions may limit the change at each step. What you can tolerate can vary with the medicine and over time, so symptoms and clinical follow-up still guide the plan.'],
      ['Ask what your pharmacy can supply', 'Ask about lower strengths, suitable commercial liquids, or pharmacy compounding if the smallest practical step is larger than the one you and your prescriber agreed on.'],
    ],
    questions: [
      'How can we adjust the size of each step as my dose gets lower?',
      'Which available formulations could help us measure the steps we agree on?',
      'What would tell us to wait and review the plan before the next change?',
    ],
    source: {
      title: 'The Maudsley Deprescribing Guidelines: Antidepressants, Benzodiazepines, Gabapentinoids and Z-drugs',
      by: 'Mark Horowitz and David M. Taylor · Wiley', year: '2024',
      url: 'https://onlinelibrary.wiley.com/doi/book/10.1002/9781394291052',
    },
  },
  {
    id: 'guide-ashton-manual', title: 'The Ashton Manual', hint: 'A historical patient reference on gradual withdrawal, windows, and waves',
    kicker: 'Historical Reference // Ashton', heading: 'Gradual Withdrawal and the Shape of Recovery',
    intro: 'Professor Heather Ashton drew on her experience running a benzodiazepine withdrawal clinic to explain gradual tapering and describe what patients reported. Her manual gives words to the way symptoms can ease and flare as people recover.',
    tags: ['Newcastle University', '2002', 'Ashton Method', 'crossover', 'windows and waves', 'recovery'],
    scope: ['Benzodiazepines', 'Historical patient reference'], figures: ['waves'],
    takeaways: [
      ['Gradual, guided reductions', 'Ashton described reducing over time and sometimes gradually switching to a longer-acting benzodiazepine. Her schedules show what her clinic used. Review any switch, conversion, or pace with a prescriber using current guidance and your health history.'],
      ['Windows and waves', 'People can have stretches of relief and stretches when symptoms flare again. A difficult patch can be part of a changing pattern. A diary can help you and your clinician see what changed and when.'],
      ['Leave room for recovery and follow-up', 'Many people improve over time, and the course varies. Bring new, severe, or persistent symptoms to your care team so they can check for other causes and discuss support.'],
    ],
    questions: [
      'Would a direct taper fit my situation, or is there a reason to discuss a gradual switch?',
      'Which changes in symptoms should I note, and which should prompt a call?',
      'What follow-up or support can we arrange during the taper and after it ends?',
    ],
    source: {
      title: 'Benzodiazepines: How They Work and How to Withdraw',
      by: 'Professor C. Heather Ashton · Published online by the Benzodiazepine Information Coalition',
      year: '2002 revised edition', url: 'https://www.benzoinfo.com/ashtonmanual/',
    },
  },
];

// Clinical search results lead to an in-app explanation. Publication links live with its sources.
const RESOURCE_GUIDES = {
  'guide-nice-ng215': ['nice-ng215-pdf'],
  'guide-asam-benzodiazepine': ['asam-infographic', 'asam-clinician-summary', 'asam-patient-pdf', 'asam-guideline-pdf', 'asam-benzodiazepine-tapering'],
  'guide-maudsley-hyperbolic': ['maudsley-guidelines'],
  'guide-ashton-manual': ['ashton-manual', 'ashton-historical'],
  interactions: ['fda-benzodiazepine-safety', 'fda-combined-use', 'fda-fluoroquinolones'],
  'crossover-restoration': ['crossover-asam'],
  'persistent-symptoms': ['bind-survey', 'bic-protracted'],
  'liquid-supplies': ['bic-tapering', 'microtaper-evidence'],
  'behavioral-tools': ['empower-handouts', 'bmj-deprescribing', 'fung-2024', 'va-cbti-coach', 'cci-thought-diary', 'va-dbt', 'va-sleep'],
  'print-appointment': ['compass-appointment-questions'],
};

export const CLINICAL_GUIDE_BY_ID = Object.fromEntries(CLINICAL_GUIDES.map(guide => [guide.id, guide]));
export const NATIVE_RESOURCE_GUIDES = new Map(Object.entries(RESOURCE_GUIDES).flatMap(([guide, ids]) => ids.map(id => [id, guide])));
