import { EvidenceBadge } from './LibraryIndex.jsx';
import React from 'react';
import './clinical-guide.css';

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, vectorEffect: 'non-scaling-stroke' };

function NiceVisual() {
  return <div className="clinical-visual clinical-visual--split">
    <figure>
      <svg viewBox="0 0 360 190" role="img" aria-labelledby="nice-loop-title nice-loop-desc">
        <title id="nice-loop-title">Flexible pacing loop</title>
        <desc id="nice-loop-desc">Plan a small change, observe, review together, then hold, adjust, or continue.</desc>
        <g style={line}>
          <path d="M180 35C260 35 305 70 305 103s-45 52-92 55" />
          <path d="M213 158l13-8m-13 8 13 7" />
          <path d="M180 158C100 158 55 135 55 102s45-64 92-67" />
          <path d="M147 35l-13-8m13 8-13 7" />
          <circle cx="180" cy="35" r="24" /><circle cx="305" cy="103" r="24" />
          <circle cx="180" cy="158" r="24" /><circle cx="55" cy="103" r="24" />
        </g>
        <g className="clinical-visual__labels">
          <text x="180" y="39">PLAN</text><text x="305" y="107">TRY</text>
          <text x="180" y="162">NOTICE</text><text x="55" y="107">REVIEW</text>
        </g>
      </svg>
      <figcaption>Flexible pacing loop</figcaption>
    </figure>
    <figure>
      <svg viewBox="0 0 360 190" role="img" aria-labelledby="nice-curve-title nice-curve-desc">
        <title id="nice-curve-title">Linear and proportionate reduction curves</title>
        <desc id="nice-curve-desc">Linear reductions descend in equal amounts while proportionate reductions become smaller as dose falls.</desc>
        <g style={line}><path d="M42 22v138h286" className="clinical-visual__axis" /><path d="M50 35l260 112" />
          <path d="M50 35c90 60 154 94 260 112" className="clinical-visual__accent" /></g>
        <g className="clinical-visual__labels"><text x="238" y="88">LINEAR</text><text x="205" y="140">PROPORTIONATE</text>
          <text x="42" y="178">TIME →</text><text transform="translate(15 115) rotate(-90)">DOSE</text></g>
      </svg>
      <figcaption>Same-mg versus shrinking steps</figcaption>
    </figure>
  </div>;
}

function AsamVisual() {
  return <figure className="clinical-visual">
    <svg viewBox="0 0 760 230" role="img" aria-labelledby="asam-title asam-desc">
      <title id="asam-title">Risk review and pacing overview</title>
      <desc id="asam-desc">A risk-benefit review leads to a shared plan, a small step, monitoring, and either continuation, adjustment, or a pause.</desc>
      <g style={line}>
        <path d="M95 115h92m128 0h92m128 0h92" /><path d="M174 108l13 7-13 7m220-14 13 7-13 7m220-14 13 7-13 7" />
        <rect x="20" y="70" width="155" height="90" rx="3" /><rect x="188" y="70" width="205" height="90" rx="3" />
        <rect x="408" y="70" width="205" height="90" rx="3" /><path d="M613 115h52c42 0 54 67 9 82H368c-43 0-48-27-48-37" />
        <path d="M333 173l-13-13-12 14" />
      </g>
      <g className="clinical-visual__labels"><text x="98" y="104">REVIEW</text><text x="98" y="128">BENEFIT + RISK</text>
        <text x="290" y="104">AGREE ON A</text><text x="290" y="128">SMALL NEXT STEP</text>
        <text x="510" y="104">MONITOR TIMING,</text><text x="510" y="128">SYMPTOMS + FUNCTION</text>
        <text x="515" y="215">CONTINUE · ADJUST · PAUSE</text></g>
    </svg>
    <figcaption>Review → shared plan → observe → adapt</figcaption>
  </figure>;
}

function MaudsleyVisual() {
  return <figure className="clinical-visual">
    <svg viewBox="0 0 760 300" role="img" aria-labelledby="maudsley-title maudsley-desc">
      <title id="maudsley-title">Receptor occupancy compared with dose</title>
      <desc id="maudsley-desc">A curved relationship shows that equal dose reductions can create larger changes in occupancy at lower doses.</desc>
      <g style={line}>
        <path d="M75 28v225h625" className="clinical-visual__axis" />
        <path d="M75 245C120 130 180 72 260 50s230-19 425-18" className="clinical-visual__accent clinical-visual__curve" />
        <path d="M545 35v200M420 43v192M295 57v178M170 116v119" className="clinical-visual__guides" />
        <path d="M170 255v15m125-15v15m125-15v15m125-15v15" />
        <path d="M536 64h18M411 82h18M286 126h18M161 220h18" className="clinical-visual__brass" />
      </g>
      <g className="clinical-visual__labels"><text x="75" y="286">LOWER DOSE</text><text x="596" y="286">HIGHER DOSE</text>
        <text transform="translate(28 200) rotate(-90)">RECEPTOR OCCUPANCY / EFFECT</text>
        <text x="440" y="113">EQUAL-MG DOSE STEPS</text><text x="440" y="135">≠ EQUAL EFFECT STEPS</text></g>
    </svg>
    <figcaption>Conceptual curve—not a personal dosing calculation</figcaption>
  </figure>;
}

function AshtonVisual() {
  return <figure className="clinical-visual">
    <svg viewBox="0 0 760 270" role="img" aria-labelledby="ashton-title ashton-desc">
      <title id="ashton-title">Windows and waves recovery trajectory</title>
      <desc id="ashton-desc">A fluctuating line trends toward more stable periods over time while still including temporary symptom waves.</desc>
      <g style={line}>
        <path d="M55 220h650" className="clinical-visual__axis" />
        <path d="M55 190c32-110 67 55 104-25s68 45 106-18 70 35 110-15 75 26 115-11 82 17 125-7 52 4 90-4" className="clinical-visual__accent clinical-visual__curve" />
        <path d="M55 74h650M55 144h650" className="clinical-visual__guides" />
      </g>
      <g className="clinical-visual__labels"><text x="55" y="248">TIME →</text><text x="78" y="66">WINDOW</text>
        <text x="174" y="137">WAVE</text><text x="506" y="104">MORE ROOM BETWEEN PEAKS</text></g>
    </svg>
    <figcaption>A non-linear pattern can still move forward</figcaption>
  </figure>;
}

const VISUALS = { nice: NiceVisual, asam: AsamVisual, maudsley: MaudsleyVisual, ashton: AshtonVisual };

export default function ClinicalGuide({ guide, onBack, onOpen }) {
  const Visual = VISUALS[guide.visual];
  return <article className="reading clinical-guide">
    <button className="back-link clinical-guide__back" type="button" onClick={onBack}>← Back to Library</button>
    <header className="clinical-guide__hero">
      <p className="clinical-guide__kicker">{guide.kicker}</p>
      <h2>{guide.title}</h2>
      <EvidenceBadge kind="guideline" />
      <p className="clinical-guide__summary">{guide.summary}</p>
      <ul className="clinical-guide__badges" aria-label="Guide scope">
        {guide.badges.map(badge => <li key={badge}>{badge}</li>)}
      </ul>
    </header>
    <Visual />
    <section className="clinical-guide__takeaways" aria-labelledby={`${guide.id}-takeaways`}>
      <p className="clinical-guide__eyebrow">THE SHORT VERSION</p>
      <h3 id={`${guide.id}-takeaways`}>What the reference changes in practice</h3>
      <div className="clinical-guide__cards">
        {guide.takeaways.map(([title, body], index) => <article key={title} className={index % 2 ? 'is-sage' : 'is-brass'}>
          <span className="clinical-guide__number">0{index + 1}</span><h4>{title}</h4><p>{body}</p>
        </article>)}
      </div>
    </section>
    <aside className="clinical-guide__prescriber" aria-labelledby={`${guide.id}-prescriber`}>
      <div><p className="clinical-guide__eyebrow">BRING THIS TO YOUR PRESCRIBER</p>
        <h3 id={`${guide.id}-prescriber`}>Questions you can use as written</h3>
        <ul>{guide.talkingPoints.map(point => <li key={point}>“{point}”</li>)}</ul></div>
      <button className="door" type="button" onClick={() => onOpen('print-appointment')}>Open Prescriber Worksheet</button>
    </aside>
    {guide.visual === 'asam' && <section className="clinical-guide__tool-link" aria-label="Related COMPASS tool">
      <div><p className="clinical-guide__eyebrow">COMPASS EXPLORER</p><h3>Compare dose-equivalent estimates</h3>
        <p>See the VA/DoD and Ashton estimates side by side, with their uncertainty kept visible.</p></div>
      <button className="door" type="button" onClick={() => onOpen('equivalents')}>Open ASAM Dose-Equivalents Explorer</button>
    </section>}
    <footer className="clinical-guide__source">
      <p className="clinical-guide__eyebrow">SOURCE &amp; ATTRIBUTION</p>
      <dl><div><dt>Publication</dt><dd>{guide.source.name}</dd></div><div><dt>Author / organization</dt><dd>{guide.source.organization}</dd></div>
        <div><dt>Year</dt><dd>{guide.source.year}</dd></div></dl>
      <a href={guide.source.url} target="_blank" rel="noopener noreferrer">Read official source ↗</a>
      <p>COMPASS provides an educational synthesis, not medical advice or a substitute for individualized care.</p>
    </footer>
  </article>;
}
