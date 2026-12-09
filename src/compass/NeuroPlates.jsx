import React, { useEffect, useRef, useState } from 'react';

/**
 * Ink plates for the neuroplasticity articles: monochrome anatomical drawings
 * and field-notebook schematics in the theme's own ink, pencil, accent, sage
 * and care colours. Lines draw themselves once, over 1.2s, when the plate
 * comes into view; with prefers-reduced-motion they are simply there.
 *
 * Every stroke carries pathLength="1", so one dash pattern animates any path.
 */

function useInkReveal() {
  const ref = useRef(null);
  const [drawn, setDrawn] = useState(() =>
    typeof window === 'undefined' || !window.matchMedia ? true : window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    if (drawn || !ref.current || typeof IntersectionObserver === 'undefined') {
      setDrawn(true);
      return undefined;
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setDrawn(true);
        observer.disconnect();
      }
    }, { rootMargin: '0px 0px -10% 0px' });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [drawn]);
  return [ref, drawn];
}

function Plate({ caption, label, viewBox, children }) {
  const [ref, drawn] = useInkReveal();
  return <figure className="neuro-plate" ref={ref}>
    <svg className="neuro-plate__ink" data-drawn={drawn || undefined} viewBox={viewBox} role="img" aria-label={label}>
      {children}
    </svg>
    {caption && <figcaption>{caption}</figcaption>}
  </figure>;
}

// A pyramidal neuron: apical tuft, basal dendrites, and the new spines along
// one branch. Plate for the critical-period article.
function DendritePlate() {
  return <>
    <path className="ink" pathLength="1" d="M160 34 C160 70 158 96 152 118" />
    <path className="ink" pathLength="1" d="M160 34 C132 48 112 44 96 30" />
    <path className="ink" pathLength="1" d="M160 34 C190 48 212 44 228 28" />
    <path className="ink" pathLength="1" d="M96 30 C84 20 72 18 60 22" />
    <path className="ink" pathLength="1" d="M228 28 C240 18 254 16 266 22" />
    <path className="ink" pathLength="1" d="M152 118 L136 150 L168 150 Z" />
    <path className="ink" pathLength="1" d="M136 150 C112 158 96 172 86 192" />
    <path className="ink" pathLength="1" d="M168 150 C194 158 212 174 222 196" />
    <path className="pencil" pathLength="1" d="M152 150 C151 186 150 214 150 238" />
    <path className="pencil" pathLength="1" d="M150 238 C150 252 146 262 138 270" />
    <g className="accent-stroke">
      <path pathLength="1" d="M160 34 C166 26 176 24 182 28" />
      <path pathLength="1" d="M150 56 C142 50 134 50 128 54" />
      <path pathLength="1" d="M156 78 C164 72 174 72 180 76" />
      <path pathLength="1" d="M148 98 C140 93 131 93 125 97" />
      <path pathLength="1" d="M114 38 C112 28 114 20 120 14" />
      <path pathLength="1" d="M210 36 C212 26 210 18 204 12" />
    </g>
    <path className="hair" pathLength="1" d="M40 258 L280 258" />
  </>;
}

// A synapse with its receptor field, and beside it the same field thinned:
// the receptor account of blunted effects.
function ReceptorPlate() {
  return <>
    <path className="ink" pathLength="1" d="M58 26 C58 60 62 82 74 96" />
    <path className="ink" pathLength="1" d="M74 96 C86 108 96 112 110 112" />
    <path className="ink" pathLength="1" d="M110 112 C96 128 88 146 88 168" />
    <path className="hair" pathLength="1" d="M34 120 L134 120" />
    <g className="sage-stroke">
      <path pathLength="1" d="M44 132 L44 146" />
      <path pathLength="1" d="M62 132 L62 146" />
      <path pathLength="1" d="M80 132 L80 146" />
      <path pathLength="1" d="M98 132 L98 146" />
      <path pathLength="1" d="M116 132 L116 146" />
    </g>
    <path className="ink" pathLength="1" d="M226 26 C226 60 222 82 210 96" />
    <path className="ink" pathLength="1" d="M210 96 C198 108 188 112 174 112" />
    <path className="ink" pathLength="1" d="M174 112 C188 128 196 146 196 168" />
    <path className="hair" pathLength="1" d="M150 120 L250 120" />
    <g className="sage-stroke">
      <path pathLength="1" d="M160 132 L160 142" />
      <path pathLength="1" d="M196 132 L196 142" />
      <path pathLength="1" d="M232 132 L232 142" />
    </g>
    <g className="pencil">
      <path pathLength="1" d="M142 40 L142 176" />
    </g>
  </>;
}

// A notebook seesaw: GABA on one side, glutamate on the other, and the burst
// after an NMDA block.
function BalancePlate() {
  return <>
    <path className="ink" pathLength="1" d="M40 126 L250 100" />
    <path className="ink" pathLength="1" d="M145 113 L145 164" />
    <path className="hair" pathLength="1" d="M112 164 L178 164" />
    <g className="sage-stroke">
      <path pathLength="1" d="M58 122 L58 94" />
      <path pathLength="1" d="M50 100 L58 90 L66 100" />
    </g>
    <g className="accent-stroke">
      <path pathLength="1" d="M232 104 L232 62" />
      <path pathLength="1" d="M222 72 L232 58 L242 72" />
      <path pathLength="1" d="M198 70 C206 56 218 48 232 46" />
    </g>
    <path className="pencil" pathLength="1" d="M40 42 C78 42 96 56 110 72" />
    <path className="pencil" pathLength="1" d="M110 72 C122 86 128 92 140 94" />
  </>;
}

// Two dose-response traces: a flat sub-perceptual line and a single peak.
function DoseCurvePlate() {
  return <>
    <path className="hair" pathLength="1" d="M40 160 L270 160" />
    <path className="hair" pathLength="1" d="M40 160 L40 34" />
    <path className="sage-stroke" pathLength="1" d="M44 148 C80 144 118 150 156 146 C196 142 230 148 266 145" />
    <path className="accent-stroke" pathLength="1" d="M44 156 C90 154 112 142 136 94 C150 62 164 44 180 44 C198 44 210 72 226 116 C238 146 252 154 266 156" />
    <path className="pencil" pathLength="1" d="M180 44 L180 160" />
  </>;
}

// A schematic matrix: four rows of substances against four columns of
// medicines, with the one dangerous crossing marked in the care colour.
function AtlasPlate() {
  return <>
    <g className="hair">
      <path pathLength="1" d="M70 40 L270 40" />
      <path pathLength="1" d="M70 76 L270 76" />
      <path pathLength="1" d="M70 112 L270 112" />
      <path pathLength="1" d="M70 148 L270 148" />
    </g>
    <g className="pencil">
      <path pathLength="1" d="M110 28 L110 160" />
      <path pathLength="1" d="M150 28 L150 160" />
      <path pathLength="1" d="M190 28 L190 160" />
      <path pathLength="1" d="M230 28 L230 160" />
    </g>
    <g className="ink">
      <path pathLength="1" d="M124 54 L136 66" />
      <path pathLength="1" d="M164 90 L176 102" />
      <path pathLength="1" d="M204 54 L216 66" />
      <path pathLength="1" d="M124 126 L136 138" />
    </g>
    <g className="care-stroke">
      <path pathLength="1" d="M156 84 L196 124" />
      <path pathLength="1" d="M196 84 L156 124" />
      <path pathLength="1" d="M150 78 L202 78 L202 130 L150 130 Z" />
    </g>
  </>;
}

// A taper line: a wave, a plateau, zero, then the window afterwards.
function TimelinePlate() {
  return <>
    <path className="ink" pathLength="1" d="M40 60 C62 60 70 78 86 78 C104 78 110 98 128 98" />
    <path className="ink" pathLength="1" d="M128 98 L182 98" />
    <path className="pencil" pathLength="1" d="M182 98 C198 98 206 120 224 120 C242 120 248 142 268 142" />
    <path className="hair" pathLength="1" d="M40 160 L270 160" />
    <g className="care-stroke">
      <path pathLength="1" d="M52 44 C60 32 72 30 80 38" />
      <path pathLength="1" d="M64 26 L64 16" />
    </g>
    <g className="sage-stroke">
      <path pathLength="1" d="M136 86 L176 86" />
      <path pathLength="1" d="M136 80 L136 92" />
      <path pathLength="1" d="M176 80 L176 92" />
    </g>
    <g className="accent-stroke">
      <path pathLength="1" d="M224 134 C234 120 250 116 262 122" />
      <path pathLength="1" d="M262 122 L262 110" />
    </g>
  </>;
}

const PLATES = {
  dendrite: {
    viewBox: '0 0 320 290',
    label: 'Ink drawing of a pyramidal neuron, its dendrites branching upward with new spines marked along one branch',
    caption: 'Plate I · A cortical neuron, with the spines that grow after a single dose in rodent studies.',
    draw: DendritePlate,
  },
  receptor: {
    viewBox: '0 0 290 200',
    label: 'Two schematic synapses side by side, the second with a thinner receptor field',
    caption: 'Plate II · The receptor account: the same synapse, drawn full and drawn thinned. In people the measurements disagree.',
    draw: ReceptorPlate,
  },
  balance: {
    viewBox: '0 0 290 190',
    label: 'A seesaw with inhibition low on one side and a glutamate burst rising on the other',
    caption: 'Plate III · Inhibition and excitation on one beam. Blocking NMDA receptors tips it; a benzodiazepine taper tips it the other way.',
    draw: BalancePlate,
  },
  'dose-curve': {
    viewBox: '0 0 290 190',
    label: 'Two traces on one axis: a nearly flat line and a single tall peak',
    caption: 'Plate IV · Two traces from the same axis: a sub-perceptual dose, and a single supervised session.',
    draw: DoseCurvePlate,
  },
  atlas: {
    viewBox: '0 0 290 190',
    label: 'A notebook grid of substances against medicine groups, with one crossing boxed and crossed out',
    caption: 'Plate V · The grid, with the crossing to avoid: an MAOI meeting a serotonin reuptake inhibitor.',
    draw: AtlasPlate,
  },
  timeline: {
    viewBox: '0 0 290 190',
    label: 'A stepped line through a wave, a marked plateau, and a pencil continuation after zero',
    caption: 'Plate VI · A wave, a plateau, and the road after zero. The pencil part is not yet drawn.',
    draw: TimelinePlate,
  },
};

export default function NeuroPlate({ name }) {
  const plate = PLATES[name];
  if (!plate) return null;
  const Draw = plate.draw;
  return <Plate caption={plate.caption} label={plate.label} viewBox={plate.viewBox}>
    <Draw />
  </Plate>;
}

export { PLATES as NEURO_PLATES };
