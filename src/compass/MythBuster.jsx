import React, { useState } from 'react';
import { SourceAttribution } from './ClinicalGuide.jsx';
import { LIBRARY_GUIDES } from './libraryGuides.js';
import { NEUROPLASTICITY_GUIDES } from './neuroplasticityGuides.js';
import { factChecksForVerdict, MYTH_BUSTER_TITLE, VERDICT_LABELS } from './mythBuster.js';
import './myth-buster.css';

// A card can point at any Library guide, the neuroplasticity articles included.
const RELATED_GUIDES = [...LIBRARY_GUIDES, ...NEUROPLASTICITY_GUIDES];

function RelatedGuide({ id, onOpen }) {
  const guide = RELATED_GUIDES.find(item => item.id === id);
  return <button type="button" className="margin-link" onClick={() => onOpen(guide.id)}>{guide.title}</button>;
}

function FactCheck({ card, onOpen }) {
  return <article className="myth-card">
    <h3>{card.title}</h3>
    <span className="myth-verdict" data-verdict={card.verdict}>{VERDICT_LABELS[card.verdict]}</span>
    {card.claim && <p className="myth-card__claim">{card.claim}</p>}
    <p>{card.bottomLine}</p>
    {card.related && <RelatedGuide id={card.related} onOpen={onOpen} />}
    <details>
      <summary>Why people believe this, what guidance says, and what to ask</summary>
      <div className="myth-card__drawer">
        <div><h4>Why people believe this</h4><p>{card.why}</p></div>
        <div><h4>What clinical guidance says</h4>{card.guidance.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</div>
        <div><h4>Questions for your prescriber</h4><p>{card.question}</p></div>
        <SourceAttribution links={card.sources} heading="h4" />
      </div>
    </details>
  </article>;
}

export default function MythBuster({ onBack, onOpen }) {
  const [verdict, setVerdict] = useState('all');
  const cards = factChecksForVerdict(verdict);

  return <article className="clinical-guide myth-buster">
    <div className="clinical-guide__navigation">
      <button className="back-link" type="button" onClick={onBack}>← Back to Library</button>
    </div>
    <header className="clinical-guide__hero">
      <h2 tabIndex={-1}>{MYTH_BUSTER_TITLE}</h2>
    </header>
    <div className="myth-buster__filters" role="group" aria-label="Filter by verdict">
      {Object.entries(VERDICT_LABELS).map(([id, label]) => <button key={id}
        className={verdict === id ? 'chip is-chosen' : 'chip'} type="button"
        aria-pressed={verdict === id} onClick={() => setVerdict(id)}>{label}</button>)}
    </div>
    <p className="myth-buster__count" role="status">{cards.length} {cards.length === 1 ? 'fact-check' : 'fact-checks'}</p>
    <div className="myth-buster__cards">
      {cards.map(card => <FactCheck key={card.id} card={card} onOpen={onOpen} />)}
    </div>
  </article>;
}
