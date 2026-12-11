import React from 'react';
import { SourceAttribution } from './ClinicalGuide.jsx';
import { SMALL_VOLUME_ML, noteLabel, partLabel, tabletPlain } from './pieces.js';
import { tidy } from './measurement.js';

/**
 * Static field-notebook schematics and the quiet inline notes that go with them.
 * Everything here is drawn in --ink / --ink-soft / --pencil / --accent and never moves.
 */

/* ── Schematics ──────────────────────────────────────────────────────────── */

const BARREL_X = 24;
const BARREL_W = 276;
const MIN_TICK_GAP = 4;
const STRIDES = [1, 2, 5, 10, 20, 25, 50, 100];

/** Units of one graduation between heavier marks, and between numerals, for a syringe size. */
const majorUnit = size => (size <= 1 ? 0.1 : size <= 3 ? 0.5 : 1);
const labelUnit = size => (size <= 1 ? 0.2 : size <= 3 ? 0.5 : size <= 5 ? 1 : 2);

/** Oral syringe with the plunger edge sitting on the dose line. */
export function InkSyringe({ ml, size, graduation, label = 'Dose' }) {
  const count = Math.round(size / graduation);
  const perMajor = Math.max(1, Math.round(majorUnit(size) / graduation));
  const perLabel = Math.max(perMajor, Math.round(labelUnit(size) / graduation));
  const spacing = BARREL_W / count;
  const stride = STRIDES.find(step => count % step === 0 && perMajor % step === 0 && spacing * step >= MIN_TICK_GAP) ?? perMajor;
  const edge = BARREL_X + BARREL_W * ml / size;
  const x = index => BARREL_X + BARREL_W * index / count;
  const labelX = Math.min(Math.max(edge, BARREL_X + 24), BARREL_X + BARREL_W - 24);
  return <figure className="ink">
    <svg className="ink__svg syringe" viewBox="0 0 360 92" role="img"
      aria-label={`${label} plunger at ${ml} mL on a ${size} mL oral syringe with ${graduation} mL graduations`}>
      <g className="ink__line">
        <path className="ink__paper" d="M24 42H10l-4 3v4l4 3h14Z" />
        <rect className="ink__fill" x={BARREL_X} y="35" width={Math.max(0, edge - BARREL_X)} height="26" />
        <rect className="ink__paper ink__paper--open" x={BARREL_X} y="34" width={BARREL_W} height="28" rx="2" />
        <path className="ink__soft" d={`M${edge} 47.5H338`} strokeWidth="5" strokeLinecap="round" />
        <rect className="ink__solid" x={edge} y="36" width="7" height="24" rx="1" />
        <path className="ink__plain" d="M338 38v20" strokeWidth="2.5" />
        <path className="ink__plain" d={`M${BARREL_X + BARREL_W} 28v40`} />
        {Array.from({ length: count / stride + 1 }, (_, index) => {
          const step = index * stride;
          const major = step % perMajor === 0;
          return <path key={step} className={major ? 'ink__plain syringe__major' : 'ink__soft syringe__minor'} strokeWidth={major ? 1.1 : 0.7}
            d={`M${x(step)} 34v${major ? 9 : 5}`} />;
        })}
        {Array.from({ length: Math.floor(count / perLabel) + 1 }, (_, index) => {
          const step = index * perLabel;
          return <text key={step} className="ink__num" x={x(step)} y="77" textAnchor="middle">{tidy(step * graduation)}</text>;
        })}
        <path className="ink__accent" d={`M${edge} 34V24`} strokeWidth="1.4" />
        <text className="ink__label syringe__label" x={labelX} y="16" textAnchor="middle">{ml} mL</text>
      </g>
    </svg>
    <figcaption className="ink__caption syringe__scale">
      <span>{size} mL syringe</span>{' · '}<span>{graduation} mL graduations</span>
      {stride > 1 && <>{' · '}<span>Drawing ticks every {tidy(stride * graduation)} mL</span></>}
      {' · '}<span>read the plunger edge nearest the tip</span>
    </figcaption>
  </figure>;
}

/** Marked dosing cup, read with the eye level to the liquid. */
export function InkCup({ ml, label = 'Dose' }) {
  const max = ml <= 30 ? 30 : Math.ceil(ml / 10) * 10;
  const bottom = 126;
  const top = 22;
  const level = bottom - (bottom - top) * ml / max;
  // The walls lean outward going up: x runs 66→60 at the bottom and 150→156 at the top.
  const left = y => 66 - 12 * (bottom - y) / (bottom - top);
  const right = y => 134 + 12 * (bottom - y) / (bottom - top);
  const divisions = 6;
  return <figure className="ink ink--cup">
    <svg className="ink__svg" viewBox="0 0 250 150" role="img"
      aria-label={`${label}: dosing cup filled to ${ml} mL on a cup marked to ${max} mL. Read the bottom of the liquid’s curve with your eyes level to it.`}>
      <g className="ink__line">
        <path className="ink__paper" d={`M${left(top)} ${top}H${right(top)}L${right(bottom)} ${bottom}H${left(bottom)}Z`} />
        <path className="ink__fill" d={`M${left(level)} ${level}Q100 ${level + 4} ${right(level)} ${level}L${right(bottom)} ${bottom - 1}H${left(bottom)}Z`} />
        <path className="ink__plain" d={`M${left(level)} ${level}Q100 ${level + 4} ${right(level)} ${level}`} />
        {Array.from({ length: divisions + 1 }, (_, index) => {
          const y = bottom - (bottom - top) * index / divisions;
          return <g key={index}>
            <path className="ink__plain" strokeWidth="1.1" d={`M${left(y)} ${y}h${index % 2 ? 7 : 12}`} />
            {index > 0 && index % 2 === 0 && <text className="ink__num" x={right(y) + 6} y={y + 3}>{tidy(max * index / divisions)}</text>}
          </g>;
        })}
        <path className="ink__pencil" strokeDasharray="3 3" d={`M30 ${level + 4}H${left(level) + 6}`} />
        <ellipse className="ink__plain" cx="18" cy={level + 4} rx="9" ry="5" />
        <circle className="ink__solid" cx="18" cy={level + 4} r="2" />
        <text className="ink__num" x="6" y={level + 20}>eye level</text>
        <path className="ink__accent" strokeWidth="1.4" d={`M${right(level) + 4} ${level + 3}H${right(level) + 30}`} />
        <text className="ink__label" x={right(level) + 34} y={level + 7}>{ml} mL</text>
      </g>
    </svg>
    <figcaption className="ink__caption">Marked cup · read the bottom of the curve at eye level</figcaption>
  </figure>;
}

/** A scored tablet, the line to split along, and the two halves. */
export function InkTablet({ strength, scored }) {
  return <figure className="ink ink--tablet">
    <svg className="ink__svg" viewBox="0 0 300 100" role="img"
      aria-label={scored
        ? `A ${strength} mg tablet with a score line across the middle, and the two halves it splits into.`
        : `A ${strength} mg tablet without a score line. Ask a pharmacist before splitting it.`}>
      <g className="ink__line">
        <rect className="ink__paper" x="20" y="30" width="120" height="40" rx="20" />
        {scored && <path className="ink__plain" d="M80 30v40" />}
        {scored && <path className="ink__pencil" strokeDasharray="3 3" d="M80 18v10M80 72v10" />}
        <text className="ink__num" x="80" y="13" textAnchor="middle">{scored ? 'score line' : 'no score line'}</text>
        <text className="ink__num" x="80" y="94" textAnchor="middle">{strength} mg</text>
        {scored && <>
          <path className="ink__soft" d="M165 50h22m-6-5 6 5-6 5" />
          <g>
            <path className="ink__paper" d="M240 30H225a20 20 0 0 0 0 40h15Z" />
            <path className="ink__paper" d="M252 30h15a20 20 0 0 1 0 40h-15Z" />
            <text className="ink__label" x="232" y="55" textAnchor="middle">½</text>
            <text className="ink__label" x="260" y="55" textAnchor="middle">½</text>
          </g>
        </>}
      </g>
    </svg>
    <figcaption className="ink__caption">{scored ? 'Split along the score line, with a pill splitter' : 'Without a score line, ask before splitting'}</figcaption>
  </figure>;
}

/* ── Notes ───────────────────────────────────────────────────────────────── */

export const NOTES = {
  liquid: [
    'Use an oral syringe or a marked dosing cup, never a kitchen spoon. Spoons vary a lot in how much they hold.',
    'Hold it level at eye height. Read the flat edge of the plunger nearest the tip, or the bottom of the liquid’s curve in a cup.',
    'Check the bottle label for the concentration in mg/mL. Measure again if it ever changes.',
  ],
  concentration: c => `The label should read ${c} mg/mL, the concentration this plan uses. If it reads differently, the mL amounts here are wrong for that bottle.`,
  small: ml => `${ml} mL is a small volume. Ask your pharmacist to show you the exact line on your syringe and to confirm it can be measured reliably.`,
  capacity: size => `This is more than your ${size} mL syringe holds. Ask your pharmacist how to measure it.`,
  tablet: [
    'Ask your prescriber or pharmacist before splitting any tablet. A score line alone doesn’t mean it is safe to split.',
    'Split one dose at a time, or a few days at a time. Cut tablets can crumble and take up moisture, so don’t cut a large batch ahead.',
  ],
  unknown: 'Not sure which kind of tablet you have? Ask whether it is immediate-release. Extended-release tablets and capsules should not be split.',
  blocked: 'This dose needs a split, but extended- or modified-release tablets and capsules should not be split or opened unless your prescriber or pharmacist says so. Ask about another strength or a liquid.',
};

const SPLIT_LABEL = 'Needs a split · ask first';

/** The notes that apply to one breakdown, in reading order. */
export function notesFor(breakdown) {
  const notes = [];
  const { form } = breakdown;
  if (breakdown.liquid) {
    notes.push(...NOTES.liquid);
    if (form.concentration > 0) notes.splice(2, 1, NOTES.concentration(form.concentration));
    if (breakdown.smallVolume != null) notes.push(NOTES.small(breakdown.smallVolume));
    if (breakdown.overCapacity) notes.push(NOTES.capacity(form.syringeSize));
  }
  if (breakdown.split || breakdown.blocked) {
    if (breakdown.blocked) notes.push(NOTES.tablet[0], NOTES.blocked);
    else {
      notes.push(...NOTES.tablet);
      if (breakdown.kind === 'unknown') notes.push(NOTES.unknown);
    }
  }
  return notes;
}

/** One quiet line for a dose part: "Morning  1 × 5 mg + ½ × 5 mg". */
export function PieceLine({ part, showSlot = true }) {
  const text = partLabel(part);
  const plain = part.tablet ? tabletPlain(part.tablet) : '';
  return <p className="pieces__line num">
    {showSlot && part.slot && <span className="pieces__slot">{part.slot}</span>}
    {text && <span className="pieces__what" title={plain || undefined}>{text}</span>}
    {part.tablet?.blocked && <span className="pieces__flag">{SPLIT_LABEL}</span>}
  </p>;
}

export function PieceLines({ breakdown }) {
  return <div className="pieces">
    {breakdown.parts.map((part, index) => <PieceLine key={part.slot || index} part={part} />)}
  </div>;
}

/** Figures that match the pieces: a syringe per liquid dose, a cup past syringe capacity, a tablet when split. */
export function MeasureFigures({ breakdown, liquid = true, tablet = true }) {
  const { form } = breakdown;
  const split = tablet && breakdown.split && !breakdown.blocked;
  const slotted = Boolean(breakdown.parts[0].slot);
  const liquidParts = liquid ? breakdown.parts.filter(part => part.ml > 0) : [];
  return <>
    {liquidParts.map((part, index) => {
      const label = slotted ? part.slot : form.type === 'hybrid' ? 'Liquid portion' : 'Daily total';
      return part.ml <= form.syringeSize
        ? <InkSyringe key={part.slot || index} ml={part.ml} size={form.syringeSize} graduation={form.graduation} label={label} />
        : <InkCup key={part.slot || index} ml={part.ml} label={label} />;
    })}
    {split && <InkTablet strength={form.strength} scored={breakdown.scored} />}
  </>;
}

/**
 * The inline disclosure. Native <details>: no modal, no motion.
 * `liquidFigure` is false where the syringe is already drawn beside the dose.
 */
export function MeasureNotes({ breakdown, liquidFigure = true, onOpenGuide }) {
  const label = noteLabel(breakdown);
  if (!label) return null;
  return <details className="measure-notes">
    <summary>{label}</summary>
    <div className="measure-notes__body">
      <MeasureFigures breakdown={breakdown} liquid={liquidFigure} />
      <ul>{notesFor(breakdown).map(note => <li key={note}>{note}</li>)}</ul>
      {onOpenGuide && <button className="margin-link" type="button" onClick={onOpenGuide}>Measuring liquids &amp; splitting tablets, in the Library →</button>}
    </div>
  </details>;
}

/* ── Library page ────────────────────────────────────────────────────────── */

export const MEASURING_ID = 'measuring-doses';
export const MEASURING_TITLE = 'Measuring Liquids & Splitting Tablets';

export default function MeasuringGuide({ onBack, onLiquids }) {
  return <article className="reading measuring-guide">
    <button className="back-link" type="button" onClick={onBack}>← Back to Library</button>
    <h2>{MEASURING_TITLE}</h2>
    <p>Small reductions are only as accurate as the way they are measured. These notes cover the two places that most often go wrong: reading a liquid dose, and splitting a tablet. Your pharmacist can show you either one in person, and that is worth asking for.</p>

    <h3>Measuring liquid</h3>
    <InkSyringe ml={2.4} size={3} graduation={0.1} label="Example" />
    <ul>
      <li>Use the oral syringe or marked cup that came with the medicine, not a kitchen spoon. Spoons differ a lot in how much they hold, and oral syringes are generally preferred for volumes up to 10 mL.</li>
      <li>Hold the syringe level at eye height. Read the flat edge of the plunger nearest the tip against the marks, not the rounded end or the rod.</li>
      <li>Count the marks. Check how much each small mark is worth on your syringe (often 0.1 mL on a 5 or 10 mL syringe, 0.01 to 0.05 mL on a 1 or 3 mL syringe) before you draw up.</li>
      <li>Draw to the line, then check for air bubbles. Push the plunger in slightly to clear them and read the line again.</li>
    </ul>
    <InkCup ml={15} label="Example" />
    <ul>
      <li>With a marked cup, set it on a flat surface and bend down so your eyes are level with the line. Read the bottom of the liquid’s curve.</li>
      <li>A cup suits larger volumes. For small amounts, a syringe reads more precisely.</li>
    </ul>

    <h3>Confirm the concentration</h3>
    <p>A liquid dose in mL depends entirely on its concentration, shown on the label in mg per mL. The same dose of a 1 mg/mL liquid and a 5 mg/mL liquid is a very different volume. Check the label every time a new bottle arrives, and ask your pharmacist before using any volume you worked out yourself.</p>

    <h3>Small volumes</h3>
    <p>Anything under {SMALL_VOLUME_ML} mL is hard to read by eye. Ask your pharmacist to show you the exact line on your syringe, to confirm that a syringe this size can measure it reliably, and to demonstrate it back to you. If the syringe’s marks don’t land where the plan needs, say so rather than guessing between them.</p>

    <h3>Splitting tablets</h3>
    <InkTablet strength={5} scored />
    <ul>
      <li>Ask your prescriber or pharmacist before splitting any tablet. A score line alone doesn’t mean a tablet is safe to split.</li>
      <li>Do not split extended-release or modified-release tablets, and do not open capsules, unless your prescriber or pharmacist says it is fine. Their medicine is built to release over time, and breaking them can change that.</li>
      <li>Use a pill splitter rather than a knife, and check that each half looks even.</li>
      <li>Split one dose at a time, or a few days at a time. Cut tablets can crumble and take up moisture, so avoid cutting a large batch ahead. Ask your pharmacist how long split tablets keep.</li>
    </ul>

    <aside className="caution">Compass can only describe the pieces your plan implies. It can’t know how your tablet was made or what your pharmacist has approved. Follow the label and your pharmacist’s instructions for your own bottle.</aside>
    {onLiquids && <div className="settings__actions">
      <button className="door" type="button" onClick={onLiquids}>Liquid formulations &amp; oral syringes</button>
    </div>}
    <SourceAttribution links={[
      ['FDA: Tablet splitting', 'https://www.fda.gov/drugs/buying-using-medicine-safely/tablet-splitting'],
      ['MedlinePlus: Liquid medication administration', 'https://medlineplus.gov/ency/article/002209.htm'],
      ['FDA/NCPDP: Dosing devices for oral liquid prescriptions', 'https://www.fda.gov/media/88498/download'],
    ]} />
  </article>;
}
