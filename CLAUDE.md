# Compass (tapercalc)

## UI contract

`docs/DESIGN_SYSTEM.md` (the Quiet Field Notebook) is the strict UI contract.
Every screen, component and Library page follows it. Where it and an older
doc disagree, it wins; `docs/04_DESIGN_SYSTEM.md` is historical.

- Tokens: `design-system/tokens.css` holds the source values for Light, Dark
  and 3 AM Nightstand. `src/compass/compass.css` maps them onto the app's
  older names and also defines the contract names (`--paper`, `--paper-2`,
  `--ink`, `--ink-2`, `--ink-3`, `--pencil`, `--line`, `--line-strong`,
  `--accent`, `--sage`, `--care` and the type, space, radius and motion
  scales). Use the contract names in new CSS and never hard-code a colour.
- No cards, bento grids, icon badges, gradients or drop shadows (the dock and
  callout shadow are the only exceptions). Lists are hairline rows.
- Titles are the serif (Palatino stack) at weight 400. No bold serif, no
  italics for emphasis, no ALL-CAPS labels beyond the one place-in-time
  marker per view.
- Inputs are notebook fields (bottom hairline on paper, DayStepper for dates,
  never a browser date picker); Today's dose sits on the paper with no card.
  See §10 of the contract.
- One sage wash and at most one filled button per screen; everything else is
  a text link.
- Motion is fades and colour only, using `--ease` and the `--dur-*` tokens,
  and everything respects `prefers-reduced-motion`. The one exception is the
  one-time chart reveal in Library figures (contract §7).
- Escalation uses the calm `--care` tokens: no red, no icons.

## Commands

- `npm test`: unit tests (`node --test`).
- `npm run test:browser`: build, then Playwright specs in `tests/`.
- `node scripts/library-snapshot.mjs`: Library screenshots in all themes.

## Library content

Library guide data lives in `src/compass/libraryGuides.js`,
`src/compass/librarySections.js` and `src/compass/neuroplasticityGuides.js`.
Health content cites peer-reviewed primary sources, gives no dosing
instructions, and marks evidence that is early or mixed. Renamed slugs keep
working through `LIBRARY_REDIRECTS`.
