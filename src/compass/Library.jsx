import React, { useEffect, useRef, useState } from 'react';
import WeatherIcon from './WeatherIcon.jsx';
import Summary from './Summary.jsx';
import { STARTER_RESOURCES, RESOURCE_CATEGORIES, filterResources } from '../data/resources.js';
import { journalEntries, prettyDate, dayNumber } from './model.js';

/**
 * Library — the field guide in your pack, and now the journal beside it.
 * A shelf, organized by the question you arrived with. Shelves wait;
 * they never badge or update themselves in your face.
 */

const SECTIONS = [
  {
    id: 'taper-support',
    title: 'Taper support',
    hint: 'tools to use on your own or with a taper coach',
    intro: 'Explore changes, keep track of what you notice, and prepare questions in one place. Work at your own pace or bring your notes to a taper coach. Review medication changes with your prescriber.',
    categories: ['Taper Support Videos', 'Support Communities'],
  },
  {
    id: 'descent',
    title: 'Understanding the descent',
    hint: 'published guidance and ways to describe a taper',
    intro: 'A linear taper takes off the same amount each time. A proportional taper takes a share of the latest dose, which makes each reduction smaller as the dose falls. The sources below explain how these patterns relate to hyperbolic tapering and how to discuss them with a prescriber.',
    categories: ['Medication / Taper Education'],
  },
  {
    id: 'waves',
    title: 'When it gets hard',
    hint: 'space for difficult days and changing symptoms',
    intro: 'If a day is difficult, you can use Today to note what changed, when it started, and what helped. Bring new or worsening symptoms to your care team so you can decide together how to respond.',
    categories: ['Daily Coping Tools'],
  },
  {
    id: 'prescriber',
    title: 'Talking with your prescriber',
    hint: 'turning your record into a better conversation',
    intro: `The most useful thing you can bring to an appointment is an honest record.
      The Path's snapshot shows your actual route — the holds, the adjustments, the
      weather — in one page. Print it, hand it over, and let the conversation start
      from reality instead of memory.`,
    categories: ['Printable Tools'],
  },
  {
    id: 'support',
    title: 'Finding support',
    hint: 'people to talk to — today if needed',
    intro: 'Find peer communities, help connecting with a professional, and urgent support. Choose the kind of help that fits today.',
    categories: ['Urgent / Crisis Support', 'Finding Professional Support', 'Support Communities'],
  },
  {
    id: 'how-compass-calculates',
    title: 'How Compass calculates',
    hint: 'the arithmetic behind the pencil, in plain language',
    intro: `The future part of your Path is a projection, recomputed every time you look
      at it. It takes your current dose, applies your chosen gradient (a percentage of
      the current dose per step), holds each step for your chosen rhythm, and stops
      pretending precision beyond a season. When reality differs — a hold, an updose,
      a pause — the pencil simply redraws from wherever you actually are. Compass
      never grades the difference between the plan and the day.`,
    categories: [],
  },
];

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
      <button className="back-link" onClick={onBack}>← the shelf</button>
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

function AllResources({ onBack }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const list = filterResources(STARTER_RESOURCES, query, category);
  return (
    <div className="reading">
      <button className="back-link" onClick={onBack}>← the shelf</button>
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
      {list.length === 0 && <p className="resource__desc">Nothing matches that. Try fewer words.</p>}
      {list.map(r => (
        <div className="resource" key={r.id}>
          <a href={r.url} target="_blank" rel="noreferrer">{r.title}</a>
          <div className="resource__desc">{r.category} · {r.description}</div>
        </div>
      ))}
    </div>
  );
}

function Section({ section, onBack, onOpenSection, onNavigate, hasRecord }) {
  const resources = STARTER_RESOURCES.filter(r => section.categories.includes(r.category));
  const isTaperSupport = section.id === 'taper-support';
  const headingRef = useRef(null);
  useEffect(() => {
    if (isTaperSupport) headingRef.current?.focus();
  }, [isTaperSupport]);

  return (
    <div className="reading">
      <button className="back-link" onClick={onBack}>← the shelf</button>
      <h2 ref={headingRef} tabIndex={isTaperSupport ? -1 : undefined}>{section.title}</h2>
      <p>{section.intro}</p>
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
          <h3 className="taper-support-resources">Videos and peer support</h3>
        </>
      )}
      {section.id === 'prescriber' && hasRecord && (
        <button className="door" onClick={() => onOpenSection('summary')}>make a one-page summary</button>
      )}
      {resources.map(r => (
        <div className="resource" key={r.id}>
          <a href={r.url} target="_blank" rel="noreferrer">{r.title}</a>
          {r.sourceType && <div className="resource__source">{r.sourceType} · {r.sourceName}</div>}
          <div className="resource__desc">{r.description}</div>
        </div>
      ))}
    </div>
  );
}

export default function Library({ state, openSection, onOpenSection, onNavigate }) {
  const section = SECTIONS.find(s => s.id === openSection);
  const noteCount = state ? journalEntries(state).filter(e => e.note).length : 0;
  return (
    <div className="page library">
      {openSection === 'journal' && state ? (
        <Journal state={state} onBack={() => onOpenSection(null)} />
      ) : openSection === 'summary' && state ? (
        <Summary state={state} onBack={() => onOpenSection(null)} />
      ) : openSection === 'all' ? (
        <AllResources onBack={() => onOpenSection(null)} />
      ) : section ? (
        <Section section={section} onBack={() => onOpenSection(null)} onOpenSection={onOpenSection}
          onNavigate={onNavigate} hasRecord={Boolean(state)} />
      ) : (
        <>
          <h1>Library</h1>
          <ul className="shelf">
            {state && <li>
              <button onClick={() => onOpenSection('journal')}>
                Journal
                <span className="shelf__hint">
                  your days, weather, and notes{noteCount > 0 ? ` — ${noteCount} ${noteCount === 1 ? 'note' : 'notes'} so far` : ''}
                </span>
              </button>
            </li>}
            {state && <li>
              <button onClick={() => onOpenSection('summary')}>
                One-page summary
                <span className="shelf__hint">your record on a single page, to print or bring to an appointment</span>
              </button>
            </li>}
            <li>
              <button onClick={() => onOpenSection('all')}>
                All resources
                <span className="shelf__hint">search everything in the library — {STARTER_RESOURCES.length} so far</span>
              </button>
            </li>
            {SECTIONS.map(s => (
              <li key={s.id}>
                <button onClick={() => onOpenSection(s.id)}>
                  {s.title}
                  <span className="shelf__hint">{s.hint}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export { SECTIONS };
