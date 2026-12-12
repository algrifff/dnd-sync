# proto-final layout audit

Input for the unified component library plan. It lists every layout defect found in the
click-through prototype at `docs/design/mockups/proto-final/`, measured in a real browser, with
the CSS rule or component that should own each fix.

Companion file: `demo-components.md` (component and token catalogue). Its references to D-IMG and
D-COLLIDE-1 point at the entries below.

Names of real players, Worlds and campaign content are replaced with placeholders (Player A,
World A, Character One, NPC Two, and so on), because this repository is public. The measurements
were taken with the real names, which are of similar length.

## How this was measured

- Build: the live demo at `http://127.0.0.1:8800/proto-final/index.html`, files as of
  12 December 13:51. That includes the `app.css` block at L1128–1151 that fixes the Session 45
  presence row.
- Browser: headless Edge 158, device scale 1, driven over the DevTools protocol by a checker script
  kept outside the repo.
- Coverage: 101 scenarios at 1200, 1440 and 1920 px wide. The scenarios are every route in the
  Prototype map, every menu, dialog, popover and HP popover, every Wrap-up step, the inline
  new/rename rows, the search states, the GM and Player views, the Day theme and seven stress
  scenarios with long names. The base pages were also swept at 1280, 1321, 1366, 1536 and 1680,
  which sets the upper bound of each viewport range below.
- Checks:
  - boxes clipped by an `overflow` ancestor, or pushed past the viewport;
  - text wider than its box;
  - flex rows that wrap when they should not;
  - buttons and inputs that leave their panel or dialog;
  - siblings that overlap;
  - labels that break onto two or more lines;
  - layout shift, sampled every 300 ms for up to 6.6 s while the simulated remote players type;
  - console errors.
- Every defect below was confirmed on a screenshot. The evidence numbers come from
  `getBoundingClientRect`, `clientWidth`/`scrollWidth` and computed styles at the stated width.
- `Lnnn` is a line in `app.css`. JavaScript references name the file and line.

### Severity

| Level | Meaning |
|---|---|
| High | Content is hidden, overlapped, or pushed outside its frame; a control sits outside its panel; the page scrolls sideways; layout moves on its own |
| Medium | Content is still readable but crushed: a column too narrow for its text, a one-line label on two or more lines, truncation that hides identifying text |
| Low | Cosmetic inconsistency, or a prototype-only control |

## Summary

43 entries: 42 open defects and 1 fixed. Several entries have more than one instance, listed
inside the entry. Within each category, entries are ranked by severity.

| Category | IDs | Open | High | Medium | Low |
|---|---|---|---|---|---|
| 1. Layout shift from live state | D-SHIFT-1 | 0 (1 fixed) | – | – | – |
| 2. Controls outside or crushed in their panel | D-CTRL-1 … 6 | 6 | 3 | 2 | 1 |
| 3. Content overflowing its container | D-OVF-1 … 8 | 8 | 7 | 1 | 0 |
| 4. Overlap and occlusion | D-OVL-1 … 3 | 3 | 2 | 0 | 1 |
| 5. Clipped content | D-CLIP-1, D-IMG | 2 | 0 | 2 | 0 |
| 6. Class-name collisions | D-COLLIDE-1 … 3 | 3 | 2 | 1 | 0 |
| 7. Columns too narrow for their content | D-COL-1 … 3 | 3 | 2 | 1 | 0 |
| 8. Truncation | D-TRUNC-1 … 5 | 5 | 0 | 4 | 1 |
| 9. Labels breaking onto extra lines | D-WRAP-1 … 8 | 8 | 0 | 6 | 2 |
| 10. Wrong content and script errors | D-CONTENT-1, 2 | 2 | 0 | 1 | 1 |
| 11. Theme | D-THEME-1 | 1 | 0 | 1 | 0 |
| 12. Dialogs, menus and popovers | D-POP-1 | 1 | 0 | 0 | 1 |
| **Total** | | **42** | **16** | **19** | **7** |

Most defects appear between 1200 and 1440 px, and few survive at 1920. The pattern behind them:

1. `.body` gives the sidebar a fixed 260–290 px (L84, L732), and most page grids have fixed side
   columns. The middle column takes all the loss.
2. The only breakpoint is `max-width:1320px`, split across four blocks (L731–744, L756, L760,
   L1110–1118). It narrows a few templates but never stacks a column, and later rules override
   several of its templates (D-COL-1, D-COL-3).
3. The flex and grid items in those columns have no `min-width:0`, no `flex:none` and no
   `white-space:nowrap` where they need them.

A layout primitive that stacks or collapses a side column below a container width would remove
most of categories 2, 3, 7 and 9 at once.

---

## 1. Layout shift from live state

### D-SHIFT-1 · Presence row reflows and flickers when a player types — FIXED

- **Route:** `#/session/45` (page and `#/session/45/grid`)
- **Viewport:** was 1200 and 1440; now verified stable at 1200, 1280, 1440 and 1920
- **Element:** `.loghead .meta`, `.loghead .meta .here`, `.who[data-who]`
- **What was wrong:** `.who.typing::after{content:"typing"}` (L307) widened the typing player's
  chip.
  The row had `flex-wrap:wrap` (L299), so `.here` jumped between lines 1 and 2 every time the
  simulated typer started or stopped. At 1440, `.here` moved between y 258 and y 292. At 1200,
  `.here` changed width between 362 and 385 px. In the grid view the whole header changed height
  by 34 px (233 ↔ 199), so the tabs, hint and pads below jumped with it.
- **Evidence now:** sampled 22 times, 300 ms apart, at each width. No `.loghead` descendant
  oscillates. `.meta` stays one row: 44 px tall at 1200, 1280 and 1440, 46 px at 1920. `.here`
  keeps a constant width: 142 px at 1280 and 1440, with faces only below a 640 px container;
  325 px at 1920, with names. Movement that remains on the page comes from the remote typer
  adding text above it, which is expected.
- **Owner:** fixed by L1128–1151, in particular `.loghead .meta{flex-wrap:nowrap}` (L1131) and
  `.who.typing::after{content:none}` (L1141). Typing is now a colour and outline on the face,
  `#openfor` has a fixed 9ch width, and a container query collapses the names below 640 px. The
  Presence component should keep these rules. See D-CLIP-1 for a residual defect at 1200.

---

## 2. Controls outside or crushed in their panel

### D-CTRL-1 · "Apply 7 changes and close Session 45" squeezed into a 98 px column · High

- **Route:** `#/wrapup/45`, Review step
- **Viewport:** every width from 1200 to 1680 (2–7 lines); one line only at 1920
- **Element:** `.panel.rev > .apply > div > button#applyB.applyb`
- **What is wrong:** the primary action of the Wrap-up shrinks to a narrow column and wraps one
  word per line. At 1200 it is a 221 px tall red slab.
- **Evidence:**

  | Width | Button size | Lines |
  |---|---|---|
  | 1200 | 98 × 221 px | 7 |
  | 1280 | 118 × 138 px | 4 |
  | 1366 | 116 px wide | 4 |
  | 1440 | 153 × 110 px | 3 |
  | 1536 | 202 px wide | 2 |
  | 1680 | 291 × 82 px | 2 |
  | 1920 | 298 × 54 px | 1 |

  At 1200, `.apply` is a 335 px flex row (`display:flex; justify-content:space-between`, L457). It
  holds a paragraph with `max-width:330px` (L458), a Cancel button and the Apply button. None of
  them has `flex:none` or `nowrap`, so the button absorbs the shortfall.
- **Owner:** two owners:
  - the **Button** component: a primary button must not shrink below its label
    (`white-space:nowrap; flex:none`);
  - the **action footer** pattern (`.apply`, L457): it should wrap (`flex-wrap:wrap`), or stack
    the note above the buttons when narrow.

  The root cause is the review column width, D-COL-2.

### D-CTRL-2 · Character sheet tabs run out of the sheet panel · High

- **Route:** `#/note/character-three`, all its tabs; also `hp-pop-char`
- **Viewport:** 1200 (62 px outside), 1280 (16 px outside), 1321 and 1366 (18 px); fits from 1440
- **Element:** `.sheetp > .sheet > .stabs > button[data-tab]`
- **What is wrong:**
  - "Story" sits outside the sheet's frame, under the "At the table" panel next to it.
  - "Notes" runs into the panel padding.
  - "Spells & Features" breaks onto 2 lines (85 px wide).
- **Evidence:**
  - At 1200, `.stabs` has clientWidth 351 and scrollWidth 447 (96 px over).
  - The Story button's right edge is at 865 px; the `.sheetp` panel's right edge is at 803 px.
  - At 1280, `.stabs` is 431 wide against a scrollWidth of 447.
- **Owner:** `.stabs` (L598–599) is a plain flex row with no wrap, scroll or overflow menu. It
  should become the shared **Tabs** component, with overflow handling: scroll with fade, or a
  "More" menu. Its buttons need `white-space:nowrap`.

### D-CTRL-3 · "Wrap up again" button pokes through the sealed strip's border · High

- **Route:** `#/session/45` after sealing (`session45-sealed`)
- **Viewport:** 1200
- **Element:** `.logwrap.page .log > .sealed-strip > a.btn`
- **What is wrong:**
  - The button crosses the strip's double border.
  - The text column between the seal and the button is 100 px wide:
    - "Sealed by Player A at 10:42 pm" takes 3 lines;
    - the heading "Session 45 sealed." takes 3 lines;
    - the summary breaks every 2–3 words.
- **Evidence:**
  - `.sealed-strip` has clientWidth 345 and scrollWidth 363.
  - The columns `90px 1fr auto` (L401) resolve to 90 / 100.7 / 118.5 px.
  - The button spans x 693–811; the strip's right edge is at x 794, so the button is 17 px
    outside.
- **Owner:** `.sealed-strip` (L401). It should drop the button under the text when the strip is
  under about 520 px wide. The strip inherits the narrow log column and its `margin-left:-98px`
  (L975). See D-COL-1.

### D-CTRL-4 · Uncertain-match choice buttons wrap inside the Review list · Medium

- **Route:** `#/wrapup/45`, Review step
- **Viewport:** 1200 to 1366
- **Element:** `.grp > label.itm-row > .unc > span.seg > button`
- **What is wrong:** the segmented choice ("NPC Three the apothecary" against "+ Person new") breaks
  its labels onto 2 lines inside each segment.
- **Evidence:**
  - At 1200, "NPC Three the apothecary" is 88 × 71 px on 2 lines, and "+ Person new" takes 3 lines.
  - At 1366, "NPC Three the apothecary" is 113 px wide and "+ Person new" is 86 px wide, both on 2
    lines.
- **Owner:** the **Segmented control** (`.seg`, L452 and the later `.seg` at L961): segments
  should not wrap internally. `.unc` (L451) should wrap the whole control to its own line instead.

### D-CTRL-5 · Sealed galley footer squeezes its note to a 78 px column · Medium

- **Route:** `#/wrapup/45/seal` (`wrap-sealed`), the Seal step
- **Viewport:** 1200 (78 px, 9 lines); 1440 (288 px, 3 lines); one line at 1920
- **Element:** `#galley .foot > span`, next to "Press the seal again" and "Back to the log"
- **What is wrong:** the note "This stays on the Session 45 page and becomes 'Last time' on
  Home…" shares a flex row with two buttons that keep their full width. At 1200 it is squeezed
  into one or two words per line beside them.
- **Evidence:**
  - At 1200 the span is 78 × 209 px on 9 lines.
  - The `.foot` row is 367 px wide. The buttons take 143 and 114 px.
  - The galley grid resolves to `260px 367px`.
- **Owner:** `.galley .foot{display:flex}` (L481) and the galley grid `260px 1fr` (L466). This
  is the same **action footer** pattern as D-CTRL-1: the buttons should wrap under the note when
  the row is narrow.

### D-CTRL-6 · Prototype "simulate" button row wraps · Low

- **Route:** `#/wrapup/45`, Ask step, Claude connected (`wrap-connected`)
- **Viewport:** 1200, 1440 and 1920 for the row; 1200 for the label
- **Element:** the inline-styled row in `log.js:303` holding `button.btn.ghost.sm` ("Check again")
  and `button.proto`
- **What is wrong:**
  - The two buttons stack onto 2 rows at every width.
  - At 1200 the proto button's own label takes 2 lines (290 px).
- **Evidence:** the flex row is 290 px wide and holds 2 lines.
- **Owner:** prototype-only control. Not part of the library, but the Ask panel's action row should
  use the same action-footer pattern as D-CTRL-1.

---

## 3. Content overflowing its container

### D-OVF-1 · Character stat tiles overflow the header and scroll the page sideways · High

- **Route:** `#/note/character-three`, all tabs; also `hp-pop-char`
- **Viewport:** 1200 (page scrolls sideways), 1280 to 1366 (tiles overflow, no page scroll); fits
  from 1440
- **Element:** `.charp > .chead > .cbody > .tiles2 > .tile`
- **What is wrong:**
  - The INIT tile is cut by the header frame, and the Prof tile is entirely outside it.
  - A horizontal scrollbar appears on the main column.
- **Evidence:**

  | Width | `.tiles2` clientWidth | `.tiles2` scrollWidth | Over | Main `.scroll` |
  |---|---|---|---|---|
  | 1200 | 461 | 620 | 159 px | clientWidth 849, scrollWidth 929: an 80 px horizontal scroll |
  | 1280 | 541 | 620 | 79 px | no sideways scroll |

  The tile spills are measured at 1200 in `hp-pop-char`: Init by 71 px and Prof by 159 px. At
  1366 Prof still spills by 63 px.
- **Owner:** `.tiles2{flex-wrap:nowrap}` (L1057) with `.tile.hp{min-width:268px}` (L1061) and
  `.tile{min-width:78px}` (L1058). The minimum is 268 + 4 × 78 + 4 × 10 = 620 px, wider than the
  column. A **Stat tile row** component should wrap (`flex-wrap:wrap`), or move the HP tile to its
  own row, below a container width.

### D-OVF-2 · Person header runs under the side panel · High

- **Route:** `#/note/npc-two`, the same `.nhead` on every sheeted note; also `menu-crumb`
- **Viewport:** 1200 (169 px over) to 1440 (45 px over); fits from 1536
- **Element:** `.note > article.story.sheetp > .nhead > div` (the title block)
- **What is wrong:** at 1200 these cross the article's frame and sit under the
  Relationships / Seen with panel:
  - the kind label;
  - the "Usually found in The lower city" line;
  - the disposition control (Hostile, Unknown);
  - the tag chips.

  At 1440 the block crosses the frame by 45 px.
- **Evidence:**
  - `.nhead` has clientWidth 381 and scrollWidth 550 at 1200; 505 against 550 at 1440.
  - The grid resolves to `232px 284.4px`. The second column's minimum content is 284 px; at 1200
    it has 115 px.
  - At 1200 the title block's right edge is at x 953. The article ends at x 817 and the aside
    starts at x 851.
- **Owner:** `.nhead` (L498, L1037), `grid-template-columns:auto 1fr`:
  - the first column is held at 232 px by the caption (`.nhead small.cap{width:232px}`, L1038);
  - the `1fr` is `minmax(auto,1fr)`, so the second column can never be narrower than its widest
    unbreakable item, 284 px.

  The **Note header** component should be `auto minmax(0,1fr)` and stack the arms or portrait
  above the text below a container width.

### D-OVF-3 · Skills grid spills out of the sheet · High

- **Route:** `#/note/character-three`, Skills tab
- **Viewport:** 1200
- **Element:** `.sheet > .spane > .skl > div`
- **What is wrong:** the second column of skills runs past the sheet panel and under the "At the
  table" panel beside it.
- **Evidence:**
  - `.skl` has clientWidth 307 and scrollWidth 425, so it is 118 px over its own box.
  - It ends at x 865; the `.sheetp` panel ends at x 803, 62 px earlier.
  - The columns resolve to 195.6 / 195.5 px against a 307 px box.
  - The snapshot run recorded "Animal Handling" spilling by 103 px.
- **Owner:** `.skl` (L603), `1fr 1fr`, which is `minmax(auto,1fr)`, with rows of
  `18px 1fr 36px 36px` (L604). Use `minmax(0,1fr)`, or one column below a container width.

### D-OVF-4 · Sheet value boxes overflow, and their labels wrap · High

- **Route:** `#/note/character-three`, Stats tab; also `hp-pop-char`
- **Viewport:** 1200 to 1366 for the overflow; up to 1536 for the label wrap
- **Element:** `.sheet > .spane > .svals > div` and `.svals .px`
- **What is wrong:**
  - The fourth column of value boxes leaves the grid: Ki points by 87 px and Cha by 66 px at
    1200, and Ki points by 9 px at 1366. At 1200 the grid ends 31 px past the sheet panel.
  - "Passive Perception", "Hit dice" and "Ki points" break onto 2 lines.
- **Evidence:**
  - `.svals` has clientWidth 307 and scrollWidth 394 at 1200.
  - The columns resolve to 107.6 / 100.8 / 73 / 70.8 px.
  - "Passive Perception" is 75 px wide on 2 lines at 1200 to 1440, and 102 px wide, still on
    2 lines, at 1536.
- **Owner:** `.svals` (L618), `repeat(4,1fr)`. Use `repeat(auto-fill,minmax(110px,1fr))`, or two
  columns when narrow.

### D-OVF-5 · A long World name makes the whole app wider than the window · High

- **Route:** every page with a long World name (`stress-*` scenarios: World renamed to "The
  Kingdom of World A Beneath the Lore Note One")
- **Viewport:** 1440. At 1200 the breakpoint hides the search label (L760). 1920 fits.
- **Element:** `.world > header.chrome > button.search` (its label is "Search \<World name\>…"),
  `.world`
- **What is wrong:** the search button's label cannot wrap or shrink, so it sets the minimum width
  of the header. The header sits in the `.world` grid's only column, which sizes to that minimum.
  - The whole app becomes 74 px wider than the viewport, and the body is `overflow:hidden`, so the
    right edge of every page is cut off.
  - The Day/Night switch ends at x 1490 in a 1440 px window.
  - Inside the header, the search label runs under the GM view button, and its Ctrl K hint overlaps
    that button.
  - The World name beside the logo takes 2 lines, so the header grows from 54 to 73 px.
- **Evidence:**
  - `.world` is 1364 px wide, but its single column resolves to 1438.2 px (scrollWidth 1438).
  - The search button is 280 px wide with 408 px of content: the label spans 344 px and the hint
    overflows by 129 px.
- **Owner:**
  - `.world` (L58) has `min-width:0` but no column template. It needs
    `grid-template-columns:minmax(0,1fr)`.
  - `.search` (L73, `nowrap` at L759) should ellipsize its label (`min-width:0`, `overflow:hidden`
    on the label span), or drop the World name from it.
  - `.wname` (L62) should clamp to one line.

  These belong to the **App header** component.

### D-OVF-6 · Settings › Templates editor runs out of its panel and scrolls the page · High

- **Route:** `#/settings/templates`
- **Viewport:** 1200; fits at 1440
- **Element:** `.pagepad > .tk > .box` (the field table)
- **What is wrong:**
  - The template editor crosses the settings panel's right border by 135 px. The last 56 px are
    past the visible column.
  - The main column gets a horizontal scrollbar.
- **Evidence:**
  - `.tk` has clientWidth 691 and scrollWidth 826.
  - Its columns resolve to `200px 596px`, and the box is 596 px wide.
  - The main `.scroll` has clientWidth 849 and scrollWidth 905.
- **Owner:** `.tk{grid-template-columns:200px 1fr}` (L694). The `1fr` cannot go below the table's
  minimum content. It should be `minmax(0,1fr)`, with the kinds list moving above the editor when
  narrow; the table's inputs should be allowed to shrink. This is the **Settings two-pane** layout.

### D-OVF-7 · "Connect Claude" steps push the connector address out of the box · High

- **Route:** `#/settings/profile`; also `settings-profile-connected` and `dlg-connect`
- **Viewport:** 1200; fits at 1440
- **Element:** `#apps.box > ol.guide > li > span` (step 2, which holds the connector URL)
- **What is wrong:** step 2 is wider than its list item. The address runs 74 px past the right
  edge of the Connected apps box.
- **Evidence:**
  - The step 2 span is 338 px wide in a 287 px item.
  - Its right edge is at x 1180; the box's right edge is at x 1106.
  - `#apps` has clientWidth 327 and scrollWidth 402.
- **Owner:** `.guide li{grid-template-columns:34px 1fr}` (L678). The `1fr` grows to the unbroken
  URL. Use `minmax(0,1fr)` and let the URL wrap (`overflow-wrap:anywhere`), or reuse the **Copy
  field** from D-TRUNC-3.

### D-OVF-8 · HP value overflows its box, and the maximum wraps under it · Medium

- **Route:** `#/note/character-three`
- **Viewport:** 1200 to 1536 for the overflow; 1200 for the wrap
- **Element:** `.tiles2 > .tile.hp > .hpv > b#hpcur`, plus the `.hpv small` ("/128") beside it
- **What is wrong:** the current HP "39" is wider than its box. At 1200 the "/ 128" maximum drops
  to a second line below the value.
- **Evidence:**
  - `#hpcur` has clientWidth 25 and scrollWidth 30, overflowing by 4–5 px at every width from
    1200 to 1536.
  - At 1200, `.hpv small` is 31 × 56 px on 2 lines inside a 68 px `.hpv`.
- **Owner:** `.tile b{display:inline-block;min-width:1ch}` (L1060) inside `.hpv{display:flex}`
  (L1063). The value is a shrinkable flex item. The **HP readout** needs `flex:none` and
  `white-space:nowrap` on the value and the maximum. It is the same pattern as the other HP
  readouts in `demo-components.md`.

---

## 4. Overlap and occlusion

### D-OVL-1 · Home hero: the Begin button covers the recap, and the plate's title is hidden · High

- **Route:** `#/home`; also `home-sealed`, `day-home`, and every menu, search and popover scenario
  opened on Home
- **Viewport:** the button overlaps at 1200 and 1280; the plate overhangs the scene from 1200 to
  1321; both clear from 1366
- **Element:** `.pagepad.home > .scene.hero > .plate.hplate` and `.scene.hero > a.begin`
- **What is wrong:**
  - The recap plate is taller than the scene. Because it is pinned to the bottom, it grows
    upwards past the scene's top and under the sticky tabs, and the main scroller clips it.
  - The eyebrow ("World A · where the party is now") and the title ("The Citadel") cannot be seen.
  - The absolutely positioned "Begin Session 45" button covers the right end of the first two
    recap lines.
- **Evidence at 1200:**

  | Element | Position and size |
  |---|---|
  | Scene | 753 × 323 px at y 121 |
  | Plate | 421 × 406 px, top at y 15: 106 px above the scene top, above the tabs bar (y 54–97) |
  | Begin button | 343 × 94 px at x 771 |

  The plate spans x 407–828, so the button overlaps it by 57 × 94 px.

  At 1280 the overlap is 22 × 94 px and the plate is 22 px above the scene. At 1321 the plate is
  41 px above the scene. At 1440 the plate fits (356 px tall in a 412 px scene) and the button
  clears it.
- **Owner:**
  - `.plate.hplate{position:absolute;bottom:22px;max-width:min(560px,52%)}` (L859). The
    breakpoint makes it wider, at `max-width:56%` (L1117).
  - `.begin{position:absolute;right:22px;top:22px;min-width:330px}` (L866), 290 px at the
    breakpoint (L1116).

  Two absolutely positioned boxes share a scene whose height comes from the canvas aspect ratio,
  not from the content. The **Hero** pattern should put the plate and the call to action in flow,
  in a grid over the scene, and let the scene grow to fit.

### D-OVL-2 · Orrery wheel drawn under its own side panels · High at 1200, Low at 1440

- **Route:** `#/graph`, also `day-graph`
- **Viewport:** 1200 (wheel covered); 1440 (one label clipped); 1920 clear
- **Element:** the `.orrery-host` canvas, under `.legend_*` (left) and `.controls_*` (right)
- **What is wrong:** at 1200 the wheel is sized to the whole canvas, not to the space between the
  two floating panels:
  - the legend covers the wheel's left quarter, including the cluster labels "Greyvale" and
    "Copper Order Guild" and the outer-ring campaign names;
  - the controls panel covers the right edge, including "Sloth" and the "114" ring label.

  At 1440, "Copper Order Gu…" still runs under the legend's edge. In the controls panel, the
  campaign chip "Campaign One With A Long Title 114" wraps to 2 lines at every width.
- **Evidence at 1200:**
  - The canvas spans x 336–1200 and y 97–800.
  - The legend spans x 362–624 and y 332–778.
  - The controls panel spans x 942–1178 and y 119–605.
  - The wheel's drawn extent is about x 440–1100.
- **Owner:** the bundled Orrery (production `app/graph/orrery/layout.ts`; not catalogued). Its fit
  should use the canvas rect minus the panels. Below about 1300 px, the legend should collapse to a
  button.

### D-OVL-3 · Remote drawing lands on the side panel at 1200 · Low

- **Route:** `#/session/45`
- **Viewport:** 1200
- **Element:** `canvas.ink` (the "drawing on the table" layer) and the remote pointer flag
- **What is wrong:** the sample drawing is a ring round "NPC Two handed me a jar of mercury" with an
  arrow. Its points are stored in fixed pixels, so at 1200 the arrow and Player B's "PLAYER B" flag land on
  the Backlinks panel header in the side column.
- **Evidence:** the ink canvas spans x 336–1185, the whole `.logwrap`. The side panel starts at
  x 829. The text column the drawing annotates ends at x 794.
- **Owner:** the drawing layer. Store strokes relative to the text block they annotate, or clip the
  layer to the log column.

---

## 5. Clipped content

### D-CLIP-1 · Presence faces clipped at 1200 · Medium

- **Route:** `#/session/45` (page view), open and sealed
- **Viewport:** 1200 only (1280, 1440 and 1920 fit; the grid view at 1200 fits)
- **Element:** `.loghead .meta .here`, `.loghead .meta .live`
- **What is wrong:**
  - **Open Session:** only 2 of the 4 faces show (GM user, Player B). Player C and Player A, the current
    user, are cut off.
  - **Sealed Session:** the closed status "Session closed · log still open…" is a fixed 296 px,
    so no face shows at all, and the Live badge runs 26 px past the row.
- **Evidence:**
  - Open: `.here` has clientWidth 78 and scrollWidth 142, with `overflow:clip`. `.meta` is
    347 px wide.
  - Sealed: `.here` has clientWidth 0 and scrollWidth 142. `.meta` has clientWidth 347 and
    scrollWidth 373.
- **Owner:** the new presence rules:
  - `.loghead .meta .here{flex:0 1 auto;min-width:0}` (L1134);
  - `.here{overflow:clip}` (L1147);
  - `.open{flex:none}` (L1132), `#openfor{min-width:9ch}` (L1133) and
    `.live{flex:none;margin-left:auto}` (L1135).

  When the row runs out, the faces are what gives way. The **Presence** component should
  overlap (stack) the faces, or drop to a "+2" count, before clipping. The root cause is the
  narrow log column (D-COL-1).

### D-IMG · Thumbnails and portraits ignore their crop rules · Medium

- **Route:** every page with the sidebar party; `#/session/45` (both views); `#/home`; `#/me`;
  `#/note/npc-two`; `#/note/citadel`; `#/note/sewers`; `#/note/character-three`
- **Viewport:** 1200, 1440 and 1920 (independent of width)
- **Element:** `img` (and some `canvas`) inside `.th` and `.pf` frames
- **What is wrong:** the image is taller than its frame and is cut top and bottom around its
  centre. `object-fit:cover` and `object-position:50% 25%` never take effect, so faces sit low or
  lose the top of the head. A zoomed before-and-after with a one-line fix shows Character Four's
  head restored in the sidebar thumbnail.
- **Evidence** (frame against image, in px):

  | Frame | Where | Frame | Image | Overflow |
  |---|---|---|---|---|
  | `.party-row .av.th` | sidebar party | 24 × 29 | 22 × 33, 22 × 39 | 4–10 |
  | `#p-hp .th` | session HP panel | 18 × 22 | 16 × 24, 16 × 28 | 2–6 |
  | `.log h3 .th` | session section headings | 30 × 36 | 28 × 42 | 8 |
  | `.ph .th` | grid pads | 32 × 38 | 30 × 45 | 9 |
  | `.pcard .pf` | Home party cards | 154 × 220 | 152 × 266 | 46 |
  | `.mychars .pf` | `#/me` | 72 × 90 | 70 × 105 | 17 |
  | `.sw .th` | NPC Two "Seen with" | 75 × 96 | 75 × 104 | 10 |
  | `.whohere .th` | Citadel, Sewers | 26 × 31 | 24 × 34 – 36 | 5–7 |
  | `.chead .pf.cpor` | character portrait | 188 × 238 | 188 × 282 | 44 |
  | `.whohere .pa .th.sm` | Citadel party line | – | 24 × 36 | 7 (bottom) |
  | `.mface.lg` | link picker popover (`pop-linkpicker`) | 18 × 22 | 16 × 24 | 2 |
  | `.tlist2 .th` | tag page list (`#/tag/capital`) | 60 × 40 | 58 × 58 | 20 (bottom) |

- **Owner:**
  - `.pf{display:grid;place-items:center;overflow:hidden}` (L782) with `.pf img{height:100%}`
    (L783).
  - `.th{display:grid;place-items:center;overflow:hidden}` (L788) with `.th img{height:100%}`
    (L789).

  `.mface` (L978–979) repeats the pattern with `inline-grid`. In a grid with an auto row, the
  percentage height has nothing definite to resolve against, so the image falls back to its
  natural ratio and is centred. The **Frame / Thumbnail** component should position the media
  absolutely: `.th,.pf{position:relative}` and
  `.th>img,.pf>img{position:absolute;inset:0;width:100%;height:100%}`. Applied in the browser,
  that fix restores `object-position`.

---

## 6. Class-name collisions

### D-COLLIDE-1 · `.open` styles open folders and the open session row as a status pill · High

- **Route:** every page with the sidebar tree; `#/sessions`
- **Viewport:** all; the visible overflow is at 1200
- **Element:** `aside.sb .tree .row.f.open`, and `.slist > a.srow.open`
- **What is wrong:** `.open{display:flex;align-items:center;gap:8px;color:var(--ember);white-space:nowrap}`
  (L300) is the Session status pill ("Session open · 1h 12m"). The same class marks expanded
  folders in the tree and the open Session in the list. Two victims:
  1. **Tree folder rows:** when a folder opens, its row switches from the tree's grid to flex,
     turns ember and stops wrapping. Measured at 1920:

     | Row | display | color | white-space |
     |---|---|---|---|
     | Open folder row | flex | oklch(0.73 0.15 42) | nowrap |
     | Closed folder row | grid | oklch(0.9 0.03 84) | normal |

     The row loses its column template, so its title cannot ellipsize against the tools column.
  2. **Sessions list:** `.srow.open` keeps `display:grid` because the later `.srow` rule wins.
     It still inherits `white-space:nowrap` and the ember colour. At 1200, the open row's
     `.si` block has clientWidth 157 against a scrollWidth of 235: its subtitle "Tonight · The log
     is open." runs 78 px out of the column, beside the date line, which is ellipsized.
- **Owner:** rename the pill (for example `.status-open`, as part of the **Status pill**
  component). Tree state should use `[aria-expanded=true]` or `.is-open`; the list row should use
  `.is-live`.

### D-COLLIDE-2 · Applying list turns relationship words into rotated diamonds · High

- **Route:** `#/wrapup/45`, Applying step (`wrap-applying`)
- **Viewport:** 1200, 1440 and 1920
- **Element:** `.panel > ul.applying > li > i`
- **What is wrong:** `.applying li i{width:10px;height:10px;border:1px solid var(--gold-d);transform:rotate(45deg)}`
  (L463) is meant for the progress diamond. `rowText()` (`log.js:318`) also writes each
  Relationship as `NPC Six <i>ally of</i> NPC Four`. Each relation word is therefore drawn as a 10 px
  rotated box: the words "ally of" and "located in" lean at 45° across the row below, and an extra
  diamond appears in the middle of the line. The real markers are flex items too, so on two-line
  rows they shrink to 6–8 px instead of 10.
- **Evidence:**
  - At 1440, the relation `<i>` is 12 px wide and its text overflows by 31 px.
  - The marker `<i>` elements measure clientWidth 6, 7 and 8 against the declared 10.
- **Owner:** the **Timeline / step list** marker should be its own element (`.mk`, `flex:none`).
  The relation label should be `<em class="rel">`, styled by the **Relationship** chip.

### D-COLLIDE-3 · `.mini` gives the Home tag cloud a fixed 200 px height · Medium

- **Route:** `#/home` (the Tags box), also `home-sealed`
- **Viewport:** 1200, 1440 and 1920
- **Element:** `.pagepad.home > .g4 > .box > .tcloud.mini`
- **What is wrong:** `.mini{width:100%;height:200px;display:block;cursor:pointer}` (L388) is the
  mini-graph canvas. The compact tag cloud also uses `.mini` (`.tcloud.mini`, L919), so it is
  forced to 200 px tall and its rows spread out with large gaps. Here it is 14 tags in 5 rows, with
  about 20 px of empty space between rows. It also gets a pointer cursor over the gaps.
- **Evidence:** the computed height is `200px`, from L388. The box is 161 × 200 px at 1440.
- **Owner:** rename the canvas class (for example `.minigraph`), or the variant (`.tcloud.compact`).

---

## 7. Columns too narrow for their content

### D-COL-1 · Session log text column is 249 px wide at 1200 · High

- **Route:** `#/session/45` (page view), also `session45-sealed` and the `pop-*` scenarios
- **Viewport:** 1200 (249 px), 1280 (329 px), 1366 (385 px); comfortable from 1440 (459 px)
- **Element:** `.logwrap.page > article.log > section[data-sec]`
- **What is wrong:** the players' notes, the main content of the app, wrap every 4–6 words, and
  the column is shorter than the margin gutters around it. This narrow column causes D-WRAP-1,
  D-WRAP-2, D-CTRL-3 and D-CLIP-1.
- **Evidence:**
  - At 1200, `.logwrap.page` resolves `76px minmax(0,1fr) 320px` (L973) to 76 / 417 / 320 px.
  - The log then spends 132 px on `padding-left` (L974) for the timestamp gutter and 34 px on the
    right, leaving 249 px of text. The same grid at 1440 leaves 459 px.
- **Owner:**
  - `.logwrap.page` (L973), `.logwrap.page .log{padding-left:132px}` (L974) and the
    `margin-left:-98px` pull-backs (L975–976). The `@media` rule at L733 sets a different
    template (`110px … 300px`), but L973 is later and more specific, so the breakpoint never
    applies to the page view.
  - The **Log page** layout should drop the 76 px tool rail into the gutter and move the
    timestamp gutter inside the text under about 1320 px, or let the side column collapse.

### D-COL-2 · Wrap-up review column is 385 px at 1200, and quotes are 101 px wide · High

- **Route:** `#/wrapup/45`, Review step
- **Viewport:** 1200 (385 px column); 1440 (535 px); 1920 fine
- **Element:** `.wrap > .panel.rev`, `.itm-row`
- **What is wrong:**
  - The proposal list is the main task of the page, but at 1200 it gets less width than the
    finished Ask panel beside it.
  - Each History quote is 101 px wide and breaks every 1–2 words, 5 lines for one sentence.
  - "Select all / none" stacks vertically.
  - The Apply footer collapses (D-CTRL-1).
- **Evidence:**
  - `.wrap` resolves `340px minmax(0,1fr)` (L740) to 340 / 385 px.
  - Each `.itm-row` is `30px 1fr 180px` (L741) inside 335 px, leaving 101 px for the quote, which
    is 101 × 138 px.
- **Owner:** `.wrap` (L409, L740) and `.itm-row` (L441, L741). Once Claude has answered, the Ask
  panel should collapse to a summary row above the review (it is read-only by then), or the two
  panels should stack below about 1400 px. The 180 px target column should move under the quote
  when narrow.

### D-COL-3 · Sessions list title column is 157 px at 1200 · Medium

- **Route:** `#/sessions`
- **Viewport:** 1200 to 1366 (157 px at 1200; titles take 3–4 lines); 1440 (367 px, 2 lines)
- **Element:** `.slist > a.srow > .si`
- **What is wrong:**
  - Session titles set at 26 px display type wrap onto 4 lines: "A demon on a post, and the
    portal closes" is 114 px tall.
  - The date line is ellipsized: "Session 44 · 14 Augu…".
  - Meanwhile the "Written by" column and the seal column keep their full fixed width.
- **Evidence:**
  - At 1200, `.srow` resolves to `200px 157px 150px 80px`.
  - At 1440 the same rule gives 367 px and 2-line titles.
- **Owner:** `.srow` has three competing templates:
  - `200px 1fr 220px 90px` (L936);
  - `170px 1fr 170px 80px` inside the breakpoint (L1115);
  - `200px minmax(0,1fr) 150px 80px` (L1126).

  L1126 comes last and wins at every width, so the breakpoint rule is dead. The **Session row**
  should shrink the scene thumbnail, or move "Written by" under the title, below about 1320 px.

---

## 8. Truncation

### D-TRUNC-1 · Sidebar tree truncates campaign and session names · Medium

- **Route:** every page with the sidebar
- **Viewport:** the campaign name at every width; session rows at 1200 to 1320, where the
  breakpoint narrows the sidebar to 260 px
- **Element:** `aside.sb .tree .row .t` (`.t.camp` for campaigns, `.row.tn` for the open session)
- **What is wrong:**
  - "Campaign One With A Long Title" shows as "Lore Note On…" at 1200 and "Lore Note One
    an…" at 1440 and 1920. The sidebar does not grow with the window.
  - At 1200 the Session rows with four author avatars truncate to "Session …" (Sessions 45, 44,
    42 and 40). These are the rows that identify the Session.
  - "Campaign Two" is also truncated at 1200.
- **Evidence:**

  | Item | Width | clientWidth | scrollWidth |
  |---|---|---|---|
  | `.t.camp` "Campaign One With A Long Title" | 1200 | 115 | 275 |
  | `.t.camp` "Campaign One With A Long Title" | 1440, 1920 | 145 | 275 |
  | Session 45 `.t` | 1200, 1280 | 60 | 63 |
  | "Campaign Two" | 1200 | 94 | 118 |

- **Owner:**
  - `.row .t{white-space:nowrap;text-overflow:ellipsis}` (L152);
  - the fixed sidebar column (`.body`, L84 and L732);
  - the author chips in `.row.tn` (L825), which take the row's width.

  The **Tree row** should give the title priority over the avatar stack, hiding the avatars before
  the title, and should allow campaign names to wrap to two lines. A `title` tooltip is not enough
  on its own.

### D-TRUNC-2 · Note title inputs cut long titles mid-word · Medium

- **Route:** `#/note/mercury`, `#/note/lore`, `#/note/quest`, `night-lily-sealed`; any note with a
  long title
- **Viewport:** 1200 and 1440
- **Element:** `article.story input.ntitle`, `.itemhead input.ntitle`
- **What is wrong:** the title is an `<input>`, which cannot wrap, so a long title is clipped with
  no ellipsis: "Jar of merc", "The Lore Note On".
- **Evidence:**

  | Title | Width | clientWidth | scrollWidth |
  |---|---|---|---|
  | "Jar of mercury" | 1200 | 267 | 358 |
  | "The Lore Note One" | 1200 | 447 | 544 |
  | "Potion of the Night Lily" (snapshot run) | 1200, 1440 | 282 | 558 |

- **Owner:** `.ntitle` (L502–503; 64 px in `.cbody .ntitle`, L1055). The **Title field** should be
  an auto-growing `textarea` or a `contenteditable` heading, with a `clamp()`ed font size.

### D-TRUNC-3 · Connector URL hidden behind an ellipsis · Medium

- **Route:** `#/wrapup/45`, Ask step (`wrap-ask`, `wrap-connected`)
- **Viewport:** 1200
- **Element:** `.wrap > .panel > .urlrow > span.url`
- **What is wrong:** the address shows as `https://world-a.compendium.a…`. The user is
  asked to check and copy it, and the hidden end is the part that matters.
- **Evidence:** `.url` has clientWidth 214 and scrollWidth 273.
- **Owner:** `.urlrow` and `.url` (L424–425) in the 340 px Ask column (L740). The **Copy field**
  should wrap its value (`overflow-wrap:anywhere`) instead of ellipsizing, or put the Copy button
  under the value.

### D-TRUNC-4 · "Secret" badge cut off in the sidebar tree · Medium

- **Route:** GM view, every page with the sidebar (`gm-home`, `gm-tree-open`, `toast`)
- **Viewport:** 1200; fits at 1440
- **Element:** `aside.sb .tree .row.n[data-n=npc-five-plan] > span.t > span.secret-b`
- **What is wrong:** the badge that marks a Note as Secret sits inside the ellipsized title. At
  1200 it is clipped to "Sec" or hidden entirely, so the tree no longer shows which Notes the
  Players cannot see.
- **Evidence:**
  - The title `.t` has clientWidth 104 and scrollWidth 131.
  - The badge spans x 269–310; the title ends at x 283, so 27 px of the 41 px badge is hidden.
- **Owner:** `.row .t` (L152) and `.secret-b` (L164). A visibility badge must be a sibling of the
  title with `flex:none`, never inside the truncated text. This is the **Tree row** component, as in
  D-TRUNC-1.

### D-TRUNC-5 · Quest chip truncated in the Citadel side panel at every width · Low

- **Route:** `#/note/citadel`
- **Viewport:** 1200, 1440 and 1920
- **Element:** `aside.stack > .box.fold > .chips > a.lo`
- **What is wrong:** "Something in the sewers is listening" shows as "Something in the sewers is
  listen…". Other chips in the same panels wrap whole.
- **Evidence:** the chip has clientWidth 178 and scrollWidth 210 at 1440.
- **Owner:** the **Link chip**. Pick one rule for every chip: wrap the whole label, as the other
  chips do, or truncate every chip and show the full label in a tooltip.

---

## 9. Labels breaking onto extra lines

### D-WRAP-1 · Session view tabs wrap: "Wrap-up", "Table grid" · Medium

- **Route:** `#/session/45`
- **Viewport:** 1200
- **Element:** `.loghead .ltabs > a`, `.loghead .ltabs .seg a`
- **What is wrong:** the "Wrap-up" tab and the "Table grid" segment each break onto 2 lines, so
  the tab bar is twice its height and the underline sits below the second line.
- **Evidence:**
  - The "Wrap-up" tab is 66 × 76 px on 2 lines.
  - The "Table grid" segment is 61 × 38 px on 2 lines.
- **Owner:** `.ltabs>a` (L957) and `.seg a` (L962) have no `white-space:nowrap` or `flex:none`.
  The **Tabs** and **Segmented control** components must never wrap a label. The root cause is
  D-COL-1.

### D-WRAP-2 · Log section headings wrap · Medium

- **Route:** `#/session/45`
- **Viewport:** 1200
- **Element:** `.log h3 .lbl`, `.log h3 .px`
- **What is wrong:** "Player A's notes" and "as Character Three · you" each take 2 lines.
- **Evidence:** `.lbl` is 106 px wide on 2 lines; `.px` is 125 px wide on 2 lines.
- **Owner:** `.log h3` (L311–313, L968–972). The heading row should keep the label on one line and
  move the byline under it when narrow. The root cause is D-COL-1.

### D-WRAP-3 · "Around this session / Full graph →" panel header wraps · Medium

- **Route:** `#/session/45`
- **Viewport:** 1200, 1280, 1440 and 1920. The side column is a fixed 320 px, so the width never
  changes.
- **Element:** `#p-graph > h6` and `#p-graph h6 a`
- **What is wrong:** the header takes three line-heights. "Around this session" breaks after
  "this", and the "Full graph →" link breaks before the arrow.
- **Evidence:**
  - The `h6` is 244 px wide and 42 px tall: 3 line boxes against one designed.
  - The link is 78 px wide on 2 lines.
- **Owner:** the **Section header** (`.box>h6`, L203–205) is
  `display:flex; justify-content:space-between` with nothing protecting either child. The action
  link needs `flex:none; white-space:nowrap`; the title needs `min-width:0` with an ellipsis. A
  shorter label ("Nearby") also fits.

### D-WRAP-4 · Home "Where you've been" cards wrap unevenly · Medium

- **Route:** `#/home`, also `home-sealed`
- **Viewport:** titles at 1200 to 1366; dates at 1200 to 1440
- **Element:** `.road > .stops > a.stop > strong` and `.stop .px`
- **What is wrong:**
  - **Titles:** "The abyssal portal", "Character One's home village" and "The sewers beneath" take 2
    lines; "The Citadel" and "The lower city" take 1. The cards' text blocks start at different
    heights.
  - **Dates:** the date line is `flex-wrap:wrap`, so "Session 44 / 14 August" and "Session 40 /
    9 February" break onto two rows while Sessions 43, 42 and 41 stay on one. This is visible at
    1440 in both themes.
- **Evidence:**
  - Each card is 130 px wide at 1200, 135 px at 1440 and 231 px at 1920.
  - The titles are 111–124 px wide on 2 lines at 1200 to 1366.
  - At 1440 the date line is 37 px tall on the Session 44 and 40 cards, and 16 px on the other
    three.
- **Owner:** `.stops` (L881), `.stop .px{flex-wrap:wrap}` (L886) and `.stop strong` (L888). The
  **Road stop card** should put the date on its own fixed line and clamp the title to 2 lines with
  a reserved height, so every card lines up.

### D-WRAP-5 · Party card name wraps, and a long name overflows the card · Medium

- **Route:** `#/home` (and `stress-home`)
- **Viewport:** 1200
- **Element:** `.p4 > a.pcard > .nmr > span > b`, `.pcard .nmr`
- **What is wrong:**
  - "Character Three" takes 2 lines while the other three names take 1.
  - With a long Character name ("Character Three With A Very Long Surname the Third"), the name row
    overflows the card into the next one.
- **Evidence:**
  - The name is 108 px wide on 2 lines.
  - In `stress-home`, `.nmr` has clientWidth 137 and scrollWidth 183, a 46 px overflow.
- **Owner:** `.pcard .nmr` (L900), a flex row of name and level with no `min-width:0`. The
  **Party card** should clamp the name to one line with an ellipsis, or put the level under the
  name.

### D-WRAP-6 · Note breadcrumb and "Edited just now" wrap · Medium

- **Route:** `#/note/npc-two`, `#/note/mercury`, `#/note/quest`, `night-lily-sealed`, `menu-crumb`
- **Viewport:** 1200 and 1440
- **Element:** `.note > article.story .crumb.px > span`, `.crumb.px > span.mut`
- **What is wrong:**
  - The folder path "Campaign One With A Long Title / People" takes 2 lines.
  - The status "Edited just now" takes 2 lines.
- **Evidence:**

  | Width | Note | Path span | "Edited just now" |
  |---|---|---|---|
  | 1200 | Jar of mercury | 241 px, 2 lines | 82 px, 2 lines |
  | 1440 | NPC Two | 285 px, 2 lines | 93 px, 2 lines |

- **Owner:** `.crumb` (L491–493). The **Breadcrumb** should truncate middle segments
  ("Lore Note One … / People") and keep the status `nowrap`.

### D-WRAP-7 · Sidebar party sub-labels wrap · Low

- **Route:** every page with the sidebar
- **Viewport:** 1200
- **Element:** `#sbparty .party-row a small`
- **What is wrong:** "Player C · Barbarian 17" and "Player A · Artificer 10" each break before the level
  number.
- **Evidence:** the labels are 113 and 106 px wide, on 2 lines.
- **Owner:** `.party-row` (L114, L807) is a `26px 1fr auto 22px` grid. The HP readout's `auto`
  column takes width first. `.party-row a small` (L809) should be `nowrap` with an ellipsis, or
  drop the player name at narrow widths.

### D-WRAP-8 · Small one-line labels on two lines · Low

All of these are single-line labels by design. Each breaks because its box is a few pixels short.
They share one owner: a **Label** primitive with `white-space:nowrap` and an ellipsis.

| Route | Viewport | Element | Text | Measured |
|---|---|---|---|---|
| `#/session/44` | 1200, 1321 | `.scene.sesshead > .plate > span.px` | "Session 44 · 14 August · The abyssal portal" | 258 px, 2 lines |
| `#/wrapup/45/seal` (`wrap-sealed`) | 1200 to 1321 | `#galley .set .tally > div > span.px` | "New in the world" | 99 px at 1200 and 116 px at 1321, both 2 lines (`.tally`, L474–479) |
| `#/note/npc-two` | all | `.box.fold > .sw > a > span.px` | "S45, in a jar" | 63 px, 2 lines |
| all pages | 1200, 1440 | sidebar "Begin Session 45" button `em` | "Tonight · Player B and Player C are writing" | 2 lines with an orphan "writing" at 1440 |
| `#/assets` | 1920 | `.agrid > .atile > span.px` | "1.9 MB · #party #portrait" | 108 px, 2 lines. At 1920 the grid fits 7 columns of 180 px (`repeat(auto-fill,minmax(170px,1fr))`, L652): a wider window adds columns instead of widening the tiles |

---

## 10. Wrong content and script errors

### D-CONTENT-1 · Outline panel joins headings to author names: "Player B's notesPlayer B" · Medium

- **Route:** `#/session/45`
- **Viewport:** all
- **Element:** `#p-out ul.outline > li`
- **What is wrong:** the outline lists "GM", "Player B's notesPlayer B", "Player C's notesPlayer C",
  "Player A's notesPlayer A".
- **Evidence:** the `li` text, read in the page, is
  `["GM","Player B's notesPlayer B","Player C's notesPlayer C","Player A's notesPlayer A"]`.
- **Owner:** the outline builder (`log.js:270`) reads `h.textContent` from each `h3` and strips
  `sets the scene` or `as X Y` with a regex. Each player's `h3` (`log.js:201`) also contains the
  author chip `<span class="byp">` (avatar plus name), and that text is never stripped. Build
  outline entries from `.lbl` (or a `data-label` attribute) instead of parsing `textContent`.

### D-CONTENT-2 · Switching to Player view on World settings throws a script error · Low

- **Route:** `#/settings/world`, then the Player view (`player-settings`)
- **Viewport:** all
- **Element:** the World settings mount, `worldM` in `screens.js:292`
- **What is wrong:** while the World settings page is open, switching the role to Player
  re-renders the page into the Player version ("Only the Owner of this world can change these
  settings."). The mount code then still runs `oninput` on the name field, which no longer exists,
  so the mount stops part-way. Opening the page as a Player works.
- **Evidence:** `TypeError: Cannot set properties of null (setting 'oninput')` at `worldM`
  (`screens.js:292:23`), called from `mount` (`screens.js:254`) and `App.changed`
  (`app.js:269`).
- **Owner:** prototype script. Guard the mount on the element: a page that renders for both roles
  should not assume that an Owner-only control exists.

---

## 11. Theme

### D-THEME-1 · Day theme: links on the Home hero plate fail contrast · Medium

- **Route:** `#/home` in Day (`day-home`, `day-home-sealed`)
- **Viewport:** all
- **Element:** `.hplate a` (recap links)
- **What is wrong:** the hero plate keeps a hard-coded dark background in both themes. Its links
  use the theme's kind colours, and in Day those colours switch to their dark variants. People and
  creature links (Character One, NPC Two, Creature One, NPC Three) and place links ("Character One's home village") become hard
  to read on the dark plate.
- **Evidence** (WCAG contrast against the plate's `oklch(0.12 0.012 50)`):

  | Link | Day colour | Day contrast | Night contrast |
  |---|---|---|---|
  | Person or creature | `oklch(0.52 0.17 33)` | 3.4:1 | 8.0:1 |
  | Place | `oklch(0.42 0.13 262)` | 2.36:1 | 10.2:1 |

  Body text needs 4.5:1.
- **Owner:** `.plate.hplate` (L859) and its literal text colours (L862–865). Any surface that stays
  dark in Day should scope the night tokens (for example a `data-surface=dark` wrapper that resets
  `--ember`, `--lapis` and `--ink`). This is the same token problem as the raw `oklch` literals in
  `demo-components.md` §4.

---

## 12. Dialogs, menus and popovers

Every menu, dialog and popover was opened at 1200, 1440 and 1920:

- **Menus:** the note-row, folder-row, new-note, crumb and bottom-of-tree context menus.
- **Dialogs:** move, delete, new World, join, new Character, asset (Owner and Player), transfer,
  delete World, connect Claude, close without wrap-up, add tag, add History entry.
- **Popovers:** slash (page and grid), mention, mention-create, link picker, and the four HP
  popovers.
- **Other states:** the search palette (empty, results, text match, no match), the inline new and
  rename rows, the toast, and the forced tooltips.

No button or field sits outside its dialog or popover, and no overlay leaves the viewport. Three
lists scroll inside their overlay by design: the slash menu (546 px of content in 378 px), the
Move dialog's folder list (800 in 299) and the search results (589 in 430). The checker's
"button outside panel" hits in them were rows scrolled out of view. Most overlays open on Home,
so they also carry D-OVL-1 at 1200, which is a page defect, not an overlay defect.

One defect belongs to an overlay itself. The link picker's avatars (`.mface.lg`) have the clipped
crop, and they are listed under D-IMG.

### D-POP-1 · Asset dialog's path line wraps · Low

- **Route:** `#/assets`, open any asset (`dlg-asset`, `dlg-asset-player`)
- **Viewport:** 1200, 1440 and 1920
- **Element:** `.scrim > .dlg > .prev > div > p.px.mut`
- **What is wrong:** the meta line "Assets / Portraits · 1.9 MB" breaks onto 2 lines at every
  width. The dialog's text column is fixed at 280 px.
- **Evidence:** the line is 280 × 51 px on 2 lines.
- **Owner:** the **Dialog** preview layout. Put the size on its own line, or let the text column
  flex.

---

## Checked and not defects

These were flagged by the checker and ruled out on the screenshot:

- `.galley .proof` sits 10 px above the galley frame by design: a label set into the border
  (`top:-11px`, L468).
- Log section headings (`.logwrap.page .log h3`) start 98 px left of their section. The headings
  hang into the timestamp gutter by design (`margin-left:-98px`, L975) and stay inside the
  `.log` frame.
- The tab strip (`.tabs`) scrolls sideways by design (`overflow-x:auto`, L95). Tab titles over
  220 px ellipsize by design (L97–98).
- Chip rows and the full tag cloud wrap by design (`.chips`, `.tcloud`).
- The Prototype map list (`.pmap-l`) scrolls (`overflow:auto`, L214). The buttons the checker found
  "outside" it were scrolled out of view. The map is prototype scaffolding.
- Console: on a route loaded directly, the only error is a 404 for `/favicon.ico` from the static
  server. The one script error needs a role switch on an open page (D-CONTENT-2).
- In the Session 45 layout-shift samples, the remaining movement is the simulated remote typer
  adding text, which pushes the sections below it down. That is expected document growth.
- The Orrery does follow the Day theme now: a light ground, with the palette following the theme.
