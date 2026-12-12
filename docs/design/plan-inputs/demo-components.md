# proto-final component catalogue

Input for the unified component library plan. It lists every reusable visual element in
`docs/design/mockups/proto-final/`, the tokens each one uses, its variants and states, where it
appears, and where near-duplicates disagree.

- Snapshot: files as of 6 December, 23:57. The prototype was being edited during this audit:
  `screens.js` at 23:40 (the wax seal on the latest Home road stop was removed), `graph.js` at
  23:53, and `engine.js` at 23:53 and again at 23:59 (the hover ripple, canvas only, after the
  snapshot). Every line reference below still holds against the 00:00 files.
- `Lnnn` means a line in `app.css`. JavaScript references name the file and line, for example
  `app.js:41`.
- `app.css` is two layers: the proto-m base (L1–760) and the "FINAL MERGE" override layer
  (L762–1127). 52 selectors are defined in both layers, so the effective rule is often split across
  two places. Each entry below cites both.
- `orrery/` is the bundled production graph. Its CSS is scoped under `.orrery-host`, and it carries
  its own hex palette (`orrery/orrery.css`). It is not catalogued here.

Companion file: `demo-audit.md` (layout defects).

---

## 1. Design tokens in use

### 1.1 Colour variables

Declared at L1–13 (night is the default; `[data-theme=day]` overrides) and L765–766 (the merge layer).
Counts are `var()` uses in `app.css`, then inline `style=""` uses in the JS templates.

| Token | Night | Day | Uses (CSS / inline) | Role |
|---|---|---|---|---|
| `--desk` | `oklch(0.12 0.012 50)` | `oklch(0.83 0.035 72)` | 28 | Page background, frame interiors, inputs |
| `--paper` | `oklch(0.195 0.024 52)` | `oklch(0.955 0.022 86)` | 14 | Dialog, search palette, active tab |
| `--paper-2` | `oklch(0.23 0.03 55)` | `oklch(0.925 0.03 83)` | 15 | Menus, popovers, toast, "on" segments |
| `--paper-3` | `oklch(0.27 0.035 58)` | `oklch(0.89 0.035 80)` | 15 | Hover and selected rows |
| `--ink` | `oklch(0.9 0.03 84)` | `oklch(0.25 0.025 55)` | 22 | Body text |
| `--ink-2` | `oklch(0.77 0.03 78)` | `oklch(0.4 0.025 60)` | 43 / 3 | Secondary text |
| `--ink-3` | `oklch(0.6 0.03 70)` | `oklch(0.52 0.025 65)` | 128 | Muted text, labels |
| `--rule` | `oklch(0.37 0.035 60)` | `oklch(0.74 0.04 72)` | 152 / 8 | Every hairline |
| `--ember` | `oklch(0.73 0.15 42)` | `oklch(0.52 0.17 33)` | 49 / 13 | People links, active underline, warnings |
| `--ember-d` | `oklch(0.55 0.17 33)` | `oklch(0.44 0.15 30)` | 15 | Primary button fill |
| `--gold` | `oklch(0.82 0.12 84)` | `oklch(0.55 0.11 74)` | 99 / 12 | Headings, hover text, item links |
| `--gold-d` | `oklch(0.64 0.1 76)` | `oklch(0.55 0.1 74)` | 97 / 2 | Frame borders, double rules |
| `--lapis` | `oklch(0.78 0.075 245)` | `oklch(0.42 0.13 262)` | 6 | Place links, temp HP, "typing" |
| `--verd` | `oklch(0.76 0.08 170)` | `oklch(0.45 0.08 172)` | 8 | Lore links, "Live", healthy HP |
| `--wax` | `oklch(0.5 0.17 28)` | not overridden | 9 | Danger borders, GM rule, low HP |
| `--plum` | `oklch(0.72 0.1 320)` | `oklch(0.45 0.12 320)` | 4 | Private badge, prototype controls |
| `--sb` | `oklch(0.15 0.016 50)` | `oklch(0.91 0.03 82)` | 1 | Sidebar background |
| `--box` | `oklch(0.2 0.025 52 / .78)` | `oklch(0.955 0.022 86 / .92)` | 4 | `.box`, `.panel`, `.wcard` fill |
| `--panel` | `oklch(0.17 0.02 52 / .84)` | `oklch(0.955 0.022 86 / .9)` | 9 | Merge-layer surfaces (`.sheetp`, `.log`, `.stop`, `.srow`) |
| `--veil` | `oklch(0.14 0.015 50 / .86)` | `oklch(0.95 0.022 86 / .9)` | 1 | `.gswitch` only |
| `--on-ember` | `oklch(0.97 0.02 85)` | not overridden | 8 | Text on ember fills |
| `--world-accent` | `var(--ember)` | same | 9 | Focus underline of inline editors; set at runtime from World settings |
| `--pc` | per person, inline | | 5 | Presence outline, caret, pointer (`data.js`: four demo members, one oklch hue each) |
| `--hp-ok`, `--hp-mid`, `--hp-low` | L765 | | **0** | Declared, never used. HP bars use `--verd`, `--ember`, `--wax` |

Issues to settle in the library:

- `--box` and `--panel` are two names for "translucent surface" with different night values
  (0.2 / .78 versus 0.17 / .84) and the same day value. Four more surface tints are raw literals:
  `.galley` and `.sealed-strip` `oklch(0.17 0.02 50 / .6)` (L401, L466), `.pad` `0.19 0.024 52 / .9`
  (L999), `.tile` `0.2 0.025 52 / .7` (L1058), `.begin.sealedb` `0.2 0.025 52 / .92` (L873). `.tile`
  and `.begin.sealedb` have no day override, so they stay dark on day paper.
- In day mode `--gold` and `--gold-d` collapse to almost the same colour (0.55 0.11 74 and
  0.55 0.1 74), so every "gold-d frame plus gold text" pair loses its contrast step.
- 70 raw `oklch()` literals sit outside `:root` (full list in section 4). The repeats that want a
  token: primary hover `oklch(0.6 0.18 35)` ×6 (L107, L194, L264, L460, L867, plus `.newsess`),
  the dark "plate over art" `oklch(0.12 0.012 50 / .9)` and its text colours (L242–246, L859–865),
  row hover `oklch(0.27 0.035 58 / .35|.5)` (L146, L818), link underline tints at `/ .35`
  (L23–26), and ember tint washes at `/ .04 … .18` (L349, L825, L844, L848, L1020).

**Kind colours are defined five times and disagree.**

| Kind | `app.js:9` `kindColor` (tree, tabs, search) | `app.js:8` `kindCls` (link colour) | `graph.js:5` `KC` | `graph.js:24` `KC3` (3D, "same as the Orrery") | `log.js:27` mini graph |
|---|---|---|---|---|---|
| character | verd | ember (`.nm`) | verd | gold | verd |
| person | ember | ember | ember | lapis | ember |
| creature | wax | ember | wax | ember-d | wax |
| place | lapis | lapis (`.pl`) | lapis | verd | lapis |
| item | gold | gold (`.itm`) | gold | ember | gold |
| quest | plum | verd (`.lo`) | plum | ink-2 | plum |
| lore | verd | verd | verd | ink-3 | verd |
| session | ink-2 | none | gold-d | gold-d | gold |

So a Character's link is ember while its tree diamond is verd, and the 3D graph legend uses a
different mapping again. `GLC` (`app.js:33`) is a sixth copy for the pixel glyphs.

Canvas art has its own palettes, outside CSS: `engine.js:9–19` (`glow`, `seal`, `contour`, `flame`,
`ember`, `moon` ramps, day and night), the 40-entry `PAL` at `engine.js:48`, the matching tables in
`art.js`, and the Orrery's hex tokens in `orrery/orrery.css`. The Orrery palette is fixed dark, so
the 2D graph ignores the Day theme.

### 1.2 Font stacks

| Token | Stack | Uses | Where |
|---|---|---|---|
| `--serif` | `"EB Garamond", Garamond, Georgia, serif` | body default (L16, 18px / 1.55) + 3 | All prose and UI text |
| `--display` | `"Cormorant Unicase", "EB Garamond", serif` (600, 700) | 40 | Titles, tile numbers, log tabs |
| `--frak` | `"UnifrakturMaguntia", serif` | 5 | Seal letters, "Session 45 sealed.", graph title |
| `--px` | `"Silkscreen", monospace` | 33 + every `.px` | Pixel labels (L22) |

Canvas and SVG text bypass the tokens with literal strings: `'13px "EB Garamond", serif'`
(`log.js:28`), `'9px Silkscreen, monospace'` (`log.js:176`), `'10px Silkscreen'` and
`'14px "EB Garamond"'` (`graph.js:68–70`), and SVG `font-family` attributes in `sealSmall`
(`log.js:33`) and `pastSession` (`log.js:277`).

Weights: 700 ×30, 400 ×15, 500 ×14, 600 ×5. Letter-spacing: `.06em` ×13, `.04em` ×3, `.03em` ×2,
`.05em` ×2, `0` ×2, `.08em` ×1, `.01em` ×1.

Line-heights (17 distinct): `1` ×18, `1.2` ×6, `1.1` ×6, `1.05` ×5, `1.45` ×5, `1.15` ×4, `1.25` ×2,
and one each of 1.3, 1.35, 1.4, 1.5, 1.55, 1.6, 1.65, 1.68, 1.7, 1.72.

### 1.3 Font sizes (38 distinct values in CSS)

`app.css`, count per value:

| px | count | px | count | px | count | px | count |
|---|---|---|---|---|---|---|---|
| 8 | 7 | 14.5 | 9 | 18 | 14 | 30 | 6 |
| 9 | 23 | 15 | 26 | 19 | 7 | 32 | 6 |
| 9.5 | 2 | 15.5 | 10 | 20 | 11 | 34 | 3 |
| 10 | 10 | 16 | 26 | 21 | 3 | 38 | 1 |
| 11 | 1 | 16.5 | 4 | 22 | 6 | 40, 42, 44, 46 | 1 each |
| 12 | 1 | 17 | 21 | 23 | 1 | 48 | 2 |
| 12.5 | 1 | | | 24 | 7 | 52, 60 | 1 each |
| 13 | 5 | | | 26 | 3 | 64 | 2 |
| 13.5 | 2 | | | 27, 28 | 1, 4 | | |
| 14 | 13 | | | | | | |

Inline `style="font-size"` in templates adds: 15px ×4, 16px ×4, 14px ×3, 15.5px ×3, 16.5px ×3,
17px ×3, and 52, 20, 8, 18, 19px once each (mostly `screens.js`).

The pixel face alone uses six sizes: 8, 9, 9.5, 10, 11px and the canvas 9/10px. Serif UI text uses
14, 14.5, 15, 15.5, 16, 16.5, 17 and 18px, often for the same role (row meta, captions, button
labels). Display titles use 26, 27, 28, 30, 32, 34, 38, 40, 42, 44, 46, 48, 52, 60 and 64px. A scale
of about 12 steps would cover all of it.

### 1.4 Spacing (padding, margin, gap)

Every length token in `padding`, `margin` and `gap` declarations in `app.css` (shorthands split):

`0` ×115, `10px` ×80, `8px` ×78, `6px` ×75, `4px` ×51, `14px` ×50, `12px` ×49, `2px` ×42,
`18px` ×40, `22px` ×31, `16px` ×25, `3px` ×21, `20px` ×20, `5px` ×19, `26px` ×18, `34px` ×18,
`7px` ×12, `30px` ×12, `28px` ×10, `1px` ×9, `9px` ×9, `44px` ×9, `24px` ×7, `80px` ×5,
`48px` ×4, `40px` ×3, `-1px` ×3, `36px`, `38px`, `52px`, `60px`, `160px` ×2 each, and once each
`11px`, `13px`, `32px`, `46px`, `62px`, `64px`, `120px`, `132px`, `150px`, `12vh`, `-2px`, `-8px`, `-98px`.

By property: padding is led by 10, 8, 14, 6, 12, 4px; margin by 6, 8, 10, 4px; gap by 10, 6, 8, 12px.
There are 132 distinct padding shorthands. Inline styles add 107 more spacing values, mostly
`margin-top` (41 inline `margin-top` declarations in `screens.js`).

Near-duplicate steps that a 4px scale would merge: 1/2/3, 5/6/7, 9/10, 13/14, 16/18, 20/22,
24/26/28, 30/34/36/38, 44/46/48.

### 1.5 Borders, frames and radius

- Border widths: `1px` ×190, `0` ×37, `3px` ×15 (always `3px double`), `2px` ×4.
- Border styles: solid ×183, double ×14, dashed ×10, dotted ×2.
- Shorthand patterns: `1px solid C` ×178, `3px double C` ×14, `1px dashed C` ×8, `2px solid C` ×3,
  `1px dotted C` ×2, `2px dashed C` ×1.
- Outline: `1px solid C` ×44, `0` ×14, `1px dashed`, `2px solid`, `none` once each.
- The **double frame** (1px border plus a 1px outline set off from it) is the house frame. Its
  offset varies: `outline-offset` 3px ×26, 4px ×12, 5px ×4, 2px ×4, 1px ×1. Border colour versus
  outline colour also varies (gold-d/rule, rule/rule, gold-d/gold-d, ember/ember-d).
- The **double rule** under section headers is `3px double var(--gold-d)`, except the sidebar
  headers, which the merge layer changed to `1px solid var(--rule)` (L806).
- Radius: global reset `border-radius:0` (L14). Only round shapes are `.live i`, `.pdots i` (dead)
  and the old `.glegend i` (overridden back to 0 at L1104).
- Focus ring: `:focus-visible{outline:1px dashed var(--gold);outline-offset:3px}` (L29); inline
  editors instead switch their bottom border to `--world-accent` (L199, L505, L510, L555, L584,
  L594, L844, L1074).

### 1.6 z-index ladder

| z | Element (line) |
|---|---|
| 0 | `.bgl` swirl layer (L89) |
| 1 | `.scroll` (L94), `.signin form` (L706) |
| 2 | `.tabs` (L95) |
| 3 | graph chrome: `.gctl` (L626, L1100), `.glegend` (L633, L1102), `.gstatus` (L1105), `.glabel` (L1106); dead `.gset`, `.gstat`, `.gtitle` |
| 4 | `.ghover` (L638, dead) |
| 5 | `.gnav` (L1092); orrery internal 5 |
| 12 | `canvas.ink` drawing layer (L398) |
| 14 | `.rptr` live pointer (L988) |
| 15 | `.drop-hint` (L353) |
| 20 | `.chrome` (L59) |
| 25 | `.drawbar` (L389) |
| 30 | `.rail` (L36) |
| 40 | `.tip` (L45), `.switching` (L729) |
| 60 | `.hp-pop` (L130) |
| 65 | `.pop` (L354) |
| 70 | `.menu` (L170) |
| 80 | `.scrim` dialogs (L177) |
| 85 / 86 | `.pmap` button / list (L213–214) |
| 88 | `.sx` search palette (L224) |
| 90 | `.toast` (L186) |

The search palette (88) sits above dialogs (80), so a dialog opened from search would sit under it.
The HP popover (60) sits below menus (70) and the slash popover (65).

### 1.7 Motion

Transitions: `.2s ease-out` ×14, `.4s ease-out` ×5, `.3s` ×2, `.7s` ×2, `.25s` ×2, `.15s` ×1,
`1.6s cubic-bezier(.3,.7,.2,1)` (pointer), `.55s cubic-bezier(.3,1.4,.5,1)` (seal stamp).
Keyframes: `rowin` (.4s, ×3), `breathe` (1, 1.2, 1.4 and 2.4s), `tin`, `drift` (80s), `justin`,
`thud`, `freshin`. Reduced motion is honoured at L745 and L1119.

### 1.8 Breakpoint

One breakpoint, `@media (max-width:1320px)`, written in four separate blocks (L731, L756, L760,
L1110; 38 declarations). There is nothing for 1200–1280 or for wide screens, so every layout
between 1321 and 1920 runs on the full-size values. See `demo-audit.md` for what that does at 1321–1440.

---

## 2. Components

Each entry: **classes (lines)** · **tokens** · **variants and states** · **used in** ·
**inconsistencies**.

### 2.1 Shell

**App grid.** `#app` (L34) 76px rail + 1fr; `.world` (L58) header + body; `.body` (L84, L732)
290px sidebar (260px below 1320) + main; `.body.nosb` (L85) for `/me`; `.main` (L88); `.scroll`
(L94) is the only scroller, the body is `overflow:hidden` with `min-width:1200px` (L16).
`#app.bare` (L35) for sign-in. Variant: `scr.full` turns `.scroll` overflow off (graph pages).

**Swirl background.** `.bgl` (L89) hosts `canvas.contour` (L90–91 drift animation, opacity .42 at
L769) and `canvas.glow` (L92, opacity .85 at L770). Drawn by `engine.js:212–227`; each screen sets
the glow centre with `glow:[x,y,sx,sy]`. Tokens: canvas `contour` and `glow` ramps (engine.js).
Day: contour .5, glow .5 opacity.

**Dither glow.** `canvas[data-glowc]` drawn by `engine.js` `glowFn` with the `seal` ramp. Used
behind the active rail seal (`.seal canvas`, L43, 80×80 at -14px) and the galley seal
(`.sealbig canvas`, L470). Animated by the 110ms flicker tick.

### 2.2 Rail

| Part | Classes (lines) | Tokens | Variants / states |
|---|---|---|---|
| Rail | `.rail` (L36), `.rail .lbl` (L37) | `--desk`, `3px double --gold-d` right border, `.px` 8px labels | — |
| Rail seal (world) | `.seal` (L38–44), `sealSvg` (`app.js:35`), `#sealS` symbol (`index.html:19`) | 52×52, `--frak` 24px letter, wax gradients `waxOn/G/B/P` | `.on` (glow canvas, light letter), `.dim` (.55 opacity, saturate .5, hover .9) |
| Home seal | `.homeseal` (L47–48) | 44×44, `--display` 700 20px `--gold`, double frame gold-d/rule offset 3 | `.on` (`--paper-3`) |
| New world | `.newworld` (L50–51) | 44×44 dashed `--gold-d`, 22px | hover `--paper-2` |
| Invite | `.invite` (L55–56) | 36×30, `--rule` border | `.ok` (verd) |
| Me | `.me` (L53–54), `.uav.me-av` (L836) | 36×36 avatar + `.px` label | — |
| Divider | `.rdiv` (L52) | 30px `--rule` | — |
| Tooltip | `.tip` (L45–46) | `.px`, `--desk` bg, `--rule` border, z 40 | opacity 0 → 1 on hover |

Used in every shelled screen (`app.js:174`). Inconsistency: four square rail buttons, four sizes
(52, 44, 44, 36×30) and three border styles (none, solid double frame, dashed).

### 2.3 Header chrome

| Part | Classes (lines) | Tokens | Variants / states |
|---|---|---|---|
| Bar | `.chrome` (L59–60) | literal `oklch(0.15 0.018 50)` (day literal), `--rule` bottom, z 20, gap 20 (14 below 1320) | — |
| Wordmark | `.mark` (L61) | `--display` 700 19px `.08em` `--gold` | — |
| World name | `.wname` (L62–63) | italic 16px `--ink-2`, `--world-accent` diamond 8px | — |
| Nav link | `.chrome nav a` (L64–68, L742) | 15.5px `--ink-2`, 1px bottom border | `.on` (`--ink`, `--ember` underline), hover `--ink`; `<i>` superscript `--gold` 12px |
| Presence chip | `.presence` (L69, L833), `.pchip` (L70–72, L834–835) | 26×26 avatar, `outline:1px solid var(--pc)` offset 1 | hover tip below |
| Search button | `.search` (L73–75, L743, L759–760) | `--rule` border, italic 15px `--ink-3`, `min-width:210px` | hover `--gold-d`; below 1320 the label hides and only `kbd` shows |
| Kbd | `.search kbd` (L75) | `--px` 8px, `--rule` border, padding 1px 4px | only instance |
| GM pill | `.gmpill` (L76–79) | `.px`, `--rule` border, 9px square `<i>` | `.on`: `--wax` border, `--ember` text, ember wash, filled square |
| Theme switch | `.dn` (L80–82) | `.px`, `--gold-d` frame | `.on` gold-d fill, `--desk` text |

### 2.4 Note tabs

`.tabs` (L95–96) strip: literal bg `oklch(0.14 0.015 50 / .9)`, `overflow-x:auto`, min-height 38.
`.tab` (L97–103): 15px `--ink-3`, `max-width:220px`, title span ellipsis; `.on` gets `--rule` border,
`--paper` fill and pulls 1px down over the strip rule; `.kd` 6px kind diamond (colour from
`kindColor`); close `b` 16×16 hover `--ember` on `--paper-3`. Empty state: `.px.mut` "No notes open".
Used on every shelled page (`app.js:168`).

### 2.5 Sidebar

| Part | Classes (lines) | Tokens | Variants / states | Used in |
|---|---|---|---|---|
| Sidebar | `.sb` (L87, L795) | `--sb`, `--rule` right, padding 14/12, gap 18, `overflow-x:hidden` | thin scrollbar | all shelled pages |
| Begin / new session card | `.newsess` (L106–108, L796–799) | `--ember-d` fill, `--on-ember`, gold-d outline offset 3, `b` 18px 500, `small` italic 13.5px, `.arr` 20px | hover literal ember; open (candle) or sealed (`.wxs` seal) | sidebar top |
| Section header | `.sbh` (L109–113), `.tree .trh` (L142–144), both reset at L806 | `.px` `--gold` + `--ink-3` count; base rule 3px double gold-d, merge layer 1px `--rule` | `.trh.gm` ember text, `--wax` rule; `.sbh` folds (`.closed`, chevron rotates) | Active Party, world tree, GM-only tree |
| Party row | `.party-row` (L114–123, L807–809) | grid 26 / 1fr / auto / 22, 15.5px name, italic 12.5px meta, `.px` 9.5px HP | `a.cur` gold | sidebar |
| HP bar | `.hpbar` (L124–127, L810) | 6px tall, 1px `--rule`, dashed fill `repeating-linear-gradient` 5px/2px | `.low` wax, `.ok` verd, default ember | sidebar, Home, character tile |
| HP adjust button | `.party-row .adj` (L122–123), `.hprow .adj` (L908–909) | 22×22 `--rule` border, `--gold` "±" 13px | hover `--gold` border | sidebar, Home |
| Join link | `.join` (L128) | italic 14.5px `--ink-3` | hover gold | sidebar |
| Tree row | `.row` (L145–160, L811–830) | grid 12 / 16 / 1fr / auto, min-height 27, 15.5px; title `.t` ellipsis | `.on` (paper-3, gold), hover tint, `.open` (chevron 90°), `.campr` (display 14.5px caps), `.keyf` (ink), `.sess`, `.tn` (tonight: ember wash + inset ember-d ring), `.allrow` (italic) | sidebar |
| Row tools | `.row .tools` (L154–158), `.crown` (L159–160), `.lock` | 20×20 buttons, opacity 0 until row hover | `.keep`, `.crown.lit` | sidebar |
| Kind diamond | `.row .ic.dia` (L816–817) | 7×7 rotated, 1px border in kind colour | `.row.on` fills it | sidebar |
| Pixel kind glyph | `.gly` (`app.js:24–34`, L813) | 12-column bitmaps, `crispEdges`, colour from `GLC` | one per Kind + folder | key folders, tag list thumbs |
| Candle | `.candle` (L800–805), `canvas[data-flame]` | 12×22 (`.big` 20×30), wax stick literal colours, `flame` ramp | `.big`; scaled .8 in `.row.tn` and `.wtn` | sidebar, Home, sessions list, /me, wait state, Orrery loader |
| Row presence | `.row .pres` (L820–824) | 14×14 `.uav`, `--rule` border | hidden on session-row hover | sidebar |
| Secret badge (row) | `.secret-b` (L164) | `--px` 8px, `--ember`, `--wax` border | — | sidebar |
| Inline input | `.inline-in` (L165) | `--desk` fill, `--gold-d` border, 15px | rename and new-note rows | sidebar |
| Footer | `.sbfoot` (L166–167) | 14px `--ink-3`, `--rule` top | hover gold link | sidebar |

Dead in this layer: `.pdots` (L161), `.row .ic.fold` (L151), `.tn-b` (L828), `.kids` dotted rule
(L163, removed at L819).

### 2.6 Panels and surfaces

Eleven framed-surface recipes for what is mostly one component.

| Surface | Classes (lines) | Frame | Fill | Padding | Header |
|---|---|---|---|---|---|
| Box | `.box` (L202–211) | 1px rule + outline rule offset 4 | `--box` | 16 20 18 | `h6.px` gold, 3px double gold-d rule, right-side `a`/`span` |
| Foldable box | `.box.fold` (L206–210) | same | same | same | `−`/`+` pixel affordance, `.shut` hides body and thins the rule |
| Wrap-up panel | `.panel` (L411–415) | 1px rule + outline rule offset 4 | `--box` | 22 24 | `.px.k` ember kicker + `h2` display 30px; `.dim` .55 |
| Sheet paper | `.sheetp` (L839) | 1px rule + outline offset 4 | `--panel` | 26 32 30 | — |
| Readable | `.readable` (L840) | 1px rule, no outline | `--panel` | 18 22 | — |
| Session log | `.log` (L966) | 1px rule + outline offset 4 | `--panel` | 26 34 34 (page: left 132) | — |
| Character header | `.chead` (L1050) | 1px rule + outline offset 4 | `--panel` | 22 30 26 | — |
| Index page paper | `.scroll>.pagepad:not(.home)` (L1123) | 1px rule + outline offset 4 | `--panel` | 30 44 46 | page `h1` |
| Character sheet | `.sheet` (L597) | 1px rule + outline offset 4 | `--box` | — | `.stabs` |
| Table-grid pad | `.pad` (L999–1001) | 1px rule (`.mine` ember-d + outline offset 3) | literal `0.19 0.024 52 / .9` (day `--paper`) | — | `.ph` with 3px double rule |
| Galley / sealed strip | `.galley` (L466–468), `.sealed-strip` (L401–406) | 1px gold-d + outline gold-d offset 5 / 4 | literal `0.17 0.02 50 / .6` (day `--paper-2`) | 30 44 34 / 14 18 | `.proof` tab label on the galley |
| Session row card | `.srow` (L936–947, L1115, L1126) | 1px rule; `.open` ember-d + outline offset 3 | `--panel` | 12 18 12 12 | — |
| Road stop | `.stop` (L882–893) | 1px transparent, hover gold-d | `--panel` | 10 10 12 | — |
| World card | `.wcard` (L711–715, L757–758, L1081–1085) | 1px rule + outline offset 3 | `--box` | 14 16 | `.newc` dashed |
| Plate over art | `.plate` (L242–245), `.hplate` (L859–865), `.sesshead .plate` (L1124–1125) | 1px gold-d + outline literal offset 3 | literal `0.12 0.012 50 / .9` | 10 18 12 (hplate 14 22 16) | `.px` ember kicker + display `h2` 34 / 40 / 27px |

Proposal input: two surface tokens (solid paper and translucent panel), one frame recipe with an
"emphasis" variant (gold-d) and an "active" variant (ember), and one section-header slot.

### 2.7 Section header (pixel label plus rule)

Variants found: `.box>h6` (L203, 3px double gold-d), `.sbh` / `.trh` (L806, 1px rule),
`.road .rh` (L879, 1px rule, no fold), `.grp>.px` (L440, 1px rule, count on the right), `.rv-h`
(L436, 3px double, `h2` inside), `.mtable th` (L683, 3px double), `.pmap-l h5` (L215, 1px rule),
`.stabs` and `.settabs` baselines (3px double), plus inline-styled ad hoc headers: `h4.px` with
`style="color:var(--gold);margin:18px 0 6px"` (`screens.js:184`, `:268`), the asset dialog `h6`
with inline border (`screens.js:241`), and the template table header row with an inline
`border-bottom:3px double` (`screens.js:322`). One `SectionHeader` with `rule="double|single"`
and an optional trailing slot would cover all of them.

### 2.8 Pixel label

`.px` (L22): `--px`, 10px, `.06em`, uppercase, `-webkit-font-smoothing:none`. Size overrides:
8px (`.rail .lbl`, `.secret-b`, `.search kbd`, `.drawbar .z`, `.who.typing::after`, inline
"Owner"), 9px (`.badge`, `.dispo button`, `.tagrow a`, `.seg a`, `.rc b`, `.rptr span`,
`.glabel small`, `figcaption`, `.mtable th`, `.begin small`, `.tcloud a span`, `.buckets span`,
`.qc .tm`, `.pop .k`, `.hpv .tmp`), 9.5px (`.party-row em`, `.hprow em`), 10px (default,
`.gswitch a`, `.url`, `.ed th`, `details summary::after`, timestamps), 11px (`.ed h6`). Colour is
set per use: `--ink-3` (most), `--gold` (headers), `--ember` (kickers), `--lapis` (temp HP).
Five classes restate the whole `.px` recipe instead of using it: `.badge` (L494), `.dispo button`
(L512), `.tagrow a` (L566), `.seg a` (L962), `.proto` (L220), plus `.mtable th`, `.ed th`, `.ed h6`
and `.ed li[data-ts]::after`.

### 2.9 Buttons

**Fifteen-plus button recipes.** Grouped by role:

| Role | Classes (lines) | Size and type | Fill / frame | States |
|---|---|---|---|---|
| Base | `.btn` (L188–195) | 6 14 padding, 16px serif | 1px gold-d, `--gold` text | hover paper-3; `[disabled]` .5 |
| Small | `.btn.sm` (L190) | 3 10, 14.5px | same | |
| Ghost | `.btn.ghost` (L191) | | `--rule` border, `--ink-2` | |
| Danger | `.btn.danger` (L192) | | `--wax` border, `--ember` text | |
| Primary | `.btn.solid` (L193–194) | | `--ember-d` fill, `--on-ember`, gold-d outline offset 3 | hover literal |
| Primary, sign-in | `.go` (L263–264) | 14 18, 20px, `.03em`, full width, space-between | same recipe | hover literal |
| Primary, apply | `.applyb` (L459–461) | 13 22, 18px | same recipe | `:disabled` paper-3 / ink-3 |
| Primary, hero | `.begin` (L866–873) | 14 20 14 16, grid 30 / 1fr / auto, `b` 24px, min-width 330 (290 < 1320), absolute in the hero | same recipe, outline offset 4, lifts 2px on hover | `.sealedb` dark fill + gold-d border |
| Primary, sidebar | `.newsess` (L106, L796) | 10 14, grid 28 / 1fr / auto, `b` 18px | same recipe, plus 3px margin | hover literal |
| Text link button | `.join` (L128), `.addentry` (L525), `.tagrow .add` (L568), `.rv-h .sel button` (L437), `[data-closeplain]` (inline `border-bottom`, `log.js:306`) | italic 14–16px `--ink-3` / `--ink-2` | none or underline | hover gold |
| Prototype control | `.proto` (L220–221), `.pmap` (L213) | `.px` 9px plum dashed / gold dashed | | |
| Square icon | `.adj` 22 (L122, L908), `.hpb button` 30×28 (L1067), `.dots` 30×26 (L496), `.padpen` 24 (L1008), `.drawbar button` 30 → 28 → 26 (L390, L753, L756), `.row .tools button` 20 (L155), `.tab b` 16 (L101), `.newworld` 44 (L50), `.invite` 36×30 (L55), dead `.hpctl button` 28 → 24 (L586, L750) | `--rule` or `--gold-d` border, or none | hover gold |
| List item button | `.menu button` (L171), `.pop button` (L356), `.dlg .list button` (L183), `.kinds button` (L695), `.sx-r a` (L230) | full width, space-between | hover/`.sel` paper-3 | `[disabled]` ink-3 |

Inconsistencies: the primary ember button exists five times (`.btn.solid`, `.go`, `.applyb`,
`.begin`, `.newsess`) with five paddings, four font sizes and two outline offsets, and its hover
colour is a literal repeated in each. The icon button exists in nine sizes. Proposal input: `Button`
with `variant=primary|secondary|ghost|danger|link` and `size=sm|md|lg`, plus `IconButton` in two
or three sizes. `.begin` and `.newsess` are a `Button` inside a `CallToActionCard` layout.

### 2.10 Segmented controls and tabs

| Control | Classes (lines) | Font | "On" state | Used in |
|---|---|---|---|---|
| Theme switch | `.dn` (L80–82) | `.px` 10px | gold-d fill, desk text | chrome |
| Segmented (links) | `.seg a` (L961–964) | `.px` 9px | **gold** fill, desk text | log view switch |
| Segmented (buttons) | `.seg button` (L452–454) | serif 14.5px | **gold-d** fill, desk text | wrap-up "not sure" choice |
| Radio group | `.radio` (L674–676) | serif 15.5px | gold-d fill | profile cursor, theme, template Edit/Preview |
| Graph switch | `.gswitch` (L1093–1096) | `.px` 10px | gold fill, `--veil` bg | graph pages |
| Filter pills | `.buckets` (L648–651) | serif 15.5px + `.px` count | paper-3 fill, gold text, gold-d border | assets |
| Disposition pills | `.dispo` (L511–513) | `.px` 9px | same as `.buckets` | person page |
| Log tabs | `.ltabs` (L956–960) | display 700 20px | ink + 2px ember underline | session, wrap-up |
| Settings tabs | `.settabs` (L665–669) | serif 18px | gold text, rule box, paper-2 fill, 3px double baseline | settings |
| Sheet tabs | `.stabs` (L598–601) | serif 16.5px | gold text, paper-2 fill, 3px double baseline | character sheet |
| Chrome nav | `.chrome nav a` (L64–68) | serif 15.5px | ink + 1px ember underline | chrome |
| Stepper | `.steps` (L416–422, L1028) | display numerals + `.px` | gold text, paper-2, ember numeral; `.done` ink-2 | wrap-up |
| Import steps | `.istep` (L687–690) | serif | `.on` breathing diamond, `.done` ember diamond | settings import |
| Template kinds | `.tk .kinds button` (L695–696) | serif | gold, paper-2 | settings templates |

`.seg` is defined twice (L452 for buttons, L961 for links) with different fills (gold-d versus
gold) and different type. Proposal input: `SegmentedControl` (one on-state recipe) and `Tabs` with
an `underline` and a `boxed` variant; the stepper stays its own component.

### 2.11 Chips, tags and badges

| Element | Classes (lines) | Tokens | Notes |
|---|---|---|---|
| Link chip | `.chips a`, `.chip` (L380–384) | 14.5px, 1px rule, 1 8 padding, `max-width:180px` ellipsis | remove `b` hover ember; used in backlinks, links-to, asset tags, wrap-up suggestion |
| Tag row | `.tagrow a` (L565–568) | `.px` 9px, rule border, 2 6 | note pages; `+ add tag` text button |
| Tag cloud chip | `.tcloud a` (L915–921) | rule border + rule outline offset 2, `--panel`, inline font-size 15–30px, `.px` count | `.mini` variant strips the frame (Home) |
| Badge | `.badge` (L494–495) | `.px` 9px, wax border, ember | `.priv` plum; crumb Secret/Private |
| Row badge | `.secret-b` (L164) | `--px` 8px, wax border | a second Secret badge, 1px smaller |
| Kind label | `.kind` (L506, L1039, L1054) | `.px` ember | note headers |
| Legend item | `.glegend span` (L1102–1104) | 14px literal ink-2, 9px diamond | 3D graph |

Inconsistencies: two Secret badges (`.badge` 9px, `.secret-b` 8px); three tag-chip styles
(`.chips a` serif, `.tagrow a` pixel, `.tcloud a` serif with double frame); dead `.tagidx` (L641).

### 2.12 Avatars, portraits, arms

| Element | Classes (lines) | Sizes | Notes |
|---|---|---|---|
| User avatar | `.uav` (L774–779) | xs 16, sm 20, default 22, md 34, lg 56 (with outline), `.me-av` 36 (L836), `.pchip .uav` 26 (L835), `.row .pres .uav` 14 (L821), `.rptr .uav` 18 (L992), `.who .uav` 22 (L955), `.rc b img` 15 (L986) | 1px gold-d border, `object-position:50% 25%` |
| Avatar group | `.uavs` (L779) | gap 3 | |
| Portrait thumb | `.th` (L788–792) | 24×28, `.sm` 16×19, plus overrides: party row 24×29 (L808), log `h3` 30×36 (L969), pad 32×38 (L1003), `#p-hp` 18×22 (L1021), who-is-here 26×31 (L1045), seen-with 100%×96 (L1048), tag list 60×40 (L928), asset tile auto (L1122) | grid, `place-items:center`, `overflow:hidden` |
| Mention face | `.mface` (L978–982) | 14×17, `.lg` 18×22 | inline in log links and the mention popover |
| Portrait frame | `.pf` (L782–787) | `.por` 232×286 (190×236 < 1320), `.cpor` 230×290 (190×240), `.mychars .pf` 72×90, `.pcard .pf` height 220 | double frame gold-d/rule offset 3; `em` blazon caption when there is no portrait |
| Old frame | `.fr` (L247–248, L499, L538, L574, L718, L747) | 92×116 default; still used by the profile avatar (inline 64×78, `screens.js:257`) | same double frame as `.pf` |
| Item icon | `.itemicon` (L563–564) | 150×150 frame, 120 canvas | item page |
| Change-portrait overlay | `.cporw .chg` (L1051–1053) | literal dark bar | character header hover |
| Heraldic arms | `canvas[data-arms]` (`app.js:15`, `art.js`) | drawn at `data-s` | stands in for any missing portrait (`av()`, `frame()`) |

Inconsistencies: `.fr` and `.pf` are the same frame twice; `.th` has nine ad hoc sizes; avatar
sizes run 14, 15, 16, 18, 20, 22, 26, 34, 36, 56. The `.th`/`.pf` images rely on `height:100%`
inside a grid cell and overflow their frame (see audit D-IMG).

### 2.13 Presence and collaboration

| Element | Classes (lines) | Tokens | States |
|---|---|---|---|
| Presence chip | `.pchip` (L834) | `--pc` outline | tooltip |
| Who row | `.here` (L304, L953), `.who` (L305–307, L954–955) | 15px `--ink-2`, 22px avatar | `.typing` appends a pixel "typing" via `::after` (lapis, breathing) |
| Live badge | `.live` (L308–309) | `--verd`, 7px dot | — |
| Session status | `.open` (L300–303) | `--ember`, breathing 8px square | `.closed` ink-3 |
| Pad status | `.ph .st` (L1006–1007) | `.px` | `.live` lapis breathing |
| Cursor flag | `.rc` (L350–352, L984–986) | 2px caret in `--pc`, flag `b` `.px` 9px on `--pc`, 15px face | `.idle` fades the flag |
| Live pointer | `.rptr` (L988–992) | `--pc` arrow + name flag | `.on`; 1.6s glide |
| Drawing ink | `canvas.ink` (L398–400), `INK` (`log.js:169`) | five literal ink colours | `.drawing`, `.erasing` cursors |

`.open` is also the open-folder state on `.row` and the open-session state on `.srow`. See the
audit (D-COLLIDE-1).

### 2.14 Overlays

| Element | Classes (lines) | Tokens | Variants / states | Built by |
|---|---|---|---|---|
| Context menu | `.menu` (L170–176) | `--paper-2`, gold-d + rule outline offset 3, 16px, `min-width:200`, z 70 | `.sep`, `.danger`, `[disabled]` (title explains), `small` sub-label | `app.js:41` |
| Modal | `.scrim` (L177), `.dlg` (L178–185) | `--paper`, gold-d + rule outline offset 5, `width:460`, `max-height:86vh`, padding 22 26; `h3` display 26px; `p` 16.5px; `.acts` right-aligned gap 10; `.list` scroll 300px | confirm, prompt, move, join, new character, transfer, delete world, connect Claude, asset preview (`.prev`, width auto, L661–662) | `app.js:49–54` |
| Toast | `.toast` (L186–187) | `--paper-2`, gold-d + rule outline offset 3, 16px, bottom 28, z 90, `tin` in | one at a time, 2.6s | `app.js:38` |
| HP popover | `.hp-pop` (L130–139) | `--paper-2`, gold-d + rule outline offset 3, width 250; rows grid 64 / 1fr / 66; boxed inputs | `.r.dmg` danger button | `app.js:66` |
| Slash / mention / link popover | `.pop` (L354–365, L982) | `--paper-2`, same frame, width 340, max-height 380, 17px | `.sel`, `.new`, `.none`, `.keys` footer, optional search input | `log.js:41–50` |
| Search palette | `.sx`, `.sx-b`, `.sx-r`, `.sx-f`, `.sx-empty` (L224–237) | scrim `0.08 0.01 50 / .55`, panel `--paper`, width 640, input 22px italic over a 3px double rule | groups (`.grp`), `.sel`, `mark` highlight, empty | `app.js:210` |
| Prototype map | `.pmap`, `.pmap-l` (L213–219) | `--paper`, width 330, max-height 78vh | prototype only | `app.js:237` |
| Tooltip | `.tip` (L45–46, L71) | `.px` on `--desk`, `--rule` | rail (right) and presence (below) | |
| Graph label | `.glabel` (L1106–1108) | literal dark, gold-d border, 15px + `.px` kind | `.hide` | `graph.js:72` |
| Drop hint | `.drop-hint` (L353) | 2px dashed gold, 22px italic | | `log.js:244` |
| World switch veil | `.switching` (L729) | literal veil, 22px italic gold | | `app.js:186` |

Inconsistencies: the floating-surface recipe (paper-2, gold-d border, rule outline offset 3) is
written out five times (`.menu`, `.hp-pop`, `.pop`, `.toast`, `.drawbar`), the dialog uses offset 5
and `--paper`, the palette uses offset 5 and `--paper`. Two scrim colours (`/ .6`, `/ .55`).
Native `title` attributes carry most tooltips (tree tools, presence, HP buttons) with no styled
equivalent. `.ghover` (L638) is dead.

### 2.15 Inputs

| Input | Classes (lines) | Look | Used in |
|---|---|---|---|
| Field | `.fld` (L196–200) + `.fld input/select/textarea`, `.inp` (L198) | label `.px` ink-3; underline-only 1px rule, 18px; focus `--world-accent` underline; `small` hint italic 14px | sign-in, dialogs, settings, tags filter, inventory |
| Boxed small | `.inline-in` (L165), `.hp-pop input` (L135), `.pop input` (L365) | `--desk` fill, 1px border (gold-d or rule) | tree rename, HP, link picker |
| Palette input | `.sx-b input` (L226) | 22px italic, 3px double underline | search |
| Title input | `.ntitle` (L502–505, L1055) | display 60px (64 on character; inline 52 on item) | lore, item |
| Inline editable | `.ie` (L842–846), `.inl` (L508–510, dead) | contenteditable, transparent underline, focus accent + ember wash | person, place, character |
| Data-list cell | `.dl input/select` (L550–555) | right-aligned 16px, `max-width:170px`, underline on hover | place details, item, quest, template preview |
| Stat input | `.abil2 input` (L1073–1074), dead `.tiles input` (L582), dead `.abil input` (L593) | display 700 28px, 54px wide, centred | character |
| Quick capture | `.qc input` (L1016–1020) | italic 16px, focus-within ember wash | table grid |
| Template row | `.frow input/select` (L697–699) | underline 16px | templates |
| Plain select | `select` (L201), `.gctl select` (L627), `.mtable select` (L686) | `--paper` fill, 1px rule | members, graph (old) |
| Range | `.gset input[type=range]` (L631, dead) | `accent-color: --ember` | |
| Textarea | `.inp` textarea (`screens.js:309`) | underline | import answer |

### 2.16 Checkboxes and toggles

| Element | Classes (lines) | Look |
|---|---|---|
| Review checkbox | `.itm-row input` (L443–445) | 18×18 gold-d square, checked ember-d fill with drawn tick |
| Task checkbox | `.ed ul.task>li>input` (L323–325) | 15×15 gold-d square, checked ember-d fill, **no tick** |
| Radio | native (`screens.js:274`) | unstyled browser radio |
| Proficiency marker | `.skl i` (L606–608, `.p1`, `.p2`) | 10px diamond: empty, gold-d fill, ember fill with double ring |
| GM pill box | `.gmpill i` (L77–79) | 9px square, ember when on |
| Connection state | `.connstate i` (L433–435) | 9px diamond, verd when `.ok` |
| Swatches | `.swatches button` (L671–673), `.drawbar .sw` (L393–394) | 28px (outline 2px gold offset 2) and 16px (outline 1px gold offset 2) colour squares |

Two checkbox looks (with and without a tick) and an unstyled native radio.

### 2.17 Lists and timeline entries

| Element | Classes (lines) | Layout | Used in |
|---|---|---|---|
| History entry | `.entry` (L516–524) | grid 96 / 1fr, session number display 30px ember + `.px` date, 20px prose | person, place, item, character Story |
| Road stop | `.stop`, `.stops`, `.road` (L877–893) | 5 columns, `svg.rt` dotted route between cards | Home |
| Session row | `.srow` (L936–947, L1126–1127) | grid 200 / 1fr / 150 / 80 | Adventure Log |
| Recap line | `.lines li` (L249–250, L863–864) | diamond bullet, 19px (16 in hero) | Home hero, |
| Log bullet | `.ed ul>li` (L318–327) | diamond bullet + pixel timestamp in the gutter (`data-ts`) | session log |
| Prose bullet | `.prose ul.plog li` (L530–532) | diamond bullet | sealed sessions |
| Thread list | `.threads li` (L279–283) | 9px **square** marker | Home open threads |
| Applying list | `.applying li` (L462–465) | 10px diamond, `.ok` ember fill | wrap-up apply |
| Import step | `.istep` (L687–690) | 12px diamond | settings import |
| Named / HP / recent | `.named li` (L367–369), `.hp li` (L370–377, L1022), `.recent li` (L726–728), `.whohere li` (L556–559, L1044–1047), `.applist li` (L680–681), `.inv li` (L611–614), `.tlist2 a` (L924–931) | space-between rows with a `--rule` divider | sidebars, settings |
| Numbered guide | `.guide` (L677–679) | counter in display 24px ember | Connected apps |
| Review row | `.itm-row` (L441–451) | grid 30 / 1fr / 230 (180 < 1320), checkbox + quote + target | wrap-up review |
| Relationship sentence | `.rels p` (L533–536) | sentence per row | note asides |

Diamond markers are implemented about fifteen times at sizes 6, 7, 8, 9, 10 and 12px (`.lines`,
`.ed ul`, `.plog`, `.applying`, `.istep`, `.skl`, `.connstate`, `.row .ic.dia`, `.tab .kd`,
`.wname i`, `.mtable i`, `.sx-r .ic`, `.tlist2`, `.glegend i`, `.dia` in the search palette).
One `Diamond` primitive with size and fill props would replace them.

### 2.18 Data display

| Element | Classes (lines) | Notes |
|---|---|---|
| Stat tiles | `.tiles2`, `.tile` (L1057–1069), `.hpv`, `.hpb` | `.tile.hp` is a wide tile with HP value, five buttons and a bar; dead older `.tiles` (L577) |
| Ability row | `.abil2` (L1070–1076) | six cells with input, modifier and label; dead older `.abil` (L590) |
| Stat strip | `.stats` (L545–549) | person "Sheet" fold |
| Stat values | `.svals` (L618–621) | 4- or 6-column boxed values (the 6-column version is inline, `screens.js:184`) |
| Skills | `.skl` (L603–610) | two columns, grid 18 / 1fr / 36 / 36 |
| Inventory | `.inv` (L611–615) | grid 44 / 1fr / auto / 24 plus add form |
| Features | `.feat` (L616–617) | `dl` |
| Data list | `.dl` (L550–555) | label left, value or input right |
| Members table | `.mtable` (L682–686) | pixel `th`, double rule |
| Tally | `.tally` (L474–480) | three columns, display 34px numbers |
| Mini graph | `canvas.mini` (L388), `log.js:23` | 200px tall canvas |
| 3D preview | `.g3p` (L289–291) | Home "The web" |

### 2.19 Scene art

`.scene` (L240–241) frames a pixel-art `canvas[data-scene]` (double frame gold-d/rule offset 4,
`--desk`). Variants: `.scene.hero` (L854–855) with `.hplate` and `.begin` laid over it, `.scene.sesshead`
(L1031–1032, L1124–1125), `.stop .scene` (no outline, L884), `.srow .scene` (L939–940), the
sign-in left panel (L703–705), place header (`.placehead`, L561, L1040–1043), the tags list thumb
(L929), and the "other world" Home. `.scene .where` (L246) is dead. Drawn by `scenes.js`
(`C.renderScene`) with the `engine.js` indexed palette.

### 2.20 Seals

The wax seal is drawn by `sealSvg` (`app.js:35`) or `sealSmall` (`log.js:33`) from the shared
`#sealS` symbol, at six sizes with six letter styles:

| Use | Class (lines) | Size | Letter |
|---|---|---|---|
| Rail world | `.seal` (L38–44) | 52 | frak 24px |
| World card | `.wcard .wseal` (L757–758) | 60 | frak 28px |
| Small inline | `.wxs` (L874–876) | 34 (54 in `.srow`, L947) | display 700 10px (14px in `.srow`) |
| Sealed strip | `.sealed-strip svg` (L403) | 84 | SVG text 17px + 5.5px "SEALED" |
| Galley | `.sealbig` (L469–471, L484–487) | 260 box, 170 seal | same SVG text; stamp animation |
| Past session | inline SVG (`log.js:277`) | 84 | SVG text, different y (56 vs 47) |

`.stop .wx` (L891–893) lost its markup at 23:40 and is now dead CSS.

### 2.21 Editor (session log)

`.ed` (L315–349, L1011–1015 for pads): 21px / 1.72 prose (17px / 1.6 in pads), diamond bullets,
numbered list with display numerals, task list, `h4` 28px / `h5` 23px gold / `h6` pixel 11px,
blockquote with a gold-d curly quote, `hr` as a dotted gold-d row, `.callout` (gold-d frame plus
outline offset 3, gold wash; `.warn` wax), table with pixel `th`, `figure` (max 420×320, double
frame) with pixel `figcaption`, `a.just` highlight flash, placeholder via `data-ph`. Timestamp
gutter `li[data-ts]::after` (L326, L734, L756, L976, L1014) is repositioned five times for the
page, grid and narrow layouts. Section heading `.log h3` (L311–314, L968–972) with face, label,
byline and pixel role. Table-grid pad header `.ph` (L1002–1010).

### 2.22 Drawing toolbar

`.drawbar` (L389–397, L752–753, L756, L997) sticky vertical tool column: 30px buttons (28, then
26 below 1320), `.sw` ink swatches 16px, `.z` zoom readout in pixel 8px, `hr` separators, SVG icons
with `stroke-width:1.6`. Width 44 → 40 → 34 across three rule blocks.

### 2.23 Wrap-up pieces

`.prompt` (L423, dashed gold-d quote box), `.urlrow` / `.url` copy field (L424–425, also in
settings), `.wait` (L426–429), `.notconn` (L430–432), `.connstate` (L433–435), `.rv-h` (L436–438),
`.grp` (L439–440), `.itm-row` (L441–451), `.unc` (L451), `.sugg` (L455–456, dashed rule),
`.apply` (L457–458), `.applyb` (L459–461), `.applying` (L462–465), `.galley` + `.tally` +
`.proof` (L466–487), and the skeleton rows drawn with inline styles in `reviewPanel`
(`log.js:309`), which re-create `.hpbar`'s dashed fill.

### 2.24 Page furniture

| Element | Classes (lines) | Notes |
|---|---|---|
| Page padding | `.pagepad` (L251, L1123) | 28 48 80; index pages become a framed sheet in the merge layer |
| Page title | `.h1` (L252) 48px; `.loghead h1` 52 (L950); `.log h1` 48 (L297); `.note h1` / `.ntitle` 60 (L502); `.cbody .ntitle` 64 (L1055); item title inline 52; `.signin h1` 46 (L707); `.notfound h1` 44 (L570); `.galley h2` frak 64 (L472) | seven title sizes for one role |
| Dek | `.dek` (L253) italic 17px `--ink-2`; `.log .sub`, `.loghead .sub` 17px (L298, L951) | |
| Breadcrumb | `.crumb` (L491–493) | `.px`, spacer, "Edited just now", `.dots` menu |
| Meta row | `.meta` (L299, L952) | flex-wrap row of status, presence and Live |
| Note header | `.nhead` (L498–505, L1037–1039), `.itemhead` (L562), `.chead` (L573, L747, L1050), `.placehead` (L561) | four header layouts |
| Callout box | `.tonight` (L259–262) | dead |
| Not found | `.notfound` (L569–570) | centred |
| Empty text | `.mut.it`, `.empty`, `.sx-empty`, `.none` | four empty-state styles |
| Two-column layouts | `.note` (L490, L735), `.g2` (L256), `.g4` (L910, L1112), `.setgrid` (L670), `.wrap` (L409, L740), `.logwrap` (L295, L967, L973–976, L994–997, L1113), `.tk` (L694), `.wcards` (L710), `.mychars` (L716), `.p4` (L895), `.agrid` (L652), `.pads` (L998) | every grid is hand-written with fixed px side columns (300, 320, 340, 380, 400) |

### 2.25 Graph chrome

`.orrery-wrap` / `.orrery-host` / `.orrery-wait` (L1088–1091), `.gnav` (L1089, L1092) positioned
`right:278px` to clear the Orrery's own panel, `.gswitch` (L1093–1096), `.gview` / `.g3view`
(L1097–1099), `.gctl` with `.ttl` (L1100–1101), `.glegend` (L1102–1104), `.gstatus` (L1105),
`.glabel` (L1106–1108). The graph pages use literal colours throughout and do not follow the Day
theme.

### 2.26 Sign-in, /me, settings odds and ends

`.signin` (L702–709), `.wcard` / `.wcards` (L710–715, L757–758, L1081–1085), `.wtn` (L1083–1085),
`.mychars` (L716–720), `.scard` (L721–725), `.recent` (L726–728), `.mehead` (L1080),
`.settabs`, `.setgrid`, `.swatches`, `.radio`, `.guide`, `.applist`, `.mtable`, `.istep`,
`.chat` (L691–693, bubbles with `p.you`), `.tk`, `.frow`, `.dropzone` (L659–660, `.over`),
`.agrid` / `.atile` (L652–658, L1122), `.athumbs` (L911–914), `.tcloud` / `.tfil` (L915–923),
`.tlist2` (L924–931), `.sesst` / `.slist` / `.srow` (L934–947).

---

## 3. Class-name collisions and dead CSS

Collisions, where one class name styles unrelated components:

| Class | Meanings | Effect |
|---|---|---|
| `.open` | session status pill (L300); open folder `.row.open`; open session `.srow.open` (L938) | open folder rows get `display:flex`, `white-space:nowrap` and ember text from the status pill. Audit D-COLLIDE-1 |
| `.grp` | wrap-up group (L439); search palette group heading `.sx-r .grp` (L229) | search group headings inherit `margin-top:18px` |
| `.mini` | mini-graph canvas (L388); `.tcloud.mini` (L919) | the Home tag cloud is forced to `height:200px`, `width:100%`, `cursor:pointer` |
| `.sw` | "Seen with" grid (L537); drawbar ink swatch (L393) | swatches inherit `display:grid` and a 3-column template |
| `.seg` | button segmented control (L452); link segmented control (L961) | the second definition adds `margin-bottom:6px` to both |
| `.ph` | editor placeholder `.ed .ph` (L347); table-grid pad header `.ph` (L1002) | any `.ph` inside an editor would become a 4-column grid |
| `.hp` | party HP list `.hp li` (L370); HP stat tile `.tile.hp` (L1061) | `.hp canvas, .hp img` sizing (L371) would hit any portrait inside the HP tile |
| `.live` | meta Live badge (L308); pad status `.st.live` (L1007) | `.live{margin-left:auto}` pushes the pad status right |
| `.k`, `.t`, `.s`, `.n`, `.d` | one-letter element classes reused across components | low risk, hard to grep |

Dead selectors (no markup produces them): `.pdots` (L161), `.diam` (L250), `.tl` (L265),
`.party` (L271), `.pc` (L272–277), `.g3c` (L278), `.places` (L284), `.vg` (L285), `.zoomer` (L296),
`.trig` (L349), `.wrapback` (L410), `.inl` (L508), `.tiles` (L577), `.hpctl` (L585), `.abil` (L590),
`.gwrap` (L624), `.gset` (L629), `.gstat` (L632), `.gtitle` (L636, L751), `.ghover` (L638),
`.tagidx` (L641), `.tlist` (L645), `.tonight` (L259), `.scene .where` (L246), `.tn-b` (L828),
`.hero .wt` (L856), `.stop .wx` (L891), `.row .ic.fold` (L151). About 100 of the 1127 lines.

---

## 4. Raw colour literals outside `:root`

L21 `::selection`; L23–26 link underlines; L40, L44 seal letters; L59–60 chrome; L78 GM pill on;
L95–96 tabs; L107, L194, L264, L460, L867 primary hover; L146, L818 row hover; L177 scrim; L221
proto hover; L224 search scrim; L234 search mark; L242–246 plate; L259 tonight; L335 callout; L349
trig; L353 drop hint; L401 sealed strip; L466 galley; L522 fresh entry; L660 dropzone over; L729
switching; L802 candle; L825 tonight row; L844, L848 inline-edit focus; L856–857 hero title (dead);
L859–865 hero plate; L871 begin avatars; L873 sealed begin; L876, L893 seal letters; L898 pcard
hover; L999 pad; L1020 quick-capture focus; L1043 plate edit hover; L1052 change-portrait bar;
L1058 tile; L1099–1107 graph chrome.
