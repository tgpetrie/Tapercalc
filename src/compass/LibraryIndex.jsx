import React, { useState } from 'react';
import { MYTH_BUSTER_ID } from './mythBuster.js';
import { NEURO_GROUP_IDS } from './neuroplasticityGuides.js';
import ReaderContext from './ReaderContext.jsx';
import { readerPicks, useReader } from './readerContext.js';
import { BriefPlate, CurvePlate, DosePlate, WavePlate } from './FieldPlates.jsx';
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

// The field manual: five numbered chapters, each opened by a drawing. A guide
// belongs to exactly one chapter; kits and "today" lists only point at them.
export const LIBRARY_GROUPS = [
  { id: 'descent', title: 'The descent & measurement', plate: 'dose',
    intro: 'How the route is shaped, and how to measure a step precisely.',
    ids: ['descent', 'measuring-doses', 'liquid-supplies', 'equivalents', 'crossover-restoration', 'how-compass-calculates'] },
  { id: 'science', title: 'The science', plate: 'curve',
    intro: 'The guidelines, and why the last milligrams count most.',
    ids: ['guide-nice-ng215', 'guide-asam-benzodiazepine', 'guide-maudsley-hyperbolic', 'guide-ashton-manual',
      'nervous-system', 'dependence-and-addiction'] },
  { id: 'hard-days', title: 'Hard days & practices', plate: 'wave',
    intro: 'Urgent signs first, then waves, windows and what to do on the day.',
    ids: ['support', 'symptom-exercises', 'behavioral-tools', 'waves', 'vision-and-sensory-symptoms', 'persistent-symptoms'] },
  { id: 'combine', title: 'Psychedelics & combinations',
    intro: 'Interactions, blunting and timing. Check before you combine.',
    ids: [...NEURO_GROUP_IDS, 'interactions', 'benzodiazepine-supplements', 'cbd-and-tapering', 'benzodiazepine-vaccination',
      MYTH_BUSTER_ID] },
  { id: 'care', title: 'Prescribers & finding care', plate: 'brief',
    intro: 'Working with a prescriber, and finding the right one.',
    ids: ['prescriber', 'printables', 'people', 'caregivers', 'videos', 'all'] },
];
// Every row is a guide except the A–Z list of all resources.
export const LIBRARY_GUIDE_COUNT = LIBRARY_GROUPS.flatMap(group => group.ids).filter(id => id !== 'all').length;
const GROUP_OF = Object.fromEntries(LIBRARY_GROUPS.flatMap(group => group.ids.map(id => [id, group.id])));

export function groupFor(entry) {
  if (entry.url) return 'care';
  return GROUP_OF[entry.id] || 'science';
}

const KITS = [
  { n: 'I', title: 'Before you cut', ids: ['descent', 'measuring-doses', 'liquid-supplies'] },
  { n: 'II', title: 'Bringing your prescriber on board', ids: ['prescriber', 'printables', 'equivalents'] },
  { n: 'III', title: 'Riding out a wave', ids: ['waves', 'symptom-exercises', 'behavioral-tools', 'nervous-system'] },
  { n: 'IV', title: 'Neuroplasticity & psychedelics', ids: NEURO_GROUP_IDS },
];

const TODAY = [
  { id: 'now', label: 'I need help now', ids: ['support', 'people'] },
  { id: 'sleep', label: 'I can’t sleep', ids: ['symptom-exercises', 'nervous-system', 'waves'] },
  { id: 'wave', label: 'Is this a wave?', ids: ['waves', 'persistent-symptoms', 'support'] },
  { id: 'morning', label: 'Rough morning', ids: ['behavioral-tools', 'symptom-exercises', 'waves'] },
  { id: 'rush', label: 'My prescriber wants to rush', ids: ['prescriber', 'printables', 'descent'] },
  { id: 'psychedelics', label: 'Asking about psychedelics',
    ids: ['psychedelic-interaction-atlas', 'psychedelic-timing-and-integration', 'psilocybin-and-antidepressants'] },
];

const KEPT_KEY = 'compass.library.kept.v1';
function useKept() {
  const [kept, setKept] = useState(() => {
    try { const saved = JSON.parse(localStorage.getItem(KEPT_KEY) || '[]'); return Array.isArray(saved) ? saved : []; }
    catch { return []; }
  });
  const toggle = id => setKept(list => {
    const next = list.includes(id) ? list.filter(item => item !== id) : [...list, id];
    try { localStorage.setItem(KEPT_KEY, JSON.stringify(next)); } catch { /* private mode: keep it for this visit */ }
    return next;
  });
  return [kept, toggle];
}

// A brief only repeats what the guide itself says: its opening sentence, its
// section headings and, where it has one, its boundary note.
function briefFor(entry) {
  const lead = (entry.preview || entry.intro || entry.hint || '').match(/^[\s\S]*?[.!?](?=\s|$)/)?.[0] || entry.hint;
  const points = (entry.scope || (entry.topics && entry.topics !== entry.topic ? entry.topics : null) || entry.definitions || [])
    .slice(0, 3).map(item => Array.isArray(item) ? item[0] : item);
  return { lead, points, safety: entry.boundary?.text };
}

function LibraryRow({ entry, onOpen, rowKey, number, kept, onKeep }) {
  const [open, setOpen] = useState(false);
  const key = rowKey || entry.id;
  const brief = open ? briefFor(entry) : null;
  const tag = EVIDENCE_LABELS[entry.evidence];
  return <li data-numbered={number ? '' : undefined}>
    <div className="library-line">
      {number && <span className="library-line__number" aria-hidden="true">{number}</span>}
      <button className="library-row" type="button" data-entry={key}
        onClick={() => onOpen(entry.url ? `video/${entry.id}` : entry.id, rowKey)}>
        <span className="library-row__title" id={`title-${key}`}>{entry.title}</span>
        {entry.hint && <span className="library-row__hint">{entry.hint}
          {tag && <span className="library-row__tag"> · {tag}</span>}
          {kept && <span className="library-row__kept"> · kept</span>}
        </span>}
      </button>
      <button className="library-line__brief" type="button" aria-expanded={open}
        aria-describedby={`title-${key}`} onClick={() => setOpen(!open)}>{open ? '− brief' : '+ brief'}</button>
    </div>
    {brief && <div className="library-brief">
      <p>{brief.lead}</p>
      {brief.points.length > 0 && <ul>{brief.points.map(point => <li key={point}>{point}</li>)}</ul>}
      {brief.safety && brief.safety !== brief.lead && <p className="library-brief__safety"><span>safety note</span>{brief.safety}</p>}
      <button className="margin-link" type="button" aria-pressed={kept} onClick={onKeep}>{kept ? 'kept · remove' : 'keep'}</button>
    </div>}
  </li>;
}

export default function LibraryIndex({ entries, videos, query, setQuery, topic, setTopic, onOpen, onRecord, state, today }) {
  const [reader] = useReader();
  const [kept, toggleKept] = useKept();
  const [kit, setKit] = useState(null);
  const [asked, setAsked] = useState(null);
  const mode = topic === 'kept' ? 'kept' : 'all';
  const rawSearch = query.trim();
  const overview = !rawSearch && mode === 'all';
  const words = rawSearch.toLowerCase().split(/\s+/).filter(Boolean);
  const matching = [...entries, ...(rawSearch ? videos : [])].filter(entry =>
    (mode === 'all' || kept.includes(entry.id)) &&
    words.every(word => `${entry.title} ${entry.hint} ${entry.search || ''}`.toLowerCase().includes(word)));
  const find = ids => ids.map(id => entries.find(entry => entry.id === id)).filter(Boolean);
  const rows = (list, prefix = '', numbered = false) => <ul className="library-rows">{list.map((entry, index) =>
    <LibraryRow key={entry.id} entry={entry} onOpen={onOpen} rowKey={prefix ? `${prefix}${entry.id}` : undefined}
      number={numbered ? index + 1 : undefined} kept={kept.includes(entry.id)} onKeep={() => toggleKept(entry.id)} />)}</ul>;
  const ordered = group => [
    ...group.ids.map(id => matching.find(entry => entry.id === id)).filter(Boolean),
    ...matching.filter(entry => groupFor(entry) === group.id && !group.ids.includes(entry.id)),
  ];
  const question = TODAY.find(item => item.id === asked);
  const plates = {
    dose: <DosePlate />,
    curve: <CurvePlate />,
    wave: <WavePlate />,
    brief: <BriefPlate state={state} onOpen={() => onOpen(state ? 'summary' : 'print-appointment')} />,
  };
  return <div className="library-index">
    <div className="library-head">
      <h1 tabIndex={-1}>Library</h1>
      <div className="plate__choices" role="group" aria-label="Show">
        {[['all', 'All'], ['kept', 'Kept']].map(([id, label]) => <button key={id} type="button" className="plate__choice"
          aria-pressed={mode === id} onClick={() => setTopic(id)}>{label}</button>)}
      </div>
    </div>
    <ReaderContext state={state} today={today} />
    <label className="library-search">
      <input type="search" aria-label="Search the Library" value={query} onChange={event => setQuery(event.target.value)}
        placeholder="Search guides, symptoms, or measurements…" />
    </label>
    {!overview && <div className="library-filter-status">
      <p className="library-result-count num" role="status">{mode === 'kept' && !matching.length && !rawSearch
        ? 'Nothing kept yet. Open any brief and choose keep.'
        : `${matching.length} ${matching.length === 1 ? 'result' : 'results'}`}</p>
      <button className="margin-link" type="button" onClick={() => { setQuery(''); setTopic('all'); }}>Clear filters</button>
    </div>}
    {overview && <section className="library-group library-group--desk" aria-labelledby="library-group-desk">
      <h2 id="library-group-desk" className="library-group__title">On your desk</h2>
      {rows(find(readerPicks(reader, state, today, entries.map(entry => entry.id))), 'for-you/')}
      <h3 className="library-ask__title">What’s going on today?</h3>
      <div className="library-ask">
        {TODAY.map(item => <button key={item.id} type="button" className="library-ask__item"
          aria-expanded={asked === item.id} onClick={() => setAsked(asked === item.id ? null : item.id)}>{item.label}</button>)}
      </div>
      {question && <div className="library-answer">{rows(find(question.ids), `ask-${question.id}/`, true)}</div>}
    </section>}
    {overview && <section className="library-group" aria-labelledby="library-group-kits">
      <h2 id="library-group-kits" className="library-group__title">Field kits</h2>
      <ul className="library-kits">{KITS.map(item => {
        const list = find(item.ids);
        return <li key={item.n}>
          <button type="button" className="library-kit" aria-expanded={kit === item.n}
            onClick={() => setKit(kit === item.n ? null : item.n)}>
            <span className="library-kit__number" aria-hidden="true">{item.n}.</span>
            <span><span className="library-row__title">{item.title}</span>
              <span className="library-row__hint">{list.length} guides</span></span>
            <span className="library-kit__sign" aria-hidden="true">{kit === item.n ? '−' : '+'}</span>
          </button>
          {kit === item.n && <div className="library-kit__rows">{rows(list, `kit-${item.n}/`, true)}</div>}
        </li>;
      })}</ul>
    </section>}
    {rawSearch && matching.length > 0 && <section className="library-group" aria-labelledby="library-search-results">
      <h2 id="library-search-results" className="library-group__title">Search results</h2>
      {rows(matching)}
    </section>}
    {!rawSearch && LIBRARY_GROUPS.map((group, index) => {
      const list = ordered(group);
      if (!list.length) return null;
      return <section key={group.id} className="library-group library-chapter" data-group={group.id}
        aria-labelledby={`library-group-${group.id}`}>
        <div className="library-chapter__head">
          <span className="library-chapter__number" aria-hidden="true">0{index + 1}</span>
          <h2 id={`library-group-${group.id}`} className="library-chapter__title">{group.title}</h2>
          <p className="library-chapter__intro">{group.intro}</p>
        </div>
        {overview && plates[group.plate]}
        {rows(list)}
      </section>;
    })}
    {rawSearch && !matching.length && <p className="library-empty">Nothing in the Library matches that yet. Try a shorter word, or clear the filters.</p>}
    {overview && onRecord && <section className="library-group library-group--record" aria-labelledby="library-group-record">
      <h2 id="library-group-record" className="library-group__title">Your record</h2>
      <button className="margin-link" type="button" onClick={onRecord}>Journal, printout and notes are kept on Path →</button>
    </section>}
  </div>;
}
