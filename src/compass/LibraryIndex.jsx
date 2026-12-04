import React, { useId, useState } from 'react';
import { CompassIcon, DoorGrid } from './CompassIcons.jsx';
import './library-index.css';

export const LIBRARY_TOPICS = {
  all: 'All', body: 'Body & Nervous System', meds: 'Meds & Supplements',
  tools: 'Tools & Printables', coping: 'Support, Coping & Behavioral Tools',
  nuance: 'Clinical Nuance', support: 'Videos & Support',
};

const LIBRARY_SECTIONS = [
  { id: 'process', title: 'Understanding the Process', lead: 'descent',
    priority: ['guide-nice-ng215', 'guide-asam-benzodiazepine', 'guide-maudsley-hyperbolic', 'guide-ashton-manual',
      'equivalents', 'liquid-supplies', 'how-compass-calculates', 'crossover-restoration', 'dependence-and-addiction', 'interactions'] },
  { id: 'body', title: 'Body & Nervous System', lead: 'nervous-system',
    priority: ['what-to-expect', 'waves', 'persistent-symptoms', 'vision-and-sensory-symptoms'] },
  { id: 'support', title: 'Support, Tools & Printables', lead: 'behavioral-tools',
    priority: ['prescriber', 'printables', 'taper-support', 'support', 'people', 'caregivers'] },
];

function sectionFor(entry) {
  const assigned = LIBRARY_SECTIONS.find(section => section.lead === entry.id || section.priority.includes(entry.id));
  if (assigned) return assigned.id;
  return entry.topic === 'meds' ? 'process' : 'support';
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
        <span><span className="library-entry__title">{entry.title}</span><span className="library-entry__teaser">{entry.hint}</span></span>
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
  const rows = entries.filter(entry => entry !== featured);
  const ordered = [
    ...section.priority.map(id => rows.find(entry => entry.id === id)).filter(Boolean),
    ...rows.filter(entry => !section.priority.includes(entry.id)),
  ];
  return <section className="library-section" aria-labelledby={titleId}>
    <h2 className="section-heading" id={titleId}>{section.title}</h2>
    {featured && renderEntry(featured, true)}
    {children}
    <div className="library-section__rows">{ordered.map(entry => renderEntry(entry))}</div>
  </section>;
}

export default function LibraryIndex({ entries, videos, videoRail, showEquivalents, query, setQuery, topic, setTopic, onOpen }) {
  const [expanded, setExpanded] = useState(null);
  const rawSearch = query.trim();
  const overview = !rawSearch && topic === 'all';
  const words = rawSearch.toLowerCase().split(/\s+/).filter(Boolean);
  const matching = [...entries, ...(!overview ? videos : [])].filter(entry =>
    (topic === 'all' || entry.topic === topic) &&
    words.every(word => `${entry.title} ${entry.hint} ${entry.search || ''}`.toLowerCase().includes(word)));
  const renderEntry = (entry, featured = false) => <EntryCard key={entry.id} entry={entry}
    featured={featured} open={expanded === entry.id} onToggle={() => setExpanded(expanded === entry.id ? null : entry.id)}
    onOpen={onOpen} />;
  const quickDoors = [
    { id: 'nervous-system', icon: 'wave', title: 'Dysregulation & Waves' },
    showEquivalents ? { id: 'equivalents', icon: 'balance', title: 'ASAM Dose Equivalents Explorer' }
      : { id: 'interactions', icon: 'medicine', title: 'Medication Interactions' },
    { id: 'printables', icon: 'sheet', title: 'Printable Sheets & Doctor Questions' },
    { id: 'videos', icon: 'video', title: 'Video Library & Support' },
  ];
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
      <section className="library-quick" aria-labelledby="library-quick-title">
        <h2 id="library-quick-title" className="section-heading">Quick Doors</h2>
        <DoorGrid items={quickDoors} onOpen={onOpen} label="quick doors" />
      </section>
      {LIBRARY_SECTIONS.map(section => <LibrarySection key={section.id} section={section}
        entries={matching.filter(entry => sectionFor(entry) === section.id)} renderEntry={renderEntry}>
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
      <h2 id="library-video-rail-title" className="section-heading">Curated Video Library</h2>
      {videoRail}
      <button className="margin-link" type="button" onClick={() => onOpen('videos')}>Browse video topics</button>
    </section>}
  </>;
}
