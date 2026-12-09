# Library and Support Views

Status: in progress, December 2026. This note replaces the Library parts of
`03_INFORMATION_ARCHITECTURE.md`, `04_DESIGN_SYSTEM.md` and `17_WIREFRAMES.md`,
which describe the older engine.

Full critique and plan: the "Compass Library & support views: critique and
redesign plan" doc (Dec 6, 2026).

## Index: seven groups, named for the reader's question

| Group | Holds |
| --- | --- |
| Right now | Small steps practice, symptom exercises, urgent warning signs |
| Understand what's happening | Nervous system, waves and windows (with the wave-or-something-else triage), vision and sensory symptoms, longer recovery, dependence vs. addiction |
| Pace it with your prescriber | How tapering works, guideline summaries, crossover and nonzero targets, prescriber prep, Print Studio, equivalents, liquids, how Compass calculates |
| Check before you combine | Interactions, supplements, CBD, vaccination, Myth Buster |
| Neuroplasticity & psychedelic science | Six research articles: critical period, psilocybin with antidepressants, ketamine and GABA, microdosing vs. macrodosing, the interaction atlas, timing and integration |
| People who can help | Find Care (taper support steps, clinician directories, CBT-I therapists, peer support), caregivers, video library |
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
| 4 | Page shapes; Taper support merged into Find Care | Topic pages (done) |
| 5 | `exercise/<symptom>`, small starts, symptom exercises out of the dialog | Exercises (done) |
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
and screenshots of the index and fifteen pages in Dark, Light and Nightstand at
375 px and 1280 px.

## Neuroplasticity & psychedelic science

Six articles in `src/compass/neuroplasticityGuides.js`, rendered by
`NeuroArticle.jsx`. They replace the single psychedelics guide; its old id
(`psychedelics-and-tapering`) redirects to the first article through
`LIBRARY_REDIRECTS`, so saved links and search terms still land. Each article
carries a lede, numbered sections, per-section evidence words (early evidence,
mixed evidence), related reading and its own primary sources. The atlas adds
the interaction matrix: a hairline table at the wide measure, one hairline
block per substance on a phone, with the emergency-care note in `--care`.

Plates are inline SVG in `NeuroPlates.jsx`, drawn as monochrome ink in
`--ink`, `--pencil`, `--accent` and `--sage`. Every stroke sets
`pathLength="1"`, so one 1.2 s `stroke-dashoffset` transition traces any path
when the plate scrolls into view. Under `prefers-reduced-motion` the plate
renders drawn, with no transition.

## Exercises

Symptom exercises open as pages at `exercise/<symptom>`, not dialogs. The page
remembers where it was opened from, so Back reads "← Back to Symptom
Exercises" or "← Back to Library" and returns there with the Library's query,
filter and scroll intact. The hard-morning practice ("Try one small start")
lives with the exercises and shows all three starts on the page, rather than
behind a selector on the therapies page.
