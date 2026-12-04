import React from 'react';

export function InkMark({ animate = false, size = 17 }) {
  return <svg className={animate ? 'ink-mark ink-mark--new' : 'ink-mark'} aria-hidden="true"
    viewBox="0 0 20 20" width={size} height={size}>
    <path d="M4.2 10.6 8.4 14.4Q12 9 16.2 5.4" pathLength="1" vectorEffect="non-scaling-stroke" />
  </svg>;
}

export function WindowGlyph({ size = 16 }) {
  return <svg className="window-glyph" aria-hidden="true"
    viewBox="0 0 16 14" width={size} height={size * 14 / 16}>
    <path d="M2 10.5h12M4.5 8.5a3.5 3.5 0 0 1 7 0" vectorEffect="non-scaling-stroke" />
  </svg>;
}
