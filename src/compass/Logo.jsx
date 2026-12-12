import React from 'react';

/**
 * The Compass mark (B1·S3 in Claude Design, "Compass Logo"): a scored tablet
 * with the route across it. Ink behind you, a sage node where you are, pencil
 * ahead. Colours come from the theme tokens. It holds still unless `draw` is
 * set, when it inks itself once (the animated mark from the same design).
 * public/logo.svg and the app icons are the light version of the same drawing.
 */
export function CompassMark({ size = 28, draw = false }) {
  return <svg className={draw ? 'compass-mark compass-mark--draw' : 'compass-mark'} width={size} height={size} viewBox="7 7 106 106" aria-hidden="true" focusable="false">
    <circle className="compass-mark__tablet" cx="60" cy="60" r="50" />
    <path className="compass-mark__north" d="M60 10v9" />
    <path className="compass-mark__tick" d="M110 60h-7M60 110v-7M10 60h7" />
    <path className="compass-mark__route" pathLength="100" d="M17.4 34H42V52H50" />
    <path className="compass-mark__future" d="M66 66C72 80 81 90 94 96" />
    <path className="compass-mark__step" d="M42 30.7 45.3 34 42 37.3 38.7 34Z" />
    <path className="compass-mark__step compass-mark__step--ahead" d="M78 80.7 81.3 84 78 87.3 74.7 84Z" />
    <circle className="compass-mark__ring" cx="60" cy="60" r="10" />
    <circle className="compass-mark__here" cx="60" cy="60" r="5.5" />
  </svg>;
}
