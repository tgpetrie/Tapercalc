import React from 'react';
import { MYTH_BUSTER_ID } from './mythBuster.js';
import { NEURO_GROUP_IDS, NEURO_GROUP_TITLE } from './neuroplasticityGuides.js';
import ReaderContext from './ReaderContext.jsx';
import { readerPicks, useReader } from './readerContext.js';
import './library-index.css';

// Evidence tags: lowercase sans, one per entry, per the design system.
export const EVIDENCE_LABELS = {
  guideline: 'clinical guidance',
  research: 'research summary',
  experience: 'lived experience',
};

export function EvidenceBadge({ kind }) {
  if (!EVIDENCE_LABELS[kind]) return null;
  return <span className="evidence-badge" data-kind={kind}>{EVIDENCE_LABELS[kind]}</span>;
}

// The index is sorted by the question a person arrives with. Each group
// lists its rows in reading order; an entry belongs to exactly one group.
export const LIBRARY_GROUPS = [
  { id: 'right-now', title: 'Right now', ids: ['support', 'behavioral-tools', 'symptom-exercises'] },
  { id: 'understand', title: 'Understand what’s happening',
    ids: ['nervous-system', 'waves', 'vision-and-sensory-symptoms', 'persistent-symptoms', 'dependence-and-addiction'] },
  { id: 'pace', title: 'Pace it with your prescriber',
    ids: ['descent', 'guide-nice-ng215', 'guide-asam-benzodiazepine', 'guide-maudsley-hyperbolic', 'guide-ashton-manual',
      'crossover-restoration', 'prescriber', 'printables', 'equivalents', 'liquid-supplies', 'measuring-doses', 'how-compass-calculates', 'all'] },
  { id: 'combine', title: 'Check before you combine',
    ids: ['interactions', 'benzodiazepine-supplements', 'cbd-and-tapering',
      'benzodiazepine-vaccination', MYTH_BUSTER_ID] },
  { id: 'neuroplasticity', title: NEURO_GROUP_TITLE, ids: NEURO_GROUP_IDS },
  { id: 'people', title: 'People who can help', ids: ['people', 'caregivers', 'videos'] },
];
// Every row is a guide except the A–Z list of all resources.
export const LIBRARY_GUIDE_COUNT = LIBRARY_GROUPS.flatMap(group => group.ids).filter(id => id !== 'all').length;
const GROUP_OF = Object.fromEntries(LIBRARY_GROUPS.flatMap(group => group.ids.map(id => [id, group.id])));

export function groupFor(entry) {
  if (entry.url) return 'people';
  return GROUP_OF[entry.id] || 'understand';
}

function LibraryRow({ entry, onOpen, rowKey }) {
  return <li>
    <button className="library-row" type="button" data-entry={rowKey || entry.id}
      onClick={() => onOpen(entry.url ? `video/${entry.id}` : entry.id, rowKey)}>
      <span className="library-row__title">{entry.title}</span>
      {entry.hint && <span className="library-row__hint">{entry.hint}</span>}
    </button>
  </li>;
}

export default function LibraryIndex({ entries, videos, query, setQuery, topic, setTopic, onOpen, onRecord, state, today }) {
  const [reader] = useReader();
  const rawSearch = query.trim();
  const overview = !rawSearch && topic === 'all';
  const words = rawSearch.toLowerCase().split(/\s+/).filter(Boolean);
  const matching = [...entries, ...(rawSearch ? videos : [])].filter(entry =>
    (topic === 'all' || groupFor(entry) === topic) &&
    words.every(word => `${entry.title} ${entry.hint} ${entry.search || ''}`.toLowerCase().includes(word)));
  const filtered = !overview;
  const rows = (list, prefix = '') => <ul className="library-rows">{list.map(entry =>
    <LibraryRow key={entry.id} entry={entry} onOpen={onOpen} rowKey={prefix ? `${prefix}${entry.id}` : undefined} />)}</ul>;
  const ordered = group => [
    ...group.ids.map(id => matching.find(entry => entry.id === id)).filter(Boolean),
    ...matching.filter(entry => groupFor(entry) === group.id && !group.ids.includes(entry.id)),
  ];
  return <div className="library-index">
    <h1 tabIndex={-1}>Library</h1>
    <ReaderContext state={state} today={today} />
    <label className="library-search">
      <input type="search" aria-label="Search the Library" value={query} onChange={event => setQuery(event.target.value)}
        placeholder="search the library" />
    </label>
    <div className="library-topics" role="group" aria-label="Filter Library by topic">
      <button className="library-topic" type="button" aria-pressed={topic === 'all'} onClick={() => setTopic('all')}>All</button>
      {LIBRARY_GROUPS.map(group => <button className="library-topic" key={group.id} type="button"
        aria-pressed={topic === group.id} onClick={() => setTopic(group.id)}>{group.title}</button>)}
    </div>
    {filtered && <div className="library-filter-status">
      <p className="library-result-count num" role="status">{matching.length} {matching.length === 1 ? 'result' : 'results'}</p>
      <button className="margin-link" type="button" onClick={() => { setQuery(''); setTopic('all'); }}>Clear filters</button>
    </div>}
    {overview && <section className="library-group library-group--for-you" aria-labelledby="library-group-for-you">
      <h2 id="library-group-for-you" className="library-group__title">For where you are</h2>
      {rows(readerPicks(reader, state, today, entries.map(entry => entry.id)).map(id => entries.find(entry => entry.id === id)), 'for-you/')}
    </section>}
    {rawSearch && matching.length > 0 && <section className="library-group" aria-labelledby="library-search-results">
      <h2 id="library-search-results" className="library-group__title">Search results</h2>
      {rows(matching)}
    </section>}
    {!rawSearch && LIBRARY_GROUPS.map(group => {
      const list = ordered(group);
      if (!list.length) return null;
      return <section key={group.id} className="library-group" data-group={group.id} aria-labelledby={`library-group-${group.id}`}>
        <h2 id={`library-group-${group.id}`} className="library-group__title">{group.title}</h2>
        {rows(list)}
      </section>;
    })}
    {filtered && !matching.length && <p className="library-empty">Nothing in the Library matches that yet. Try a shorter word, or clear the filters.</p>}
    {overview && onRecord && <section className="library-group library-group--record" aria-labelledby="library-group-record">
      <h2 id="library-group-record" className="library-group__title">Your record</h2>
      <button className="margin-link" type="button" onClick={onRecord}>Journal, printout and notes are kept on Path →</button>
    </section>}
  </div>;
}
