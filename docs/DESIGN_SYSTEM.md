# Compass — Quiet Field Notebook

A taper planner that reads like a calm notebook. One column of serif text on warm paper, hairline rules, one sage wash per screen, and a quiet page dock: a bottom bar on wide screens, one small dot on phones. Everything else is a deviation.

Sources: four screenshots (Today, Path, Plan / "Map table", Library). The mark (added 2026-12-10) is the scored tablet with the route across it, from "Compass Logo" B1·S3 in Claude Design, set before the "Compass" serif wordmark at 18–19px. Use `src/compass/Logo.jsx` (themed) or `public/logo.svg`. It holds still in the app except in the start dialog, where it inks itself once (still under reduced motion), and no other mark is drawn.

Files (in `design-system/`): `tokens.css` (all tokens, 3 themes) · `styles.css` (imports tokens) · `Compass Specimen.dc.html` (live specimen) · `Compass Home.dc.html` (public home, desktop + mobile). The app maps these tokens in `src/compass/compass.css`.

---

## 1. Themes

Set `data-theme="light" | "dark" | "nightstand"` on `<html>`. Components only reference semantic tokens, never hex.

| token | light | dark | nightstand | use |
|---|---|---|---|---|
| `--paper` | #F4EFE4 | #262622 | #15120E | page |
| `--paper-2` | #EFE9DB | #2E2E29 | #1A1611 | dock, callout, hold button |
| `--paper-recess` | #EBE5D6 | #22221E | #120F0C | inputs, search |
| `--wash` / `--wash-line` | #E3E6D6 / #CBD2BC | #2C322D / #3E4840 | #1C1913 / #29241C | Current route summary |
| `--ink` | #2E2A24 | #E6E0D3 | #BBA785 | titles, body |
| `--ink-2` | #5A5349 | #C1B9AA | #A08D6D | secondary serif, labels |
| `--ink-3` | #6B6357 | #A69E8F | #917F63 | sans metadata |
| `--pencil` | #8F8574 | #857E70 | #6B5E4A | dashed future line only (not text) |
| `--line` / `--line-strong` | #D9D0BD / #C6BBA4 | #3A3933 / #4A4840 | #262019 / #2F281F | hairlines / input + dock edges |
| `--accent` | #3E5E66 | #94B2AE | #A39A78 | "Resting until…", selected option border, reviewed tag |
| `--sage` / `--sage-ring` | #4B6656 / #A7B6A4 | #91AF98 / #55685A | #938F6C / #3E3B2D | YOU ARE HERE |
| `--care` / `--care-wash` / `--care-line` | #8A4A30 / #F0E3D6 / #DCC0A8 | #DBAA8D / #352B25 / #5A4335 | #C8956E / #211810 / #3A2A1D | escalation only |
| `--shadow-float` | 0 6 20 rgba(70,56,34,.08) | 0 6 20 rgba(0,0,0,.22) | none | dock + route callout only |

- **Dark** is warm stone, not black. No gold, brass, or glow.
- **Nightstand** stays below ~8:1 contrast on purpose. No bright borders, no shadows, and the hold button ring drops to `--ink-3`. Auto-suggest it between 23:00 and 05:00; never switch without asking.
- The Plan screenshot shows a cooler sage-grey page (#E8E8DF). Treat that as Plan's page in light theme only if you need to match it exactly; the default is `--paper`.

## 2. Typography

```
--font-serif: "Palatino Linotype", Palatino, "Book Antiqua", "URW Palladio L", P052, Georgia, serif;
--font-sans:  "Segoe UI", "Source Sans 3", "Gill Sans", Seravek, system-ui, sans-serif;
```
Serif = anything you read. Sans = anything you scan. Weight 400 everywhere (sans may use 500 for the active dock item, nothing else). No italics for emphasis; reword instead.

| role | font | size / line-height | example |
|---|---|---|---|
| display | serif | 40/1.2 (32 mobile) | Plan and track your taper. (public home only) |
| dose | serif | 26/1.3 | 6 mg today |
| lede | serif | 22/1.4, second line in `--ink-2` | 6 mg this morning. / Hold week — nothing changes until Monday. |
| page title | serif | 22/1.3 | Library, Map table |
| section | serif | 18/1.3, 1px `--line` under, 10px gap | Current route |
| row heading | serif | 17/1.35 | Understanding the descent |
| body | serif | 16/1.6 | reading text in washes and articles |
| ui | sans | 14/1.45 | form labels, dock, text links |
| meta | sans | 13/1.45 `--ink-3` | row subtext, "Diazepam · set out at 10 mg…" |
| small | sans | 12/1.45 `--ink-3` | fine print, tags, table headers |
| marker | sans | 13, +0.12em, uppercase | DAY 214 · YOU ARE HERE · AROUND JANUARY 19 · PENCIL |

The marker is the only uppercase style. It names a place in time. Max one per view (the route callout counts separately). Never use it for section headers, stats, or buttons.

## 3. Layout

- Single centered column. `--measure: 560px` (Today, Path, Library); `--measure-wide: 640px` (Plan, articles with tables).
- Outer margin `--gutter` 24px mobile, `--gutter-desktop` 48px. Page top `--page-top` 40px.
- Bottom clearance for the dock: `calc(96px + env(safe-area-inset-bottom))` under the bottom bar, `calc(80px + env(safe-area-inset-bottom))` under the phone dot (§4.5).
- Spacing: 4, 8, 12, 16, 20, 24, 32, 40, 56, 80. Row vertical padding 14px. Between sections 40–56px.
- Today is vertically composed with large empty space above and below; do not fill it.
- Tablet / split views: two measures side by side with a 1px `--line` vertical rule between, never panels with backgrounds.

## 4. Core primitives (the only six)

1. **Hairline list row** — `a` block, padding 14px 3px, `border-bottom: 1px solid var(--line)`. Serif 17 title, sans 13 subtext 3px below. Hover: background `--paper-2`. No chevrons, icons, counts in bubbles, or boxes.
2. **Sage summary wash** (never on Today; see §10) — `--wash` fill, 1px `--wash-line`, radius 10, padding 24px 22px, gap 12. No shadow. Contents: dose (serif 26), sans 13 meta, serif 16 body, accent line ("Resting until…"), small fine print, one text link. One per screen.
3. **Inline form row** (inputs superseded by §10: bottom hairline on paper, no box) — flex row, label left (sans 14 `--ink-2`), control right; padding 12px 0, 1px `--line` below. Input: height 34, `--paper-recess`, 1px `--line-strong`, radius 6, padding 0 10, value right-aligned, sans 14. Units in sans 13 `--ink-3` after the input ("mg — 0 means all the way down"). Focus: border `--accent`. **Method option**: radius 8, 1px `--line-strong`, padding 14 18; selected = `--wash` fill + 1.5px `--accent` border.
4. **Route line** — past: `--ink` 2.5px stepped path (vertical = time, horizontal = cut). Here: `--sage` r6 dot inside a 1px `--sage-ring` r11 circle. Near steps: hollow 8px diamonds, 1.5px `--ink-3`, filled `--paper`. Future: `--pencil` 2px, dash 3 4, drawn as a smooth curve. Labels sans 13 `--ink-3` "Month · dose"; holds as "held 3 wks"; updoses as "↑ 8 mg" with the past segment greyed. Callout: `--paper-2`, 1px `--line-strong`, radius 8, padding 14 18, `--shadow-float`, marker line + serif 15 sentence.
5. **Page dock** — two forms, by width.
   - **Desktop and tablet (wider than 640px): bottom bar** (G, 2026-12-10) — `position: fixed; left: 0; right: 0; bottom: 0`, full width, `--paper` fill, 1px `--line` on top only, no radius, no shadow, padding `6px 12px calc(6px + env(safe-area-inset-bottom))`, items centred. It never floats over the page; every screen reserves `calc(96px + env(safe-area-inset-bottom))` below its last row. Items: sans 14 `--ink-2`, padding 8 14, radius 999, 2px transparent border; current = 2px `--focus` border. Order: Today · Path · Plan · Library · ◦ (settings).
   - **Phone (640px and narrower): one floating dot** (G, 2026-12-11, supersedes the 12-10 "never floats" rule on phones only) — a 44px `--paper` circle with 1px `--line-strong` and `--shadow-float`, fixed at the right edge (`right: 12px`, `bottom: calc(18px + env(safe-area-inset-bottom))`), holding a 10px `--sage` dot. It is the only thing that floats over content, and it is small and to the side so it covers as little as possible. Its accessible name says where you are ("Pages, now on Plan"). After each screen change a faint `--sage` ring widens and fades around the dot three times (2800ms, `--ease`), then it rests; it never loops forever. A tap opens a short list above the dot: `--paper`, 1px `--line-strong`, radius 12, `--shadow-float`, hairline rows of serif 17 (Today, Path, Plan, Library) and sans 15 Settings, current underlined. Escape, a tap elsewhere or a choice closes it. While a text or number field has focus (a phone keyboard is likely open) the dot fades out and cannot be tapped. Screens reserve `calc(80px + env(safe-area-inset-bottom))` below the last row.
   - Logged-out pages have no dock.
6. **Calm escalation** — 
   - L1 note: serif 16 between two hairlines, sans 13 label.
   - L2 check in: `--care-wash`, 1px `--care-line`, radius 10, serif 18 instruction, sans 14 list of signs joined with " · ", one text link.
   - L3 get care now: same, border 1.5px `--care`, label in `--care`, serif 20 sentence naming the signs, a filled `--care` action ("Call emergency services") and a crisis-line link. Always above everything else on the screen. No red, no flashing, no icons, no modal takeovers.

**Shared actions.** Default action is a text link: sans 14 `--ink-2`, `padding-bottom: 4px; border-bottom: 1px solid var(--line-strong)`. At most one grounded button per screen: serif 17, `--ink` fill, `--paper` text, radius 8, padding 11 22; hover opacity .88. Today's only action is the hold circle (64px, `--paper-2`, 2px `--ink-2` ring, fills with `--wash` over 1200ms while held).

## 5. Scaling primitives

- **Search** — full measure, height 40, `--paper-recess`, 1px `--line-strong`, radius 8, sans 15, placeholder lowercase ("search the library") in `--pencil`. No magnifier icon.
- **Filter pills** — sans 13 lowercase, padding 4 12, radius 999, 1px `--line-strong`, `--ink-2`. Chosen: `--paper-2` fill, `--ink` border + text. One row; horizontally scrollable on mobile. "all" resets.
- **Evidence / status tags** — inline after row subtext. Sans 12 lowercase, radius 4, padding 0 6, line-height 18, 1px border. `reviewed by a clinician` uses `--accent`; `clinical guidance`, `research summary` use `--ink-2` / `--line-strong`; `lived experience` `--ink-3` / `--line`; `draft` dashed. Read time and date follow as plain sans 12.
- **Numbered steps** — grid `36px 1fr`. Serif numeral 22; serif 17 step, optional sans 13 aside. Hairline between. Current step `--ink`, done `--ink-3`, upcoming `--ink-2`. Hard-morning / grounding practices: one step per screen on mobile with "next" as a text link.
- **Disclosure** — `details` with hairlines; summary serif 17 + sans "+ / −" right-aligned in `--ink-3`.
- **Tables** — no fills, no zebra. Header sans 12 lowercase `--ink-3`, rows 9px padding with 1px `--line`, numbers right-aligned `tabular-nums`. Clinician printouts reuse this exactly, in light theme, serif headings, plus date printed and "not medical advice" line.
- **Article TOC** — "in this guide" sans 12, then serif 15 links "1 · Title"; current in `--ink`.
- **Progressive disclosure (Formulation / Tablet + Liquid helper)** — advanced options are never all open at once.
  - Collapsed: one form row. Label `How you measure it` left; right: summary in sans 14 `--ink` (`2 mg tablets + 1 mg/mL liquid`) followed by a `Change` text link. Hairlines above and below.
  - Expanded: the link reads `Done`; 2–4 form rows appear directly beneath, indented 16px, separated by hairlines (tablet strength, splitting: `whole only` / `halves are fine` pills, liquid concentration, morning/evening split). No modal, no sheet, no box. Collapse on `Done`; the summary updates.
  - Translation: every step shows the dose as a serif 17 row heading (`4.28 mg`) and, directly under it, sans 13 `--ink-3` plain instructions (`two 2 mg tablets + 0.28 mL liquid`). Spell out counts one–five, then digits. Use `and a half` / `half a 2 mg tablet` when halves are allowed. Drop the liquid part when it is zero. Round mL to 2 decimals.
  - Liquid/tablet results never become big-number tiles.

## 6. Content

- Second person, plain, unhurried. Sentences end with periods. "6 mg this morning." "Nothing here is fixed."
- Sentence case for serif; lowercase for sans helpers ("hold to mark the day", "touch the line — it remembers").
- Travel metaphor, used lightly: route, set out, resting, arrival, pencil, the road ahead.
- Uncertainty is stated: "around", "at your current pace", "if the current pace holds".
- Always say what does not change: "Past days stay recorded."
- No exclamation marks, emoji, streaks, scores, or congratulation. A hard day is recorded, not graded.
- Glyphs allowed: → (forward link), · (separator), — (aside), ↑ (updose), ◦ (settings). No icon set.

## 7. Motion

Fades and colour only: `--dur-fast` 140ms hover, `--dur` 220ms state, `--dur-slow` 480ms theme change, `--ease` cubic-bezier(.2,0,0,1). The hold fill is linear 1200ms. Respect `prefers-reduced-motion`. Never bounce, spring, parallax, scale-on-press, or follow the cursor.

Approved exception (G, 2026-12-11): on phones, choosing a page from the dock dot settles the next screen in with a 360ms fade and a small zoom (scale .965 → 1, `--ease`), and the dot's ring breathes three times after each screen change and the list opens with a 220ms fade and a 6px rise. Under `prefers-reduced-motion` the ring is still, the list appears at once and the screen change is a 160ms fade with no scale.

One approved exception (G, 2026-12-10): Library charts may reveal their lines once, left to right (1600ms, `--ease`), the first time a figure scrolls into view, followed by a fade for labels. It never loops, can be replayed only by the reader ("Draw again"), and is fully drawn under `prefers-reduced-motion` and in print. See `src/compass/LibraryChart.jsx`.

## 8. Never do this

No bento grids or dashboards · no drop-shadow cards (shadow is for the route callout only) · no corner icon badges or icon-led rows · no ALL-CAPS tracked labels beyond the marker · no metallic or gradient fills in any theme · no bouncy or cursor-chasing animation · no red sirens, toasts, or confetti · no bold serif · no pure #000 / #FFF · no second accent colour · no more than one wash and one filled button per screen.

## 9. Font note

The screenshots render in Palatino Linotype and Segoe UI (Windows). Both stacks fall back to system Palatino / Book Antiqua and Source Sans 3 (Google Fonts) elsewhere. Supply licensed webfont files if exact cross-platform rendering matters.

## 10. Form primitives, Today and Sample (G, 2026-12-09)

These win over §3–§5 where they differ. They apply to Today, Path and Plan for real custom tapers and samples alike. Banned on those screens: raw `<input type="date">`, boxed inputs, browser select chrome, a card or wash around Today's dose, and dark filled buttons. Code: `src/compass/screens.css`, `src/compass/NotebookFields.jsx` (DayStepper), `src/compass/doseContext.js`.

### Form primitives (Today, Path, Plan, for real data and samples alike)

Every input looks like something written in a notebook. These apply to every screen a person enters numbers on, so a custom taper and a sample look the same.

- **Notebook input** — sits on `--paper`, no fill, no box: `border: 0; border-bottom: 1px solid var(--action-border); border-radius: 0; min-height: 36px; padding: 4px 2px`. Sans 15 `--ink`, `tabular-nums`; numbers right-aligned; units in sans 13 `--ink-3` after the number on the same hairline, inside the field's right edge and never drawn over the input (see Number fields with a unit). Focus: bottom edge turns `--accent` (1px line plus a 1px shadow), never a glow or ring box. Textareas are the one exception: 1px `--action-border`, radius 6.
- **Inline row** — label left (sans 14 `--ink-2`), control right, 8px vertical padding, 1px `--line` below. Wrap to label-over-control below 360px.
- **Select** — the same bottom hairline, `appearance: none`, and a quiet `⌄` in `--ink-3` drawn by the row (decorative, empty alt text so it never joins the label). No browser chevron, no box.
- **Dates (DayStepper)** — never a browser date picker (`<input type="date">` is banned on these screens). Write the date in words, serif 17 (`Today, December 9` · `Yesterday, …` · `Tuesday, December 8`), with sans 14 text actions `← day` · `day →` (and `← week` · `week →` where a far date is likely) and `back to today` when it has moved. Default to today. On Today, the earlier-day stepper stays hidden behind a quiet `Log an earlier day` link.
- **Logging a dose (G, 2026-12-10)** — one full-width ink-outline button, serif 19, `I took 4.28 mg`; a single tap saves today's dose with the time now. It then fills with `--wash` left to right (about 560ms) and a `--sage` check draws itself, leaving `✓ Taken today · 4.28 mg` in the same place so nothing jumps; the entry row below carries `Edit` and `Undo`. Quiet links underneath: `Different amount or time` (opens notebook rows prefilled) and `Log an earlier day`. No checkbox. With reduced motion the filled state appears at once.
- **Text actions** — sans 14 `--ink-2`, underline in `--line-strong`; the committing action in a row uses `--ink` text. A row of actions is a flex row with 24px gaps, 44px tap height.
- **The one grounded action** — where a screen needs one (Plan's `See projection`), it is an ink outline: 1px `--ink`, transparent fill, serif 17, radius 8, padding 9 20; hover `--paper-2`. No dark slabs.
- **Sliders** — 1px `--action-border` track, 18px paper thumb with a 1.5px `--ink` ring.
- **Notes** — reassurance and level-one notes sit between two hairlines with no fill (no tinted callout boxes).

### Today's dose block

No card and no wash on Today. In order, on the paper:
1. Medication, sans 14 `--ink-3`.
2. Dose, serif 34, `today` in serif 22 `--ink-2` (`4.28 mg today`), measurable amount to two decimals.
3. The measurement in words, serif 18 `--ink-2` (`Two 2 mg tablets + 0.28 mL liquid`).
4. Where it sits, sans 14 `--ink-2`, two lines: `Down from 20 mg · Step 15 of 30` and `Next step: 3.85 mg on Monday, December 28.`
5. One serif 16 sentence only when something is different (resting, paused, a step day, record only).
6. Text actions: `See full route on Path →` · `Hold this dose longer` · `Adjust inputs on Plan →`.
7. `How you measure it` row (collapsed summary + `Change`), the syringe / tablet drawing under it, then the dose log.

Never show a dose as `recorded baseline` when a route exists; that phrase is only for a plain record with no plan.

### Sample routes

`Look around` opens Path on a realistic mid-taper sample. One hairline bar sits above every sample screen: `Sample route · Nothing here is saved.`, `Map your own taper →` and `Leave sample` on the right, and one line of samples to switch between (`SSRI tablet + liquid · Benzo hyperbolic · Rough-week hold`, the current one underlined). Sample paces stay inside the published ranges the app cites (about 10% of the current dose every 3–4 weeks) and are never presented as advice.

### Dock clearance

Every scrolling screen with the dock reserves `padding-bottom: calc(96px + env(safe-area-inset-bottom))` (80px under the phone dot) so the last row always clears the dock at rest.

### Number fields with a unit

The unit word (mg, %, days, weeks, reductions) sits after the number on the same bottom hairline, never positioned over the input, so a long unit and a long number cannot collide. The hairline belongs to the wrapper and runs under both; focus turns it `--accent`. Number and text fields show "Done" on the phone keyboard's return key, pressing it closes the keyboard (the form still submits), and a tap on plain paper away from any field closes it too. A drag to scroll does not.
