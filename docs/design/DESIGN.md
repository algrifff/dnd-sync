# Compendium design system

This is the specification for every token and component in Compendium's UI. Before you write any
UI, find the component here or in `/dev/ui`. If nothing fits, add a variant to the closest
component, including its gallery entry and its entry here, in the same PR. Never write a local
one-off.

- The plan that builds this is [`PLAN-ui-system.md`](PLAN-ui-system.md).
- The visual reference is the night-mode click-through demo (`docs/design/mockups/proto-final/`,
  renders in `docs/design/mockups/shots/final/`). Match the look of the screenshots, not the demo
  CSS.
- Code lives in `server/src/components/ui/` (primitives) and `server/src/components/patterns/`
  (composed pieces). The gallery is `/dev/ui`.

**Status** on each entry is **planned** (specified, not built), **built** (exists in `ui/` or
`patterns/`, with a gallery entry), or **migrated** (built, and every copy it replaces is deleted).
On 12 December 2026 every entry is **planned**.

**Search tip.** Each entry lists the demo classes and the production files it replaces. To find
the component for something you saw, search this file for the class name (`.btn.solid`) or the
file name (`PresencePanel`).

## Contents

1. [Layout laws](#1-layout-laws)
2. [Tokens](#2-tokens)
3. [Primitives](#3-primitives) (`components/ui/`)
4. [Patterns](#4-patterns) (`components/patterns/`)
5. [Page templates](#5-page-templates)
6. [Writing in the UI](#6-writing-in-the-ui)
7. [Replacement index](#7-replacement-index)

---

## 1. Layout laws

Each component entry states how it meets these. The full table, with how each law is enforced,
is in the plan, section 4.

| ID | Law |
|---|---|
| L1 | Live state never changes layout. Presence, typing, saving, counts and timers change colour, opacity or outline only, inside slots that reserve their space. |
| L2 | Every text slot either truncates (ellipsis plus `title`) or wraps on purpose (`line-clamp`), never neither. Flex and grid children that hold text have `min-width: 0`. |
| L3 | Nothing renders outside its container. Overlays go to the portal root. |
| L3a | Frames draw inside the box: a border plus an inset outline, never an outline outside. |
| L4 | Components respond to their own width with container queries, and document their collapse steps. |
| L5 | One scroller per region, with `scrollbar-gutter: stable`. |
| L6 | Controls share the height scale: 28, 34 and 44 px. |
| L7 | Icons, avatars and portraits have fixed sizes and `flex: none`. |
| L8 | Every value comes from a token. Arbitrary values exist only inside `components/ui/`. |
| L9 | Every interactive element has default, hover, focus-visible, active and disabled states. A disabled control states why in a tooltip. |
| L10 | Every component survives the torture data: a 60-character unbroken name, 12 people, zero items, 500 items, and a 3-line label in a one-line slot. |

---

## 2. Tokens

Tokens are CSS variables on `:root` (night, the default) and `[data-theme='day']`, mapped into
Tailwind v4 with `@theme inline`. Tailwind's default colours, radii, shadows, fonts and text sizes
are cleared, so only these exist. Use the utility (`bg-paper`, `text-ink-2`, `border-rule`), never
`bg-[var(--paper)]`.

Any new token goes into both themes in the same commit, and into this section.

### 2.1 Colour

#### Surfaces

| Token | Utility | Night | Day | Use |
|---|---|---|---|---|
| `--desk` | `bg-desk` | `oklch(0.12 0.012 50)` | `oklch(0.83 0.035 72)` | Page background behind the dither, field fills, rail |
| `--sunk` | `bg-sunk` | `oklch(0.15 0.016 50)` | `oklch(0.91 0.03 82)` | Sidebar, header bar, tab strip |
| `--panel` | `bg-panel` | `oklch(0.17 0.02 52 / .84)` | `oklch(0.955 0.022 86 / .9)` | Every in-page framed surface over the dither: log, note sheet, aside panels, cards. Replaces the demo's `--box` and four raw tints |
| `--paper` | `bg-paper` | `oklch(0.195 0.024 52)` | `oklch(0.955 0.022 86)` | Solid surfaces: dialogs, search palette, active tab |
| `--paper-2` | `bg-paper-2` | `oklch(0.23 0.03 55)` | `oklch(0.925 0.03 83)` | Floating surfaces (menus, popovers, toast), "on" segments |
| `--paper-3` | `bg-paper-3` | `oklch(0.27 0.035 58)` | `oklch(0.89 0.035 80)` | Hover and selected rows |
| `--plate` | `bg-plate` | `oklch(0.12 0.012 50 / .9)` | same | Text plate laid over pixel art. Stays dark in both themes on purpose |
| `--scrim` | `bg-scrim` | `oklch(0.08 0.01 50 / .6)` | `oklch(0.2 0.02 50 / .35)` (provisional) | Behind dialogs and the search palette. The only scrim |

#### Text and lines

| Token | Utility | Night | Day | Use |
|---|---|---|---|---|
| `--ink` | `text-ink` | `oklch(0.9 0.03 84)` | `oklch(0.25 0.025 55)` | Body text, active labels |
| `--ink-2` | `text-ink-2` | `oklch(0.77 0.03 78)` | `oklch(0.4 0.025 60)` | Secondary text, meta |
| `--ink-3` | `text-ink-3` | `oklch(0.6 0.03 70)` | `oklch(0.52 0.025 65)` | Muted text, pixel labels, placeholders |
| `--rule` | `border-rule` | `oklch(0.37 0.035 60)` | `oklch(0.74 0.04 72)` | Every hairline, quiet frames, the scrollbar thumb |
| `--gold` | `text-gold` | `oklch(0.82 0.12 84)` | `oklch(0.55 0.11 74)` | Headings, section labels, hover text, item links |
| `--gold-d` | `border-gold-d` | `oklch(0.64 0.1 76)` | `oklch(0.55 0.1 74)` (phase 6 fixes the collapse with `--gold`) | Emphasis frames, double rules, scrollbar hover |

#### Accents and states

| Token | Night | Day | Use |
|---|---|---|---|
| `--ember` | `oklch(0.73 0.15 42)` | `oklch(0.52 0.17 33)` | Active underline, kickers, warnings, person links |
| `--ember-d` | `oklch(0.55 0.17 33)` | `oklch(0.44 0.15 30)` | Primary button fill, active frame |
| `--ember-h` | `oklch(0.6 0.18 35)` | `oklch(0.47 0.16 31)` (provisional) | Primary button hover. Replaces the six copies of the literal |
| `--on-ember` | `oklch(0.97 0.02 85)` | same | Text on ember fills |
| `--wax` | `oklch(0.5 0.17 28)` | same | Danger borders, GM-only rule, low HP |
| `--verd` | `oklch(0.76 0.08 170)` | `oklch(0.45 0.08 172)` | Live, healthy, success |
| `--lapis` | `oklch(0.78 0.075 245)` | `oklch(0.42 0.13 262)` | Typing, temporary HP, information |
| `--plum` | `oklch(0.72 0.1 320)` | `oklch(0.45 0.12 320)` | Private badge |
| `--world-accent` | `var(--ember)` | same | Set inline per World from `groups.header_color`. Inline-editor focus underline, world name diamond. Read it, never prop-drill it |

Semantic aliases, for code that means a state rather than a hue: `--danger: var(--wax)` (borders)
with `--danger-text: var(--ember)`, `--success: var(--verd)`, `--info: var(--lapis)` and
`--warning: var(--ember)`.

Washes, for tinted backgrounds. These are the only alpha mixes allowed outside `ui/`:
`--ember-wash` (`--ember` at 8 %), `--row-hover` (`--paper-3` at 50 %) and `--link-line`
(the link's own colour at 35 %, for underlines). Write them as `color-mix(in oklch, var(--ember) 8%,
transparent)` inside the token.

#### Kind colours

There is one table, and the Orrery's mapping is production truth. The tree diamond, link colour,
tab diamond, search icon, graph node and legend all read these tokens.
`orrery/palette.ts#kindColor` resolves them instead of keeping its own switch.

| Token | Value | Kind |
|---|---|---|
| `--kind-character` | `var(--gold)` | character |
| `--kind-person` | `var(--lapis)` | person |
| `--kind-creature` | `var(--ember-d)` | creature |
| `--kind-location` | `var(--verd)` | location |
| `--kind-item` | `var(--ember)` | item |
| `--kind-quest` | `var(--ink-2)` | quest |
| `--kind-lore` | `var(--ink-3)` | lore |
| `--kind-session` | `var(--gold-d)` | session |
| `--kind-note` | `var(--ink-2)` | plain note |

Small text in `--kind-character` on day paper fails contrast. Use `EntityLink`, which switches
character text to `--gold-d` in day.

#### HP and presence

- `--hp-ok: var(--verd)`, `--hp-mid: var(--ember)`, `--hp-low: var(--wax)` and
  `--hp-temp: var(--lapis)`. The thresholds are in `HpBar`.
- `--pc` is each person's presence colour, from their profile cursor colour, and it is set inline
  as a CSS variable (`style={{'--pc': colour}}`), which is the allowed form of inline style. It
  colours that person's avatar outline, caret, cursor flag and pointer. The choices are a fixed list
  of eight hues, each contrast-checked against `--paper` in both themes.

#### Canvas colours

Canvas and WebGL code cannot read CSS variables. It resolves tokens through
`getComputedStyle` at mount and again when `data-theme` changes, as `orrery/palette.ts` already
does. Hex or oklch literals in canvas code are allowed only for art palettes (the dither ramps and
the pixel-art scene palette), and these live in one file per renderer.

### 2.2 Type

#### Families

Load all four with `next/font/google` in `app/layout.tsx`. Each exposes a variable such as
`--font-eb-garamond`, and `@theme` maps it to a utility.

| Utility | Family | Weights | Use |
|---|---|---|---|
| `font-serif` (body default) | EB Garamond | 400, 500, 400 italic | All prose and UI text |
| `font-display` | Cormorant Unicase | 600, 700 | Titles, numerals, log tabs |
| `font-px` | Silkscreen | 400 | Pixel labels only, always uppercase, with `-webkit-font-smoothing: none` |
| `font-frak` | UnifrakturMaguntia | 400 | Seal letters and the sealed-galley headline only |

Inter, Fraunces and the hard-coded mono stack are removed.

#### Scale

Thirteen steps replace the demo's 38 sizes and production's 20.

| Utility | Size / line-height | Family, weight | Use |
|---|---|---|---|
| `text-px-sm` | 9 / 1 | px | Badges, counts, timestamps, keyboard hints |
| `text-px` | 10 / 1 | px | Section labels, kickers, tab labels in pixel style, field labels |
| `text-caption` | 14 / 1.3 | serif, often italic | Meta lines, hints, sub-labels, captions |
| `text-ui-sm` | 15 / 1.35 | serif | Tree rows, chips, nav links, menu items, dense lists |
| `text-ui` | 16 / 1.4 | serif | Buttons, inputs, dialog text, default UI |
| `text-body` | 18 / 1.55 | serif | Note prose, panel prose |
| `text-prose` | 21 / 1.7 | serif | Session log entries |
| `text-h4` | 20 / 1.2 | display 700 | Log tabs, card titles, small headings |
| `text-h3` | 24 / 1.15 | display 700 | Panel titles, ability numerals |
| `text-h2` | 30 / 1.1 | display 700 | Dialog titles, section titles, stat numerals, session numbers in History |
| `text-h1` | 40 / 1.05 | display 700 | Index page titles, the step down for long Note titles |
| `text-title` | 52 / 1.05 | display 700 | Note and session titles. One size for one role |
| `text-hero` | 64 / 1 | display 700 or frak | Home hero title, sealed galley |

Rules:

- **Pixel text uses 9 or 10 px only.** Silkscreen is crisp on its native grid, and 8 px is
  retired. Pixel labels are decoration. Their words must also be in the accessible name or in visible
  serif text.
- **Numbers that change use tabular numerals** (`tabular-nums`): HP, timers, counts and tallies
  (L1).
- **Titles autoscale by length** with `titleSizeClass(name, tier)` from
  `notes/sheet-header/util.ts`: `text-title` down to `text-h1`, then wrapping to two lines, then
  `line-clamp-2` with the full name in `title`.
- **Display and edit states share font, size and weight.** Clicking an inline editor must not
  change the text's style.
- Letter-spacing is `0.06em` on pixel text and `0.04em` on display caps. Nothing else.

### 2.3 Spacing

Tailwind's 4 px spacing unit stays. These steps are allowed:

| Step | 0 | 0.5 | 1 | 1.5 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| px | 0 | 2 | 4 | 6 | 8 | 12 | 16 | 20 | 24 | 32 | 40 | 48 | 64 | 80 |

Typical uses: 4 between an icon and its label, 8 between controls in a row, 12 between list rows,
16 inside panels, 24 between panels, 32 for page gutters, and 48 or 80 for the page top and bottom.
Other multipliers (7, 9, 11, 14, 15) are lint errors.

### 2.4 Sizes

| Group | Tokens |
|---|---|
| Control height | `--h-sm: 28px`, `--h-md: 34px`, `--h-lg: 44px` |
| Icon | `--icon-xs: 12px`, `--icon-sm: 14px`, `--icon-md: 16px`, `--icon-lg: 20px`. Stroke width 1.5 |
| Avatar (square) | `xs 16`, `sm 22`, `md 26`, `lg 36`, `xl 56` |
| Portrait (5 : 6) | `xs 20×24`, `sm 25×30`, `md 30×36`, `lg 75×90`, `xl 200×240`, `hero 240×288` |
| Seal | `sm 34`, `md 52`, `lg 84`, `xl 170` |
| Layout | rail `76px`; sidebar `290px` (`260px` when the viewport is under 1440); aside column `300px`; header `54px`; tab strip `38px`; prose measure `72ch`; dialog widths `sm 400`, `md 480`, `lg 640`, `xl 880` |

### 2.5 Frames

The house frame is a double line: a 1 px border and a 1 px inset line. It replaces every shadow,
and every radius, in the app.

```css
/* the recipe, owned by Surface; never written by hand outside ui/ */
border: 1px solid var(--frame-outer);
outline: 1px solid var(--frame-inner);
outline-offset: calc(-1 * var(--frame-gap) - 2px); /* draws inside the box (L3a) */
```

| Variant | Outer | Inner | Gap | Use |
|---|---|---|---|---|
| `quiet` | `--rule` | `--rule` | 4 px | Panels, the log, note sheets, cards |
| `emphasis` | `--gold-d` | `--rule` | 4 px | Dialogs, floating surfaces, plates, portraits |
| `active` | `--ember-d` | `--ember-d` | 3 px | The open session, "mine" pad, the primary button |
| `single` | `--rule` | none | — | Dense rows, chips, fields in boxed style |
| `dashed` | `--gold-d` dashed | none | — | Add or new tiles, drop zones |

Content inside a framed box keeps at least `gap + 4px` of padding, so it never touches the inner
line. Because the frame is inside the box, a framed child can sit flush in a scroll container and
nothing is clipped.

### 2.6 Rules (lines)

| Utility | Recipe | Use |
|---|---|---|
| `rule` | `1px solid var(--rule)` | List dividers, sidebar section headers, table rows |
| `rule-double` | `3px double var(--gold-d)` | Under panel and page section headers, tab baselines, table heads |
| `rule-dotted` | dotted `--gold-d`, 1 px | `<hr>` in prose |

### 2.7 Layers (z-index)

| Token | Value | What sits here |
|---|---|---|
| `--z-base` | 0 | Page content, the dither canvases (they sit at the back by DOM order) |
| `--z-sticky` | 10 | Sticky headers, the tab strip, the drawing toolbar, sticky table heads |
| `--z-live` | 15 | Drawing ink, live pointers, cursor flags, the drop hint |
| `--z-chrome` | 20 | App header and rail |
| `--z-overlay` | 50 | Everything in the portal root: tooltips, menus, popovers, dialogs, the search palette. They stack by DOM order, so the newest is on top |
| `--z-toast` | 60 | Toasts |

No other z-index value is allowed outside `ui/`.

### 2.8 Motion

| Token | Value | Use |
|---|---|---|
| `--dur-fast` | 150 ms | Hover colour, focus |
| `--dur` | 200 ms | Default transitions, menus opening |
| `--dur-slow` | 400 ms | Rows entering, panels folding |
| `--ease` | `cubic-bezier(.2,.7,.2,1)` | Default ease-out |
| `--ease-stamp` | `cubic-bezier(.3,1.4,.5,1)` | The seal stamp only |
| `--ease-glide` | `cubic-bezier(.3,.7,.2,1)`, 1.6 s | Live pointer glide only |

Keyframes, defined once in `globals.css`: `breathe` (opacity pulse, 1.2 s, for live and typing
marks), `row-in` (fade plus 4 px rise, `--dur-slow`), `toast-in`, `stamp`, and `drift` (the
background contour, 80 s).

Under `prefers-reduced-motion: reduce`, every keyframe stops, transitions shorten to 1 ms except
opacity fades of 150 ms or less, the dither canvases draw one static frame, and the Orrery hover
ripple is off.

Motion never moves layout. Use opacity, transform and colour only (L1).

### 2.9 Scrollbars

There is one scrollbar style everywhere. It is defined once in `globals.css` and never restyled
per component.

```css
::-webkit-scrollbar { width: 10px; height: 10px; }
::-webkit-scrollbar-track, ::-webkit-scrollbar-corner { background: transparent; }
::-webkit-scrollbar-thumb {
  background: var(--rule);
  border: 3px solid transparent;   /* a 4 px bar inside a 10 px gutter */
  background-clip: padding-box;
  border-radius: 0;
}
::-webkit-scrollbar-thumb:hover { background-color: var(--gold-d); }
::-webkit-scrollbar-button { display: none; }
@supports not selector(::-webkit-scrollbar) {
  * { scrollbar-width: thin; scrollbar-color: var(--rule) transparent; }
}
```

- Every scroll container is a `ScrollArea`, which sets `scrollbar-gutter: stable`, so content does
  not shift when the bar appears (L1, L5).
- Horizontal scrollers (the note tab strip, wide tables) fade their edges with a mask when more
  content exists in that direction.
- `body` never scrolls. The shell's main region is the page scroller.

### 2.10 Focus

- **Default:** `:focus-visible { outline: 1px dashed var(--gold); outline-offset: 3px; }`. On a
  framed control this replaces the inset line while focused, which is intended.
- **Fields and inline editors:** no outline. The underline turns `--world-accent` and thickens by
  drawing an extra `inset 0 -1px 0` shadow. The border width never changes, so focus causes no shift
  (L1).
- **Never** remove focus styling without the replacement above. `outline-none` outside `ui/` is a
  lint error.

### 2.11 Container-query thresholds

Components query their own width (`container-type: inline-size` on their root). Viewport media
queries are used only by `AppShell`, for the sidebar width at 1440. Each component lists its
thresholds in its entry. The shared names are:

| Name | Width | Typical step |
|---|---|---|
| `@narrow` | < 480 px | Icon-only buttons, faces-only presence |
| `@compact` | < 640 px | Two columns become one, labels shorten |
| `@regular` | < 960 px | Aside narrows to 260 px |
| `@wide` | ≥ 1280 px | Extra columns, larger art |

### 2.12 States

| State | Treatment |
|---|---|
| Hover | Text to `--gold`, or fill to `--paper-3` for rows and secondary buttons |
| Active (pressed) | Fill one step darker (`--paper-2`), no movement |
| Selected | `--paper-3` fill plus `--gold` text, or the variant's "on" recipe |
| Disabled | 50 % opacity, `cursor: not-allowed`, the reason in a `Tooltip`. Never hidden |
| Busy | The control keeps its width, a `Spinner` replaces the icon or sits before the label, and `aria-busy` is set |
| Error | `--wax` underline or border, message below in `text-caption` `--ember` |

---

## 3. Primitives

Every primitive is one file in `server/src/components/ui/` with a named export, a gallery section
in `/dev/ui`, and an entry here. Props follow one convention: `variant`, `size`, and `tone` where
colour varies; boolean states are adjectives (`disabled`, `busy`, `selected`); and `className` is
accepted for margins only.

Each entry uses the same headings: **Status**, **Replaces**, **Anatomy**, **API**, **Variants and
sizes**, **States**, **Layout**, **A11y**, **Don't**.

### 3.1 Icon

- **Status:** planned
- **Replaces:** direct `lucide-react` imports with 14 different `size` values; ad hoc inline SVGs.
- **Anatomy:** one SVG.
- **API:** `<Icon name="trash" size="sm|md|lg|xs" />`. `name` is a union of the icons the app uses,
  mapped to lucide components in one file. Pixel glyphs for kinds use `KindGlyph` (4.20).
- **Variants and sizes:** sizes from 2.4, stroke 1.5, `currentColor`.
- **Layout:** `flex: none`, `display: block`, square box (L7).
- **A11y:** `aria-hidden` by default. The parent control carries the label.
- **Don't:** import lucide directly outside `Icon`. Don't pass a numeric size.

### 3.2 PixelLabel

- **Status:** planned
- **Replaces:** `.px` and the five classes that restate it (`.badge`, `.dispo button`, `.tagrow a`,
  `.seg a`, `.proto`); `text-[10px] uppercase tracking-wide` in production.
- **Anatomy:** inline text in Silkscreen, uppercase.
- **API:** `<PixelLabel size="sm|md" tone="muted|gold|ember|lapis|verd">Named tonight</PixelLabel>`.
  `as` picks the element (default `span`; `h2` to `h6` for section headers).
- **Variants and sizes:** `sm` 9 px, `md` 10 px (default). Tone defaults to `muted` (`--ink-3`).
- **Layout:** `white-space: nowrap`. In a constrained slot it truncates with an ellipsis (L2).
- **A11y:** the text is real text and is read normally. Use sentence case in source and let CSS
  uppercase it, so screen readers do not spell it out.
- **Don't:** use it for anything longer than four words, or for the only copy of important
  information.

### 3.3 Diamond

- **Status:** planned
- **Replaces:** about fifteen diamond markers at six sizes (`.lines`, `.ed ul`, `.plog`,
  `.applying`, `.istep`, `.skl i`, `.connstate i`, `.row .ic.dia`, `.tab .kd`, `.wname i`, `.mtable
  i`, `.sx-r .ic`, `.tlist2`, `.glegend i`); the `.threads li` square marker.
- **Anatomy:** a square rotated 45°.
- **API:** `<Diamond size="sm|md|lg" tone="kind-person|ember|..." fill="none|solid|ring" pulse />`.
- **Variants and sizes:** `sm` 6 px (tabs, inline), `md` 8 px (lists, tree), `lg` 10 px
  (steps, proficiency). `fill="ring"` is the double ring for expertise. `pulse` applies `breathe`
  (the current import step).
- **Layout:** `flex: none`, centred on the first line of the adjacent text.
- **A11y:** `aria-hidden`. If the fill carries meaning (done, proficient), the row's text says so.

### 3.4 Kbd

- **Status:** planned
- **Replaces:** `.search kbd`.
- **API:** `<Kbd>Ctrl K</Kbd>`. It renders the platform's modifier name.
- **Variants and sizes:** one size, `text-px-sm`, single frame `--rule`, padding 1 px 4 px.
- **Layout:** `flex: none`, `white-space: nowrap`.

### 3.5 StatusDot and LiveBadge

- **Status:** planned
- **Replaces:** `.live` and `.live i`, `.open` (session status), `.ph .st`, `.connstate`.
- **Anatomy:** `StatusDot` is a 7 px dot (the one round shape in the app). `LiveBadge` is a dot
  plus a pixel label.
- **API:** `<StatusDot tone="verd|ember|lapis|ink-3" pulse />` and
  `<LiveBadge state="live|open|closed|connecting" label?="Live" />`.
- **States:** `open` is ember with a breathing square, `live` is verd, `closed` is `--ink-3` with
  no animation, and `connecting` is lapis breathing.
- **Layout:** a fixed width for the longest label in the set, so switching state never moves its
  neighbours (L1). `flex: none`.
- **A11y:** `role="status"`. State changes are announced politely, and only when they change.

### 3.6 Surface

- **Status:** planned
- **Replaces:** the eleven framed-surface recipes: `.box`, `.panel`, `.sheetp`, `.readable`, `.log`,
  `.chead`, `.pagepad` sheet, `.sheet`, `.pad`, `.galley`, `.sealed-strip`, `.srow`, `.stop`,
  `.wcard`, `.plate`, `.hplate`; production's `rounded-[R] border bg-[var(--X)]` in 12
  combinations, and all 17 shadow strings.
- **Anatomy:** a box with the frame from 2.5, a fill, and padding.
- **API:**
  ```tsx
  <Surface
    frame="quiet|emphasis|active|single|dashed|none"
    fill="panel|paper|paper-2|plate|none"
    pad="none|sm|md|lg"
    as="section"
  >
  ```
  `pad`: `sm` 12 px, `md` 16 × 20 px (default), `lg` 24 × 32 px.
- **States:** an interactive surface (a card that is a link) adds hover `frame` to `emphasis`.
  Focus uses the default ring.
- **Layout:** `min-width: 0`. Width comes from the parent. No fixed widths inside. The frame is
  inside the box (L3a).
- **Don't:** write `border` plus `outline` by hand. Don't nest two framed surfaces without at least
  12 px between their frames.

### 3.7 SectionHeader

- **Status:** planned
- **Replaces:** `.box>h6`, `.sbh`, `.trh`, `.road .rh`, `.grp>.px`, `.rv-h`, `.pmap-l h5`, the
  inline `h4.px` headers in `screens.js`, and `SettingsHeading`.
- **Anatomy:** a label on the left, optional trailing content (count, link, fold toggle) on the
  right, and a rule under both.
- **API:**
  ```tsx
  <SectionHeader
    label="Named tonight"
    labelStyle="pixel|display"   // pixel = PixelLabel gold, display = text-h3
    rule="double|single|none"
    count={5}
    trailing={<LinkButton>Full graph</LinkButton>}
    fold={{ open, onToggle }}
    tone="default|gm"            // gm = ember label, wax rule
  />
  ```
- **Layout:** one line, always. The label truncates first, and the trailing slot is `flex: none`
  with its own `white-space: nowrap`. This fixes "Around this session / Full graph" wrapping onto two
  lines. Below `@narrow`, a text trailing link becomes an `IconButton` with the same label as its
  tooltip.
- **A11y:** the label is a heading (`h2` to `h6`, chosen by the page outline). The fold toggle is a
  button with `aria-expanded` that controls the body region.

### 3.8 Divider

- **Status:** planned
- **Replaces:** `.rdiv`, menu `.sep`, dialog rules, `hr` rows.
- **API:** `<Divider style="rule|double|dotted" orientation="horizontal|vertical" inset="none|sm" />`.
- **A11y:** `role="separator"`, or `aria-hidden` when purely decorative.

### 3.9 ScrollArea

- **Status:** planned
- **Replaces:** `.scroll`, `overflow-y-auto` regions in production (`WorldsSidebar`, menus,
  `PortraitPicker`, dialog bodies), `.list` (300 px), and `.dlg .list`.
- **Anatomy:** a div with the global scrollbar, `scrollbar-gutter: stable`, and optional edge fades.
- **API:** `<ScrollArea axis="y|x|both" maxHeight?="320px|token" fade="auto|none">`.
- **Layout:** in a flex or grid parent it has `min-height: 0` (or `min-width: 0` for x), so it
  shrinks instead of pushing its siblings out. This is the one thing that makes dialog bodies and
  sidebars scroll correctly. Edge fades appear only when content exists past that edge.
- **A11y:** if it scrolls and holds no focusable children, it gets `tabIndex={0}` and an
  `aria-label`, so keyboard users can scroll it.
- **Don't:** nest a `ScrollArea` on the same axis inside another, except for a list with a stated
  `maxHeight` (L5).

### 3.10 Button

- **Status:** planned
- **Replaces:** `.btn` and its `.sm`, `.ghost`, `.danger` and `.solid` forms, `.go`, `.applyb`, the
  text-link buttons (`.join`, `.addentry`, `.tagrow .add`, `.rv-h .sel button`, `[data-closeplain]`),
  and in production the 237 raw `<button>`s with 137 class strings, including the 34 filled-CTA
  strings, the four "dark wine" hovers and the four `disabled:opacity` values. `.begin` and
  `.newsess` become `CallToActionCard` (4.7), which uses `Button`.
- **Anatomy:** optional leading icon, label, optional trailing icon or `Kbd`.
- **API:**
  ```tsx
  <Button
    variant="primary|secondary|ghost|danger|link"
    size="sm|md|lg"
    icon?: IconName
    iconEnd?: IconName
    busy?: boolean
    disabled?: boolean
    disabledReason?: string      // required when disabled
    fullWidth?: boolean
    href?: string                // renders a Next <Link> with the same look
    type="button|submit"         // default "button"
  >Begin session</Button>
  ```
- **Variants and sizes:**

  | Variant | Fill | Text | Frame | Hover |
  |---|---|---|---|---|
  | `primary` | `--ember-d` | `--on-ember` | `active`-style inset line in `--gold-d` | fill `--ember-h` |
  | `secondary` | none | `--gold` | `single` `--gold-d` | fill `--paper-3` |
  | `ghost` | none | `--ink-2` | `single` `--rule` | fill `--paper-3`, text `--ink` |
  | `danger` | none | `--ember` | `single` `--wax` | fill `--ember-wash` |
  | `link` | none | `--ink-3`, italic | none | text `--gold`, underline |

  | Size | Height | Padding x | Type | Icon |
  |---|---|---|---|---|
  | `sm` | 28 | 10 | `text-ui-sm` | `sm` |
  | `md` | 34 | 14 | `text-ui` | `md` |
  | `lg` | 44 | 18 | `text-body`, 500 | `lg` |

  `link` ignores the height and sits on the text baseline.
- **States:** all of 2.12. Pressing does not move the button. `busy` keeps the measured width (the
  label stays in the DOM with `visibility: hidden` and a `Spinner` is centred over it), so a form
  does not jump when it submits (L1).
- **Layout:** `white-space: nowrap`, `flex: none` by default. In a row that can get too narrow, the
  row must wrap (see the `Dialog` footer) or the button must be given `shrink`. A shrinking button
  truncates its label and puts the full label in `title` (L2). One primary button per view region.
- **A11y:** a real `<button>` (or `<a>` with `href`). An icon-only button is an `IconButton`. A
  disabled button stays focusable through `aria-disabled` and shows `disabledReason` as a tooltip.
- **Don't:** colour a button by hand, put two primaries side by side, or use `link` for destructive
  actions.

### 3.11 IconButton

- **Status:** planned
- **Replaces:** the nine square icon-button sizes (`.adj` 22, `.hpb button`, `.dots`, `.padpen`,
  `.drawbar button`, `.row .tools button`, `.tab b`, `.newworld`, `.invite`); production's
  `rounded-[6px] p-1 text-[var(--ink-soft)] hover:bg-[var(--parchment)]` (seven copies), and the
  local `IconButton`, `ToolButton` ×2 and `TbButton`.
- **API:** `<IconButton icon="trash" label="Delete note" size="xs|sm|md|lg" variant="ghost|framed|danger" selected? />`.
  `label` is required. It becomes `aria-label` and the tooltip.
- **Variants and sizes:** `xs` 20 (tree row tools, tab close, 12 px icon), `sm` 28 (toolbars,
  HP ±), `md` 34 (beside `md` fields), `lg` 44 (the rail). `ghost` has no frame until hover.
  `framed` has a `single` `--rule` frame that turns `--gold-d` on hover. `selected` gets the
  `--paper-3` fill and a `--gold` icon (the active drawing tool).
- **Layout:** square, `flex: none` (L7).
- **A11y:** `Tooltip` shows the label on hover and focus after 400 ms.
- **Don't:** use it for an action whose icon is not obvious without the label. Use `Button` with an
  icon instead.

### 3.12 Field, TextInput, TextArea, NumberInput, Select

- **Status:** planned
- **Replaces:** `.fld`, `.inp`, `.inline-in`, `.hp-pop input`, `.pop input`, `.dl input/select`,
  `.frow input/select`, `.qc input`, plain `select`, the `.inp` textarea; `AuthField`; production's
  87 inputs with 47 class strings, 14 selects, `RoleSelect` and `MemberRoleSelect`.
- **Anatomy:** a pixel label above, the control, then a hint or error below.
- **API:**
  ```tsx
  <Field label="Display name" hint="Shown to your table" error={err} required>
    <TextInput value={v} onChange={...} />
  </Field>
  <TextInput look="underline|boxed" size="sm|md|lg" leading?={<Icon/>} trailing?={<Kbd/>} />
  <TextArea rows={3} autoGrow maxRows={10} />
  <NumberInput min max step look="underline|boxed|stat" />
  <Select options={[...]} look="underline|boxed" />
  ```
  `Field` wires `id`, `htmlFor`, `aria-describedby` and `aria-invalid`.
- **Variants and sizes:** `underline` is the default (a transparent fill and a 1 px `--rule`
  bottom line, as in the demo). `boxed` uses a `--desk` fill and a `single` frame, for small
  inline spots such as tree rename, HP and the link picker. `stat` is `NumberInput` only:
  `text-h3` display numerals, centred, 54 px wide (ability scores). Heights follow the control scale
  (L6).
- **States:** focus as in 2.10. Error gives a `--wax` line and the message. Disabled gives 50 %
  opacity and a reason. Read-only is styled as text with no line.
- **Layout:** `width: 100%` of the `Field`. The `Field` is `min-width: 0`. Labels and hints wrap.
  The control never wraps: the value scrolls inside it. `TextArea` with `autoGrow` grows up to
  `maxRows`, then scrolls, so the page does not jump while typing (L1). `NumberInput` strips native
  spinners.
- **A11y:** every control has a visible label, or `aria-label` when the surrounding text labels it
  (for example HP inputs in a labelled row). Errors use `role="alert"` only on submit, not on every
  keystroke.
- **Don't:** set `bg-white`, write a placeholder as the only label, or change border width on
  focus.

### 3.13 InlineEdit (InlineText, InlineNumber)

- **Status:** planned (the sheet-header components exist and become the base)
- **Replaces:** `.ie`, `.ntitle` (title input), `InlineText` and `InlineNumber` in
  `notes/sheet-header/`, and the dead `.inl`.
- **Anatomy:** text that becomes an input in place.
- **API:** the existing `InlineText` and `InlineNumber` props, moved to `ui/`, plus
  `typeScale="title|h2|body|ui"` so the display and edit states share one style.
- **Rules:** every rule in `.claude/rules/frontend.md` "Inline editing" still applies: no box in
  edit mode, the `--world-accent` 2 px underline on hover and focus, minimum hit targets of `4ch`
  for text and `3ch` for numbers, trim then skip empty names, and patches through `patchSheet()`.
- **Layout:** the input takes the measured width of the display text plus `1ch`, clamped to its
  parent, so entering edit mode moves nothing (L1). Long values wrap in display mode and scroll
  inside the input in edit mode.
- **A11y:** the display state is a button labelled "Edit {field}". Enter commits, Escape cancels,
  and focus returns to the display button.

### 3.14 Checkbox

- **Status:** planned
- **Replaces:** `.itm-row input` (with tick), `.ed ul.task>li>input` (without tick), native
  checkboxes with two accent colours, `WrapUpTick` and `.wu-tick`.
- **API:** `<Checkbox checked onChange label? size="sm|md" indeterminate? />`.
- **Variants and sizes:** `sm` 15 px (task lists in prose), `md` 18 px (review rows, settings). A
  `--gold-d` square. Checked fills `--ember-d` and draws the tick in `--on-ember`. Every checked
  state has a tick.
- **Layout:** `flex: none`, aligned to the first line of the label. The label wraps.
- **A11y:** a native `<input type="checkbox">`, visually replaced. The whole label is the click
  target.

### 3.15 RadioGroup

- **Status:** planned
- **Replaces:** native unstyled radios (`screens.js:274`), `.radio` (profile cursor, theme, template
  Edit or Preview) when the options are long or described.
- **API:** `<RadioGroup value onChange options={[{ value, label, hint? }]} orientation="vertical|horizontal" />`.
- **Look:** an 18 px `--gold-d` square with an 8 px ember `Diamond` when selected.
- **When to use:** use `RadioGroup` for options with descriptions, and `SegmentedControl` for two
  to five short options.
- **A11y:** native radios inside a `fieldset` with a `legend`. Arrow keys move between options.

### 3.16 Switch

- **Status:** planned
- **Replaces:** `.gmpill` and `GmModeToggle`.
- **API:** `<Switch checked onChange label="GM view" />`.
- **Look:** a pixel label beside a 9 px square inside a `single` `--rule` frame. When on, the frame
  is `--wax`, the text `--ember`, the square filled, and the fill `--ember-wash`. Height `--h-sm`.
- **Layout:** fixed width. The label does not change between states (L1).
- **A11y:** `role="switch"` with `aria-checked`.

### 3.17 Swatches

- **Status:** planned
- **Replaces:** `.swatches button` (28 px), `.drawbar .sw` (16 px), and the palette picker hex in
  `ServerSettingsForm`.
- **API:** `<Swatches value onChange colours={[...tokens]} size="sm|md" label="Ink colour" />`.
- **Look:** square swatches. Selected gets a 1 px `--gold` outline 2 px outside. This is the one
  allowed outside outline, because swatches sit in a padded row that reserves 3 px for it.
- **A11y:** a radio group. Each swatch's accessible name is the colour's name, not its value.

### 3.18 SegmentedControl

- **Status:** planned
- **Replaces:** `.dn` (theme), both `.seg` definitions, `.radio` for short options, `.gswitch`,
  `.buckets`, `.dispo`, and production's `wu-seg`.
- **Anatomy:** a framed row of equal-height segments.
- **API:**
  ```tsx
  <SegmentedControl
    value onChange
    options={[{ value: 'page', label: 'Page', count?: 12, icon?: 'grid' }]}
    size="sm|md"
    labelStyle="pixel|serif"
    aria-label="Log view"
  />
  ```
- **Variants and sizes:** one "on" recipe everywhere: `--gold-d` fill and `--desk` text. This
  replaces the demo's mix of gold and gold-d fills. `pixel` labels (theme, view, graph switch) or
  `serif` labels (filters, dispositions). Counts sit after the label in `text-px-sm`.
- **Layout:** segments size to content and stay on one line. If the control is wider than its
  container, it scrolls horizontally with edge fades rather than wrapping. A changing count reserves
  the width of its longest expected value (L1).
- **A11y:** a radio group (`role="radiogroup"`, arrow keys) when it sets a value, or tabs when it
  switches a view panel.

### 3.19 Tabs

- **Status:** planned
- **Replaces:** `.ltabs`, `.settabs`, `.stabs`, `.chrome nav a` (as a pattern), `.tk .kinds`;
  production's five tablists (`NoteTabs` is separate, 4.5), `SettingsTabs`, `CharacterSheet:390`,
  `UserCharacterEditor:320`, `ConnectClaude:37`, both `TabButton`s, and `PortraitPicker`'s tabs.
- **API:** `<Tabs value onChange items={[{ value, label, count?, disabled? }]} variant="underline|boxed" size="md|lg" />`
  with `<TabPanel value>`.
- **Variants and sizes:**
  - `underline`: the label is `text-ui` serif (`md`) or `text-h4` display (`lg`, the log tabs).
    Active is `--ink` with a 2 px `--ember` underline, and inactive is `--ink-3`.
  - `boxed`: active has a `single` `--rule` frame, `--paper-2` fill and `--gold` text, and sits on a
    `rule-double` baseline (settings, sheet tabs).
- **Layout:** the underline is drawn with a pseudo-element of fixed height, so the active tab is
  never taller (L1). Tabs stay on one line, and overflow scrolls with fades.
- **A11y:** `role="tablist"`, `tab` and `tabpanel`. Arrow keys move, and Home and End jump.

### 3.20 Stepper

- **Status:** planned
- **Replaces:** `.steps` (Wrap-up) and `.istep` (import).
- **API:** `<Stepper steps={[{ label, state: 'done'|'current'|'todo' }]} orientation="horizontal|vertical" />`.
- **Look:** horizontal steps use display numerals with a pixel label. Current is `--gold` on
  `--paper-2` with an ember numeral, and done is `--ink-2` with a tick. Vertical (import) uses
  `Diamond`: current pulses, done is filled ember.
- **Layout:** step labels truncate. The current step never changes width.
- **A11y:** an ordered list, with `aria-current="step"` on the current step.

### 3.21 Chip

- **Status:** planned
- **Replaces:** `.chips a`, `.chip`; `EdgeChip`, `ModifierChip`, `WrapUpDoneChips`, and `.wu-chip`.
- **Anatomy:** an optional leading kind `Diamond` or face, a label, and an optional remove button.
- **API:** `<Chip href? kind? label onRemove? size="sm|md" />`.
- **Look:** `text-ui-sm`, a `single` `--rule` frame, padding 2 × 8 px, text in the kind colour when
  `kind` is set.
- **Layout:** `max-width: 180px` (`sm`) or `240px` (`md`). The label truncates with `title` (L2).
  Chip rows wrap, and a row that changes live reserves its height or caps at N with "+N more".
- **A11y:** a link chip is a link. The remove control is an `IconButton xs` labelled
  "Remove {label}".

### 3.22 TagChip

- **Status:** planned
- **Replaces:** `.tagrow a`, `.tcloud a`, and the wine tag chip copied into six production files
  (`TagEditor`, `AssetTagEditor`, `AssetsGallery`, `NoteSidebar`, `TagsFilterBar`,
  `tags/[tag]/page.tsx`) with its fixed `#5E3A3F` text; both local `Chip` functions.
- **API:** `<TagChip tag="capital" href? count? weight?={0..1} onRemove? variant="row|cloud" />`.
- **Variants and sizes:** `row` is pixel `text-px-sm` with a `single` frame (note pages). `cloud`
  is serif, sized by `weight` across four steps (`text-ui-sm`, `text-body`, `text-h4`, `text-h3`)
  with a `quiet` frame, and its count in `text-px-sm`. Mini cloud (Home) is `cloud` with
  `frame="none"`.
- **Layout:** as `Chip`. Clouds wrap and are capped by the parent with "Show all {n}".

### 3.23 Badge

- **Status:** planned
- **Replaces:** `.badge`, `.badge.priv`, `.secret-b` (the second Secret badge, 1 px smaller),
  `.kind`, and the production pill badges at `text-[9px]` and `text-[10px]`.
- **API:** `<Badge tone="secret|private|kind|neutral|count">Secret</Badge>`.
- **Look:** `PixelLabel sm` with a `single` frame. `secret` has a `--wax` frame and `--ember`
  text. `private` uses `--plum`. `kind` takes the kind colour with no frame. `count` uses `--ink-3`
  with tabular numerals.
- **Layout:** `flex: none`, `white-space: nowrap`. A `count` badge reserves three digits and shows
  "99+" above that (L1).

### 3.24 Avatar

- **Status:** planned
- **Replaces:** `.uav` at ten sizes, `.pchip .uav`, `.row .pres .uav`, `.rptr .uav`, `.who .uav`,
  `.rc b img`, `.me-av`; production's 14 avatar render sites and the three `initials()` copies,
  which disagree.
- **Anatomy:** a square image from `/api/users/:id/avatar?v=`, falling back to initials on the
  person's colour.
- **API:** `<Avatar user={{ id, name, avatarVersion, colour }} size="xs|sm|md|lg|xl" ring="none|presence|typing" />`.
- **Look:** a 1 px `--gold-d` border and `object-position: 50% 25%`. `ring="presence"` draws a 1 px
  `--pc` line 1 px outside, inside the avatar's reserved box. `ring="typing"` draws it in `--lapis`
  and breathes.
- **Rules:** one `initials()`, here: the first letter of the first two words, or the first two
  letters of a single word.
- **Layout:** fixed square, `flex: none` (L7). The ring sits within a 2 px margin the avatar always
  reserves, so adding the ring moves nothing (L1).
- **A11y:** `alt` is the person's name, or empty when the name is printed beside it.

### 3.25 AvatarStack

- **Status:** planned
- **Replaces:** `PeerStack` (cap 3 and "+N") and `PresencePanel` (uncapped); `.uavs`, `.presence`,
  `.row .pres`, and `.whohere` faces.
- **API:** `<AvatarStack users={...} max={5} size="xs|sm|md" overlap={false} onOverflowClick? />`.
- **Layout:** the width is fixed for `max` avatars plus the "+N" slot, whether 0 or 12 people are
  present. Empty slots are blank, not collapsed, so the neighbours never move as people join and
  leave (L1). "+N" is a `Badge count` that opens a `Popover` listing everyone.
- **A11y:** a list. Each avatar has a tooltip "{name} is viewing {note}". The "+N" button is
  labelled "{n} more people".

### 3.26 Portrait

- **Status:** planned
- **Replaces:** `.th` and its nine ad hoc sizes, `.pf`, `.fr` (the same frame twice), `.mface`,
  `.itemicon`, `.cporw .chg`; the `object-contain` and `object-cover` split in production sheet
  headers.
- **Anatomy:** art in a 5 : 6 box with an `emphasis` frame at `lg` and above. When there is no art,
  the heraldic arms are drawn instead.
- **API:** `<Portrait src? arms={{ seed, kind }} size="xs|sm|md|lg|xl|hero" editable? onChange? caption? />`.
- **Layout:** fixed box, `object-fit: cover`, `object-position: 50% 25%`, `overflow: hidden`. The
  image never sets the box's size. This fixes the demo's D-IMG overflow, where images used
  `height: 100%` in a grid cell. `editable` shows a "Change portrait" bar on hover, inside the box.
- **A11y:** `alt` is the Note's name. The change control is a real button.

### 3.27 HpBar and Meter

- **Status:** planned
- **Replaces:** `.hpbar` (with `.low` and `.ok`), `.hpv`, the skeleton bars drawn inline in
  `reviewPanel`; `HpPill`, `TempHpPill`, and the HP hexes in `ActivePartySection`.
- **API:** `<HpBar current max temp? size="sm|md" showValue? />`, built on
  `<Meter value max tone pattern="dashed|solid" />`.
- **Rules:** `--hp-low` at or below 25 %, `--hp-mid` at or below 50 %, otherwise `--hp-ok`.
  Temporary HP shows as a `--hp-temp` "+N temp" label, never as a longer bar.
- **Look:** 6 px tall (`sm`) or 8 px (`md`), a 1 px `--rule` frame, and a dashed fill (a
  `repeating-linear-gradient` of 5 px on, 2 px off).
- **Layout:** the value text uses tabular numerals in a slot sized for "999/999" (L1).
- **A11y:** `role="meter"` with `aria-valuenow`, `aria-valuemax` and `aria-valuetext` (for example
  "39 of 128 hit points").

### 3.28 Spinner

- **Status:** planned
- **Replaces:** lucide `Loader2` (10 uses), `GraphSpinner`, `Spinner` in `GraphCanvas3D`, and 26
  `animate-spin`.
- **API:** `<Spinner size="sm|md|lg" label="Loading notes" />`.
- **Look:** a pixel candle flame (the `canvas[data-flame]` art) at `md` and `lg`. At `sm`, three
  stepping diamonds. Under reduced motion it is a static flame.
- **A11y:** `role="status"` with the label as visually hidden text.

### 3.29 Skeleton

- **Status:** planned
- **Replaces:** the `(app)/loading.tsx` skeleton, 14 `animate-pulse`, and the inline skeleton rows
  in `reviewPanel`.
- **API:** `<Skeleton shape="line|block|avatar|portrait" width? lines? />`.
- **Look:** `--paper-3` at 50 %, with a slow `breathe`. The size matches the real content exactly,
  so loading never shifts the layout (L1).

### 3.30 EmptyState

- **Status:** planned
- **Replaces:** `.mut.it`, `.empty`, `.sx-empty`, `.none`; the 14 `>No ...<` strings and 11 italic
  messages; and the local `EmptyState` in `MeDashboard`.
- **API:** `<EmptyState title="No backlinks yet" body?="The wrap-up adds them." action?={<Button/>} size="inline|panel|page" />`.
- **Look:** `inline` is one italic `text-caption` line in `--ink-3`. `panel` adds a `Diamond` and
  an optional action. `page` is centred with a small scene glyph and a primary action.

### 3.31 Tooltip

- **Status:** planned
- **Replaces:** `.tip` and the 129 native `title=` attributes that act as tooltips (where the text
  matters). Truncated text keeps native `title`.
- **API:** `<Tooltip content="Copy invite link" side="top|right|bottom|left" delay={400}>{trigger}</Tooltip>`.
- **Look:** `text-px` on `--desk` with a `single` `--rule` frame, padding 4 × 8 px, `max-width: 280px`,
  and wrapping text.
- **Layout:** in the portal root, positioned with flip and shift, so it never leaves the viewport
  (L3).
- **A11y:** it opens on hover and on focus, closes on Escape, and is linked with `aria-describedby`.
  Never put interactive content in a tooltip. Use `Popover`.

### 3.32 Dialog, ConfirmDialog, PromptDialog

- **Status:** planned (`ConfirmDialog`, `PromptDialog` and `useModalA11y` exist in `notes/dialog/`
  and are rebuilt on `Dialog`)
- **Replaces:** `.scrim` and `.dlg` (confirm, prompt, move, join, new character, transfer, delete
  World, connect Claude, asset preview `.prev`); in production, all 12 dialogs: `NewWorldDialog`,
  `NewCharacterDialog`, `CampaignDeleteDialog`, `FolderDeleteDialog`,
  `FileTree#CampaignCreateDialog`, `PortraitPicker`, both `PreviewModal`s, `ImportLauncher`,
  `ImportJobPanel`, `ImportPdfButton` and `WrapUpDialog`; the six scrim colours; the four
  `window.confirm` and `window.prompt` calls.
- **Anatomy:** a scrim, then a panel in three rows: header (title, optional description, close
  button), body (scrolls), footer (actions).

  ```
  ┌──────────────────────────────── emphasis frame ┐
  │ Title                                      [×] │  header  (auto)
  │ optional one-line description                  │
  ├────────────────────────────────────────────────┤
  │ body content …                                 │  body    (1fr, scrolls)
  │                                                │
  ├────────────────────────────────────────────────┤
  │                       [Cancel]  [Primary]      │  footer  (auto, wraps)
  └────────────────────────────────────────────────┘
  ```
- **API:**
  ```tsx
  <Dialog
    open onOpenChange
    title="Delete this World?"
    description?="Every Note in this World goes with it."
    size="sm|md|lg|xl|auto"
    dismissible={true}          // false while a form has unsaved changes
    initialFocus?={ref}
    footer={<>
      <Button variant="ghost" onClick={close}>Cancel</Button>
      <Button variant="danger" onClick={del}>Delete World</Button>
    </>}
  >
    …body…
  </Dialog>

  <ConfirmDialog tone="default|danger" confirmLabel cancelLabel? requireText?="World name" />
  <PromptDialog label defaultValue validate? />
  ```
- **Variants and sizes:** widths `sm` 400, `md` 480 (default), `lg` 640, `xl` 880, and `auto` (media
  preview, which fits the content). `ConfirmDialog` with `requireText` asks the user to type the name
  before a destructive action, for deleting a World.
- **Layout, which fixes buttons spilling out of dialogs:**
  - The panel is `width: min(var(--dlg-w), 100vw - 48px)` and
    `max-height: calc(100dvh - 48px)`, with `display: grid; grid-template-rows: auto 1fr auto`.
  - The body is a `ScrollArea` with `min-height: 0`, so long content scrolls inside the panel and
    the footer always stays visible.
  - The footer is `display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px`. With long
    labels or a narrow panel, buttons wrap onto a second line inside the frame. They never overflow.
    The primary action is last (rightmost), and the destructive action is never the default focus.
  - The title truncates to two lines (`line-clamp-2`), and the close button is `flex: none`.
  - It renders in the portal root, never inside its trigger.
- **States:** an open animation of fade plus 4 px rise over `--dur`. When `dismissible` is false,
  scrim clicks and Escape ask before discarding.
- **A11y:** `role="dialog"`, `aria-modal`, `aria-labelledby` (the title) and `aria-describedby`.
  Focus moves inside on open and is trapped. Background content is `inert`. Escape closes, and
  focus returns to the trigger. All of this lives in `useModalA11y`, moved to `ui/`.
- **Don't:** build a dialog from `fixed inset-0`. Don't put the primary action in the body. Don't
  open a dialog from a dialog: replace the content, or use a `Popover`.

### 3.33 Menu

- **Status:** planned
- **Replaces:** `.menu` (context menu); in production `RowMenu`, `NoteMenu`, `CampaignRowMenu`, the
  GraphCanvas menus, both `MenuItem` copies, and the hand-written `dropUp` logic.
- **API:**
  ```tsx
  <Menu trigger={<IconButton icon="more" label="Note actions" />} align="start|end">
    <MenuItem icon="pencil" onSelect={rename} shortcut="F2">Rename</MenuItem>
    <MenuItem disabled disabledReason="System folders can't be moved">Move…</MenuItem>
    <MenuSeparator />
    <MenuItem tone="danger" onSelect={del}>Delete</MenuItem>
  </Menu>
  ```
  `MenuItem` may carry a `hint` (a small sub-label) or a `submenu`.
- **Look:** `--paper-2` fill and an `emphasis` frame, `min-width: 200px`, `max-width: 320px`.
  Items are `text-ui`, 34 px tall, with hover `--paper-3`. `danger` items use `--ember` text.
- **Layout:** in the portal root, flipped and shifted to stay in the viewport, with
  `max-height: min(400px, available)` and a `ScrollArea` past that. Item labels truncate, and the
  shortcut is `flex: none`.
- **A11y:** `role="menu"` and `menuitem`. Arrow keys move, typing jumps to a matching item, Enter
  selects, and Escape closes and returns focus. Right-click opens the same menu at the pointer.

### 3.34 Popover

- **Status:** planned
- **Replaces:** `.hp-pop`, `.pop` (slash, mention and link picker), `.pmap-l`; in production
  `SlashMenu`, `AtMentionMenu`, `NotePicker`, `TableToolbar`, `PartyHoverCard` (`z-[1000]`), and the
  `WrapUpInbox` dropdown.
- **API:** `<Popover anchor={ref|virtualRect} open onOpenChange side align width="sm|md|lg" modal={false}>`.
  `sm` is 250, `md` 340, `lg` 420. A `virtualRect` anchors to a text caret, for slash and mention
  menus.
- **Look:** as `Menu`: `--paper-2`, an `emphasis` frame, padding 12 px, and an optional
  `.keys` footer row in `text-px-sm` showing keyboard hints.
- **Layout:** in the portal root, flipped, shifted and size-limited to the viewport. Content past
  `max-height: 380px` scrolls.
- **A11y:** with focusable content it moves focus inside and returns it on close. Combobox
  popovers (mention, link picker) follow the ARIA combobox pattern and keep focus in the editor.

### 3.35 Toast

- **Status:** planned
- **Replaces:** `.toast` and `UpdateToast` (`z-[9999]`); the inline `role="status"` strings used to
  report a finished action.
- **API:** `const toast = useToast(); toast({ message: 'Link copied', tone: 'default|success|danger', action?: { label, onClick } })`.
- **Look:** `--paper-2`, an `emphasis` frame, `text-ui`, max width 420 px, bottom centre, 28 px
  from the bottom.
- **Layout:** toasts stack upward, three at most, and the oldest leaves first. They are
  `position: fixed` in the portal root, so the page never moves.
- **A11y:** `role="status"` (polite), or `role="alert"` for errors. A toast with an action stays
  until dismissed.

### 3.36 DataList

- **Status:** planned
- **Replaces:** `.dl`, `.named li`, `.hp li`, `.recent li`, `.whohere li`, `.applist li`,
  `.inv li`, `.feat`, and `.stats`.
- **API:** `<DataList rows={[{ label, value, editable?, kind? }]} layout="split|stacked" divider />`.
- **Layout:** `split` puts the label on the left (`text-px` `--ink-3`) and the value on the right
  (`text-ui`, right-aligned), with a `rule` divider. Labels truncate. Values wrap, up to three
  lines, then clamp. An editable value uses `InlineEdit` with `max-width: 60%`. Below `@compact`,
  `split` becomes `stacked`.

### 3.37 DataTable

- **Status:** planned
- **Replaces:** `.mtable`; `MemberTable` and `UserTable` (local, one per page); the template table
  with its inline `border-bottom`.
- **API:** `<DataTable columns={[{ key, header, width?: 'auto'|'min'|'1fr', align? }]} rows={...} empty={<EmptyState/>} />`.
- **Look:** `PixelLabel` heads on a `rule-double`, `text-ui` cells with `rule` dividers, and hover
  `--row-hover`.
- **Layout:** column widths are `auto`, `min` (fits content, no wrap) or `1fr`. Text cells truncate
  with `title`. On overflow the table scrolls horizontally inside a `ScrollArea` with a sticky first
  column. The page never scrolls sideways.
- **A11y:** a real `<table>` with `<th scope>`.

---

## 4. Patterns

Patterns are composed from primitives and live in `components/patterns/`. They hold layout and
composition, not new visual recipes. If a pattern needs a look no primitive has, add a primitive
variant first.

Each entry uses the headings **Status**, **Replaces**, **Built from**, **Layout** (the contract
that matters most) and **Notes**.

### Shell

#### 4.1 AppShell

- **Status:** planned
- **Replaces:** `#app`, `.world`, `.body`, `.main`, `.scroll`; production's `(app)/layout.tsx` and
  `(app)/(content)/layout.tsx` grids, and the duplicated hard-coded widths (`WIDTH=260`, the
  `w-[260px]` skeleton).
- **Built from:** `WorldRail`, `AppHeader`, `NoteTabs`, `Sidebar`, a main `ScrollArea`, and the
  dither background canvases.
- **Layout:** `grid-template-columns: var(--rail-w) 1fr`. The world column is
  `grid-template-rows: var(--header-h) 1fr`, and the body is
  `grid-template-columns: var(--sidebar-w) minmax(0, 1fr)`. `--sidebar-w` is 290 px, or 260 px when
  the viewport is under 1440 px: the only viewport media query in the app. The main region is the
  single page scroller (L5). `body` has `overflow: hidden` and `min-width: 1280px`. The sidebar and
  right panel collapse with a toggle that lives inside their own column, replacing today's
  `absolute top-[72px] translate-x-full` peek tabs.
- **Notes:** the `/me` page uses the `nosb` variant with no sidebar. Sign-in uses `bare`, with no
  rail or header.

#### 4.2 WorldRail, RailButton, WorldSeal

- **Status:** planned
- **Replaces:** `.rail`, `.seal`, `.homeseal`, `.newworld`, `.invite`, `.me`, `.rdiv`, `.tip`;
  production's `WorldsSidebar` (665 lines) and the rail badges clipped by `overflow-y-auto`.
- **Built from:** `RailButton` (an `IconButton lg` variant with a `Tooltip` on the right),
  `WorldSeal` (the wax seal at `md`, with `on` and `dim` states, and the dither glow when on),
  `Badge count`, and `Avatar lg`.
- **Layout:** a 76 px column. The worlds list is a `ScrollArea` with 8 px of horizontal padding, so
  badges at the top-right corner of a seal are inside the scroller and are never clipped. Unread
  badges reserve their corner, so they appear without moving anything. The footer (invite, me)
  stays pinned.
- **Notes:** the 1 to 9 shortcuts and reordering stay in `app/world-rail.ts`.

#### 4.3 AppHeader

- **Status:** planned
- **Replaces:** `.chrome`, `.mark`, `.wname`, `.chrome nav`, `.presence`, `.search`, `.gmpill`,
  `.dn`; production's `AppHeader` (`h-14 grid-cols-[1fr_auto_1fr]`), `PresencePanel`,
  `WorldSearchBar` trigger, `GmModeToggle`, `ThemeToggle`, and `WrapUpInbox` trigger.
- **Built from:** wordmark, world name with a `--world-accent` `Diamond`, `HeaderNav` (links with
  the `underline` tab look), `AvatarStack md max=5`, `SearchTrigger` (a ghost button with `Kbd`),
  `WrapUpInbox` (an `IconButton` plus `Badge count`), `Switch` (GM view), and `SegmentedControl`
  (Day and Night).
- **Layout:** a 54 px flex row with three groups: identity (`flex: 0 1 auto`, `min-width: 0`), nav
  (`flex: 1 1 auto`, `min-width: 0`), and actions (`flex: none`). It collapses in this order as the
  header narrows, using container queries on the header:
  1. under 1360 px, the search trigger shows only its `Kbd`;
  2. under 1240 px, the world name truncates;
  3. under 1120 px, nav links past the fourth move into a "More" `Menu`.

  Presence never collapses below its reserved `AvatarStack` width (L1). The header's height never
  changes.

#### 4.4 HeaderNav

- **Status:** planned
- **Replaces:** `.chrome nav a` with its `<i>` superscript.
- **Layout:** links are `text-ui-sm`. Active is `--ink` with a 1 px `--ember` underline drawn as a
  pseudo-element. The superscript (for example "3D") is `text-px-sm` `--gold`, inside the link's
  box.

#### 4.5 NoteTabs

- **Status:** planned
- **Replaces:** `.tabs`, `.tab`; production's `NoteTabBar` and `NoteTabs` (`overflow-x-auto`, no
  scroll affordance).
- **Built from:** tab items (kind `Diamond sm`, title, `IconButton xs` close), and a horizontal
  `ScrollArea` with edge fades.
- **Layout:** a 38 px strip. Each tab is `min-width: 96px; max-width: 220px`, and its title
  truncates with `title`. The active tab joins the page with a `--paper` fill and a `single` frame
  with no bottom edge. When tabs overflow, the strip scrolls, fades its edges, and scrolls the
  active tab into view. Opening a tab never reflows the others: new tabs append.
- **Notes:** the empty state is a `PixelLabel` "No notes open".

#### 4.6 Sidebar and SidebarSection

- **Status:** planned
- **Replaces:** `.sb`, `.sbh`, `.sbfoot`; `CollapsibleSidebar`, `SidebarHeader`, `SidebarFooter`.
- **Built from:** `ScrollArea`, `SectionHeader` (`rule="single"`, `fold`), `CallToActionCard`,
  `PartyRow`, and `TreeRow`.
- **Layout:** a full-height column. The header card and footer are fixed, and the middle scrolls.
  Section bodies fold with a height transition, and folding never moves the scroll position of
  content above it.

#### 4.7 CallToActionCard

- **Status:** planned
- **Replaces:** `.newsess` (sidebar) and `.begin` (Home hero), with its `.sealedb` state;
  `NewSessionButton`.
- **Built from:** a candle `Spinner`-style flame or a `Seal sm`, a title and subtitle, and an
  arrow. It looks like a `Button primary lg`.
- **Layout:** a grid of `28px minmax(0, 1fr) auto`. The title truncates to one line, and the
  subtitle clamps to two. The width comes from the parent. The hero version sits in the hero's
  grid, not absolutely positioned. States: `open` (ember, candle) and `sealed` (a `--panel` fill,
  `emphasis` frame and seal).

#### 4.8 PartyRow and HpPopover

- **Status:** planned
- **Replaces:** `.party-row`, `.hprow`, `.adj`, `.join`, `.hp-pop`; production's
  `ActivePartySection` (1,118 lines, split first) and `PartyHoverCard`.
- **Built from:** `Portrait xs`, the name as a link, `Avatar xs` plus a caption line, `HpBar sm`,
  `IconButton sm` ("±"), and `Popover sm` for HP edits (`NumberInput boxed` rows for damage, heal
  and temporary HP, and `Button`s).
- **Layout:** `grid-template-columns: 26px minmax(0, 1fr) auto 22px`. The name and caption
  truncate, and the HP value slot is fixed at "999/999" (L1). The bar spans the text column.

#### 4.9 TreeRow

- **Status:** planned
- **Replaces:** `.row` and its many states, `.row .tools`, `.crown`, `.lock`, `.row .pres`,
  `.inline-in`; production's `FileTree` rows (split out of the 1,930-line file), `PeerStack`, and
  the `FileTree` folder hexes.
- **Built from:** a chevron, `KindGlyph` or `Diamond md` in the kind colour, a title, `AvatarStack
  xs max=3`, `IconButton xs` tools, `Badge secret`, and `TextInput boxed sm` for rename.
- **Layout:** `grid-template-columns: 12px 16px minmax(0, 1fr) auto`, `min-height: 27px`, with
  indentation by a `--depth` CSS variable. The title truncates. The trailing slot has a fixed width
  holding either presence or tools: tools replace presence on hover, in the same space, so hover
  moves nothing (L1). States: `on`, hover, `open`, `tonight` (an `--ember-wash` fill and an inset
  `--ember-d` line), `campaign` (display caps), and `gm` (ember).
- **Notes:** folder icons use `KindGlyph` in kind colours, not hex. The `.open` class collision
  (D-COLLIDE-1) disappears because state is a prop.

### Page structure

#### 4.10 PageHeader and Breadcrumb

- **Status:** planned
- **Replaces:** `.crumb`, `.h1`, `.dek`, `.loghead`, `.nhead`, `.pagepad` titles; the seven title
  sizes for one role.
- **Built from:** `Breadcrumb` (`PixelLabel` path, a spacer, "Edited just now", and a `Menu`), a
  title in `text-title` with `titleSizeClass`, a dek in `text-body` italic `--ink-2`, and an
  optional `MetaRow`.
- **Layout:** the breadcrumb truncates from the middle (the first and last segments stay). The
  title autoscales, then wraps to two lines, then clamps. "Edited just now" has a fixed slot (L1).

#### 4.11 MetaRow

- **Status:** planned
- **Replaces:** `.meta` (`flex-wrap: wrap`, the source of the Session 45 flicker).
- **Built from:** `LiveBadge` (session state and the open-for timer), `PresenceRow`, and a trailing
  `LiveBadge live`.
- **Layout:** `display: flex; flex-wrap: nowrap; align-items: center; gap: 16px`, and
  `container-type: inline-size`. The status slot and the Live slot are `flex: none` with fixed
  widths. The timer is `min-width: 9ch` with tabular numerals. `PresenceRow` is the only flexible
  child (`flex: 0 1 auto; min-width: 0`). The row is always one line (L1, L4).

#### 4.12 PresenceRow

- **Status:** planned
- **Replaces:** `.here` and `.who`, including the `.who.typing::after` "typing" text.
- **Built from:** `PixelLabel` "Here", then for each person `Avatar sm` with `ring`, and their name.
- **Layout:** `overflow: clip` with `overflow-clip-margin: 4px`, so rings are not cut off. Each
  person is `flex: 0 1 auto; min-width: 0`, the avatar `flex: none`, and the name truncates. The
  collapse steps, by container query on the `MetaRow`:
  1. at 640 px and wider, faces and names (names truncate if needed);
  2. under 640 px, faces only, with the name in `title`;
  3. more than 6 people, the first 5 faces and "+N".

  Typing tints the name `--lapis` and sets `ring="typing"`. It never adds text (L1). The current
  user's name has a `--gold-d` underline, not ", you".
- **Notes:** this is the exact contract verified in the demo on 12 December 2026: the row height
  and all avatar positions held constant through every typing toggle at 1280, 1440 and 1920.

#### 4.13 Panel

- **Status:** planned
- **Replaces:** `.box`, `.box.fold`, the aside panels (Named tonight, Party HP, End of the night,
  Backlinks, Links to, Outline, Around this session), and `.panel` (Wrap-up).
- **Built from:** `Surface quiet panel md` and `SectionHeader pixel double`, with fold.
- **Layout:** fills its column. The body is free-form. Folding animates height. A panel's empty
  state is `EmptyState inline`.
- **Notes:** Outline items render the heading text only, plus the author in `--ink-3` as a separate
  span with a separator. This fixes the demo's Outline, where a heading and its author's name run
  together with no space.

#### 4.14 EntityLink

- **Status:** planned
- **Replaces:** `.nm`, `.pl`, `.itm`, `.lo` link colours and their underline tints, the `.mface`
  inline face, `a.just`; production's mention and link marks in the editor.
- **Built from:** an optional `Portrait xs` face, the name in the kind colour (`--gold-d` for
  characters in day), and a 1 px underline in `--link-line`.
- **Layout:** inline, wraps with the text. The face is `vertical-align: -3px`, `flex: none`.
  Hovering shows a preview `Popover` after 500 ms.

#### 4.15 EntityRow

- **Status:** planned
- **Replaces:** `.tlist2 a`, `.sx-r a`, `.named li`; tag-page and search result rows.
- **Built from:** `Diamond` or `Portrait sm`, the title, a meta line, and a trailing kind label.
- **Layout:** `grid-template-columns: auto minmax(0, 1fr) auto`. The title truncates, and the meta
  clamps to one line.

#### 4.16 HistoryEntry

- **Status:** planned
- **Replaces:** `.entry` (person, place, item and character Story).
- **Built from:** the session number in `text-h2` `--ember` with a `PixelLabel` date, and prose in
  `text-body`.
- **Layout:** `grid-template-columns: 96px minmax(0, 1fr)`. Below `@compact`, the number sits
  above the prose.

#### 4.17 NoteHeader (per kind)

- **Status:** planned (the `SheetHeader` family exists)
- **Replaces:** `.nhead`, `.chead`, `.itemhead`, `.placehead`, the four header layouts;
  `SheetHeader`, `CharacterHeader`, `PersonHeader`, `CreatureHeader`, `ItemHeader` and
  `LocationHeader`.
- **Built from:** `Portrait` (`hero` for character and creature, `xl` for person), `SceneArt` (for
  location), `ItemIcon`, the title as `InlineEdit typeScale="title"`, `Badge kind`, `DataList`,
  `StatTile`, and `SegmentedControl` (disposition).
- **Layout:** one grid for all kinds: `grid-template-columns: auto minmax(0, 1fr)`, with art on the
  left. Below `@regular` the art shrinks one step, and below `@compact` it stacks on top. The
  dispatch rules in `.claude/rules/frontend.md` (`SheetHeader` is the only switchboard) are
  unchanged.

#### 4.18 StatTile and AbilityRow

- **Status:** planned (`StatTile` exists in `sheet-header/`)
- **Replaces:** `.tiles2`, `.tile`, `.tile.hp`, `.hpb`, `.abil2`, `.svals`, and the dead `.tiles`
  and `.abil`.
- **Built from:** `Surface single`, a `PixelLabel` label, a `text-h2` value or `NumberInput stat`,
  and `HpBar`.
- **Layout:** tiles sit in `repeat(auto-fill, minmax(120px, 1fr))`. The HP tile spans two columns.
  `AbilityRow` is `repeat(6, minmax(0, 1fr))`, and each cell stacks the input, the modifier and
  the label.

#### 4.19 TagRow and TagCloud

- **Status:** planned
- **Replaces:** `.tagrow`, `.tcloud`, `.tfil`; `TagEditor`, `AssetTagEditor` (tag parts), and
  `TagsFilterBar`.
- **Built from:** `TagChip`, a `Button link` "+ add tag" that swaps in a `TextInput boxed sm` with
  suggestions in a `Popover`.
- **Layout:** wraps. On note pages the row has a reserved minimum height of one line, so adding the
  first tag does not push the page (L1).

#### 4.20 KindGlyph

- **Status:** planned
- **Replaces:** `.gly` pixel kind glyphs (`app.js:24–34`) and the folder icons in `FileTree`.
- **API:** `<KindGlyph kind="character|...|folder" size="sm|md" />`. A 12-column bitmap with
  `crispEdges`, coloured from `--kind-*`.

### Session and log

#### 4.21 LogSection and LogEntry

- **Status:** planned
- **Replaces:** `.log h3` (face, label, byline, role), `.ed ul>li` with the `data-ts` gutter, and
  the five repositionings of `li[data-ts]::after`; production's `.note-surface` session styling.
- **Built from:** `Portrait md` (or arms), the section title in `text-h3` display, a byline with
  `Avatar xs`, and a role `PixelLabel` ("as {character}"). Entries are `text-prose` with a
  `Diamond md` bullet and a `PixelLabel sm` timestamp in a fixed 88 px gutter.
- **Layout:** the section header is one line, with the title and byline truncating before the role
  label. The timestamp gutter is a grid column, not an absolutely positioned pseudo-element, so it
  never collides with text at any width. Prose wraps at `72ch`.

#### 4.22 CursorFlag and LivePointer

- **Status:** planned
- **Replaces:** `.rc` (caret plus flag), `.rptr` (pointer); production's `CollaborationCaret`
  label styling and `PointerOverlay`.
- **Look:** the caret is 2 px in `--pc`. The flag is `PixelLabel sm` on `--pc` with `Avatar xs`,
  and fades when idle. The pointer is an arrow in `--pc` with a name flag, gliding with
  `--ease-glide`.
- **Layout:** absolutely positioned in the `--z-live` layer, out of the text flow, so carets never
  reflow text (L1). Flags flip below the line when they would leave the editor's box.

#### 4.23 DrawToolbar

- **Status:** planned
- **Replaces:** `.drawbar` (three widths in three rule blocks); `DrawingOverlay` tools and its
  `ToolButton`.
- **Built from:** `IconButton sm` (tools, `selected` state), `Swatches sm`, `Divider`, and a zoom
  readout in `PixelLabel sm` with a fixed width.
- **Layout:** a 40 px sticky vertical column in the `--z-sticky` layer. Its width never changes
  with the container.

#### 4.24 TablePad and QuickCapture

- **Status:** planned (the table-grid view is a new feature)
- **Replaces:** `.pads`, `.pad`, `.ph`, `.qc`.
- **Built from:** `Surface single` (`active` for my pad), a header row (`Portrait sm`, name,
  `LiveBadge`, `IconButton`), the editor at `text-body`, and `QuickCapture` (a `TextInput
  underline` with an `--ember-wash` fill on focus-within).
- **Layout:** pads sit in `repeat(auto-fill, minmax(320px, 1fr))`. Each pad body scrolls on its own
  with a stated max height. The header is one line.

#### 4.25 SessionRow

- **Status:** planned
- **Replaces:** `.srow`, `.sesst`, `.slist`; `OpenSessionsStrip` items.
- **Built from:** `SceneArt` thumbnail, the title and dek, `AvatarStack xs`, and `Seal sm` or
  `LiveBadge open`.
- **Layout:** `grid-template-columns: 200px minmax(0, 1fr) 150px 80px`. Below `@compact` the art
  column drops. The title truncates, and the dek clamps to two lines.

#### 4.26 Seal

- **Status:** planned
- **Replaces:** `sealSvg`, `sealSmall`, `.seal`, `.wcard .wseal`, `.wxs`, the `.sealed-strip svg`,
  `.sealbig`, and the inline past-session SVG: six sizes with six letter styles.
- **API:** `<Seal letter="D" label?="Sealed" size="sm|md|lg|xl" state="on|dim" stamp? />`.
- **Look:** one SVG symbol. The letter is `font-frak` at every size, scaled with the seal. `stamp`
  plays the stamp keyframe once.

#### 4.27 SealedStrip

- **Status:** planned
- **Replaces:** `.sealed-strip`.
- **Built from:** `Surface emphasis`, `Seal lg`, a line of text, and a `Button link`.

### Wrap-up

#### 4.28 UrlRow and ConnectionState

- **Status:** planned
- **Replaces:** `.urlrow`, `.url`, `.connstate`, `.notconn`, `.wait`, `McpUrl`.
- **Built from:** a read-only `TextInput boxed` showing the URL in `text-ui-sm`, `Button
  secondary sm` "Copy" (which confirms with a toast), and a `Diamond` plus label for state.
- **Layout:** the URL truncates in the middle, keeping the origin and the path end visible. The
  copy button is `flex: none`.

#### 4.29 ReviewRow

- **Status:** planned
- **Replaces:** `.itm-row`, `.grp`, `.rv-h`, `.unc`, `.sugg`, `.wu-*` in `globals.css`, and
  `WrapUpTick`.
- **Built from:** `Checkbox md`, a quoted excerpt in `text-body` italic, a target picker (`Select`
  or `EntityLink`), and a similar-name warning as `Badge` plus `Button link` "Use existing".
- **Layout:** `grid-template-columns: 30px minmax(0, 1fr) minmax(180px, 230px)`. Below `@compact`
  the target drops under the excerpt. The excerpt clamps to four lines with "Show all".

#### 4.30 Galley and Tally

- **Status:** planned
- **Replaces:** `.galley`, `.proof`, `.tally`, `.sealbig`, `.applying`.
- **Built from:** `Surface emphasis` with the `panel` fill, `Seal xl stamp`, the headline in `text-hero frak`,
  a `Tally` of three columns of `text-h2` numbers with `PixelLabel` captions, and the applying list
  with `Diamond`.
- **Layout:** the tally numbers use tabular numerals in fixed slots, so counting up does not shift
  anything (L1).

### Home, /me and settings

#### 4.31 HomeHero, SceneArt, RoadStop

- **Status:** planned
- **Replaces:** `.scene`, `.scene.hero`, `.hplate`, `.plate`, `.lines`, `.road`, `.stops`, `.stop`,
  `svg.rt`; the Home page's inline markup.
- **Built from:** `SceneArt` (a pixel-art canvas in an `emphasis` frame, at a fixed aspect ratio),
  a plate (`Surface fill="plate"`), `CallToActionCard`, and `RoadStop` cards (`SceneArt` thumbnail,
  title, subtitle; no avatars, as decided on 12 December 2026).
- **Layout:** the hero is a grid. The plate and the call to action are grid areas over the art, not
  absolutely positioned, so they never cover each other. Road stops sit in
  `repeat(auto-fit, minmax(160px, 1fr))`, and the route line is drawn from the measured card
  positions.

#### 4.32 WorldCard and CharacterCard

- **Status:** planned
- **Replaces:** `.wcard`, `.wcards`, `.wtn`, `.newc`, `.mychars`, `.pcard`, `.scard`; `WorldChip`
  usage on `/me`.
- **Built from:** `Surface quiet` (hover `emphasis`), `Seal md` or `Portrait lg`, title, meta,
  `LiveBadge`, and `Badge`.
- **Layout:** cards sit in `repeat(auto-fill, minmax(240px, 1fr))`. Titles truncate, and the meta
  clamps to two lines. The "new" card uses `frame="dashed"`.

#### 4.33 SearchPalette

- **Status:** planned
- **Replaces:** `.sx`, `.sx-b`, `.sx-r`, `.sx-f`, `.sx-empty`; `WorldSearchBar` results
  (`w-[380px]`).
- **Built from:** `Dialog size="lg"` with no header band, a `TextInput` in `text-h4` italic over a
  `rule-double`, grouped `EntityRow`s with `SectionHeader single`, `<mark>` highlights, `EmptyState
  inline`, and a footer of `Kbd` hints.
- **Layout:** results scroll inside, and the input stays fixed. It is in the portal root at
  `--z-overlay`, so a dialog opened from a result stacks above it.
- **A11y:** the combobox pattern: arrow keys move through results across groups, and Enter opens.

#### 4.34 Settings pieces: Guide, DropZone, ImportSteps, ChatThread, AssetTile

- **Status:** planned
- **Replaces:** `.guide`, `.dropzone`, `.istep`, `.chat`, `.agrid` / `.atile`; parts of
  `ConnectClaude`, `ImportLauncher`, `ImportJobPanel` and `AssetsGallery`.
- **Built from:**
  - `Guide` is an ordered list with `text-h3` ember counters.
  - `DropZone` is a `Surface dashed` with an `over` state (`--ember-wash`) and a hidden file input
    behind a `Button`.
  - `ImportSteps` is a vertical `Stepper`.
  - `ChatThread` holds message bubbles (`Surface single`; mine is right-aligned on `--paper-2`)
    with a `TextArea autoGrow` and `Button` composer.
  - `AssetTile` is a fixed 4 : 3 media box with a caption that truncates, and tags in a `TagRow`
    capped at one line with "+N".
- **Layout:** asset tiles sit in `repeat(auto-fill, minmax(180px, 1fr))`. The chat composer is
  pinned, and the thread scrolls.

#### 4.35 GraphChrome

- **Status:** planned
- **Replaces:** `.gnav` (with `right: 278px` to clear the Orrery panel), `.gswitch`, `.gctl`,
  `.glegend`, `.gstatus`, `.glabel`; `OrreryChrome` and the GraphCanvas 3D panels.
- **Built from:** `SegmentedControl pixel` (2D and 3D), `Panel`, `IconButton framed`, a `Legend`
  (`Diamond` plus label rows using `--kind-*`), and `LiveBadge` for status.
- **Layout:** the chrome is a CSS grid overlay over the canvas, with named areas (`switch`, `panel`,
  `legend`, `status`), so pieces cannot overlap whatever their width. That replaces magic offsets
  such as `right: 278px`. Chrome follows the theme, even though the Orrery canvas stays dark until
  the phase 6 day pass.

---

## 5. Page templates

Every page is one of these templates inside `AppShell`. A page chooses its template and fills its
slots. It does not write its own outer grid.

| Template | Grid | Used by |
|---|---|---|
| `IndexPage` | a `Surface quiet panel lg` sheet, `max-width: 1100px`, centred, with `PageHeader` then content | Adventure Log, tags, assets, settings sections |
| `NotePage` | `grid-template-columns: minmax(0, 1fr) 300px; gap: 32px`. The aside drops to 260 px below `@regular` and moves below the content below `@compact` | every Note kind, quest, lore |
| `SessionPage` | a `NotePage` with a 40 px `DrawToolbar` column on the left of the log (`40px minmax(0, 1fr) 300px`) | open and closed sessions |
| `HomePage` | `HomeHero` across the top, then `repeat(12, minmax(0, 1fr))` with section spans | `/home`, `/me` |
| `SettingsPage` | `Tabs boxed` above a `minmax(0, 720px)` form column and an optional 300 px help aside | `/settings/*` |
| `CanvasPage` | the main region with no scroll, the canvas filling it, and `GraphChrome` on top | `/graph`, `/graph-3d` |
| `AuthPage` | `bare` shell, `grid-template-columns: minmax(0, 1fr) minmax(360px, 480px)`, `SceneArt` left and the form right | sign-in family, OAuth consent, join |

At 1280 px wide the main region is 1280 − 76 − 260 = 944 px. Every template must pass the checks
at that width with the fixture's torture data.

---

## 6. Writing in the UI

- Use sentence case for every label, button and heading. Pixel labels are uppercased by CSS.
- Buttons say what happens: "Delete World", "Copy link", "Begin Session 45". Never "OK" or "Submit".
- The domain words are the ones in `GLOSSARY.md`: World, Session, Note, Character, Wrap-up,
  Relationship.
- A disabled control's tooltip says why: "Only the World's owner can delete it."
- Empty states say what will fill the space and, where there is one, the action: "No backlinks
  yet. The wrap-up adds them."
- Live text is short and fixed in length where possible: "Live", "Saved", "Saving". Avoid
  "Saving…" changing to "All changes saved" (L1).

---

## 7. Replacement index

Search this table for a class or file name. Its component owns the replacement.

| Demo class or production file | Component |
|---|---|
| `.btn`, `.btn.solid`, `.go`, `.applyb`, filled-CTA class strings | `Button` (3.10) |
| `.begin`, `.newsess`, `NewSessionButton` | `CallToActionCard` (4.7) |
| `.adj`, `.dots`, `.padpen`, `.tab b`, `.row .tools button`, `ToolButton`, `TbButton`, local `IconButton` | `IconButton` (3.11) |
| `.fld`, `.inp`, `.inline-in`, `AuthField`, `RoleSelect`, `MemberRoleSelect`, raw inputs and selects | `Field` and controls (3.12) |
| `.ie`, `.ntitle`, `InlineText`, `InlineNumber` | `InlineEdit` (3.13) |
| `.itm-row input`, task checkboxes, `WrapUpTick`, `.wu-tick` | `Checkbox` (3.14) |
| `.gmpill`, `GmModeToggle` | `Switch` (3.16) |
| `.dn`, `.seg`, `.gswitch`, `.buckets`, `.dispo`, `.radio` (short), `wu-seg` | `SegmentedControl` (3.18) |
| `.ltabs`, `.settabs`, `.stabs`, `SettingsTabs`, `TabButton` | `Tabs` (3.19) |
| `.steps`, `.istep` | `Stepper` (3.20) |
| `.chips a`, `.chip`, `EdgeChip`, `ModifierChip`, `WrapUpDoneChips` | `Chip` (3.21) |
| `.tagrow a`, `.tcloud a`, tag chips with `#5E3A3F`, local `Chip` ×2 | `TagChip` (3.22) |
| `.badge`, `.secret-b`, `.kind` | `Badge` (3.23) |
| `.uav`, `initials()` ×3 | `Avatar` (3.24) |
| `PeerStack`, `PresencePanel`, `.presence`, `.uavs` | `AvatarStack` (3.25) |
| `.th`, `.pf`, `.fr`, `.mface`, `.itemicon` | `Portrait` (3.26) |
| `.hpbar`, `HpPill`, `TempHpPill`, HP hexes | `HpBar` (3.27) |
| `Loader2`, `GraphSpinner`, `animate-spin` | `Spinner` (3.28) |
| `.box`, `.panel`, `.sheetp`, `.log`, `.chead`, `.wcard`, `.plate`, shadows, radii | `Surface` (3.6) |
| `.box>h6`, `.sbh`, `.trh`, `.rv-h`, `SettingsHeading` | `SectionHeader` (3.7) |
| `.scroll`, `overflow-y-auto` regions | `ScrollArea` (3.9) |
| `.scrim`, `.dlg`, `ConfirmDialog`, `PromptDialog`, the 12 dialogs, `window.confirm` | `Dialog` (3.32) |
| `.menu`, `RowMenu`, `NoteMenu`, `CampaignRowMenu`, `MenuItem` ×2 | `Menu` (3.33) |
| `.hp-pop`, `.pop`, `SlashMenu`, `AtMentionMenu`, `NotePicker`, `TableToolbar`, `PartyHoverCard` | `Popover` (3.34) |
| `.toast`, `UpdateToast` | `Toast` (3.35) |
| `.tip`, tooltip-style `title=` | `Tooltip` (3.31) |
| `.dl`, `.named`, `.hp li`, `.inv`, `.stats` | `DataList` (3.36) |
| `.mtable`, `MemberTable`, `UserTable` | `DataTable` (3.37) |
| `.meta` | `MetaRow` (4.11) |
| `.here`, `.who`, `.who.typing` | `PresenceRow` (4.12) |
| `.row`, `FileTree` rows | `TreeRow` (4.9) |
| `.party-row`, `ActivePartySection` | `PartyRow` (4.8) |
| `.tabs`, `.tab`, `NoteTabs`, `NoteTabBar` | `NoteTabs` (4.5) |
| `.rail`, `.seal`, `WorldsSidebar` | `WorldRail` (4.2) |
| `.chrome`, `AppHeader` | `AppHeader` (4.3) |
| `.sx`, `WorldSearchBar` | `SearchPalette` (4.33) |
| `.entry` | `HistoryEntry` (4.16) |
| `.srow` | `SessionRow` (4.25) |
| `sealSvg`, `sealSmall`, `.wxs`, `.sealbig` | `Seal` (4.26) |
| `.rc`, `.rptr`, `PointerOverlay` | `CursorFlag`, `LivePointer` (4.22) |
| `.drawbar`, `DrawingOverlay` tools | `DrawToolbar` (4.23) |
| `.gnav`, `.gctl`, `.glegend`, `OrreryChrome` | `GraphChrome` (4.35) |
