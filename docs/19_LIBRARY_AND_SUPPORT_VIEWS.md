# Library and Support Views

Status: in progress, December 2026. This note replaces the Library parts of
`03_INFORMATION_ARCHITECTURE.md`, `04_DESIGN_SYSTEM.md` and `17_WIREFRAMES.md`,
which describe the older engine.

Full critique and plan: the "Compass Library & support views: critique and
redesign plan" doc (Dec 6, 2026).

## Index: six groups, named for the reader's question

| Group | Holds |
| --- | --- |
| Right now | Small steps practice, symptom exercises, urgent warning signs |
| Understand what's happening | Nervous system, waves and windows (with the wave-or-something-else triage), vision and sensory symptoms, longer recovery, dependence vs. addiction |
| Pace it with your prescriber | How tapering works, guideline summaries, crossover and nonzero targets, prescriber prep, Print Studio, equivalents, liquids, how Compass calculates |
| Check before you combine | Interactions, supplements, CBD, psychedelics, vaccination, Myth Buster |
| People who can help | Find Care (with taper coaches and communities), caregivers, video library, therapies you can ask about |
| Your record | One link to Path, where Journal, Clinician Printout and Clinic Review Notes live beside the taper data; shown only with a saved record |

Rows open in one tap. A type word (Guide, Guideline summary, Tool, Practice,
Directory) replaces icon tiles and per-row badges. Filter chips use the group
names. Search covers every group. Returning from a page restores the query,
filter, scroll position and focus; clearing filters is its own action.

## Rules for these views

- No coloured left borders or tinted boxes inside `.library`. Hierarchy comes
  from type size, weight, spacing and position.
- Colour never stands in for a label. Urgency tiers print their tier name.
- Shared primitives: bottom line, escalation list (Tell your care team / Get
  checked today / Emergency care now), definition list, step list, reference
  rows, link list (Related reading, then Sources and further reading).
- Practice views never write to the record unless the person taps "Add to
  today's note". No streaks, counts or praise.
- Interactive targets are at least 44 × 44 px on phones.
- Preserved copy (listed in the plan's section 2) is kept word for word.
  `tests/library-copy.spec.js` checks it once the page shapes land.
- Page data lives in `src/compass/libraryGuides.js` and
  `src/compass/librarySections.js`. A page's actions, related reading and
  escalation level are fields on its data, not `section.id` checks in JSX.

## Phases

| Phase | Scope | Visible change |
| --- | --- | --- |
| 0 | Baseline screenshots and text, persona tap counts, role-based test helpers, this note | None |
| 1 | Page data out of `Library.jsx`, per-page fields, duplicate copy removed, route test | Duplicates removed only |
| 2 | Shared primitives, scoped to `.library` | Callouts restyled |
| 3 | Six-group index, one-tap rows | Index |
| 4 | Page shapes; Taper support merged into Find Care | Topic pages |
| 5 | `practice/<id>`, Small steps, symptom exercises out of the modal | Exercises |
| 6 | Theme pass: Nightstand rules, Light overrides removed, print check | Themes |

## Checking a phase

```sh
npm test
npm run build
COMPASS_BROWSER_EXECUTABLE=/path/to/chrome npx playwright test --trace off
npm run preview &                      # then, in another shell:
node scripts/library-snapshot.mjs /tmp/library-after
diff -r /tmp/library-before/text /tmp/library-after/text
```

`scripts/library-snapshot.mjs` writes the rendered text of every Library entry
and screenshots of the index and eight pages in Dark, Light and Nightstand at
375 px and 1280 px.
