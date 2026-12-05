import React, { useId, useState } from 'react';
import { CompassIcon } from './CompassIcons.jsx';
import './library-index.css';

export const LIBRARY_TOPICS = {
  all: 'All', foundations: '01 Foundations', body: '02 Body & Symptoms', support: '03 Support & Tools', videos: '04 Videos',
};

export const EVIDENCE_LABELS = { guideline: 'CLINICAL GUIDELINE', experience: 'PATIENT EXPERIENCE' };

export function EvidenceBadge({ kind }) {
  if (!EVIDENCE_LABELS[kind]) return null;
  return <span className="evidence-badge" data-kind={kind}>{EVIDENCE_LABELS[kind]}</span>;
}

const LIBRARY_SECTIONS = [
  { id: 'foundations', number: '01', title: 'Tapering Foundations & Clinical Guidelines', lead: 'descent',
    priority: ['equivalents', 'liquid-supplies', 'how-compass-calculates', 'crossover-restoration', 'dependence-and-addiction',
      'interactions', 'benzodiazepine-supplements', 'benzodiazepine-vaccination', 'cbd-and-tapering', 'psychedelics-and-tapering', 'all'],
    subgroup: { title: 'Native Reference Guides', ids: ['guide-nice-ng215', 'guide-asam-benzodiazepine', 'guide-maudsley-hyperbolic', 'guide-ashton-manual'] } },
  { id: 'body', number: '02', title: 'Body, Symptoms & Nervous System', lead: 'nervous-system',
    priority: ['waves', 'persistent-symptoms', 'vision-and-sensory-symptoms'] },
  { id: 'support', number: '03', title: 'Support, Therapies & Prescriber Tools', lead: 'behavioral-tools',
    priority: ['prescriber', 'printables', 'people', 'support', 'taper-support', 'caregivers', 'summary', 'notes', 'journal'] },
];
const SECTION_IDS = Object.fromEntries(LIBRARY_SECTIONS.flatMap(section => [section.lead, ...section.priority,
  ...(section.subgroup?.ids || [])].map(id => [id, section.id])));

export function sectionFor(entry) {
  if (entry.topic === 'support' && entry.url) return 'videos';
  return SECTION_IDS[entry.id] || (entry.topic === 'meds' ? 'foundations' : entry.topic === 'body' ? 'body' : 'support');
}

const WAVE_TABS = [
  { title: 'Delayed Wave (Days 3–10)', id: 'waves', button: 'Read about waves and windows', points: [
    'A flare can start several days after a reduction. Timing varies by medicine and by person.',
    'Note when symptoms started and share new or worsening symptoms with your prescriber.',
  ] },
  { title: 'Nervous System Overload', id: 'nervous-system', button: 'Open the nervous system guide', points: [
    'Light, sound, and busy places can feel more intense during withdrawal.',
    'If a quieter space helps, note that in your check-in and bring persistent changes to your care team.',
  ] },
  { title: 'When to Call a Doctor', id: 'support', button: 'Open urgent warning signs and support', points: [
    'Call your clinician for new, worsening, or unfamiliar symptoms.',
    'A seizure or trouble breathing needs emergency care right away.',
  ] },
];

function WaveCard({ onOpen }) {
  const [selected, setSelected] = useState(0);
  const id = useId();
  return <section className="field-wave" aria-labelledby={`${id}-heading`}>
    <h3 id={`${id}-heading`}>Wave or Something Else?</h3>
    <div className="field-wave__tabs" role="tablist" aria-labelledby={`${id}-heading`}>
      {WAVE_TABS.map((tab, index) => <button key={tab.id} className="chip" type="button" role="tab" id={`${id}-tab-${index}`}
        aria-controls={`${id}-panel-${index}`} aria-selected={selected === index} tabIndex={selected === index ? 0 : -1}
        onClick={() => setSelected(index)} onKeyDown={event => {
          const keys = { ArrowLeft: (index + 2) % 3, ArrowRight: (index + 1) % 3, Home: 0, End: 2 };
          if (!(event.key in keys)) return;
          event.preventDefault();
          const next = keys[event.key];
          setSelected(next);
          event.currentTarget.parentElement.querySelectorAll('[role="tab"]')[next].focus();
        }}>{tab.title}</button>)}
    </div>
    <div className="field-wave__panels">
      {WAVE_TABS.map((tab, index) => <div key={tab.id} className="field-wave__panel" data-active={selected === index}
        role="tabpanel" id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`} inert={selected !== index}
        aria-hidden={selected !== index}>
        <ul>{tab.points.map(point => <li key={point}>{point}</li>)}</ul>
        <button className="door" type="button" onClick={() => onOpen(tab.id)}>{tab.button}</button>
      </div>)}
    </div>
  </section>;
}

function EntryCard({ entry, open, onToggle, onOpen, featured = false }) {
  const id = useId();
  return <article className={featured ? 'library-entry library-entry--featured' : 'library-entry'}>
    <h3>
      <button className="library-entry__toggle" type="button" id={`${id}-button`}
        aria-expanded={entry.direct ? undefined : open} aria-controls={entry.direct ? undefined : id}
        onClick={entry.direct ? () => onOpen(entry.id) : onToggle}>
        <span className="library-entry__icon"><CompassIcon name={entry.icon} size={featured ? 40 : 20} /></span>
        <span><span className="library-entry__title">{entry.title}</span><span className="library-entry__teaser">{entry.hint}</span>
          {entry.evidence && <EvidenceBadge kind={entry.evidence} />}</span>
        <CompassIcon name={entry.direct ? 'arrow' : 'down'} size={16} />
      </button>
    </h3>
    {!entry.direct && <div className="editorial-disclosure" data-open={open} id={id} inert={!open} aria-labelledby={`${id}-button`}>
      <div className="editorial-disclosure__inner">
        <div className="library-entry__preview">
          {entry.preview && <p>{entry.preview}</p>}
          {entry.url
            ? <a className="door" href={entry.url} target="_blank" rel="noopener noreferrer">Open on YouTube <CompassIcon name="arrow" size={14} /></a>
            : <button className="door" type="button" onClick={() => onOpen(entry.id)}>{entry.action || 'Open guide'}</button>}
        </div>
      </div>
    </div>}
  </article>;
}

function LibrarySection({ section, entries, renderEntry, children }) {
  const titleId = useId();
  const featured = entries.find(entry => entry.id === section.lead);
  const grouped = section.subgroup ? section.subgroup.ids.map(id => entries.find(entry => entry.id === id)).filter(Boolean) : [];
  const rows = entries.filter(entry => entry !== featured && !grouped.includes(entry));
  const ordered = [
    ...section.priority.map(id => rows.find(entry => entry.id === id)).filter(Boolean),
    ...rows.filter(entry => !section.priority.includes(entry.id)),
  ];
  return <section className="library-section" aria-labelledby={titleId}>
    <h2 className="section-heading library-section__heading" id={titleId}>
      <span className="library-section__number num" aria-hidden="true">{section.number} //</span> {section.title}
    </h2>
    {featured && renderEntry(featured, true)}
    {children}
    {grouped.length > 0 && <div className="library-subgroup">
      <h3 className="library-subgroup__title">{section.subgroup.title}</h3>
      <div className="library-section__rows">{grouped.map(entry => renderEntry(entry))}</div>
    </div>}
    <div className="library-section__rows">{ordered.map(entry => renderEntry(entry))}</div>
  </section>;
}

export default function LibraryIndex({ entries, videos, videoRail, showEquivalents, query, setQuery, topic, setTopic, onOpen }) {
  const [expanded, setExpanded] = useState(null);
  const rawSearch = query.trim();
  const overview = !rawSearch && topic === 'all';
  const words = rawSearch.toLowerCase().split(/\s+/).filter(Boolean);
  const matching = [...entries, ...(!overview ? videos : [])].filter(entry =>
    (topic === 'all' || sectionFor(entry) === topic) &&
    words.every(word => `${entry.title} ${entry.hint} ${entry.search || ''}`.toLowerCase().includes(word)));
  const quickDoors = overview ? matching.filter(entry => entry.quick) : [];
  const renderEntry = (entry, featured = false) => <EntryCard key={entry.id} entry={entry}
    featured={featured} open={expanded === entry.id} onToggle={() => setExpanded(expanded === entry.id ? null : entry.id)}
    onOpen={onOpen} />;
  return <>
    <h1 tabIndex={-1}>Library</h1>
    <label className="library-search">
      <CompassIcon name="search" size={18} />
      <input type="search" aria-label="Search the Library" value={query} onChange={event => setQuery(event.target.value)}
        placeholder="Search vision, vaccines, kava, sleep, psychedelics, agoraphobia…" />
    </label>
    <div className="library-topics" role="group" aria-label="Filter Library by topic">
      {Object.entries(LIBRARY_TOPICS).map(([id, label]) => <button className="chip" key={id} type="button"
        aria-pressed={topic === id} onClick={() => setTopic(id)}>{label}</button>)}
    </div>
    {overview && <>
      {quickDoors.length > 0 && <section className="library-section" aria-labelledby="library-quick-doors-title">
        <h2 id="library-quick-doors-title" className="section-heading library-section__heading">Quick Doors</h2>
        {quickDoors.map(entry => renderEntry(entry))}
      </section>}
      {LIBRARY_SECTIONS.map(section => <LibrarySection key={section.id} section={section}
        entries={matching.filter(entry => !entry.quick && sectionFor(entry) === section.id)} renderEntry={renderEntry}>
        {section.id === 'body' && <WaveCard onOpen={onOpen} />}
      </LibrarySection>)}
    </>}
    {!overview && <section className="library-entries" aria-labelledby="library-entries-title">
      <h2 id="library-entries-title" className="section-heading">{rawSearch ? 'Search results' : LIBRARY_TOPICS[topic]}</h2>
      <p className="library-result-count num" role="status">{matching.length} {matching.length === 1 ? 'result' : 'results'}</p>
      <div className="library-guides-grid">
        {matching.map(entry => renderEntry(entry))}
      </div>
    </section>}
    {overview && <section className="library-section library-video-rail" aria-labelledby="library-video-rail-title">
      <h2 id="library-video-rail-title" className="section-heading library-section__heading">
        <span className="library-section__number num" aria-hidden="true">04 //</span> Curated Video Library
      </h2>
      {videoRail}
      <button className="margin-link" type="button" onClick={() => onOpen('videos')}>Browse video topics</button>
    </section>}
  </>;
}
