import { SLOTS, incrementMg, isHybrid, isLiquid, measureDose, tidy } from './measurement.js';

/**
 * Piece-by-piece breakdown: turns a measured dose into the physical pieces a
 * person handles (whole tablets, split tablets, millilitres of liquid), and
 * works out which cautions apply. Pure logic; no rendering.
 */

/** Below this volume, ask the person to confirm the syringe line with a pharmacist. */
export const SMALL_VOLUME_ML = 0.5;

export const RELEASE_OPTIONS = [
  ['', 'Not sure'],
  ['immediate', 'Immediate-release tablet'],
  ['modified', 'Extended- or modified-release tablet'],
  ['capsule', 'Capsule'],
];

const MODIFIED_NAME = /\b(xr|xl|er|sr|cr|la)\b|extended|delayed|modified|controlled|sustained|enteric/i;

/**
 * Whether the tablet may be treated as splittable. An explicit choice always
 * wins; otherwise the medicine name is scanned for XR/ER/SR style markers.
 * Returns 'immediate' | 'modified' | 'capsule' | 'unknown'.
 */
export function releaseKind(form, medication = '') {
  if (form?.release === 'modified' || form?.release === 'capsule' || form?.release === 'immediate') return form.release;
  return MODIFIED_NAME.test(String(medication)) ? 'modified' : 'unknown';
}

export const mayNotSplit = kind => kind === 'modified' || kind === 'capsule';

const tabletPart = (mg, form, kind) => {
  if (!(mg > 0) || !(form?.strength > 0)) return null;
  const portions = tidy(mg / form.strength);
  const whole = Math.floor(portions + 1e-9);
  const fraction = tidy(portions - whole);
  const half = fraction === 0.5;
  const other = fraction > 0 && !half ? fraction : 0;
  const cut = half || other > 0;
  return { strength: form.strength, whole, half, other, cut, blocked: cut && mayNotSplit(kind) };
};

const fmtMl = ml => `${tidy(ml)} mL`;

/** "2 × 5 mg" · "½ × 5 mg" · "2 × 5 mg + ½ × 5 mg" */
export function tabletLabel(tablet) {
  const pieces = [];
  if (tablet.whole > 0) pieces.push(`${tablet.whole} × ${tablet.strength} mg`);
  if (tablet.half && !tablet.blocked) pieces.push(`½ × ${tablet.strength} mg`);
  if (tablet.other > 0 && !tablet.blocked) pieces.push(`${tablet.other} × ${tablet.strength} mg`);
  return pieces.join(' + ');
}

/** The same in plain English, for screen readers and the printable line. */
export function tabletPlain(tablet) {
  const noun = `${tablet.strength} mg tablet`;
  const pieces = [];
  if (tablet.whole > 0) pieces.push(`${tablet.whole} whole ${noun}${tablet.whole === 1 ? '' : 's'}`);
  if (tablet.half && !tablet.blocked) pieces.push(`half of a ${noun}`);
  if (tablet.other > 0 && !tablet.blocked) pieces.push(`${tablet.other} of a ${noun}`);
  return pieces.join(' and ');
}

/**
 * @returns {null | {
 *   parts: Array<{ slot: string|null, tablet: object|null, ml: number|null, mg: number }>,
 *   kind: string, liquid: boolean, split: boolean, blocked: boolean,
 *   smallVolume: number|null, overCapacity: boolean, scored: boolean, form: object
 * }}
 */
export function breakdownDose(dose, previousDose, strategy, baseline, medication = '') {
  const form = strategy?.formulation;
  const result = measureDose(dose, previousDose, strategy, baseline);
  const increment = incrementMg(form);
  if (!increment || (result.rounded == null && !result.slots)) return null;
  const kind = releaseKind(form, medication);
  const liquid = isLiquid(form);
  const hybrid = isHybrid(form);
  const dry = form.type === 'tablet' || hybrid;
  let parts;
  if (result.slots) {
    parts = SLOTS.filter(slot => result.slots[slot] > 0).map(slot => {
      const nominal = result.slots[slot];
      const mg = hybrid ? result.slotsTabletMg[slot] : tidy(Math.round(nominal / increment + 1e-10) * increment);
      const ml = liquid ? result.slotsMl[slot] : null;
      return { slot, mg, ml, tablet: dry ? tabletPart(mg, form, kind) : null };
    });
  } else {
    const mg = hybrid ? result.tabletMg : result.rounded;
    parts = [{ slot: null, mg, ml: liquid ? result.ml : null, tablet: dry ? tabletPart(mg, form, kind) : null }];
  }
  const tablets = parts.map(part => part.tablet).filter(Boolean);
  const volumes = parts.map(part => part.ml).filter(ml => ml > 0);
  const smallest = volumes.length ? Math.min(...volumes) : null;
  return {
    parts, kind, form, liquid: liquid && volumes.length > 0,
    split: tablets.some(tablet => tablet.cut),
    blocked: tablets.some(tablet => tablet.blocked),
    smallVolume: smallest != null && smallest < SMALL_VOLUME_ML ? smallest : null,
    overCapacity: Boolean(result.overCapacity),
    scored: form.scoring === 0.5,
  };
}

/** One line for a single part: "2 × 5 mg tablets + 2.4 mL liquid". Empty parts give ''. */
export function partLabel(part) {
  const bits = [];
  if (part.tablet) bits.push(tabletLabel(part.tablet));
  if (part.ml > 0) bits.push(`${fmtMl(part.ml)} liquid`);
  return bits.filter(Boolean).join(' + ');
}

/** The disclosure's trigger text, or '' when whole tablets need no notes. */
export function noteLabel(breakdown) {
  if (!breakdown) return '';
  if (breakdown.liquid && breakdown.split) return 'Pill & liquid notes';
  if (breakdown.liquid) return 'How to measure';
  if (breakdown.split || breakdown.blocked) return 'Pill notes';
  return '';
}
