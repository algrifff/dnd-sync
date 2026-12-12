# Plan: one component library, every page clean

Status: proposed, 12 December 2026. Nothing in this plan is built yet.

Companion documents:

- [`DESIGN.md`](DESIGN.md) is the component specification. It lists every token and every component
  with its anatomy, props, variants, states, layout contract and accessibility. Future sessions
  build from it, and it is updated as each component lands.
- [`plan-inputs/app-ui-inventory.md`](plan-inputs/app-ui-inventory.md) describes the production app
  today: 237 hand-written buttons, 12 dialogs, no tokens beyond colour.
- [`plan-inputs/demo-components.md`](plan-inputs/demo-components.md) catalogues the click-through
  demo: every visual element, its classes and where near-duplicates disagree.
- [`plan-inputs/demo-audit.md`](plan-inputs/demo-audit.md) lists the demo's layout defects: 42
  open (16 high) and one fixed, each with a `D-*` ID, measured evidence and the component that owns
  the fix. Most land between 1200 and 1440 px, where fixed side columns meet the one breakpoint.

## 1. Goal

Every page in Compendium uses the same small set of components. Nothing overflows its container,
nothing moves when live state changes, and every scrollbar, button, field, dialog and menu looks and
behaves the same everywhere. The look is the night-mode click-through demo.

"Done" is measured, not judged by eye. Section 7 defines the checks. The plan is finished when each
check passes on every route, at 1280, 1440 and 1920 px wide, in both themes, and CI keeps it that
way.

### Out of scope

- Mobile and tablet layouts. Compendium is desktop only. The supported window is 1280 to 2560 px
  wide and at least 720 px tall. Below 1280 the app may scroll horizontally, but it must not break.
- New features. Where the demo shows something production lacks (the table-grid view, the Wrap-up
  as a tab rather than a dialog), this plan builds only the components. The feature ships under its
  own issue.
- The Orrery's and the 3D graph's canvas rendering. Their chrome (panels, buttons, legends) is in
  scope. Their drawing code is not.

## 2. The reference: the click-through demo

The demo lives at `docs/design/mockups/proto-final/`. It is local and untracked, because it
loads private portraits and campaign data. To run it, serve `docs/design/mockups/` statically and
open `proto-final/index.html`. Night renders of all 26 pages are in
`docs/design/mockups/shots/final/`, and `00-contact-sheet.png` shows them on one sheet.

The demo sets the **look**: colours, type, frames, spacing rhythm, pixel labels, motion. The demo's
**code** is not a reference. It is two CSS layers with 52 selectors defined twice, 38 font sizes,
11 recipes for one framed surface, and five copies of the primary button. Build the components from
`DESIGN.md`, then compare each one to the demo screenshot, not to the demo CSS.

When the demo and `DESIGN.md` disagree, `DESIGN.md` wins, and the demo is patched only if the
difference would mislead someone looking at it. Defects in `demo-audit.md` are fixed in the
React components, not in the demo.

### Page map: demo screen, production route, components

| Shot | Demo route | Production route | Main components (see `DESIGN.md`) |
|---|---|---|---|
| 01 | `#/signin` | `/login`, `/signup`, `/login/*`, `/oauth/authorize` | `AuthShell`, `Field`, `Button` |
| 02 | `#/me` | `/me` | `PageHeader`, `WorldCard`, `CharacterCard`, `SessionStrip`, `EmptyState` |
| 03 | `#/home` | `/home` | `HomeHero`, `SceneArt`, `CallToActionCard`, `RoadStop`, `HpBar`, `TagCloud` |
| 04 | `#/session/45` | session Note, `/notes/...` | `PageHeader`, `MetaRow`, `PresenceRow`, `Tabs`, `SegmentedControl`, `LogSection`, `CursorFlag`, `DrawToolbar`, right `Panel`s |
| 05 | `#/session/45/grid` | session Note, grid view (new) | `TablePad`, `PresenceRow`, `QuickCapture` |
| 06 | `#/sessions` | Adventure Log folder index | `PageHeader`, `SessionRow`, `Seal` |
| 07 | `#/session/44` | closed session Note | `SealedStrip`, `Seal`, `LogSection` (read-only) |
| 08–10 | `#/session/45` Wrap-up tab | `WrapUpDialog` today | `Stepper`, `UrlRow`, `ReviewRow`, `Checkbox`, `Galley`, `Tally` |
| 11 | `#/note/…` (character) | character Note | `NoteHeader` (character), `Portrait`, `StatTile`, `AbilityRow`, `Tabs`, `HistoryEntry` |
| 12 | `#/note/…` (person) | person Note | `NoteHeader` (person), `InlineEdit`, `SegmentedControl` (disposition), `DataList` |
| 13 | `#/note/…` (location) | location Note | `NoteHeader` (place), `SceneArt`, `DataList` |
| 14 | creature Note | creature Note | `NoteHeader` (creature), `StatTile` |
| 15 | `#/note/…` (item) | item Note | `NoteHeader` (item), `ItemIcon`, `DataList` |
| 16–17 | quest, lore | plain Notes | `PageHeader`, `TagRow`, `Panel` |
| 18–19 | `#/tags`, `#/tags/…` | `/tags`, `/tags/[tag]` | `TagCloud`, `FilterField`, `EntityRow` |
| 20 | `#/assets` | `/assets` | `SegmentedControl` (buckets), `AssetTile`, `Dialog` (preview) |
| 21–22 | `#/graph` | `/graph` | Orrery chrome: `GraphSwitch`, `Panel`, `IconButton`, `Legend` |
| 23 | `#/graph3d` | `/graph-3d` | same chrome |
| 24 | `#/settings/profile` | `/settings/profile` | `Tabs` (boxed), `Field`, `Avatar`, `Guide`, `UrlRow`, `Swatches` |
| 25 | `#/settings/members` | `/settings/members` | `DataTable`, `Select`, `Badge` |
| 26 | `#/settings/import` | `/settings/vault`, `/settings/import/[id]` | `DropZone`, `ImportSteps`, `ChatThread` |
| — | `#/settings/templates`, `#/settings/world` | same | `Tabs`, `Field`, `Swatches` |
| — | not in demo | `/admin/*`, `/join/[token]`, error and 404, loading | the same primitives; no new components |

Every page in production also gets `AppShell`: `WorldRail`, `AppHeader`, `NoteTabs`, `Sidebar` with
`CallToActionCard`, `PartyRow`, and `TreeRow`.

## 3. What is wrong today

### 3.1 The two failures that started this

**Session 45: the presence row flickered between one line and two.** The header row (`.meta`)
holds the session status, the "Here" avatars with names, and the Live badge, and it was set to
`flex-wrap: wrap`. When someone typed, the demo appended the word "typing" after their name with
`::after`. That added about 40 px. At common widths the row was within 40 px of full, so each typing
burst pushed the avatars onto a second line, and each pause pulled them back. The page jumped every
second or two.

The fix in the demo, which is now the rule for all live state:

1. Live state changes a colour or an outline, never the content width. Typing now tints the name
   and outlines the face in `--lapis`.
2. The row never wraps. It is `flex-wrap: nowrap`, and the people slot is the one flexible child
   (`min-width: 0`), with names that truncate.
3. The row responds to its own width through a container query. Below 640 px it shows faces only,
   with each name kept in the `title` tooltip.
4. The open-for timer has a fixed width (`min-width: 9ch`, tabular numerals), so the clock ticking
   from 9m to 10m moves nothing.

Verified at 1280, 1440 and 1920: the row height and every avatar position stay the same while each
person's typing state is toggled.

Production has the same class of bug in `PresencePanel` (`AppHeader`). Its avatars are uncapped and
`shrink-0`, so many peers push into the search bar. It also renders an empty `mb-1.5` div when
nobody is online, so the header changes width as people join and leave.

**Buttons outside their dialogs.** The demo's dialog is a fixed 460 px with a right-aligned action
row that cannot wrap, so a long label or a third button spills past the frame. In production, none
of the 12 dialogs has a `max-height` with an inner scroll. Long content therefore pushes the
footer, and its buttons, below the bottom of the window. None is portaled, so a dialog inherits
clipping from wherever its trigger sits. A grep finds no Escape handling in four of them, which
phase 3 confirms in a browser.

### 3.2 The underlying causes

1. **No primitives.** Production has 237 `<button>`s with 137 distinct class strings, 87 inputs
   with 47, 5 tab lists and 6 copies of the tag chip. Each copy makes its own sizing and overflow
   decisions, so each one fails in its own way.
2. **No tokens beyond colour.** There are 14 border radii, 17 shadow strings, about 20 font sizes
   and z-index values from 0 to 9999. Tailwind has no `@theme`, so nothing is nameable and every
   value is typed by hand.
3. **No layout rules.** Only 53 `min-w-0` and 54 `truncate` across 160 files. Whether a long name
   breaks a row depends on whether someone remembered.
4. **Fonts resolve wrong.** `font-serif` (71 uses) is Georgia, not Fraunces. Fraunces appears only
   through 19 inline styles.
5. **Silent CSS failures.** 24 arbitrary classes contain a space inside the brackets
   (`shadow-[0_16px_48px_rgb(var(--ink-rgb) / 0.3)]`), so they almost certainly produce no CSS.
6. **No regression net.** There are no component tests, no Playwright and no visual checks. No lint
   catches hex colours or invalid classes. Every cleanup so far has relied on someone looking.

## 4. The layout laws

These rules apply to every component and page. Each has an ID, so reviews, lint messages and test
failures can cite it. `DESIGN.md` repeats them, and each component states how it meets them.

| ID | Law | How it is enforced |
|---|---|---|
| **L1** | **Live state never changes layout.** Presence, typing, saving, unread counts, timers and connection state change colour, opacity or outline only. Their slots reserve space in advance: a fixed width, tabular numerals, an avatar cap with "+N". | Layout-shift check (7.2) while a script fires live events |
| **L2** | **Every text slot either truncates or wraps on purpose, never neither.** Each flex or grid child that holds text has `min-width: 0`. A single-line slot uses an ellipsis and a `title` tooltip. A multi-line slot uses `line-clamp`. | Overflow check (7.1), torture strings in `/dev/ui` |
| **L3** | **Nothing renders outside its container.** No fixed widths inside flexible parents. Overlays render in the portal root. Frames draw inside the box (L3a). | Overflow check, containment check for dialogs |
| **L3a** | **Frames draw inside the box.** The double frame is a 1 px border plus an inset outline (`outline-offset` negative), never an outline outside the box. An outside outline is invisible to layout: it overlaps neighbours and is clipped by scroll containers. | `Surface` primitive; lint bans positive `outline-offset` outside `ui/` |
| **L4** | **Components respond to their own width.** Use container queries, not viewport breakpoints. Each component documents its collapse steps, for example presence: names, then faces, then faces plus "+N". | Each step is shown in `/dev/ui` at its threshold |
| **L5** | **Each region has one scroller.** Scroll containers use `scrollbar-gutter: stable`. Nested scroll is only for a list with a stated `max-height`. | `ScrollArea` primitive; overflow check flags unexpected scrollers |
| **L6** | **Controls share a height scale.** 28, 34 and 44 px, so a button, a field and a segmented control in one row line up. | Component sizes; visual baseline |
| **L7** | **Icons, avatars and portraits have fixed sizes from the scale and never shrink.** `flex: none`. | Primitives own the sizes |
| **L8** | **Every value comes from a token.** Colour, type size, spacing, z-index, motion. Arbitrary values exist only inside `components/ui/`. | Tailwind defaults removed (section 5.1), ESLint rule |
| **L9** | **Every interactive element has five states:** default, hover, focus-visible, active and disabled. A disabled control carries the reason in a tooltip. | `/dev/ui` state matrix; visual baseline |
| **L10** | **Every component survives the torture data:** a 60-character unbroken name, 12 people online, zero items, 500 items, and a 3-line label in a one-line slot. | `/dev/ui` torture panel, checked by 7.1 |

## 5. Decisions

These are settled for this plan. Change one only by editing this section and `DESIGN.md` in the
same PR.

### 5.1 Tokens live in Tailwind v4 `@theme`, and the defaults are removed

`globals.css` gains a `@theme inline` block that maps utilities to CSS variables, and it first
clears Tailwind's defaults:

```css
@import 'tailwindcss';

@theme inline {
  --color-*: initial;   /* no bg-white, text-red-500, ... */
  --radius-*: initial;  /* no rounded-lg */
  --shadow-*: initial;  /* no shadow-xl */
  --font-*: initial;
  --text-*: initial;

  --color-desk: var(--desk);
  --color-paper: var(--paper);
  /* ... one line per token in DESIGN.md section 2 ... */
  --font-serif: var(--font-eb-garamond), Garamond, Georgia, serif;
  --font-display: var(--font-cormorant-unicase), var(--font-eb-garamond), serif;
  --font-px: var(--font-silkscreen), monospace;
  --font-frak: var(--font-unifraktur), serif;
  --text-ui: 16px;
  /* ... */
}

:root, [data-theme='night'] { --desk: oklch(0.12 0.012 50); /* ... */ }
[data-theme='day'] { --desk: oklch(0.83 0.035 72); /* ... */ }
```

With the defaults gone, a class such as `rounded-lg` or `bg-white` generates no CSS, so it cannot
quietly ship. The lint rule (section 7.4) then reports it by name.

### 5.2 The look

- **Radius 0** everywhere. The one exception is `StatusDot` (the round Live dot).
- **No drop shadows.** Depth comes from frames: a 1 px border plus an inset 1 px line.
- **Fonts**, loaded with `next/font/google` in `app/layout.tsx`, replacing Inter and Fraunces:
  EB Garamond for prose and UI text, Cormorant Unicase for titles and numerals, Silkscreen for pixel
  labels, and UnifrakturMaguntia for seal letters only.
- **Colour** is the demo palette, in oklch, with night as the default and day as an override. The
  day palette is known to be off: `--gold` and `--gold-d` nearly coincide, and several surfaces
  have no day value. It gets its own pass in phase 6. Until then, day must work but need not
  satisfy anyone.
- **One kind-colour table.** The Orrery's mapping is production truth, so every other surface (tree
  diamonds, links, tabs, search, the 3D graph) uses it: character `--gold`, person `--lapis`,
  creature `--ember-d`, location `--verd`, item `--ember`, quest `--ink-2`, lore `--ink-3`, session
  `--gold-d`. These become `--kind-*` tokens. `orrery/palette.ts#kindColor` reads them instead of
  its own switch.

### 5.3 Where components live

```
server/src/components/ui/        primitives: Button, Field, Dialog, Menu, ...
server/src/components/patterns/  composed pieces: PresenceRow, TreeRow, NoteHeader, ...
server/src/app/dev/ui/page.tsx   the gallery (section 7.3)
```

There is no `components/` directory today. Primitives may use arbitrary values and raw elements.
Everything else may not.

### 5.4 Overlays

One portal root sits at the end of `<body>`. Menus, popovers, tooltips, dialogs and the search
palette all render into it at z-index `--z-overlay` and stack by DOM order, so the newest is on
top. That removes today's ladder of 20, 30, 50, 1000 and 9999, where a menu opened from a dialog
could appear behind it. Toasts use `--z-toast`, one level higher.

Positioning uses `@floating-ui/react` (flip, shift, size), not hand-written `dropUp` logic. It is
the one new runtime dependency in this plan.

### 5.5 Theme switching stops reloading the page

`ThemeToggle` sets `data-theme` and the cookie, and stops calling `location.reload()`. Canvases
already watch `data-theme`.

### 5.6 Old token names are aliased, then deleted

Phase 1 points the old names (`--parchment`, `--wine`, `--candlelight`, and so on) at the new
values, so the whole app switches look at once without touching 1,900 call sites. Every alias
is deleted by the end of phase 6. No alias survives the plan.

## 6. Phases

Each phase ends in a verifiable state, and each PR moves at least one metric in section 7.5 and
moves none backwards. Phases 2 to 5 overlap once phase 1 lands: a page can be swept as soon as the
components it needs exist.

### Phase 0: the net (before any visual change)

1. Add Playwright (`@playwright/test`) with a gated script `bun run ui:check`. It starts a dev
   server through `scripts/gate.ts` against a fixture database.
2. Write `scripts/seed-ui-fixture.ts`. It builds a synthetic world with the torture data from L10:
   12 members, a 60-character name, an open session with six sections and four people typing, a
   closed session, one Note of every kind, 500 tags, an empty folder, and a pending Wrap-up. It
   holds no real campaign data and is never built from the prod snapshot.
3. Write the overflow check (7.1) and the layout-shift check (7.2).
4. **Prove both checks catch a real past mistake.** Run them against the demo with the presence
   fix reverted (`flex-wrap: wrap` and the typing `::after`). The layout-shift check must fail. Run
   them against a copy of the demo dialog with a long action label. The containment check must fail.
5. Add the ratchet (7.5): `scripts/ui-metrics.ts` writes `ui-metrics.json`, and CI fails when any
   number rises.
6. Fix the 24 broken arbitrary classes, after confirming in a browser that they emit nothing.
7. Take a screenshot baseline of today's production UI. It is not a target. It records where we
   started.

**Acceptance:** `bun run ui:check` runs in CI and reports today's numbers. Both checks fail on the
reverted demo, and `ui-metrics.json` is committed.

### Phase 1: tokens, fonts and global rules

1. Add the `@theme` block, the night and day palettes and the `--kind-*` tokens from `DESIGN.md`
   section 2. Remove the Tailwind defaults (5.1).
2. Load the four fonts with `next/font`, and delete the 19 inline `fontFamily` styles and the
   Fraunces literal in `globals.css`.
3. Add the global rules: radius 0, the scrollbar style (`DESIGN.md` 2.9), the focus ring
   (`DESIGN.md` 2.10), reduced-motion handling, and `::selection`.
4. Alias the old token names (5.6). Replace the hex literals that do not flip with theme: the tag
   chip `#5E3A3F`, the FileTree folder colours, the HP colours, the PortraitPicker error box and the
   four "dark wine" hovers.
5. Point `orrery/palette.ts#kindColor` at the `--kind-*` tokens.
6. Make the theme switch without a reload (5.5).
7. Rewrite `.claude/rules/frontend.md` (section 8), and link it to `docs/design/DESIGN.md`.

**Acceptance:** zero hex literals in `.tsx` outside the canvas allowlist. `font-serif` resolves to
EB Garamond in the built CSS. No `rounded-*`, `shadow-*` or default-palette class generates CSS.
Both themes render every route without a console error, and the screenshot baseline is re-recorded.

### Phase 2: primitives

Build these in `components/ui/`, in this order. Each one needs its `/dev/ui` section, every
variant, every state from L9 and the torture data from L10:

1. `PixelLabel`, `Diamond`, `Kbd`, `StatusDot`, `Icon`
2. `Surface` (the frame), `SectionHeader`, `ScrollArea`, `Divider`
3. `Button`, `IconButton`
4. `Field` with `TextInput`, `TextArea`, `NumberInput`, `Select`, plus `InlineEdit`
5. `Checkbox`, `RadioGroup`, `Switch`, `Swatches`
6. `SegmentedControl`, `Tabs`, `Stepper`
7. `Chip`, `TagChip`, `Badge`
8. `Avatar`, `AvatarStack`, `Portrait`
9. `HpBar`, `Meter`, `Spinner`, `Skeleton`, `EmptyState`
10. `Tooltip`

As each primitive lands, replace its copies. For example, once `Button` exists, the 34 filled-CTA
class strings go in the same PR or the next (migrate the callers, then delete the copies). Phase 2
should not end with a pile of unused primitives.

**Acceptance:** `/dev/ui` passes 7.1 at all three widths in both themes. The metrics for raw
`<button>`, `<input>` and `<select>` outside `ui/` fall to zero for every file touched so far. Each
primitive's `DESIGN.md` entry is marked **built**.

### Phase 3: overlays

1. Add the portal root and `@floating-ui/react` (5.4).
2. Build `Dialog`, and rebuild `ConfirmDialog` and `PromptDialog` on it. Then migrate all 12
   dialogs: `NewWorldDialog`, `NewCharacterDialog`, `CampaignDeleteDialog`, `FolderDeleteDialog`,
   `FileTree#CampaignCreateDialog`, `PortraitPicker`, both `PreviewModal`s, `ImportLauncher`,
   `ImportJobPanel`, `ImportPdfButton` and `WrapUpDialog`. Delete the remaining `window.confirm`
   and `window.prompt` calls.
3. Build `Menu` and `Popover`. Migrate `RowMenu`, `NoteMenu`, `CampaignRowMenu`, `WrapUpInbox`,
   `SlashMenu`, `AtMentionMenu`, `NotePicker`, `TableToolbar` and `PartyHoverCard`. Delete both
   copies of `MenuItem`.
4. Build `Toast` and `useToast`. Move `UpdateToast` onto it.
5. Build `SearchPalette`.

**Acceptance:** no `role="dialog"`, `role="menu"` or `fixed inset-0` outside `ui/`. Every dialog
passes the containment check at 1280×720 with its longest real content: every descendant's box
stays inside the panel, and the footer is visible without scrolling the page. Escape closes every
overlay, and focus returns to the trigger.

### Phase 4: the shell and the live surfaces

1. `AppShell`, `WorldRail`, `RailButton`, `AppHeader`. The header's presence becomes
   `AvatarStack` (cap 5, then "+N"), its collapse steps follow `DESIGN.md`, and the empty div goes.
2. `NoteTabs`, with edge fades when the strip scrolls.
3. Split `FileTree.tsx` (1,930 lines). `TreeRow`, the tree's menus and its dialogs move out, and
   the tree keeps only its state.
4. Split `ActivePartySection.tsx` (1,118 lines) into `PartyRow`, `HpPopover` and `HpBar`.
5. `PageHeader`, `MetaRow`, `PresenceRow`, `CursorFlag`, `LivePointer`, `SaveIndicator`.

**Acceptance:** the layout-shift check scores 0 on the session page while the script joins and
removes 12 peers, toggles typing for each, ticks the timer across 9m to 10m, and flips the save
indicator. The header holds its height and width with 0 and with 12 peers.

### Phase 5: the page sweep

Sweep pages in the user's priority order: the log comes first, the Wrap-up is the payoff, and the
rest follow.

1. Session page (log, table grid, sealed session)
2. Wrap-up (ask Claude, review, apply, sealed galley)
3. Home and `/me`
4. Note pages: character, person, location, creature, item, quest, lore
5. Tags, tag, assets
6. Graph 2D and 3D chrome
7. Settings: profile, members, templates, world, import
8. Sign-in family, OAuth consent, join, admin, error, 404, loading

A page is done when:

- [ ] It uses only `ui/` and `patterns/` components. No raw interactive elements, no arbitrary
      values, no inline styles except CSS custom properties.
- [ ] It passes 7.1 and 7.2 at 1280, 1440 and 1920 in both themes, with the fixture's torture data.
- [ ] Its empty, loading and error states exist and use `EmptyState`, `Skeleton` and the inline
      error pattern.
- [ ] Its visual baseline is recorded and matches the demo shot within the agreed differences, which
      are listed in the PR.
- [ ] Keyboard alone can reach and operate every control, in a sensible order.
- [ ] Every `demo-audit.md` defect on this page is closed in the component that owns it, and the PR
      lists the IDs.

### Phase 6: lock it in

1. Switch every lint rule from warn to error.
2. Delete the old token aliases (5.6) and the dead CSS in `globals.css`.
3. Do the day palette pass: fix the gold collapse, give every surface a day value, and make the
   Orrery chrome follow the theme.
4. Add visual regression to CI for `/dev/ui` and the eight key routes.
5. Mark every `DESIGN.md` entry **built**, or delete it.

**Acceptance:** every number in `ui-metrics.json` is at its target (7.5), and CI runs `ui:check` on
every PR.

## 7. How "done" is measured

### 7.1 Overflow and containment check

This is an in-page script that Playwright runs on each route × width × theme, after fonts load. It
fails on:

- **Text overflow:** an element where `scrollWidth > clientWidth + 1` and `text-overflow` is not
  `ellipsis`, or where `scrollHeight > clientHeight + 1` with no `line-clamp` and no scroll
  container. This is a violation of L2.
- **Escape:** any element whose box extends past the nearest ancestor that clips (`overflow` other
  than `visible`), or past the viewport horizontally. This is a violation of L3.
- **Collision:** two interactive elements, or an interactive element and a text node, whose boxes
  intersect when neither contains the other. This is how a name running into the Live badge is caught.
- **Dialog containment:** for each open `[role=dialog]`, every descendant's box lies inside the
  panel's box, and the panel lies inside the viewport.

The report names the route, width, theme, selector, the measured numbers and the law it breaks.

### 7.2 Layout-shift check

A `PerformanceObserver` for `layout-shift` runs while a scripted sequence fires live events through
a test hook (`window.__uiTest`, present only in the fixture build): peers join and leave, typing
toggles, timers tick, the save indicator flips, and toasts appear. Cumulative shift must be **0**.
This is L1.

### 7.3 The `/dev/ui` gallery

`/dev/ui` is a route that renders only when `NODE_ENV !== 'production'`, or for a super-admin. It
shows every component, every variant, every state, and the torture data, side by side in day and
night. It is the reference future sessions read before building anything. It is also what the
visual-regression baseline photographs. A component that is not in the gallery does not exist.

### 7.4 Lint rules

Local ESLint rules live in `eslint-rules/`. Each error message names the fix:

| Rule | Catches | Message names |
|---|---|---|
| `compendium/no-raw-interactive` | `<button>`, `<input>`, `<select>`, `<textarea>`, `role="dialog"`, `role="menu"`, `window.confirm` / `prompt` outside `components/ui/` | the component to use, such as `Button` or `Dialog` |
| `compendium/no-arbitrary-values` | `-[...]` Tailwind arbitrary values outside `components/ui/` | the token to use, or "add a token in DESIGN.md §2" |
| `compendium/no-broken-arbitrary` | whitespace inside `[...]` in a class string | the corrected string |
| `compendium/no-hex-colour` | hex, `rgb()` or `oklch()` literals in `.tsx` outside the canvas allowlist | the colour token |
| `compendium/no-inline-style` | `style={{...}}` other than CSS custom properties or measured positions in allowlisted files | the utility or the variable pattern |
| `compendium/no-positive-outline-offset` | a positive `outline-offset` outside `components/ui/` (L3a) | `Surface` |

The rules start as warnings in phase 0 and become errors in phase 6.

### 7.5 The ratchet: `ui-metrics.json`

`scripts/ui-metrics.ts` counts these numbers. CI fails when any of them rises compared with the
committed file, and each PR that lowers one commits the new value.

| Metric | Today | Target |
|---|---|---|
| Raw `<button>` outside `ui/` | 237 | 0 |
| Distinct button class strings | 137 | 0 (only `Button` / `IconButton`) |
| Raw `<input>` / `<select>` / `<textarea>` outside `ui/` | 87 / 14 / 4 | 0 |
| Hand-rolled dialogs / menus | 12 / 8 | 0 |
| Hex literals in `.tsx` outside the canvas allowlist | about 45 | 0 |
| Arbitrary values outside `ui/` | count in phase 0 | 0 |
| Distinct radii / shadows / z-index values | 14 / 17 / about 14 | 1 / 0 / 6 tokens |
| Inline `style={{` outside allowlist | 138 | 0 |
| Overflow violations (7.1), all routes | count in phase 0 | 0 |
| Layout shift (7.2), session page | count in phase 0 | 0 |
| `initials()` implementations | 3 | 1 (in `Avatar`) |

## 8. Working with AI sessions

The library exists so that later sessions reuse it instead of inventing a fourteenth button. Four
things make that happen:

1. **`.claude/rules/frontend.md` is rewritten in phase 1.** It drops "Fraunces and Inter" and
   "mobile-first", and links `docs/design/DESIGN.md`. It states the laws L1 to L10 in one line each
   and adds this instruction: before writing any UI, find the component in `DESIGN.md` or
   `/dev/ui`. If none fits, add a variant to the closest one, with its gallery entry, in the same
   PR. Do not write a local one-off.
2. **`DESIGN.md` is written for lookup.** Every component entry has the same headings, and each
   names the demo classes and the production files it replaces. A search for `.btn.solid` or
   `PresencePanel` lands on the right entry.
3. **The lint messages teach.** A session that writes `<button className="rounded-[6px]...">` is
   told to use `Button` from `@/components/ui/button` and where to read about it.
4. **Status is tracked in one place.** Each `DESIGN.md` entry is marked **planned**, **built** or
   **migrated**, which means every copy is gone. A session can see what exists without reading the
   code.

Split each phase into GitHub issues labelled `ready-for-agent`. One issue covers one primitive with
its migration, or one page sweep, and links to its `DESIGN.md` entry.

## 9. Risks

- **The font swap changes every text width.** Phase 1 re-records the baseline, and the container
  query thresholds in phases 4 and 5 are set after the swap, not before.
- **Silkscreen at small sizes.** The pixel face is crisp only at its native grid, so 9 and 10 px
  are the only allowed sizes, and 8 px is retired (`DESIGN.md` 2.2). Pixel labels never carry
  information that is not also in the accessible name.
- **Tiptap and ProseMirror content** styles live in `globals.css` (`.note-surface`), outside
  Tailwind. They get the same tokens, but they are checked by the overflow script, not by the lint.
- **Splitting the giant files** (FileTree, ActivePartySection) risks behaviour changes. Each split
  is its own PR with no visual change, before any restyle.
- **Playwright on Windows and in CI** adds browser downloads. The check runs gated, like `test`, and
  CI caches the browsers.
