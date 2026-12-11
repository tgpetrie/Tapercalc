import React from 'react';
import './clinical-guide.css';

const FIGURES = {
  pacing: {
    title: 'The flexible pacing loop',
    description: 'Take an agreed step and check in. If you feel steady, continue when ready. If symptoms are distressing, review them with your prescriber and consider a pause or slower pace. Reassess once you feel steadier.',
    caption: 'Check how you feel after each agreed step. A hold (a Rest Point in COMPASS) leaves room to reassess before another change.',
  },
  reductions: {
    title: 'Fixed amount vs. proportionate reductions',
    caption: 'A fixed amount makes up a larger share of what remains as the dose falls. A proportionate cut takes the same share of the current dose, so each step removes less. NICE gives separate fixed-amount guidance for gabapentinoids.',
    legend: [['brass dashed', 'Same amount each step'], ['sage', 'Same share of current dose']],
  },
  risk: {
    title: 'Risk and pace belong in the same conversation',
    description: 'Review the benefits and risks of continuing and of tapering. A manageable withdrawal risk may fit supported outpatient care. Higher or urgent risk can call for closer monitoring or a higher level of care. Reassess after each step.',
    caption: 'Most people can taper as outpatients. Your clinician may recommend closer or inpatient care if severe withdrawal is expected or there is an immediate safety concern.',
  },
  occupancy: {
    title: 'Receptor occupancy vs. dose',
    caption: 'The horizontal axis is logarithmic. The two marked intervals represent the same change in milligrams, which occupies more space on the left. In this example it also produces a larger drop in occupancy. This schematic illustrates the concept without predicting withdrawal symptoms or modeling a specific medicine.',
    legend: [['brass dashed', 'Same mg change at a lower dose'], ['sage dashed', 'Same mg change at a higher dose']],
  },
  waves: {
    title: 'Windows and waves',
    caption: 'Ashton described stretches of relief and returning symptoms. The shape is illustrative. Timing, severity, and recovery vary from person to person.',
    legend: [['brass', 'Wave · symptoms flare'], ['sage', 'Window · some relief']],
  },
};

function Trace({ d, tone, dashed, opacity }) {
  return <path d={d} className={tone ? `clinical-diagram__${tone}` : undefined}
    vectorEffect="non-scaling-stroke" opacity={opacity} strokeDasharray={dashed ? '4 4' : undefined} />;
}

function Node({ x, y, width, height = 38, tone, children }) {
  const lines = React.Children.toArray(children);
  return <g className={tone ? `clinical-diagram__${tone}` : undefined}>
    <rect x={x} y={y} width={width} height={height} rx="3" vectorEffect="non-scaling-stroke" />
    <text x={x + width / 2} y={y + height / 2 - (lines.length - 1) * 7} textAnchor="middle" dominantBaseline="central">
      {lines.map((line, index) => <tspan key={line} x={x + width / 2} dy={index ? 14 : 0}>{line}</tspan>)}
    </text>
  </g>;
}

function PacingLoop() {
  return <>
    <Node x={18} y={61} width={76} height={54}>{['Small', 'proportionate', 'step']}</Node>
    <Node x={116} y={61} width={68} height={54}>{['Check', 'in']}</Node>
    <Node x={216} y={21} width={126} height={49} tone="sage">{['Steady', 'Continue when ready']}</Node>
    <Node x={216} y={93} width={126} height={66} tone="brass">{['Distressing symptoms', 'Hold (Rest Point)', 'or slow the pace']}</Node>
    <Node x={108} y={149} width={84} height={32} tone="brass">Stabilize</Node>
    <Trace d="M94 88h22m-6-4 6 4-6 4M184 88h13" />
    <Trace d="M197 88V45h19m-6-4 6 4-6 4" tone="sage" />
    <Trace d="M197 88v38h19m-6-4 6 4-6 4M279 159v6h-87m6-4-6 4 6 4M108 165H56v-50m-4 6 4-6 4 6" tone="brass" />
  </>;
}

function RiskOverview() {
  return <>
    <Node x={18} y={61} width={90} height={62}>{['Review benefits', 'and risks']}</Node>
    <Node x={152} y={22} width={186} height={53} tone="sage">{['Manageable withdrawal risk', 'Pace with outpatient support']}</Node>
    <Node x={152} y={107} width={186} height={53} tone="brass">{['Higher or urgent risk', 'Review level of care']}</Node>
    <Trace d="M108 92h22" />
    <Trace d="M130 92V49h22m-6-4 6 4-6 4" tone="sage" />
    <Trace d="M130 92v42h22m-6-4 6 4-6 4" tone="brass" />
    <Trace d="M245 160v21H64v-58m-4 6 4-6 4 6" dashed />
    <text x="148" y="168" textAnchor="middle">Reassess after each step</text>
  </>;
}

function Axes({ yLabel, xLabel }) {
  return <>
    <Trace d="M34 39v114h302" />
    <Trace d="M34 66h302M34 95h302M34 124h302" opacity="0.28" />
    <text x="34" y="25">{yLabel}</text>
    <text x="336" y="176" textAnchor="end">{xLabel}</text>
  </>;
}

function ReductionCurves() {
  return <>
    <Axes yLabel="Dose remaining" xLabel="Agreed steps →" />
    <Trace d="M34 50h48v20h48v20h48v20h48v20h48v23h48" tone="brass" dashed />
    <Trace d="M34 50h48v20h48v16h48v13h48v10h48v8h48v7" tone="sage" />
  </>;
}

function OccupancyCurve() {
  return <>
    <Axes yLabel="Receptor occupancy" xLabel="Dose (log scale) →" />
    <Trace d="M34 146C94 144 127 137 169 105S227 53 296 46Q313 44 336 43" />
    <Trace d="M146 153v-32h50v32m0-70v38" tone="brass" dashed />
    <Trace d="M272 153V49h10v104" tone="sage" dashed />
  </>;
}

function RecoveryCurve() {
  return <>
    <Axes yLabel="Symptom intensity" xLabel="Time →" />
    <Trace d="M34 91C56 91 61 55 86 55S115 127 144 128 171 83 198 83 230 137 259 138 280 109 302 109 327 137 336 135" />
    <circle className="clinical-diagram__brass" cx="86" cy="55" r="4" vectorEffect="non-scaling-stroke" />
    <circle className="clinical-diagram__sage" cx="144" cy="128" r="4" vectorEffect="non-scaling-stroke" />
    <circle className="clinical-diagram__brass" cx="198" cy="83" r="4" vectorEffect="non-scaling-stroke" />
    <circle className="clinical-diagram__sage" cx="259" cy="138" r="4" vectorEffect="non-scaling-stroke" />
  </>;
}

const DIAGRAMS = { pacing: PacingLoop, reductions: ReductionCurves, risk: RiskOverview, occupancy: OccupancyCurve, waves: RecoveryCurve };

function ClinicalFigure({ name }) {
  const { title, description, caption, legend } = FIGURES[name];
  const Diagram = DIAGRAMS[name];
  return <figure className="clinical-figure">
    <h3>{title}</h3>
    <div className="clinical-figure__plate">
      <svg viewBox="0 0 360 198" role="img" aria-label={description || title}
        fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" strokeLinecap="round">
        <Diagram />
      </svg>
    </div>
    <figcaption>
      {legend && <ul className="clinical-figure__legend">{legend.map(([tone, label]) =>
        <li key={label}><span className={tone.split(' ').map(part => `clinical-figure__key--${part}`).join(' ')} />{label}</li>)}</ul>}
      <p>{caption}</p>
    </figcaption>
  </figure>;
}

export function SourceAttribution({ source, links = [], heading: Heading = 'h3', id }) {
  if (!source && !links.length) return null;
  return <footer className="clinical-sources" id={id}>
    <Heading>Source &amp; Attribution</Heading>
    {source && <>
      <p className="clinical-sources__title"><cite>{source.title}</cite></p>
      <p>{source.by} · {source.year}</p>
      <a href={source.url} target="_blank" rel="noreferrer">Read official source ↗</a>
    </>}
    {links.length > 0 && <ul>{links.map(([label, url]) =>
      <li key={url}><a href={url} target="_blank" rel="noreferrer">{label}</a></li>)}</ul>}
  </footer>;
}

export default function ClinicalGuide({ guide, onBack, onOpen, showEquivalents, sources }) {
  const appointmentHeading = guide.appointmentHeading || 'Bring This to Your Prescriber';
  const sections = [
    ['figures', 'Diagrams'],
    ['principles', 'Core principles'],
    ['appointment', appointmentHeading],
    ['sources', 'Source & Attribution'],
  ];
  return <article className="clinical-guide">
    <div className="clinical-guide__navigation">
      <button type="button" className="back-link" onClick={onBack}>← Back to Library</button>
    </div>
    <header className="clinical-guide__hero">
      <p className="clinical-guide__kicker">{guide.kicker}</p>
      <h2 tabIndex={-1}>{guide.heading}</h2>
      <p>{guide.intro}</p>
      <ul className="clinical-guide__scope" aria-label="Scope">
        {guide.scope.map(label => <li key={label}>{label}</li>)}
      </ul>
    </header>
    <nav className="clinical-guide__contents" aria-label="On this page">
      {sections.map(([id, label]) => <a key={id} href={`#${guide.id}-${id}`}>{label}</a>)}
    </nav>
    <section className="clinical-guide__figures" id={`${guide.id}-figures`}>
      {guide.figures.map(name => <ClinicalFigure key={name} name={name} />)}
    </section>
    <section className="clinical-guide__principles" id={`${guide.id}-principles`}>
      <h3>Core principles</h3>
      <div className="clinical-guide__takeaways">
        {guide.takeaways.map(([title, copy]) => <section key={title}>
          <h4>{title}</h4>
          <p>{copy}</p>
        </section>)}
      </div>
      {guide.id === 'guide-asam-benzodiazepine' && showEquivalents &&
        <button type="button" className="margin-link" onClick={() => onOpen('equivalents')}>Open ASAM Dose-Equivalents Explorer</button>}
    </section>
    <section className="clinical-guide__appointment" id={`${guide.id}-appointment`}>
      <h3>{appointmentHeading}</h3>
      <ul>{guide.questions.map(question => <li key={question}>“{question}”</li>)}</ul>
      <button type="button" className="margin-link" onClick={() => onOpen('print-appointment')}>Open Prescriber Worksheet</button>
    </section>
    <SourceAttribution source={guide.source} links={sources} id={`${guide.id}-sources`} />
  </article>;
}
