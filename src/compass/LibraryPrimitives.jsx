import React, { useId } from 'react';
import { CrisisSupport } from './Safety.jsx';
import { URGENT_TIERS } from './safetyData.js';
import './library-primitives.css';

/**
 * Shared layouts for Library pages. Each one carries meaning through type,
 * spacing and order rather than tinted boxes or coloured left borders, so the
 * same markup holds in Dark, Light, Nightstand and print.
 */

// One or two sentences that frame the page: lede-sized, set off by space and a hairline.
export function BottomLine({ title, label, children }) {
  return <aside className="library-bottom-line" aria-label={label || title}>
    {title && <h3>{title}</h3>}
    <p>{children}</p>
  </aside>;
}

// Urgent warning signs as labelled tiers, most urgent first. The tier name is
// printed in words, with no icon and no colour to carry the meaning.
export function EscalationList({ heading = 'Urgent Warning Signs' }) {
  const id = useId();
  return <section className="library-escalation" aria-labelledby={id}>
    <h3 id={id}>{heading}</h3>
    <ol className="library-escalation__tiers">
      {URGENT_TIERS.map(tier => <li key={tier.level} data-level={tier.level}>
        <p className="library-escalation__tier">{tier.label}</p>
        <p><strong>{tier.action}</strong> {tier.signs}</p>
      </li>)}
    </ol>
    <CrisisSupport />
  </section>;
}

// Terms beside their definitions; stacked on narrow screens.
export function DefinitionList({ items }) {
  return <dl className="library-definitions">
    {items.map(([term, definition]) => <div key={term}>
      <dt>{term}</dt>
      <dd>{definition}</dd>
    </div>)}
  </dl>;
}

// Numbered steps, one action each.
export function StepList({ steps, label }) {
  return <ol className="library-steps" aria-label={label}>
    {steps.map(step => <li key={step.title}>
      <h3>{step.title}</h3>
      <p>{step.description}</p>
      {step.action}
    </li>)}
  </ol>;
}

// One row per substance or item: what is documented, how strong the evidence
// is (in words), and where it comes from.
export function ReferenceRows({ rows }) {
  return <div className="library-reference">
    {rows.map(row => <ReferenceRow key={row.name} row={row} />)}
  </div>;
}

function ReferenceRow({ row }) {
  const id = useId();
  return <section aria-labelledby={id}>
    <h3 id={id}>{row.name}</h3>
    {row.evidence && <p className="library-reference__evidence">{row.evidence}</p>}
    <p>{row.text}</p>
    {row.links?.length > 0 && <ul className="library-reference__sources" aria-label={`Sources for ${row.name}`}>
      {row.links.map(([title, url]) => <li key={url}><a href={url} target="_blank" rel="noreferrer">{title}</a></li>)}
    </ul>}
  </section>;
}

// A titled list of links. Items are { title, hint?, onOpen } for pages in
// Compass, or { title, url, meta?, description? } for outside sources.
export function LinkList({ title, items }) {
  const id = useId();
  if (!items.length) return null;
  return <section className="library-links" aria-labelledby={id}>
    <h3 id={id}>{title}</h3>
    <ul>
      {items.map(item => <li key={item.url || item.id || item.title}>
        {item.url
          ? <a href={item.url} target="_blank" rel="noreferrer">{item.title}</a>
          : <button type="button" className="library-links__open" onClick={item.onOpen}>{item.title}</button>}
        {item.hint && <span className="library-links__hint">{item.hint}</span>}
        {item.meta && <span className="library-links__meta">{item.meta}</span>}
        {item.description && <span className="library-links__hint">{item.description}</span>}
      </li>)}
    </ul>
  </section>;
}

const RELATED_GROUP_ORDER = ['guidance', 'library', 'tools'];
const RELATED_GROUP_LABELS = {
  guidance: 'Published guidance',
  library: 'More in the Library',
  tools: 'Tools to use',
};

// Which shelf a related item sits on: clinical guides, other Library pages,
// or a printable or tool. An item can also name its group.
export function relatedGroup(item) {
  if (RELATED_GROUP_ORDER.includes(item.group)) return item.group;
  if (String(item.id || '').startsWith('guide-')) return 'guidance';
  if (String(item.id || '').startsWith('print-')) return 'tools';
  return 'library';
}

// Related reading, in the same hairline rows as the Library index. The whole
// row opens the page. When the items span more than one shelf, each shelf
// gets a quiet label so a long list reads as two or three short ones.
export function RelatedReading({ title = 'Related reading', items }) {
  const id = useId();
  if (!items.length) return null;
  const groups = RELATED_GROUP_ORDER
    .map(key => ({ key, items: items.filter(item => relatedGroup(item) === key) }))
    .filter(group => group.items.length);
  const labelled = groups.length > 1;
  return <section className="library-related" aria-labelledby={id}>
    <h3 id={id}>{title}</h3>
    {groups.map(group => <div key={group.key} className="library-related__group">
      {labelled && <p className="library-related__label" id={`${id}-${group.key}`}>{RELATED_GROUP_LABELS[group.key]}</p>}
      <ul aria-labelledby={labelled ? `${id}-${group.key}` : id}>
        {group.items.map(item => <li key={item.id || item.title}>
          <button type="button" className="library-related__row" onClick={item.onOpen}>
            <span className="library-related__title">{item.title}</span>
            {item.hint && <span className="library-related__hint">{item.hint}</span>}
          </button>
        </li>)}
      </ul>
    </div>)}
  </section>;
}
