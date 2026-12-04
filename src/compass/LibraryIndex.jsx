import React, { useId, useState } from 'react';
import { CompassIcon, DoorGrid } from './CompassIcons.jsx';
import './library-index.css';

export const LIBRARY_TOPICS = {
  all: 'All', body: 'Body & Nervous System', meds: 'Meds & Supplements',
  tools: 'Tools & Printables', support: 'Videos & Support',
};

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
    <h2 id={`${id}-heading`}>Wave or Something Else?</h2>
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

function EntryCard({ entry, open, onToggle, onOpen }) {
  const id = useId();
  return <article className="library-entry">
    <h3>
      <button className="library-entry__toggle" type="button" id={`${id}-button`} aria-expanded={open}
        aria-controls={id} onClick={onToggle}>
        <CompassIcon name={entry.icon} />
        <span><span className="library-entry__title">{entry.title}</span><span className="library-entry__teaser">{entry.hint}</span></span>
        <CompassIcon name="down" size={16} />
      </button>
    </h3>
    <div className="editorial-disclosure" data-open={open} id={id} inert={!open} aria-labelledby={`${id}-button`}>
      <div className="editorial-disclosure__inner">
        <div className="library-entry__preview">
          {entry.preview && <p>{entry.preview}</p>}
          {entry.url
            ? <a className="door" href={entry.url} target="_blank" rel="noopener noreferrer">Open on YouTube <CompassIcon name="arrow" size={14} /></a>
            : <button className="door" type="button" onClick={() => onOpen(entry.id)}>{entry.action || 'Open guide'}</button>}
        </div>
      </div>
    </div>
  </article>;
}

export default function LibraryIndex({ entries, videos, videoRail, showEquivalents, query, setQuery, topic, setTopic, onOpen }) {
  const [expanded, setExpanded] = useState(null);
  const rawSearch = query.trim();
  const overview = !rawSearch && topic === 'all';
  const words = rawSearch.toLowerCase().split(/\s+/).filter(Boolean);
  const matching = [...entries, ...(!overview ? videos : [])].filter(entry =>
    (topic === 'all' || entry.topic === topic) &&
    words.every(word => `${entry.title} ${entry.hint} ${entry.search || ''}`.toLowerCase().includes(word)));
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
        <h2 id="library-quick-title">Quick Doors</h2>
        <DoorGrid items={quickDoors} onOpen={onOpen} label="quick doors" />
      </section>
      <WaveCard onOpen={onOpen} />
    </>}
    <section className="library-entries" aria-labelledby="library-entries-title">
      <h2 id="library-entries-title">{rawSearch ? 'Search results' : topic === 'all' ? 'Field Guides & Tools' : LIBRARY_TOPICS[topic]}</h2>
      {!overview && <p className="library-result-count num" role="status">{matching.length} {matching.length === 1 ? 'result' : 'results'}</p>}
      <div className="library-guides-grid">
        {matching.map(entry => <EntryCard key={entry.id} entry={entry} open={expanded === entry.id}
          onToggle={() => setExpanded(expanded === entry.id ? null : entry.id)} onOpen={onOpen} />)}
      </div>
    </section>
    {overview && <section className="library-video-rail" aria-labelledby="library-video-rail-title">
      <h2 id="library-video-rail-title">Curated Video Library</h2>
      {videoRail}
      <button className="margin-link" type="button" onClick={() => onOpen('videos')}>Browse video topics</button>
    </section>}
  </>;
}
