import { CLINICAL_RESOURCES, CURATED_VIDEOS } from '../data/resources.js';
import { CLINICAL_GUIDES, CLINICAL_GUIDE_BY_ID } from './clinicalGuides.js';
import { LIBRARY_GUIDES } from './libraryGuides.js';
import { NEUROPLASTICITY_GUIDES, NEURO_GROUP_IDS } from './neuroplasticityGuides.js';
import { MYTH_BUSTER_ID } from './mythBuster.js';
import { SYMPTOM_EXERCISES } from './symptomExercises.js';

/**
 * Library pages and how they connect. A page's related reading, actions and
 * urgent-support level are fields here, so the page component renders data
 * instead of checking page ids.
 *
 * Page fields beyond title/hint/intro/topics:
 * - related: ids shown under related reading
 * - actions: buttons after the body. `{ open, label, style, record }` is one
 *   button (`style: 'door'` for a primary door, otherwise a margin link;
 *   `record: true` hides it without a saved record). `{ row: [...] }` groups
 *   buttons in one action row.
 * - steps: numbered steps that open an app tab (`tab`); `record: true` hides the button without a saved record
 * - escalation: 'full' shows urgent warning signs and crisis support
 * - afterRelated: guide-style links placed after related reading
 * - focusHeading: move focus to the heading when the page opens
 */

// Find Care holds these steps: the tools to use on your own or with a taper
// coach, which used to be a page of their own.
export const TAPER_SUPPORT_STEPS = [
  {
    tab: 'plan',
    title: 'Explore a change',
    description: 'See how different reduction amounts or intervals change a hypothetical projection.',
    label: 'Open calculator',
  },
  {
    tab: 'today',
    title: 'Check in with yourself',
    description: 'Write what you noticed today, what helped, and anything you want to ask about later.',
    label: 'Open Today',
    record: true,
  },
  {
    tab: 'path',
    title: 'Get ready for a conversation',
    description: 'Review the route you recorded. Bring questions about what changed, how you felt, and when to check in again.',
    label: 'Open Path',
    record: true,
  },
];

export const LIBRARY_PAGES = [
  {
    escalation: 'full',
    related: ['guide-asam-benzodiazepine', 'guide-ashton-manual', 'waves', 'descent', 'behavioral-tools'],
    actions: [{ open: 'dependence-and-addiction', label: 'Read Addiction vs. Physical Dependence' }],
    id: 'caregivers', title: 'For Families, Friends & Caregivers', hint: 'recognize withdrawal and offer practical help',
    feature: 'caregivers',
    measure: 'wide',
    tags: ['family', 'friends', 'partner', 'carer', 'caregiver', 'supporting someone', 'how to help', 'appointments'],
    intro: 'Physical dependence can develop even when benzodiazepines are taken as prescribed. It means the body has adapted to the medicine. Benzodiazepine use disorder involves difficulty controlling use and affects fewer than 2% of people taking these medicines, according to ASAM. Someone tapering is usually doing something slow and careful, and the people around them can make it easier.',
    paragraphs: [
      'Take symptoms seriously, and let the person decide what support they want and what they share. This page shows what a taper can look like from the outside and some practical ways to help on harder and steadier days.',
    ],
    links: [['ASAM patient guide', CLINICAL_RESOURCES.patient],
      ['NICE NG215 recommendations', 'https://www.nice.org.uk/guidance/ng215/chapter/recommendations'],
      ['NAMI Family Support Groups (U.S.)', 'https://www.nami.org/support-groups/nami-family-support-group/']],
    categories: [],
  },
  {
    related: ['guide-asam-benzodiazepine', 'guide-nice-ng215', 'guide-ashton-manual'],
    figures: ['crossover-levels', 'crossover-switch'],
    measure: 'wide',
    id: 'crossover-restoration', title: 'Crossing Over, Stepping Back & Nonzero Targets', hint: 'options to review with a prescriber',
    intro: 'A prescriber may consider a longer-acting medication to smooth changes between doses. Longer-acting medicines can build up, and liver function, age, and interactions can affect whether a crossover is appropriate. When appropriate, the prescriber may transition gradually over 1–2 weeks.',
    paragraphs: [
      'If new or difficult symptoms emerge, ask your prescriber whether to pause, make smaller reductions, or return to a previously tolerated dose. Contact them before taking more than you are currently prescribed.',
      'A lower dose can be an appropriate endpoint if it sufficiently reduces risk or if symptoms make further reductions hard to tolerate. Agree with your care team on whether to hold there and when to review it again.',
    ],
    links: [['FDA safety communication', CLINICAL_RESOURCES.fda], ['ASAM guideline', CLINICAL_RESOURCES.guideline],
      ['NICE NG215 recommendations', 'https://www.nice.org.uk/guidance/ng215/chapter/recommendations']], categories: [],
  },
  {
    related: [...CLINICAL_GUIDES.map(guide => guide.id), 'interactions', 'liquid-supplies', 'measuring-doses', 'behavioral-tools',
      'crossover-restoration', 'persistent-symptoms'],
    id: 'descent',
    title: 'How Tapering Works',
    evidence: 'guideline',
    hint: 'published guidance and ways to describe a taper',
    feature: 'taper-shapes',
    measure: 'wide',
    intro: 'Every taper is a series of steps down. How large each step is, and how long you stay on it, shapes how the route feels. This page sets three common shapes side by side, linear, proportional and hyperbolic, so you can talk them through with your prescriber.',
    links: [
      ['Horowitz & Taylor (2019), Tapering of SSRI treatment, The Lancet Psychiatry', 'https://doi.org/10.1016/S2215-0366(19)30032-X'],
      ['NICE NG215 recommendations', 'https://www.nice.org.uk/guidance/ng215/chapter/recommendations'],
    ],
    categories: ['Medication / Taper Education'],
  },
  {
    related: ['guide-ashton-manual', 'behavioral-tools'],
    actions: [
      { open: 'vision-and-sensory-symptoms', label: 'Read about vision and sensory changes' },
      { row: [{ open: 'print-journal', label: 'Open Daily Dose & Symptom Log' }] },
    ],
    id: 'waves',
    figures: ['waves'],
    measure: 'wide',
    triage: true,
    title: 'Windows, Waves & Typical Symptoms',
    hint: 'delayed waves, steadier windows, and what is common',
    intro: 'Many people notice that symptoms come and go rather than fading in a straight line. People often call the harder stretches waves and the steadier stretches windows. If a day is difficult, you can use Today to note what changed, when it started, and what helped.',
    topics: [
      ['Symptoms can arrive late', 'ASAM notes that symptoms after a reduction may take up to a week to appear and can become more noticeable near the end of a taper. NICE also recognizes delayed onset and symptoms that change over time. Record the date and what you noticed so you and your prescriber can look at the pattern together.'],
      ['Common symptoms', 'Anxiety, restlessness, trouble sleeping, muscle tension, headaches, stomach upset, dizziness, and sensitivity to light or sound are commonly described during withdrawal. Severity and timing differ from person to person.'],
      ['Withdrawal, rebound, or returning symptoms?', 'A surge in anxiety, restlessness, or insomnia after a reduction can reflect withdrawal or rebound. New symptoms or familiar symptoms that feel different can be clues. A single difficult day cannot tell you whether the original condition has returned. Ask your care team to help assess the pattern and other causes.'],
    ],
    links: [['ASAM Patient Guide', CLINICAL_RESOURCES.patient], ['NICE NG215 recommendations', 'https://www.nice.org.uk/guidance/ng215/chapter/recommendations']],
    categories: [],
  },
  {
    actions: [{ row: [
      { open: 'questions', label: 'Questions to Ask Your Prescriber or Pharmacist' },
      { open: 'summary', label: 'make a one-page summary', record: true },
    ] }],
    afterRelated: [{ id: 'print-appointment', title: 'Prescriber Worksheet', hint: 'Open the Print Studio appointment prep sheet' }],
    id: 'prescriber',
    title: 'Working With Your Prescriber',
    hint: 'turning your record into a better conversation',
    intro: `The most useful thing you can bring to an appointment is an honest record.
      The Path's snapshot shows your actual route — the holds, the adjustments, the
      weather — in one page. Print it, hand it over, and let the conversation start
      from reality instead of memory.`,
    categories: ['Printable Tools'],
  },
  {
    escalation: 'full',
    id: 'support',
    title: 'Urgent Warning Signs & Crisis Support',
    hint: 'urgent warning signs, crisis support, and people to talk to',
    intro: 'Find peer communities, help connecting with a professional, and urgent support. Choose the kind of help that fits today.',
    categories: ['Urgent / Crisis Support', 'Finding Professional Support', 'Support Communities'],
  },
  {
    id: 'how-compass-calculates',
    title: 'How Compass calculates',
    hint: 'the arithmetic behind the pencil, in plain language',
    intro: `The future part of your Path is a projection, recomputed every time you look
      at it from the saved starting date and amount. A hold shifts upcoming steps.
      Use the dose log to record what you actually took. Review and track a new draft
      when you want to change the planned dates or amounts.`,
    figures: ['projection'],
    measure: 'wide',
    related: ['descent', 'liquid-supplies', 'prescriber'],
    topics: [
      ['Three shapes of cut', 'Linear takes the same amount off each time. Percent of current dose takes the same share of the latest amount, so each cut is a little smaller than the one before. Gentle curve also uses a share of the latest amount, with a minimum cut until the final step. How Tapering Works shows these shapes side by side.'],
      ['Amounts you can measure', 'Projected amounts are rounded to two decimal places. A percent route that heads to zero also needs a smallest measurable step, checked with a pharmacist, or a nonzero target. When the next cut would fall below that step, the last step to zero is marked for prescriber review rather than split into ever-smaller amounts.'],
      ['Holds and rest points', 'A rest point is a planned hold, such as four weeks level after every four cuts. A hold you add along the way shifts every later step. Both are drawn as flat parts of the same line, because staying level is part of the route.'],
      ['Today is where the pencil starts', 'Everything before today is your record and is never redrawn. The projection is worked out from your current amount each time you open Path, so a change only moves the steps ahead.'],
      ['Drafts stay drafts', 'Trying a different pace in Plan makes a draft. Your tracked route changes only when you review the draft and choose to track it.'],
    ],
    categories: [],
  },
];

export const SECTIONS = [...LIBRARY_GUIDES, ...NEUROPLASTICITY_GUIDES, ...LIBRARY_PAGES];

// Old ids that now open another page or view, so saved links keep working.
export const LIBRARY_REDIRECTS = {
  'what-to-expect': 'waves',
  'taper-support': 'people',
  'psychedelics-and-tapering': NEURO_GROUP_IDS[0],
};

// The id a route actually opens.
export function libraryRoute(id) {
  return LIBRARY_REDIRECTS[id] || id;
}

export function libraryPage(id) {
  return SECTIONS.find(section => section.id === libraryRoute(id));
}

// Library views with their own component rather than a page entry.
export const LIBRARY_VIEWS = ['journal', 'symptom-exercises', 'summary', 'equivalents', 'all', 'people', 'videos',
  'liquid-videos', 'liquid-supplies', 'measuring-doses', 'questions', 'printables', 'notes', MYTH_BUSTER_ID];

// Mirrors PRINTABLE_TOOLS in PrintableTools.jsx; librarySections.test.js keeps them in step.
export const PRINT_VIEWS = ['print-appointment', 'print-pocket', 'print-journal', 'print-micro'];

function isExerciseRoute(id) {
  const [, symptom] = id.match(/^exercise\/(.+)$/) || [];
  return Boolean(symptom && SYMPTOM_EXERCISES[symptom]);
}

function isVideoRoute(id) {
  const [, videoId] = id.match(/^video\/([^/]+)(?:\/\d+)?$/) || [];
  return Boolean(videoId && CURATED_VIDEOS.some(video => video.id === videoId));
}

export function isLibraryRoute(id) {
  const target = libraryRoute(id);
  return Boolean(libraryPage(target) || CLINICAL_GUIDE_BY_ID[target] || LIBRARY_VIEWS.includes(target) ||
    PRINT_VIEWS.includes(target) || isVideoRoute(target) || isExerciseRoute(target));
}

export const GUIDE_TOPICS = {
  body: ['nervous-system', 'waves', 'vision-and-sensory-symptoms', 'caregivers'],
  meds: ['descent', 'interactions', 'benzodiazepine-supplements', 'benzodiazepine-vaccination',
    'dependence-and-addiction', 'crossover-restoration', 'cbd-and-tapering'],
  neuroplasticity: NEURO_GROUP_IDS,
  coping: ['behavioral-tools'],
  nuance: ['persistent-symptoms'],
  tools: ['prescriber', 'how-compass-calculates'],
  support: ['support'],
};

// Ids a page can list under related reading: Library.jsx renders these as
// guide cards (index guides, guideline summaries, liquids and Myth Buster).
export const RELATED_ENTRY_IDS = [...Object.values(GUIDE_TOPICS).flat(), ...CLINICAL_GUIDES.map(guide => guide.id),
  'liquid-supplies', 'measuring-doses', MYTH_BUSTER_ID];

// "Wave or something else?" now lives on the Waves page as three stacked
// blocks, all visible, so the third answer never hides behind a tab.
export const WAVE_TRIAGE = [
  { title: 'Delayed Wave (Days 3–10)', points: [
    'A flare can start several days after a reduction. Timing varies by medicine and by person.',
    'Note when symptoms started and share new or worsening symptoms with your prescriber.',
  ] },
  { title: 'Nervous System Overload', open: 'nervous-system', button: 'Open the nervous system guide', points: [
    'Light, sound, and busy places can feel more intense during withdrawal.',
    'If a quieter space helps, note that in your check-in and bring persistent changes to your care team.',
  ] },
  { title: 'When to Call a Doctor', open: 'support', button: 'Open urgent warning signs and support', points: [
    'Call your clinician for new, worsening, or unfamiliar symptoms.',
    'A seizure or trouble breathing needs emergency care right away.',
  ] },
];
