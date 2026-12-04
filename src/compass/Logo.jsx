import React from 'react';

/**
 * The Compass mark: a ring, and inside it the Line — ink above, pencil
 * below — with you at the seam. Draws itself in once when `animate` is on.
 */
export default function Logo({ size = 56, animate = false, className = '' }) {
  return (
    <svg
      className={`logo ${animate ? 'logo--draw' : ''} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="Compass"
    >
      <circle className="logo__ring" cx="32" cy="32" r="22" />
      <line className="logo__ink" x1="32" y1="12" x2="32" y2="32" />
      <line className="logo__pencil" x1="32" y1="32" x2="32" y2="52" />
      <circle className="logo__seam" cx="32" cy="32" r="4.4" />
    </svg>
  );
}

const NEEDLE_ANGLES = { today: -8, path: 0, plan: 8, library: 16 };

export function CompassMark({ direction }) {
  return <svg className="compass-mark" width="22" height="22" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" />
    <g className="compass-mark__needle" style={{ '--needle-angle': `${NEEDLE_ANGLES[direction]}deg` }}>
      <path d="m12 5.5 2.6 6.5-2.6 6.5-2.6-6.5Z" strokeLinejoin="round" />
      <path d="M9.4 12h5.2" />
    </g>
  </svg>;
}
