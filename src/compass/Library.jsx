import React, { useEffect, useRef, useState } from 'react';
import LibraryIndex, { EvidenceBadge } from './LibraryIndex.jsx';
import WeatherIcon from './WeatherIcon.jsx';
import Summary from './Summary.jsx';
import EquivalenceReference, { ClinicNotes } from './EquivalenceReference.jsx';
import { STARTER_RESOURCES, RESOURCE_CATEGORIES, SUPPORT_DIRECTORY,
  CURATED_VIDEOS, VIDEO_TOPICS, filterResources } from '../data/resources.js';
import { BottomLine, DefinitionList, EscalationList, LinkList, ReferenceRows, RelatedReading, StepList } from './LibraryPrimitives.jsx';
import TaperShapes from './TaperShapes.jsx';
import CaregiverGuide from './CaregiverGuide.jsx';
import { LibraryFigures } from './LibraryFigures.jsx';
import { journalEntries, prettyDate, dayNumber } from './model.js';
import { CLINIC_QUESTIONS } from './clinicQuestions.js';
import { LIBRARY_GUIDES } from './libraryGuides.js';
import { SECTIONS, GUIDE_TOPICS, TAPER_SUPPORT_STEPS, WAVE_TRIAGE, libraryPage, libraryRoute } from './librarySections.js';
import { NEURO_GUIDE_BY_ID } from './neuroplasticityGuides.js';
import NeuroArticle from './NeuroArticle.jsx';
import PrintableTools, { PRINTABLE_TOOLS } from './PrintableTools.jsx';
import { VIDEO_METADATA } from '../data/videoMetadata.js';
import VideoCover from './VideoCover.jsx';
import { SymptomExerciseCard, SymptomExercisePage } from './SymptomExercise.jsx';
import { HARD_MORNING_START, SYMPTOM_EXERCISES, SYMPTOM_GUIDE_CARDS } from './symptomExercises.js';
import LiquidReference from './LiquidReference.jsx';
import MeasuringGuide, { MEASURING_ID, MEASURING_TITLE } from './MeasureGuide.jsx';
import ClinicalGuide from './ClinicalGuide.jsx';
import { CLINICAL_GUIDES, CLINICAL_GUIDE_BY_ID, NATIVE_RESOURCE_GUIDES } from './clinicalGuides.js';
import MythBuster from './MythBuster.jsx';
import { MYTH_BUSTER_ID, MYTH_BUSTER_KEYWORDS, MYTH_BUSTER_TITLE } from './mythBuster.js';

const ALL_SYMPTOMS = [...new Set(Object.values(SYMPTOM_GUIDE_CARDS).flat())];

function SymptomExercises({ symptoms, onOpenExercise, smallStart = false }) {
  return <>
    <section className="symptom-exercises" aria-label="Symptom exercises">
      <h3>Choose a symptom</h3>
      <div className="symptom-exercise-grid">
        {symptoms.map(symptom => <SymptomExerciseCard key={symptom} symptom={symptom} onOpen={onOpenExercise} />)}
      </div>
    </section>
    {smallStart && <SmallStart exercise={HARD_MORNING_START} />}
  </>;
}

/**
 * Library — the field guide in your pack, and now the journal beside it.
 * A shelf, organized by the question you arrived with. Shelves wait;
 * they never badge or update themselves in your face.
 */

const SEARCHABLE_GUIDES = [...LIBRARY_GUIDES.filter(guide => guide.category),
  ...CLINICAL_GUIDES.map(guide => ({ ...guide, category: 'Medication / Taper Education' }))];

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

function Journal({ state, onBack }) {
  const entries = journalEntries(state);
  const [shown, setShown] = useState(PAGE);
  return (
    <div className="reading">
      <button className="back-link" onClick={onBack}>← Back to Path</button>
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

const reviewedDate = iso => new Intl.DateTimeFormat('en-US', {
  year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
}).format(new Date(iso));

function Resource({ resource, onOpenGuide }) {
  const reviewed = reviewedDate(resource.lastReviewed);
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

// A hard morning: all three starts on the page, so none is hidden behind a
// selector on the day it is needed.
function SmallStart({ exercise }) {
  return <section className="morning-exercise" aria-label={exercise.label}>
    <h3>{exercise.title}</h3>
    <ol className="library-steps">
      {exercise.steps.map(([label, description]) => <li key={label}>
        <h4>{label}</h4>
        <p>{description}</p>
      </li>)}
    </ol>
    {exercise.note && <p>{exercise.note}</p>}
  </section>;
}

function LibraryAction({ action, hasRecord, onOpenSection, onNavigate }) {
  if (action.record && !hasRecord) return null;
  return <button type="button" className={action.style === 'door' ? 'door' : 'margin-link'}
    onClick={() => action.tab ? onNavigate(action.tab) : onOpenSection(action.open)}>{action.label}</button>;
}

function Section({ section, onBack, onOpenSection, onOpenExercise, onNavigate, hasRecord }) {
  const external = STARTER_RESOURCES.filter(resource => section.categories.includes(resource.category) && !NATIVE_RESOURCE_GUIDES.has(resource.id));
  const guideLinks = section.related || [];
  const referenceRows = Boolean(section.evidenceLabels);
  const references = uniqueSourceLinks([
    ...(section.links || []),
    ...(referenceRows ? [] : (section.topics || []).flatMap(([, , links]) => links || [])),
    ...sourceLinksFor(section.id),
  ]);
  const related = [
    ...guideLinks.map(id => RELATED_ENTRIES.find(guide => guide.id === id)),
    ...(section.afterRelated || []),
  ].map(guide => ({ id: guide.id, title: guide.title, hint: guide.hint, onOpen: () => onOpenSection(guide.id) }));
  const sources = [
    ...references.map(([title, url]) => ({ title, url })),
    ...external.map(resource => ({ title: resource.title, url: resource.url, description: resource.description,
      meta: `${resource.sourceType || resource.category} · ${resource.sourceName} · Reviewed ${reviewedDate(resource.lastReviewed)}` })),
  ];
  const symptoms = SYMPTOM_GUIDE_CARDS[section.id];
  const actionProps = { hasRecord, onOpenSection, onNavigate };
  const headingRef = useRef(null);
  useEffect(() => {
    if (section.focusHeading) headingRef.current?.focus();
  }, [section.focusHeading]);

  return (
    <div className="reading" data-measure={section.measure || 'default'}>
      <button className="back-link" onClick={onBack}>← Back to Library</button>
      <h2 ref={headingRef} tabIndex={section.focusHeading ? -1 : undefined}>{section.title}</h2>
      {section.evidence && <EvidenceBadge kind={section.evidence} />}
      {section.intro && <p>{section.intro}</p>}
      {section.boundary && <BottomLine title={section.boundary.title}>{section.boundary.text}</BottomLine>}
      {section.paragraphs?.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      {section.feature === 'taper-shapes' && <TaperShapes onOpenSection={onOpenSection} />}
      {section.feature === 'caregivers' && <CaregiverGuide onOpenSection={onOpenSection} />}
      {section.figures && <LibraryFigures names={section.figures} />}
      {symptoms && <SymptomExercises key={section.id} symptoms={symptoms} onOpenExercise={onOpenExercise} />}
      {section.definitions && <DefinitionList items={section.definitions} />}
      {referenceRows ? <ReferenceRows rows={section.topics.map(([name, text, links]) =>
        ({ name, text, links, evidence: section.evidenceLabels[name] }))} />
        : <div className={section.layout === 'grid' ? 'library-exercise-grid' : undefined}>
          {section.topics?.map(([title, copy]) => <section key={title}>
            <h3>{title}</h3><p>{copy}</p>
          </section>)}
        </div>}
      {section.triage && <section className="wave-triage" aria-labelledby="wave-triage-title">
        <h3 id="wave-triage-title">Wave or something else?</h3>
        {WAVE_TRIAGE.map(block => <section key={block.title} className="wave-triage__block" aria-label={block.title}>
          <h4>{block.title}</h4>
          <ul>{block.points.map(point => <li key={point}>{point}</li>)}</ul>
          {block.open && <button className="margin-link" type="button" onClick={() => onOpenSection(block.open)}>{block.button}</button>}
        </section>)}
      </section>}
      {section.escalation === 'full' && <EscalationList />}
      {section.steps && <StepList label={`${section.title} steps`} steps={section.steps.map(step => ({ ...step,
        action: <LibraryAction action={{ ...step, style: 'door' }} {...actionProps} /> }))} />}
      {section.actions?.map((action, index) => action.row
        ? <div className="settings__actions" key={index}>
          {action.row.map(item => <LibraryAction key={item.open || item.tab} action={item} {...actionProps} />)}
        </div>
        : <LibraryAction key={action.open || action.tab} action={action} {...actionProps} />)}
      <RelatedReading items={related} />
      <LinkList title="Sources and further reading" items={sources} />
    </div>
  );
}

function PeopleDirectory({ onBack, onOpenSection, onNavigate, hasRecord }) {
  const showResources = ids => SUPPORT_DIRECTORY.filter(item => ids.includes(item.id)).map(item => <Resource key={item.id} resource={item} />);
  return <div className="reading">
    <button className="back-link" onClick={onBack}>← Back to Library</button>
    <h2>Find Care</h2>
    <p>Directories of clinicians who are familiar with gradual tapering, plus peer groups and support lines. Listings are not endorsements. Confirm credentials, availability, and fit, and confirm dose changes with your prescriber.</p>
    <h3>On your own or with a taper coach</h3>
    <p>Explore changes, keep track of what you notice, and prepare questions in one place. Work at your own pace or bring your notes to a taper coach. Review medication changes with your prescriber.</p>
    <StepList label="Taper support steps" steps={TAPER_SUPPORT_STEPS.map(step => ({ ...step,
      action: step.record && !hasRecord ? null
        : <button className="margin-link" type="button" onClick={() => onNavigate(step.tab)}>{step.label}</button> }))} />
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
    <button className="margin-link" type="button" onClick={() => onOpenSection('videos')}>Video Library</button>
    <EscalationList />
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
    {onAdd && <button className="margin-link" onClick={onOpenNotes}>Open Clinic Review Notes</button>}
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

function VideoLibrary({ onBack, onOpen, initialTopic = 'all' }) {
  const [topic, setTopic] = useState(initialTopic);
  const entries = topic === 'all' ? CURATED_VIDEOS : CURATED_VIDEOS.filter(video => video.topics.includes(topic));
  return <div className="reading">
    <button className="back-link" onClick={onBack}>← Back to Library</button>
    <h2>Video Library</h2>
    <p>Compass groups these links by topic without using YouTube’s recommendations. You can choose what feels useful to watch. The list includes clinical discussion, personal stories, and caregiver perspectives.</p>
    <div className="settings__actions">
      <button className="margin-link" type="button" onClick={() => onOpen('people')}>Find Care</button>
      <button className="margin-link" type="button" onClick={() => onOpen('support')}>Urgent warning signs &amp; crisis support</button>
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

const TOPIC_ICONS = { body: 'wave', meds: 'medicine', neuroplasticity: 'book', tools: 'sheet', support: 'video',
  coping: 'wave', nuance: 'book' };

const GUIDE_ENTRIES = Object.entries(GUIDE_TOPICS).flatMap(([topic, ids]) => ids.map(id => {
  const guide = SECTIONS.find(section => section.id === id);
  return {
    ...guide, topic, icon: TOPIC_ICONS[topic], preview: guide.boundary?.text || guide.intro || guide.definitions?.[0]?.[1] || guide.topics?.[0]?.[1],
    search: [guide.intro, ...(guide.tags || []), ...(guide.paragraphs || []), ...[...(guide.definitions || []), ...(guide.topics || [])].flatMap(([title, copy]) => [title, copy])].join(' '),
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
  { id: 'people', title: 'Find Care', hint: 'Taper support steps, tapering-literate clinician directories, CBT-I therapists, and peer support', topic: 'support', icon: 'account', action: 'Open directory' },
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

// Titles and sublines for pages Compass may point to from Today or Home.
const POINTER_ENTRIES = [...RELATED_ENTRIES, ...SUPPORT_ENTRIES,
  { id: 'symptom-exercises', title: 'Symptom exercises', hint: 'short practices for panic, sleep, tingling, and other symptoms' }];
export const LIBRARY_POINTER_IDS = POINTER_ENTRIES.map(entry => entry.id);
export function libraryPointer(id) {
  const entry = POINTER_ENTRIES.find(candidate => candidate.id === id);
  return entry ? { id, title: entry.title, description: entry.hint } : null;
}

// Home shows four fixed starting points, in reading order.
const HOME_READING_IDS = ['descent', 'waves', 'prescriber', 'how-compass-calculates'];
export const HOME_READING = HOME_READING_IDS.map(id => {
  const { icon, title, hint } = GUIDE_ENTRIES.find(entry => entry.id === id);
  return { id, icon, title, description: hint };
});

// Which screen the current page was opened from, so Back goes back there.
const TAB_LABELS = { today: 'Today', path: 'Path', plan: 'Plan' };

export default function Library({ state, actions, openSection, onOpenSection, onNavigate, showEquivalents, calculatorDraft,
  sectionOrigin = 'library' }) {
  // An old id opens the page it now lives on, so saved links keep working.
  const view = openSection ? libraryRoute(openSection) : openSection;
  const section = libraryPage(view);
  const neuro = NEURO_GUIDE_BY_ID[view];
  const clinical = CLINICAL_GUIDE_BY_ID[view];
  const [, exerciseId] = view?.match(/^exercise\/(.+)$/) || [];
  const exerciseSymptom = SYMPTOM_EXERCISES[exerciseId] ? exerciseId : undefined;
  const origin = state ? sectionOrigin : 'library';
  const [, videoId, chapterOffset] = view?.match(/^video\/([^/]+)(?:\/(\d+))?$/) || [];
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
    { id: 'symptom-exercises', title: 'Symptom exercises', hint: 'short practices for panic, sleep, tingling, and other symptoms',
      topic: 'coping', search: `exercise practice ${ALL_SYMPTOMS.join(' ')}` },
    ...SUPPORT_ENTRIES,
  ];
  // Back to the index keeps the search, the filter, the scroll position and
  // the row the person opened; Clear filters is its own action.
  const returnPoint = useRef(null);
  useEffect(() => {
    const page = pageRef.current;
    const back = !openSection && returnPoint.current;
    if (!openSection) returnPoint.current = null;
    if (back) {
      window.scrollTo(0, back.scroll);
      const row = page.querySelector(`[data-entry="${CSS.escape(back.id)}"]`);
      if (row) { row.focus({ preventScroll: true }); return; }
    }
    const heading = openSection ? page.querySelector('h2') : page.querySelector('h1');
    if (heading && heading.tabIndex < 0) heading.tabIndex = -1;
    heading?.focus({ preventScroll: true });
    if (!back) window.scrollTo(0, 0);
  }, [openSection]);
  // An exercise opens as its own page and returns to the page it was opened
  // from: the practices shelf, a guide, or the Library index.
  const exerciseOrigin = useRef(null);
  const exerciseBackLabel = exerciseOrigin.current === 'symptom-exercises' ? '← Back to Symptom Exercises'
    : `← Back to ${libraryPage(exerciseOrigin.current)?.title || 'Library'}`;
  function openExercise(symptom) {
    exerciseOrigin.current = openSection || null;
    onOpenSection(`exercise/${symptom}`);
  }
  function openFromIndex(id, rowKey) {
    returnPoint.current = { id: rowKey || id.replace(/^video\//, ''), scroll: window.scrollY };
    onOpenSection(id);
  }
  function returnToLibrary() {
    onOpenSection(null);
  }
  // Journal, the printout and clinic notes live with the record on Path.
  const backToPath = () => onNavigate('path');
  return (
    <main className="page library" ref={pageRef}>
      {view === 'journal' && state ? (
        <Journal state={state} onBack={backToPath} />
      ) : view === 'symptom-exercises' ? (
        <div className="reading">
          <button type="button" className="back-link"
            onClick={origin === 'library' ? returnToLibrary : () => onNavigate(origin)}>
            {origin === 'library' ? '← Back to Library' : `← Back to ${TAB_LABELS[origin] || 'Library'}`}
          </button>
          <h2>Symptom Exercises</h2>
          <SymptomExercises symptoms={ALL_SYMPTOMS} onOpenExercise={openExercise} smallStart />
        </div>
      ) : exerciseSymptom ? (
        <SymptomExercisePage key={view} symptom={exerciseSymptom} backLabel={exerciseBackLabel}
          onBack={() => onOpenSection(exerciseOrigin.current)} onNavigate={onOpenSection} />
      ) : view === 'summary' && state ? (
        <Summary state={state} onBack={backToPath} backLabel="← Back to Path" />
      ) : view === 'equivalents' && showEquivalents ? (
        <EquivalenceReference onBack={returnToLibrary} onAdd={actions?.addClinicNote}
          onOpenNotes={() => setNotesOpen(true)} />
      ) : view === 'all' ? (
        <AllResources onBack={returnToLibrary} onOpenGuide={onOpenSection} />
      ) : view === 'people' ? (
        <PeopleDirectory onBack={returnToLibrary} onOpenSection={onOpenSection} onNavigate={onNavigate}
          hasRecord={Boolean(state)} />
      ) : focusedVideo ? (
        <FocusedVideo key={view} video={focusedVideo} chapter={focusedChapter} onBack={returnToLibrary}
          onBrowse={() => onOpenSection('videos')} />
      ) : view === 'videos' || view === 'liquid-videos' ? (
        <VideoLibrary key={view} initialTopic={view === 'liquid-videos' ? 'liquid' : 'all'}
          onBack={returnToLibrary} onOpen={onOpenSection} />
      ) : view === MEASURING_ID ? (
        <MeasuringGuide onBack={returnToLibrary} onLiquids={() => onOpenSection('liquid-supplies')} />
      ) : view === 'liquid-supplies' ? (
        <LiquidReference onBack={returnToLibrary} onLog={() => onOpenSection('print-micro')}
          onVideos={() => onOpenSection('liquid-videos')} onMeasuring={() => onOpenSection(MEASURING_ID)} sources={sourceLinksFor(view)} />
      ) : view === 'questions' ? (
        <PrescriberQuestions onBack={returnToLibrary} onAdd={actions?.addClinicQuestion}
          notes={state?.clinicNotes} onOpenNotes={() => setNotesOpen(true)} />
      ) : view === 'printables' || PRINTABLE_TOOLS.some(item => item.id === view) ? (
        <PrintableTools selected={view} state={state} calculatorDraft={calculatorDraft} onBack={returnToLibrary} onOpen={onOpenSection}
          drafts={printDrafts} setDrafts={setPrintDrafts} onQuestions={() => onOpenSection('questions')} />
      ) : view === MYTH_BUSTER_ID ? (
        <MythBuster onBack={() => onOpenSection(null)} onOpen={onOpenSection} />
      ) : neuro ? (
        <NeuroArticle key={view} guide={neuro} onBack={returnToLibrary} onOpenSection={onOpenSection}
          relatedEntries={RELATED_ENTRIES} />
      ) : clinical ? (
        <ClinicalGuide guide={clinical} onBack={returnToLibrary} onOpen={onOpenSection} showEquivalents={showEquivalents}
          sources={uniqueSourceLinks(sourceLinksFor(view), clinical.source.url)} />
      ) : section ? (
        <Section section={section} onBack={returnToLibrary} onOpenSection={onOpenSection}
          onOpenExercise={openExercise} onNavigate={onNavigate} hasRecord={Boolean(state)} />
      ) : (
        <LibraryIndex entries={entries} videos={VIDEO_ENTRIES}
          query={query} setQuery={setQuery} topic={topic} setTopic={setTopic}
          onOpen={openFromIndex} onRecord={state ? backToPath : undefined} state={state} />
      )}
      {notesOpen && state && actions && <ClinicNotes notes={state.clinicNotes || []}
        onAdd={actions.addClinicNote} onDelete={actions.deleteClinicNote} onBack={() => setNotesOpen(false)} />}
    </main>
  );
}

export { SECTIONS };
