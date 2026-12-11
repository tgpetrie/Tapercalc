import React, { useEffect, useRef } from 'react';
import NeuroPlate from './NeuroPlates.jsx';
import { EvidenceBadge } from './LibraryIndex.jsx';
import { LinkList } from './LibraryPrimitives.jsx';
import { sourceLink, sourceMeta } from './neuroplasticityGuides.js';
import './neuro-article.css';

const STATUS_LABELS = { early: 'early evidence', mixed: 'mixed evidence' };

// "in this guide": sans 12 label, then serif links numbered "1 · Title".
function ArticleContents({ sections }) {
  return <nav className="neuro-toc" aria-label="In this guide">
    <p className="neuro-toc__label">in this guide</p>
    <ol>
      {sections.map((section, index) => <li key={section.id}>
        <a href={`#${section.id}`}><span className="num">{index + 1}</span> · {section.title}</a>
      </li>)}
    </ol>
  </nav>;
}

// The interaction atlas: hairline rows, no fills, lowercase headers.
function InteractionMatrix({ matrix }) {
  return <div className="neuro-matrix">
    <table>
      <caption>{matrix.label}</caption>
      <thead>
        <tr>
          <th scope="col">substance</th>
          {matrix.columns.map(column => <th key={column} scope="col">{column.toLowerCase()}</th>)}
        </tr>
      </thead>
      <tbody>
        {matrix.rows.map(([name, ...cells]) => <tr key={name}>
          <th scope="row">{name}</th>
          {cells.map((cell, index) => <td key={matrix.columns[index]}
            data-column={matrix.columns[index].toLowerCase()}>{cell}</td>)}
        </tr>)}
      </tbody>
    </table>
    {matrix.footnote && <p className="neuro-matrix__note">{matrix.footnote}</p>}
  </div>;
}

// A calm escalation note: care tokens, the tier named in words, no icons.
function CareNote({ care }) {
  return <aside className="neuro-care" aria-label={care.label}>
    <p className="neuro-care__label">{care.label}</p>
    <p>{care.text}</p>
  </aside>;
}

export default function NeuroArticle({ guide, onBack, onOpenSection, relatedEntries = [] }) {
  // Opening an article moves focus to its title, so a screen reader starts at
  // the top of the new page instead of the old one.
  const headingRef = useRef(null);
  useEffect(() => { headingRef.current?.focus(); }, [guide.id]);
  const related = (guide.related || [])
    .map(id => relatedEntries.find(entry => entry.id === id))
    .filter(Boolean)
    .map(entry => ({ id: entry.id, title: entry.title, hint: entry.hint, onOpen: () => onOpenSection(entry.id) }));
  const sources = (guide.sources || []).map(source => ({
    title: source.title, url: sourceLink(source), meta: sourceMeta(source),
  }));
  return <article className="reading neuro-article" data-measure={guide.measure || 'default'}>
    <button className="back-link" type="button" onClick={onBack}>← Back to Library</button>
    <h2 ref={headingRef} tabIndex={-1}>{guide.title}</h2>
    {guide.evidence && <EvidenceBadge kind={guide.evidence} />}
    {guide.lede && <p className="neuro-article__lede">{guide.lede}</p>}
    {guide.plate && <NeuroPlate name={guide.plate} />}
    <ArticleContents sections={guide.sections} />
    {guide.sections.map((section, index) => <section key={section.id} id={section.id} className="neuro-section"
      aria-labelledby={`${section.id}-title`}>
      <h3 id={`${section.id}-title`}><span className="neuro-section__number num">{index + 1}</span> {section.title}</h3>
      {section.status && <p className="neuro-status">{STATUS_LABELS[section.status]}</p>}
      {section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
    </section>)}
    {guide.matrix && <InteractionMatrix matrix={guide.matrix} />}
    {guide.care && <CareNote care={guide.care} />}
    {guide.actions?.length > 0 && <div className="neuro-article__actions">
      {guide.actions.map(action => <button key={action.open} className="margin-link" type="button"
        onClick={() => onOpenSection(action.open)}>{action.label}</button>)}
    </div>}
    <LinkList title="Related reading" items={related} />
    <LinkList title="Sources and further reading" items={sources} />
  </article>;
}
