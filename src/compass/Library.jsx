import React, { useEffect, useRef, useState } from 'react';
import LibraryIndex, { EvidenceBadge } from './LibraryIndex.jsx';
import { EditorialRail } from './CompassIcons.jsx';
import WeatherIcon from './WeatherIcon.jsx';
import Summary from './Summary.jsx';
import EquivalenceReference, { ClinicNotes } from './EquivalenceReference.jsx';
import { STARTER_RESOURCES, RESOURCE_CATEGORIES, CLINICAL_RESOURCES, SUPPORT_DIRECTORY,
  CURATED_VIDEOS, VIDEO_TOPICS, filterResources } from '../data/resources.js';
import { CrisisSupport, UrgentGuidance } from './Safety.jsx';
import { journalEntries, prettyDate, dayNumber } from './model.js';
import { CLINIC_QUESTIONS } from './clinicQuestions.js';
import { LIBRARY_GUIDES } from './libraryGuides.js';
import PrintableTools, { PRINTABLE_TOOLS } from './PrintableTools.jsx';
import { VIDEO_METADATA } from '../data/videoMetadata.js';
import VideoCover from './VideoCover.jsx';
import { SymptomExerciseCard, SymptomExerciseDialog } from './SymptomExercise.jsx';
import { SYMPTOM_GUIDE_CARDS } from './symptomExercises.js';
import LiquidReference from './LiquidReference.jsx';
import MeasuringGuide, { MEASURING_ID, MEASURING_TITLE } from './MeasureGuide.jsx';
import ClinicalGuide, { SourceAttribution } from './ClinicalGuide.jsx';
import { CLINICAL_GUIDES, CLINICAL_GUIDE_BY_ID, NATIVE_RESOURCE_GUIDES } from './clinicalGuides.js';
import MythBuster from './MythBuster.jsx';
import { MYTH_BUSTER_ID, MYTH_BUSTER_KEYWORDS, MYTH_BUSTER_TITLE } from './mythBuster.js';

const ALL_SYMPTOMS = [...new Set(Object.values(SYMPTOM_GUIDE_CARDS).flat())];

function SymptomExercises({ symptoms, onOpenSection }) {
  const [exercise, setExercise] = useState(null);
  return <>
    <section className="symptom-exercises" aria-label="Symptom exercises">
      <h3>Choose a symptom</h3>
      <div className="symptom-exercise-grid">
        {symptoms.map(symptom => <SymptomExerciseCard key={symptom} symptom={symptom}
          onOpen={(id, trigger) => setExercise({ id, trigger })} />)}
      </div>
    </section>
    {exercise && <SymptomExerciseDialog symptom={exercise.id} trigger={exercise.trigger}
      onClose={() => setExercise(null)} onNavigate={destination => {
        setExercise(null);
        onOpenSection(destination);
      }} />}
  </>;
}

/**
 * Library — the field guide in your pack, and now the journal beside it.
 * A shelf, organized by the question you arrived with. Shelves wait;
 * they never badge or update themselves in your face.
 */

const SECTIONS = [
  ...LIBRARY_GUIDES,
  {
    id: 'caregivers', title: 'For Families, Friends & Caregivers', hint: 'recognize withdrawal and offer practical help',
    intro: 'Physical dependence can develop even when benzodiazepines are taken as prescribed. It means the body has adapted to the medicine. Benzodiazepine use disorder involves difficulty controlling use and affects fewer than 2% of people taking these medicines, according to ASAM.',
    paragraphs: [
      'Take symptoms seriously. Withdrawal can cause physical and emotional symptoms, including anxiety. Symptoms can improve and then flare again. Some people call these stretches waves and windows. A Rest Point can last several months while the person and their care team assess stability.',
      'Ask what would help today. You can offer a ride, help write down symptoms, take notes during a visit with permission, or pick up a prescription. Let the person decide what support they want and what they share.',
    ],
    links: [['ASAM patient guide', CLINICAL_RESOURCES.patient]], categories: [],
  },
  {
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
    id: 'taper-support',
    title: 'Taper support',
    hint: 'tools to use on your own or with a taper coach',
    intro: 'Explore changes, keep track of what you notice, and prepare questions in one place. Work at your own pace or bring your notes to a taper coach. Review medication changes with your prescriber.',
    categories: ['Taper Support Videos', 'Support Communities'],
  },
  {
    id: 'descent',
    title: 'How Tapering Works',
    evidence: 'guideline',
    hint: 'published guidance and ways to describe a taper',
    intro: 'A linear taper takes off the same amount each time. A proportional taper takes a share of the latest dose, which makes each reduction smaller as the dose falls. Read the guides below to see how these patterns relate to hyperbolic tapering and how to discuss them with a prescriber.',
    categories: ['Medication / Taper Education'],
  },
  {
    id: 'waves',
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
    categories: [],
  },
];

const SEARCHABLE_GUIDES = [...LIBRARY_GUIDES.filter(guide => guide.category),
  ...CLINICAL_GUIDES.map(guide => ({ ...guide, category: 'Medication / Taper Education' }))];

const RELATED_GUIDES = {
  descent: [...CLINICAL_GUIDES.map(guide => guide.id), 'interactions', 'liquid-supplies', MEASURING_ID, 'behavioral-tools', 'crossover-restoration', 'persistent-symptoms'],
  caregivers: ['guide-asam-benzodiazepine', 'guide-ashton-manual'],
  'crossover-restoration': ['guide-asam-benzodiazepine', 'guide-nice-ng215', 'guide-ashton-manual'],
  interactions: ['guide-nice-ng215', MYTH_BUSTER_ID],
  'benzodiazepine-vaccination': [MYTH_BUSTER_ID],
  'psychedelics-and-tapering': [MYTH_BUSTER_ID],
  'dependence-and-addiction': ['guide-asam-benzodiazepine'],
  'benzodiazepine-supplements': ['guide-asam-benzodiazepine'],
  'what-to-expect': ['guide-asam-benzodiazepine', 'guide-nice-ng215'],
  'persistent-symptoms': ['guide-asam-benzodiazepine', 'guide-ashton-manual'],
  'nervous-system': ['guide-asam-benzodiazepine', 'guide-nice-ng215'],
  waves: ['guide-ashton-manual', 'behavioral-tools'],
};

const sourceLinksFor = id => STARTER_RESOURCES.filter(resource => NATIVE_RESOURCE_GUIDES.get(resource.id) === id && resource.url)
  .map(resource => [resource.title, resource.url]);

function uniqueSourceLinks(links, officialUrl) {
  const seen = new Set(officialUrl ? [officialUrl] : []);
  return links.filter(([, url]) => {
    if (seen.has(url)) return false;
    seen.add(url);
    return true;
  });
}

const PAGE = 30;

const TAPER_SUPPORT_STEPS = [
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
  },
  {
    tab: 'path',
    title: 'Get ready for a conversation',
    description: 'Review the route you recorded. Bring questions about what changed, how you felt, and when to check in again.',
    label: 'Open Path',
  },
];

function Journal({ state, onBack }) {
  const entries = journalEntries(state);
  const [shown, setShown] = useState(PAGE);
  return (
    <div className="reading">
      <button className="back-link" onClick={onBack}>← Back to Library</button>
      <h2>Journal</h2>
      <p>
        Every day you marked, in your own hand. Weather and notes stay with their days.
      </p>
      <ul className="journal">
        {entries.slice(0, shown).map(e => (
          <li key={e.iso} className="journal__day">
            <div className="journal__date">
              {prettyDate(e.iso)}
              <span className="journal__daynum"> · day {dayNumber(state, e.iso)}</span>
              {e.weather && (
                <span className={`journal__weather is-${e.weather}`}>
                  <WeatherIcon kind={e.weather} size={22} />
                  {e.weather}
                </span>
              )}
            </div>
            {e.note && <div className="journal__note">“{e.note}”</div>}
          </li>
        ))}
      </ul>
      {entries.length > shown && (
        <button className="margin-link" onClick={() => setShown(shown + PAGE)}>
          earlier days →
        </button>
      )}
    </div>
  );
}

function Resource({ resource, onOpenGuide }) {
  const reviewed = new Intl.DateTimeFormat('en-US', {
    year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
  }).format(new Date(resource.lastReviewed));
  return (
    <div className="resource">
      {onOpenGuide
        ? <button className="resource__native-link" type="button" onClick={() => onOpenGuide(NATIVE_RESOURCE_GUIDES.get(resource.id))}>{resource.title}</button>
        : resource.url
        ? <a href={resource.url} target="_blank" rel="noreferrer">{resource.title}</a>
        : <strong>{resource.title}</strong>}
      <div className="resource__source">
        {resource.sourceType || resource.category} · {resource.sourceName} · Reviewed {reviewed}
      </div>
      <div className="resource__desc">{resource.description}</div>
    </div>
  );
}

function FieldGuideCard({ guide, onOpen }) {
  return <button className="field-guide-card" type="button" onClick={() => onOpen(guide.id)}>
    <strong>{guide.title}</strong>
    <span className="shelf__hint">{guide.hint}</span>
  </button>;
}

function ExternalResources({ resources }) {
  if (!resources.length) return null;
  return <footer className="library-external-resources">
    <h3>Additional External Resources</h3>
    {resources.map(resource => <Resource key={resource.id} resource={resource} />)}
  </footer>;
}

function AllResources({ onBack, onOpenGuide }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const list = filterResources(STARTER_RESOURCES, query, category);
  const guides = filterResources(SEARCHABLE_GUIDES, query, category);
  const nativeCards = list.filter(resource => NATIVE_RESOURCE_GUIDES.has(resource.id) &&
    !guides.some(guide => guide.id === NATIVE_RESOURCE_GUIDES.get(resource.id)));
  const external = list.filter(resource => !NATIVE_RESOURCE_GUIDES.has(resource.id));
  return (
    <div className="reading">
      <button className="back-link" onClick={onBack}>← Back to Library</button>
      <h2>All resources</h2>
      <p>
        Educational and supportive; they don’t replace medical care or emergency services.
        If you are in crisis, call or text 988 (US).
      </p>
      <div className="resource-filter">
        <input type="search" value={query} placeholder="Search" aria-label="Search resources"
          onChange={(e) => setQuery(e.target.value)} />
        <select value={category} aria-label="Filter by category" onChange={(e) => setCategory(e.target.value)}>
          <option value="All">All categories</option>
          {RESOURCE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      {!list.length && !guides.length && <p className="resource__desc">Nothing matches that. Try fewer words.</p>}
      {guides.map(guide => <FieldGuideCard key={guide.id} guide={guide} onOpen={onOpenGuide} />)}
      {nativeCards.map(resource => <Resource key={resource.id} resource={resource} onOpenGuide={onOpenGuide} />)}
      <ExternalResources resources={external} />
    </div>
  );
}

const MORNING_STEPS = [
  ['Start in bed', 'Shift into a comfortable position or sit up with support. Pause and decide whether to stay there.'],
  ['Move to a seat', 'If you feel steady, place your feet on the floor, pause, and move to a nearby seat with help if needed.'],
  ['Freshen up', 'Pick one option: a washcloth at the bedside, a wash at the sink, or a short rinse if that feels safe.'],
];

function MorningExercise() {
  const [step, setStep] = useState(0);
  return <section className="morning-exercise" aria-label="Choose a first step">
    <h3>Try one small start</h3>
    <div className="draft-pills" role="group" aria-label="Morning exercise">
      {MORNING_STEPS.map(([label], index) => <button type="button" className="chip" key={label}
        aria-pressed={step === index} onClick={() => setStep(index)}>{label}</button>)}
    </div>
    <p role="status">{MORNING_STEPS[step][1]}</p>
  </section>;
}

function Section({ section, onBack, onOpenSection, onNavigate, hasRecord }) {
  const external = STARTER_RESOURCES.filter(resource => section.categories.includes(resource.category) && !NATIVE_RESOURCE_GUIDES.has(resource.id));
  const guideLinks = RELATED_GUIDES[section.id] || [];
  const references = uniqueSourceLinks([
    ...(section.links || []),
    ...(section.topics || []).flatMap(([, , links]) => links || []),
    ...sourceLinksFor(section.id),
  ]);
  const isTaperSupport = section.id === 'taper-support';
  const symptoms = SYMPTOM_GUIDE_CARDS[section.id];
  const headingRef = useRef(null);
  useEffect(() => {
    if (isTaperSupport) headingRef.current?.focus();
  }, [isTaperSupport]);

  return (
    <div className="reading">
      <button className="back-link" onClick={onBack}>← Back to Library</button>
      <h2 ref={headingRef} tabIndex={isTaperSupport ? -1 : undefined}>{section.title}</h2>
      {section.evidence && <EvidenceBadge kind={section.evidence} />}
      {section.intro && <p>{section.intro}</p>}
      {section.boundary && <aside className="caution field-guide-boundary" aria-label={section.boundary.title}>
        <h3>{section.boundary.title}</h3>
        <p>{section.boundary.text}</p>
      </aside>}
      {section.paragraphs?.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      {section.id === 'behavioral-tools' && <MorningExercise />}
      {symptoms && <SymptomExercises key={section.id} symptoms={symptoms} onOpenSection={onOpenSection} />}
      <div className={section.id === 'behavioral-tools' ? 'library-exercise-grid' : undefined}>
      {section.topics?.map(([title, copy]) => <section key={title}>
        <h3>{title}</h3><p>{copy}</p>
      </section>)}
      </div>
      {['support', 'caregivers', 'nervous-system'].includes(section.id) && <><h3>Urgent Warning Signs</h3><UrgentGuidance /><CrisisSupport /></>}
      {section.id === 'interactions' && <div className="settings__actions">
        {hasRecord && <button className="door" onClick={() => onOpenSection('summary')}>Clinician Printout</button>}
        <button className="door" onClick={() => onOpenSection('print-pocket')}>Open Pocket Card</button>
        <button className="margin-link" onClick={() => onOpenSection('benzodiazepine-supplements')}>Vitamins &amp; supplements</button>
        <button className="margin-link" onClick={() => onOpenSection('benzodiazepine-vaccination')}>Vaccination</button>
      </div>}
      {section.id === 'caregivers' && <button className="margin-link" onClick={() => onOpenSection('dependence-and-addiction')}>
        Read Addiction vs. Physical Dependence
      </button>}
      {section.id === 'nervous-system' && <button className="margin-link" type="button"
        onClick={() => onOpenSection('waves')}>Read about waves and windows</button>}
      {['nervous-system', 'waves'].includes(section.id) && <button className="margin-link"
        onClick={() => onOpenSection('vision-and-sensory-symptoms')}>Read about vision and sensory changes</button>}
      {section.id === 'waves' && <div className="settings__actions">
        <button className="door" onClick={() => onOpenSection('print-journal')}>Open Daily Dose &amp; Symptom Log</button>
      </div>}
      {isTaperSupport && (
        <>
          <ul className="taper-support-steps">
            {TAPER_SUPPORT_STEPS.map(step => (
              <li key={step.tab}>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
                {(hasRecord || step.tab === 'plan') && (
                  <button type="button" className="door" onClick={() => onNavigate(step.tab)}>{step.label}</button>
                )}
              </li>
            ))}
          </ul>
          <div className="settings__actions">
            <button className="door" onClick={() => onOpenSection('videos')}>Video Library</button>
            <button className="door" onClick={() => onOpenSection('people')}>Find Care</button>
          </div>
        </>
      )}
      {section.id === 'prescriber' && <div className="settings__actions">
        <button className="door" onClick={() => onOpenSection('questions')}>Questions to Ask Your Prescriber or Pharmacist</button>
        {hasRecord && <button className="door" onClick={() => onOpenSection('summary')}>make a one-page summary</button>}
      </div>}
      {guideLinks.length > 0 && <section className="library-related-guides">
        <h3>Read in COMPASS</h3>
        {guideLinks.map(id => <FieldGuideCard key={id} guide={RELATED_ENTRIES.find(guide => guide.id === id)}
          onOpen={onOpenSection} />)}
      </section>}
      {section.id === 'prescriber' && <FieldGuideCard guide={{ id: 'print-appointment', title: 'Prescriber Worksheet',
        hint: 'Open the Print Studio appointment prep sheet' }} onOpen={onOpenSection} />}
      <SourceAttribution links={references} />
      <ExternalResources resources={external} />
    </div>
  );
}

function PeopleDirectory({ onBack }) {
  const showResources = ids => SUPPORT_DIRECTORY.filter(item => ids.includes(item.id)).map(item => <Resource key={item.id} resource={item} />);
  return <div className="reading">
    <button className="back-link" onClick={onBack}>← Back to Library</button>
    <h2>Find Care</h2>
    <p>Directories of clinicians who are familiar with gradual tapering, plus peer groups and support lines. Listings are not endorsements. Confirm credentials, availability, and fit, and confirm dose changes with your prescriber.</p>
    <h3>Tapering-literate clinicians</h3>
    {showResources(['bic-providers', 'tapercommunity-deprescribers'])}
    <h3>CBT-I therapists</h3>
    {showResources(['sbsm-us', 'sbsm-telemedicine'])}
    <h3>Online peer communities &amp; advocacy</h3>
    {showResources(['ici-exchange', 'alliance-bzd'])}
    <h3>Specialist lines &amp; local support</h3>
    {showResources(['postscript360'])}
    <p>PostScript360 support line <a href="tel:+441179663629">0117 966 3629</a> · Monday–Friday, 10 a.m.–4 p.m. UK time.</p>
    <p>Ask your primary care clinic or pharmacist about local CBT or CBT-I therapists and in-person groups for families and caregivers.</p>
    {showResources(['nami-family'])}
    <h3>Urgent Warning Signs</h3>
    <UrgentGuidance />
    <CrisisSupport />
  </div>;
}

function PrescriberQuestions({ onBack, onAdd, onOpenNotes, notes = [] }) {
  return <div className="reading">
    <button className="back-link" onClick={onBack}>← Back to Library</button>
    <h2>Questions to Ask Your Prescriber or Pharmacist</h2>
    <p>{onAdd ? 'Add any question to your Clinic Review Notes and Clinician Printout.' : 'Bring the questions that fit your situation to your next visit.'}</p>
    <ul className="question-list">
      {CLINIC_QUESTIONS.map(question => {
        const saved = notes.some(note => note.questionId === question.id);
        return <li key={question.id}>
          {onAdd ? <button className="question-list__button" onClick={() => onAdd(question.id)} disabled={saved}>
            <span>{question.content}</span><small>{saved ? 'Added to notes' : 'Add to notes'}</small>
          </button> : question.content}
        </li>;
      })}
    </ul>
    {onAdd && <button className="door" onClick={onOpenNotes}>Open Clinic Review Notes</button>}
  </div>;
}

function VideoCard({ video, chapterOffset = 0 }) {
  const [startAt, setStartAt] = useState(null);
  const id = new URL(video.url).searchParams.get('v');
  const metadata = VIDEO_METADATA[video.id];
  const topic = VIDEO_TOPICS.find(entry => entry.id === video.topics[0])?.label;
  return <article className="video-card">
    {id && startAt !== null ? <>
      <iframe className="video-card__preview"
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&start=${startAt}`} title={video.title}
        allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
      <strong>{video.title}</strong>
      <span>{video.source}</span>
    </> : <VideoCover video={video} topic={topic} duration={metadata?.duration} onPlay={id ? () => setStartAt(chapterOffset) : undefined} />}
    <span>{video.context}</span>
    {videoEvidence(video) && <EvidenceBadge kind={videoEvidence(video)} />}
    {(video.takeaway || metadata?.takeaway) && <p>{video.takeaway || metadata.takeaway}</p>}
    {metadata?.chapters && <details>
      <summary>Jump to a chapter</summary>
      <ul>{metadata.chapters.map(([seconds, label]) => <li key={seconds}>
        <button className="margin-link" type="button" onClick={() => setStartAt(seconds)}>
          <span className="num">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</span> {label}
        </button>
      </li>)}</ul>
    </details>}
    <a className="video-card__destination" href={video.url} target="_blank" rel="noopener noreferrer">Open on YouTube ↗</a>
  </article>;
}

function FocusedVideo({ video, chapter, onBack, onBrowse }) {
  return <section className="reading exercise-video">
    <button className="back-link" type="button" onClick={onBack}>← Back to Library</button>
    <h2>{video.title}</h2>
    {chapter && <p>Selected chapter · {chapter[1]}</p>}
    <VideoCard video={video} chapterOffset={chapter?.[0]} />
    <button className="margin-link" type="button" onClick={onBrowse}>Browse the Video Library</button>
  </section>;
}

function CuratedVideoRail({ videos }) {
  return <EditorialRail as="ul" className="video-list" label="curated videos">
    {videos.map(video => <li key={video.id}><VideoCard video={video} /></li>)}
  </EditorialRail>;
}

function VideoLibrary({ onBack, onOpen, initialTopic = 'all' }) {
  const [topic, setTopic] = useState(initialTopic);
  const entries = topic === 'all' ? CURATED_VIDEOS : CURATED_VIDEOS.filter(video => video.topics.includes(topic));
  return <div className="reading">
    <button className="back-link" onClick={onBack}>← Back to Library</button>
    <h2>Video Library</h2>
    <p>Compass groups these links by topic without using YouTube’s recommendations. You can choose what feels useful to watch. The list includes clinical discussion, personal stories, and caregiver perspectives.</p>
    <div className="settings__actions">
      <button className="door" type="button" onClick={() => onOpen('people')}>Find Care</button>
      <button className="door" type="button" onClick={() => onOpen('support')}>Urgent warning signs &amp; crisis support</button>
    </div>
    <div className="video-topics" role="group" aria-label="Video topic">
      {VIDEO_TOPICS.map(({ id, label }) => <button className="chip" type="button" key={id}
        aria-pressed={topic === id} onClick={() => setTopic(id)}>{label}</button>)}
    </div>
    <p className="video-count num" role="status">{entries.length} {entries.length === 1 ? 'link' : 'links'}</p>
    <ul className="library-video-directory">
      {entries.map(video => <li key={video.id}><VideoCard video={video} /></li>)}
    </ul>
  </div>;
}

const GUIDE_TOPICS = {
  body: ['nervous-system', 'waves', 'vision-and-sensory-symptoms', 'caregivers'],
  meds: ['descent', 'interactions', 'benzodiazepine-supplements', 'benzodiazepine-vaccination', 'psychedelics-and-tapering',
    'dependence-and-addiction', 'crossover-restoration', 'cbd-and-tapering'],
  coping: ['behavioral-tools'],
  nuance: ['persistent-symptoms'],
  tools: ['prescriber', 'how-compass-calculates'],
  support: ['taper-support', 'support'],
};
const TOPIC_ICONS = { body: 'wave', meds: 'medicine', tools: 'sheet', support: 'video', coping: 'wave', nuance: 'book' };

const GUIDE_ENTRIES = Object.entries(GUIDE_TOPICS).flatMap(([topic, ids]) => ids.map(id => {
  const guide = SECTIONS.find(section => section.id === id);
  return {
    ...guide, topic, icon: TOPIC_ICONS[topic], preview: guide.boundary?.text || guide.intro || guide.topics?.[0]?.[1],
    search: [guide.intro, ...(guide.tags || []), ...(guide.paragraphs || []), ...(guide.topics || []).flatMap(([title, copy]) => [title, copy])].join(' '),
  };
})).concat(CLINICAL_GUIDES.map(guide => ({ ...guide, topic: 'meds', icon: 'book', direct: true, evidence: 'guideline',
  search: [guide.intro, ...guide.tags, ...guide.scope].join(' '),
})));

const toolEntry = (id, title, hint, icon = 'sheet') => ({ id, title, hint, icon, topic: 'tools', action: 'Open tool' });
const LIQUID_ENTRY = toolEntry('liquid-supplies', 'Liquid & Micro-Tapering Formulations', 'Commercial liquids, compounding, and oral syringes');
const MEASURING_ENTRY = { ...toolEntry(MEASURING_ID, MEASURING_TITLE, 'Oral syringes, dosing cups, mg/mL, and which tablets are safe to split'),
  search: 'measure liquid medicine oral syringe dosing cup spoon mL mg/mL concentration small volume split tablet scored pill splitter extended-release capsule half tablet' };
const MYTH_BUSTER_ENTRY = {
  id: MYTH_BUSTER_ID, title: MYTH_BUSTER_TITLE, hint: 'Fact-check common claims about tapering, vaccines, and interactions',
  search: MYTH_BUSTER_KEYWORDS, topic: 'meds', icon: 'book', direct: true, quick: true,
};
const RELATED_ENTRIES = [...GUIDE_ENTRIES, LIQUID_ENTRY, MEASURING_ENTRY, MYTH_BUSTER_ENTRY];
const SUPPORT_ENTRIES = [
  { id: 'videos', title: 'Video Library', hint: 'Clinical talks, skills demonstrations, and personal accounts', topic: 'support', icon: 'video', direct: true },
  { id: 'people', title: 'Find Care', hint: 'Tapering-literate clinician directories, CBT-I therapists, and peer support', topic: 'support', icon: 'account', action: 'Open directory' },
];

export function videoEvidence(video) {
  if (/guideline/i.test(video.context)) return 'guideline';
  if (/experience|story/i.test(`${video.context} ${video.title}`)) return 'experience';
  return undefined;
}

const VIDEO_ENTRIES = CURATED_VIDEOS.map(video => ({
  id: video.id, title: video.title, hint: `${video.source} · ${video.context}`,
  preview: video.takeaway || VIDEO_TOPICS.filter(topic => video.topics.includes(topic.id)).map(topic => topic.label).join(' · '),
  search: VIDEO_TOPICS.filter(topic => video.topics.includes(topic.id)).map(topic => topic.label).join(' '),
  url: video.url, topic: 'support', icon: 'video', evidence: videoEvidence(video),
}));

const HOME_READING_IDS = [
  'waves', 'guide-nice-ng215', 'behavioral-tools', 'dependence-and-addiction',
  'nervous-system', 'how-compass-calculates', 'persistent-symptoms',
];
const homeVideo = CURATED_VIDEOS.find(video => video.id === 'asam-faq');
export const HOME_READING = [
  ...HOME_READING_IDS.map(id => {
    const { icon, title, hint } = GUIDE_ENTRIES.find(entry => entry.id === id);
    return { id, icon, title, description: hint };
  }),
  { id: `video/${homeVideo.id}`, icon: 'video', title: homeVideo.title, description: homeVideo.source },
];

export default function Library({ state, actions, openSection, onOpenSection, onNavigate, showEquivalents, calculatorDraft }) {
  const section = SECTIONS.find(s => s.id === (openSection === 'what-to-expect' ? 'waves' : openSection));
  const clinical = CLINICAL_GUIDE_BY_ID[openSection];
  const [, videoId, chapterOffset] = openSection?.match(/^video\/([^/]+)(?:\/(\d+))?$/) || [];
  const focusedVideo = videoId && CURATED_VIDEOS.find(video => video.id === videoId);
  const focusedChapter = focusedVideo && VIDEO_METADATA[videoId]?.chapters?.find(([offset]) => offset === Number(chapterOffset));
  const [notesOpen, setNotesOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('all');
  const [printDrafts, setPrintDrafts] = useState({});
  const pageRef = useRef(null);
  const entries = [
    MYTH_BUSTER_ENTRY,
    ...GUIDE_ENTRIES,
    ...(showEquivalents !== false ? [{ ...toolEntry('equivalents', 'ASAM Dose-Equivalents Explorer', 'Compare VA/DoD and Ashton estimates for benzodiazepines', 'balance'), evidence: 'guideline' }] : []),
    { ...toolEntry('printables', 'Print Studio', 'Doctor visit pocket card, 30-day journal, and prescriber worksheet'),
      search: 'questions to ask your prescriber or pharmacist wallet pocket card daily dose symptom journal sheet micro-taper syringe measurement log' },
    LIQUID_ENTRY,
    MEASURING_ENTRY,
    toolEntry('all', 'All resources', 'Browse the reference library by category', 'book'),
    ...SUPPORT_ENTRIES,
    ...(state ? [
      toolEntry('journal', 'Journal', 'Revisit your days, weather, and notes', 'book'),
      toolEntry('summary', 'Clinician Printout', 'Bring your record to a prescriber or pharmacist'),
      toolEntry('notes', 'Clinic Review Notes', 'Review questions and notes for your care team'),
    ] : []),
  ];
  useEffect(() => {
    const page = pageRef.current;
    const heading = openSection ? page.querySelector('h2') : page.querySelector('h1');
    if (heading && heading.tabIndex < 0) heading.tabIndex = -1;
    heading?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [openSection]);
  function returnToLibrary() {
    setQuery('');
    setTopic('all');
    onOpenSection(null);
  }
  return (
    <main className="page library" ref={pageRef}>
      {openSection === 'journal' && state ? (
        <Journal state={state} onBack={returnToLibrary} />
      ) : openSection === 'symptom-exercises' ? (
        <div className="reading">
          <button type="button" className="back-link" onClick={state ? () => onNavigate('today') : returnToLibrary}>
            {state ? '← Back to Today' : '← Back to Library'}
          </button>
          <h2>Symptom Exercises</h2>
          <SymptomExercises symptoms={ALL_SYMPTOMS} onOpenSection={onOpenSection} />
        </div>
      ) : openSection === 'summary' && state ? (
        <Summary state={state} onBack={returnToLibrary} />
      ) : openSection === 'equivalents' && showEquivalents ? (
        <EquivalenceReference onBack={returnToLibrary} onAdd={actions?.addClinicNote}
          onOpenNotes={() => setNotesOpen(true)} />
      ) : openSection === 'all' ? (
        <AllResources onBack={returnToLibrary} onOpenGuide={onOpenSection} />
      ) : openSection === 'people' ? (
        <PeopleDirectory onBack={returnToLibrary} />
      ) : focusedVideo ? (
        <FocusedVideo key={openSection} video={focusedVideo} chapter={focusedChapter} onBack={returnToLibrary}
          onBrowse={() => onOpenSection('videos')} />
      ) : openSection === 'videos' || openSection === 'liquid-videos' ? (
        <VideoLibrary key={openSection} initialTopic={openSection === 'liquid-videos' ? 'liquid' : 'all'}
          onBack={returnToLibrary} onOpen={onOpenSection} />
      ) : openSection === MEASURING_ID ? (
        <MeasuringGuide onBack={returnToLibrary} onLiquids={() => onOpenSection('liquid-supplies')} />
      ) : openSection === 'liquid-supplies' ? (
        <LiquidReference onBack={returnToLibrary} onLog={() => onOpenSection('print-micro')}
          onVideos={() => onOpenSection('liquid-videos')} onMeasuring={() => onOpenSection(MEASURING_ID)} sources={sourceLinksFor(openSection)} />
      ) : openSection === 'questions' ? (
        <PrescriberQuestions onBack={returnToLibrary} onAdd={actions?.addClinicQuestion}
          notes={state?.clinicNotes} onOpenNotes={() => setNotesOpen(true)} />
      ) : openSection === 'printables' || PRINTABLE_TOOLS.some(item => item.id === openSection) ? (
        <PrintableTools selected={openSection} state={state} calculatorDraft={calculatorDraft} onBack={returnToLibrary} onOpen={onOpenSection}
          drafts={printDrafts} setDrafts={setPrintDrafts} onQuestions={() => onOpenSection('questions')} />
      ) : openSection === MYTH_BUSTER_ID ? (
        <MythBuster onBack={() => onOpenSection(null)} onOpen={onOpenSection} />
      ) : clinical ? (
        <ClinicalGuide guide={clinical} onBack={returnToLibrary} onOpen={onOpenSection} showEquivalents={showEquivalents}
          sources={uniqueSourceLinks(sourceLinksFor(openSection), clinical.source.url)} />
      ) : section ? (
        <Section section={section} onBack={returnToLibrary} onOpenSection={onOpenSection}
          onNavigate={onNavigate} hasRecord={Boolean(state)} />
      ) : (
        <LibraryIndex entries={entries} videos={VIDEO_ENTRIES} showEquivalents={showEquivalents}
          query={query} setQuery={setQuery} topic={topic} setTopic={setTopic}
          videoRail={<CuratedVideoRail videos={CURATED_VIDEOS} />}
          onOpen={id => id === 'notes' ? setNotesOpen(true) : onOpenSection(id)} />
      )}
      {notesOpen && state && actions && <ClinicNotes notes={state.clinicNotes || []}
        onAdd={actions.addClinicNote} onDelete={actions.deleteClinicNote} onBack={() => setNotesOpen(false)} />}
    </main>
  );
}

export { SECTIONS };
