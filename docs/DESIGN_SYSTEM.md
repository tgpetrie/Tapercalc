# Compass — Quiet Field Notebook

A taper planner that reads like a calm notebook. One column of serif text on warm paper, hairline rules, one sage wash per screen, and a floating pill dock. Everything else is a deviation.

Sources: four screenshots (Today, Path, Plan / "Map table", Library). No logo was provided; the wordmark is "Compass" set in the serif at 18–19px. Do not draw a mark.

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
- Bottom clearance for the dock: `padding-bottom: var(--dock-clearance)` (52 + 40 + safe-area).
- Spacing: 4, 8, 12, 16, 20, 24, 32, 40, 56, 80. Row vertical padding 14px. Between sections 40–56px.
- Today is vertically composed with large empty space above and below; do not fill it.
- Tablet / split views: two measures side by side with a 1px `--line` vertical rule between, never panels with backgrounds.

## 4. Core primitives (the only six)

1. **Hairline list row** — `a` block, padding 14px 3px, `border-bottom: 1px solid var(--line)`. Serif 17 title, sans 13 subtext 3px below. Hover: background `--paper-2`. No chevrons, icons, counts in bubbles, or boxes.
2. **Sage summary wash** — `--wash` fill, 1px `--wash-line`, radius 10, padding 24px 22px, gap 12. No shadow. Contents: dose (serif 26), sans 13 meta, serif 16 body, accent line ("Resting until…"), small fine print, one text link. One per screen.
3. **Inline form row** — flex row, label left (sans 14 `--ink-2`), control right; padding 12px 0, 1px `--line` below. Input: height 34, `--paper-recess`, 1px `--line-strong`, radius 6, padding 0 10, value right-aligned, sans 14. Units in sans 13 `--ink-3` after the input ("mg — 0 means all the way down"). Focus: border `--accent`. **Method option**: radius 8, 1px `--line-strong`, padding 14 18; selected = `--wash` fill + 1.5px `--accent` border.
4. **Route line** — past: `--ink` 2.5px stepped path (vertical = time, horizontal = cut). Here: `--sage` r6 dot inside a 1px `--sage-ring` r11 circle. Near steps: hollow 8px diamonds, 1.5px `--ink-3`, filled `--paper`. Future: `--pencil` 2px, dash 3 4, drawn as a smooth curve. Labels sans 13 `--ink-3` "Month · dose"; holds as "held 3 wks"; updoses as "↑ 8 mg" with the past segment greyed. Callout: `--paper-2`, 1px `--line-strong`, radius 8, padding 14 18, `--shadow-float`, marker line + serif 15 sentence.
5. **Pill dock** — `position: fixed; bottom: calc(16px + env(safe-area-inset-bottom)); left: 50%; transform: translateX(-50%)`. `--paper-2`, 1px `--line-strong`, radius 999, padding 5, `--shadow-float`. Items: sans 14 `--ink-2`, padding 8 14, radius 999, 2px transparent border; current = 2px `--focus` border. Order: Today · Path · Plan · Library · ◦ (settings). Logged-out pages have no dock.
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

## 8. Never do this

No bento grids or dashboards · no drop-shadow cards (shadow is for the dock and route callout only) · no corner icon badges or icon-led rows · no ALL-CAPS tracked labels beyond the marker · no metallic or gradient fills in any theme · no bouncy or cursor-chasing animation · no red sirens, toasts, or confetti · no bold serif · no pure #000 / #FFF · no second accent colour · no more than one wash and one filled button per screen.

## 9. Font note

The screenshots render in Palatino Linotype and Segoe UI (Windows). Both stacks fall back to system Palatino / Book Antiqua and Source Sans 3 (Google Fonts) elsewhere. Supply licensed webfont files if exact cross-platform rendering matters.
