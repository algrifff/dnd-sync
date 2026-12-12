# Compendium app UI inventory (static read, 2026-12-06)

Scope: `server/src/app/` (160 `.tsx` files excluding `api/`; there is no `components/` or `ui/` directory). Counts come from grep over those 160 files unless stated. "Literal className" counts only static `className="..."` strings, so dynamic/template classNames are under-counted. Rough numbers, not exact audits.

## 1. Styling system

| Item | Fact |
|---|---|
| Tailwind | v4 (`tailwindcss ^4`, `@tailwindcss/postcss` via `server/postcss.config.mjs`). No `tailwind.config.*`. `globals.css` is `@import 'tailwindcss'` only: **no `@theme`, no `@layer`, no `@custom-variant`**. So no token is exposed to Tailwind utilities; every colour is written `bg-[var(--x)]` (about 1,900 `var(--*)` references). |
| Global CSS | `server/src/app/globals.css`, 757 lines. Roughly 63 `.note-surface` ProseMirror rules, plus the hand-written classes `.auth-*`, `.collage-*`, `.wu-*` (wrap-up dialog), `.rail-pending`, `.folder-row-link`, `.sheet-header`. 13 `@keyframes`. |
| Theme switching | `<html data-theme="day|night">` set in `app/layout.tsx` from the `pp_theme` cookie (read server-side). `ThemeToggle.tsx` writes the cookie and calls `window.location.reload()`, so every toggle is a full page reload. `color-scheme` is set per theme. Canvas components (`MiniGraph`, `OrreryCanvas`) watch `data-theme` with a MutationObserver. 0 uses of `dark:`. |
| Fonts | `next/font/google`: Inter (`--font-inter`, body) and Fraunces (`--font-fraunces`, axes SOFT and WONK). The mono stack is hard-coded in CSS (`'SF Mono','JetBrains Mono'`). **`font-serif` (71 uses) is Tailwind's default `--font-serif: ui-serif, Georgia...` (confirmed in the `.next` css), not Fraunces.** Fraunces is applied by 19 inline `style={{fontFamily:'"Fraunces", Georgia, serif'}}` (16 files), once via `var(--font-fraunces)` (`AppHeader`), and by a literal `'Fraunces'` in `globals.css:212`. Four inline `fontFamily: 'Inter...'`. |
| Scrollbars | Global WebKit: 10px gutter, 4px thumb, `ink-rgb/0.18`, hover 0.35, no buttons. Firefox fallback via `@supports not selector(::-webkit-scrollbar)`. |
| Focus | Global `*:focus-visible {outline:2px solid var(--candlelight); outline-offset:2px}` (`globals.css:488`). Opt-outs: `.sheet-header *` and `.auth-shell *` (`outline:none`), `.wu-tick__input`. 46 `outline-none`, 2 `focus:outline-none`, 4 `focus-visible:ring`. Inputs use `focus:border-[var(--candlelight)]` (about 22 files), others use `--wine`, `--ink` or `--world-accent`. |
| Global resets | Only Tailwind preflight, `html, body {background: var(--parchment); color: var(--ink)}`, and `body.antialiased`. |
| Motion | `motion-reduce:` used 12 times, plus `prefers-reduced-motion` blocks in CSS for auth, collage and wu. `duration-150` x10, `duration-200` x4, the rest are bare `transition`. |
| Breakpoints | `sm:` 15, `md:` 18, `lg:` 3, `xl:` 1. (Project is desktop-only per memory; the mobile drawer still exists.) |

### Tokens (`:root` and `[data-theme="night"]`, same names)

| Group | Tokens | Day then night |
|---|---|---|
| Surfaces | `--parchment` (page) `#FAFAF7` / `#191918`; `--parchment-sunk` (sidebars, header) `#F2F1EC` / `#131312`; `--parchment-deep` `#E4E2DB` / `#0A0A09` (used once); `--vellum` (cards, dialogs, inputs) `#FFF` / `#232321` | |
| Text | `--ink` `#1D1C1A` / `#EDECE8`; `--ink-soft` `#4B4943` / `#B9B7B0`; `--ink-muted` `#85827A` / `#807D76` | |
| Lines | `--rule` `#E3E1DA` / `#2E2D2A` | |
| Accents | `--candlelight` (focus, accent) `#C99A45`; `--wine` (links, tags, danger) `#8B4A52`; `--moss` `#6F7F55`; `--sage` `#607585`; `--embers` `#B5572A`; `--shadow` (rail, near-black in both) | |
| Extra hues | `--wisteria`, `--deep-water`, `--chestnut`, `--rail-ink` | |
| World chips | 7 pairs `--chip-<hue>` and `--chip-<hue>-ink` (`world-chip.ts`, contrast-tested) | |
| RGB triplets | `--parchment-rgb --ink-rgb --ink-soft-rgb --wine-rgb --candlelight-rgb --moss-rgb --sage-rgb --embers-rgb`, for `rgb(var(--x-rgb) / a)` | |
| Component-local | `--wu-ease`, `--wu-on-wine`, `--world-accent` (set inline per world, 9 uses), `--caret-color`, `--name-rgb` | |
| Most-used | `--ink` 411, `--ink-soft` 402, `--rule` 336, `--wine` 226, `--parchment` 178, `--vellum` 153, `--candlelight` 145, `--ink-muted` 123, `--parchment-sunk` 79 | |
| **Absent as tokens** | radii, shadows, spacing, type scale, z-index, durations. All are arbitrary values (see section 3). Danger/success/warning have no semantic tokens; `--wine` and `--moss` stand in. `rules/frontend.md` points at a `DESIGN.md` that does not exist in the repo. | |

## 2. Primitives: shared vs ad-hoc

Shared reusable components that exist: `ConfirmDialog`, `PromptDialog`, `useModalA11y` (all in `notes/dialog/`), `AuthField`, `AuthShell` (`login/`), `SettingsTabs`/`SettingsHeading`, `SaveIndicator`, `InlineText`/`InlineNumber`/`ChipSelect`/`StatTile` (`notes/sheet-header/`), `WorldChip`. Everything else is ad-hoc markup.

| Primitive | Shared component? | Reality |
|---|---|---|
| Button | **No** | 237 `<button>` in 83 files; 137 distinct literal classNames among 173 literal-className buttons (64 dynamic or none). About 34 filled-CTA class strings, the common one being `rounded-[6px] bg-[var(--ink)] px-3 py-1.5 text-xs font-medium text-[var(--parchment)]` (5x + 3x + 2x variants of it). Other filled variants: `rounded-[8px] ... px-4 py-2 text-sm` (4x), `w-full rounded-[10px] ... px-5 py-3` (4x), `rounded-md` wine (UpdateToast), wine/candlelight with `text-white` and hex hover (`ServerSettingsForm:764,871`). Most-repeated is the icon button `rounded-[6px] p-1 text-[var(--ink-soft)] hover:bg-[var(--parchment)]` (7x, 7 files). Hover is a mix of `hover:scale-[1.015]` (10), `scale-105/110/125`, bg swaps. `disabled:opacity` 35/40/50/60 (1/26/21/27). Local one-off components named `ToolButton` (x2: GraphCanvas, DrawingOverlay), `TbButton`, `TabButton` (x2), `IconButton`, `ShareLinkButton`. |
| Text input | **No** (`AuthField` for auth only) | 87 `<input>` in 39 files, 47 distinct literal classNames. Common: `w-full rounded-[6px] border border-[var(--rule)] bg-[var(--parchment)] px-2 py-1.5 text-sm ... outline-none focus:border-[var(--candlelight)]` (4x). Variants differ in radius 6/8/full, bg parchment/vellum/white, padding. 4 `<textarea>`, 1 literal class. |
| Select | **No** | 14 native `<select>`, 10 distinct classes; 2 `RoleSelect`/`MemberRoleSelect` wrappers. |
| Checkbox/toggle | **Partial** | Native `<input type=checkbox>` with `accent-[var(--wine)]` or `accent-[var(--candlelight)]` (two accent colours); `WrapUpTick` + `.wu-tick` custom CSS checkbox (only one); `GmModeToggle` pill; 7 `<input class=hidden>` file inputs. No shared Switch. |
| Dialog/modal | **Partly** | 12 files carry `role="dialog"` (plus `CampaignDeleteDialog`, `FolderDeleteDialog` wrappers). Each hand-rolls `fixed inset-0 z-50 ... p-4`. 7 use `useModalA11y` (focus and inert); the rest (NewWorldDialog, NewCharacterDialog, AssetsGallery preview, PortraitPicker, ImportLauncher, ImportJobPanel, ImportPdfButton) do not. Escape handling is per dialog and is absent in ConfirmDialog, PromptDialog, NewWorldDialog and NewCharacterDialog (grep finds no `Escape`; this hook comment says "every call site wires its own", so verify). 0 use a portal (`createPortal` is only in 5 popover/overlay files). Scrim colours: ink/50 x8, ink/60 x2, ink/70, shadow/40, shadow/60, `bg-black/40`; some add `backdrop-blur-sm`. Panel radius 10/12/14/18, shadows `0_16px_48px` (alpha 0.3 or 0.5), `shadow-xl`, `shadow-2xl`. Two separate `PreviewModal` components (AssetsGallery, ImportPdfButton). Also 4 `window.confirm` / `prompt` uses remain (UserCharacterEditor:154, plus others). |
| Menus/popovers | **No** | `RowMenu`, `NoteMenu`, `CampaignRowMenu`, `WrapUpInbox`, `SlashMenu`, `AtMentionMenu`, `NotePicker`, `TableToolbar`, `PartyHoverCard`, GraphCanvas menus. 6 files have `role="menu"`. Positioning is a mix: `absolute right-0 top-full` (RowMenu z-30, NoteMenu z-20, CampaignRowMenu z-30, WrapUpInbox z-50), `fixed` with measured coords (SlashMenu z-50, NotePicker z-50 via portal, TableToolbar z-20, PartyHoverCard `z-[1000]`). Two copies of `MenuItem` (NoteMenu:272, RowMenu:280). Radius 8 or 10, shadow 4 variants. Flip-up logic (`dropUp`) is hand-written in 2. |
| Tooltip | **No** | 129 native `title=` attributes (and 140 `aria-label`); 1 custom hover card (`PartyHoverCard`, `ActivePartySection:792`). |
| Toast | **1 one-off** | `UpdateToast.tsx` only (`fixed bottom-4 right-4 z-[9999]`). No general notification mechanism; inline `role="alert"` strings elsewhere (about 19 files use `role=status/alert`). |
| Tabs | **No** | 5 `role="tablist"` implementations: `NoteTabs`, `SettingsTabs`, `CharacterSheet:390`, `UserCharacterEditor:320`, `ConnectClaude:37`; plus `PortraitPicker` TabButton and wu-seg segmented control. |
| Chips/tags | **No** | 31 `rounded-full px-` non-button pills. Wine tag chip repeated in `TagEditor:285`, `AssetTagEditor:227`, `AssetsGallery:193`, `NoteSidebar:57`, `TagsFilterBar:54/58`, all using `text-[#5E3A3F]` (a hex that does not flip at night). Two separate local `Chip` functions (`TagEditor:274`, `AssetTagEditor:216`). Others: `WorldChip`, `ModifierChip`, `EdgeChip`, `ColorChip`, `WrapUpDoneChips`, `.wu-chip`, HP pills (`HpPill`, `TempHpPill`, blue `#6B8AA8` hex). |
| Avatar | **No** | 14 sites render `/api/users/:id/avatar?v=`: `PresencePanel` (h-8), `PeerStack` (h-4), `PointerOverlay`, `GraphCanvas`, `WorldsSidebar` (h-10 rail, plus `ProfileAvatar`), `ProfileForm`, `ActivePartySection`, `AppHeader` (a dot only). `initials()` is copy-pasted 3x (`ActivePartySection:42`, `PeerStack:82`, `PresencePanel:82`) and the copies **differ** (1 vs 2 characters for a single name). 25 raw `<img>` and 0 `next/image`. |
| Badges | **No** | Same pill pattern as chips; `text-[9px]` and `text-[10px] uppercase tracking-wide` labels. |
| Cards/panels | **No** | The `rounded-[R] border border-[var(--rule)] bg-[var(--X)]` pattern occurs 12 ways (R in 4/6/8/10/12/14, bg in parchment/vellum/parchment-sunk); top: R12+vellum x32, R6+parchment x30, R8+parchment x24, R10+vellum x21. `SectionCard` (TemplatesEditor) is local. |
| Lists/tree rows | **No** | `FileTree.tsx` 1,930 lines (own rows, menus, dialogs, `CampaignCreateDialog:1770` inside it). `MemberTable`, `UserTable` (local, per page). |
| Sidebars/panels | Partial | `CollapsibleSidebar` (260px, left), `CollapsibleRightPanel` (right), `WorldsSidebar` (56px rail, 665 lines), `MobileNavDrawer`. The sidebar and right-panel toggle tabs are a duplicated pair (`absolute top-[72px]`). |
| Empty state | **No** | 14 `>No ...<` strings, 11 `italic` messages; 1 local `EmptyState` (`MeDashboard:234`, dashed border box with ink button). |
| Loading | **No** | 4 files named `loading`/`error` (`(app)/loading.tsx` skeleton, `(app)/(content)/loading.tsx`, `(app)/error.tsx`, `global-error.tsx`). 26 `animate-spin`, 14 `animate-pulse`, 4 files mention skeleton. Spinners: lucide `Loader2` x10, `GraphSpinner` (GraphCanvas:1999), `Spinner` (GraphCanvas3D:2204). |

## 3. Duplication and inconsistency hot spots

**Border radius** (Tailwind classes, all arbitrary): `rounded-[6px]` 113, `full` 98, `[8px]` 83, `[10px]` 55, `[12px]` 47, `[4px]` 23, bare `rounded` 22 (=4px), `[14px]` 13, `[9px]` 4, `[7px]` 2, `rounded-md` 2, `rounded-lg` 1, `rounded-xl` 1, `[18px]` 1. That is 14 distinct values. CSS side: 3/4/6/7/8/10/2px, 50%, 999px, 9999px.

**Font sizes**: Tailwind `text-xs` 279, `text-sm` 194, `text-lg` 35, `text-base` 21, `text-3xl` 9, 4xl 4, 2xl 4, xl 2, 5xl 2, 6xl 1; arbitrary px: `[11px]` 81, `[10px]` 48, `[12px]` 7, `[9px]` 6, `[8px]` 2, `[15px]` 2, `[14px]` 2, and one-offs `[44px]` (`AuthShell:29`), `[28px]` (`CheckEmailNotice:62`), `[17px]`, `[13px]`, `[13.5px]`. Sub-12px text is about 137 uses. `globals.css` adds 17px/2.0rem/1.55rem etc. for prose. Icon sizes (lucide `size=`): 14 x55, 12 x50, 16 x38, 11 x18, 13 x14, 10 x14, 15 x6, others 9/18/22/24/28/48/56.

**z-index**: `z-50` 21, `z-20` 9, `z-10` 8, `z-30` 3, `z-40` 2, **`z-[1000]` x2** (`ActivePartySection:831,1021`), `z-[60]` (`ThemeToggle:32`), **`z-[9999]`** (`UpdateToast:117`); inline `zIndex` 0 and 4 to 8 in `GraphCanvas:1240/1273/1866`, `DrawingOverlay:330/360/452`, `PointerOverlay:248/319`. Menus (z-20/30), dialogs (z-50) and the popover cards (z-1000) have no defined order; `WrapUpInbox` dropdown and dialogs share z-50, and `UpdateToast` sits above everything.

**Shadows**: 17 distinct arbitrary shadow strings. The same `0_16px_48px` shadow is written both `rgb(var(--ink-rgb)/0.3)` (6) and `rgb(var(--ink-rgb) / 0.3)` (2); the dialog shadows are 0.3 or 0.5. Plus `shadow-lg` 8, `shadow-2xl` 3, `shadow-xl`, `shadow-sm`, and `shadow-[0_2px_0_rgba(0,0,0,0.2)]`.

**Probable bug: broken arbitrary classes.** 24 class strings in 14 files write a space around the slash inside a bracketed value, e.g. `shadow-[0_16px_48px_rgb(var(--ink-rgb) / 0.3)]`. Tailwind splits class names on whitespace, so these almost certainly generate no CSS (the shadow silently disappears). Examples: `NewWorldDialog:75`, `FileTree:1625,1852`, `RowMenu:162`, `NoteMenu:195`, `NotePicker:148`, `SlashMenu:434`, `TableToolbar:56`, `TagEditor:236`, `AssetsGallery:170,283`, `AssetTagEditor:186`, `PointerOverlay:382,415`, `DrawingOverlay:391,451,531`, `GraphCanvas:1281,1320,1327,1551,1619,1896`, `WorldSwitch:169`. Not confirmed in a browser; check first.

**Colours outside tokens** (hex literals in `.tsx`, violating `rules/frontend.md`): 15 files, about 45 literals outside graph code. Highlights:
- `#5E3A3F` (11) and `#4A2E32` (4): tag chip text in `TagEditor`, `AssetTagEditor`, `AssetsGallery`, `NoteSidebar`, `TagsFilterBar`, `tags/[tag]/page.tsx:41`. Dark brown on a wine tint, **fixed in night mode**.
- `FileTree.tsx:157-169, 1025`: 11 folder-icon hex colours (`#8B7355 #5A7A6A #7B5A8B #4A7A8B #4A7A6A #7B6A5A #6A5D8B #6B5A8E #8B7A45`).
- `ActivePartySection:59-60,722,877,1030,1065`: HP tone hexes (`#556049 #6b5120 #6B8AA8 #3e5770`).
- `PortraitPicker:132,217`: error box `#B46353 #F4DAD2 #5A1E12` (light-only).
- Hover hexes in buttons: `#C49840`, `#7A3A42`, `#7a3f47` (`DangerZone:45`), `#7a3e45` (`UpdateToast:133`) (4 different "darker wine" values).
- `text-white` 6, `bg-white` 5, `bg-black` 2; `bg-white` on inputs (`PortraitPicker`, select at `~11px`).
- `error.tsx`, `global-error.tsx`: all inline-styled with fallbacks `#3b2f1e`, `#f4ecd8`, `#fff`.
- `globals.css:~320` caret label `color:#1D1C1A` (fixed), `ServerSettingsForm:238-239` palette picker hex.
- `GraphCanvas3D.tsx` has 36 hex literals, and 3D/canvas code has 20 `rgba(...)` literals (in-canvas, partly unavoidable).

**Inline styles**: 138 `style={{` in 52 files. Top: `GraphCanvas3D` 23, `FileTree` 9, `GraphCanvas` 9, `OrreryChrome` 8, `PointerOverlay` 7, `(app)/error.tsx` 6, `DrawingOverlay` 5, `OrreryCanvas` 5. Many in the non-graph set are `fontFamily: Fraunces` (19) or presence colours.

**Same UI built several ways** (concrete): confirm dialogs (`ConfirmDialog` vs `window.confirm` at `UserCharacterEditor:154` vs bespoke `CampaignDeleteDialog`/`FolderDeleteDialog`); 3 `initials()`; 2 `Chip`; 2 `MenuItem`; 2 `TabButton`; 2 `PreviewModal`; 2 `ToolButton`; 3 spinners; tag chip x6 files; avatar x8; 5 tablists; 4 different dialog title/header layouts (`ConfirmDialog` has a border-b header; `NewWorldDialog` uses `p-4` with no header band).

**Focus inconsistency**: global ring candlelight 2px, but inputs rely on a border colour change (candlelight x~22, wine x2, ink x4, world-accent x4) and `outline-none` (46 uses) with no ring. `ThemeToggle` uses `focus:outline-none focus-visible:ring-2`.

**Spacing/padding**: `px-3 py-1.5` is the de facto button; but `px-2 py-1`, `px-4 py-2`, `px-5 py-3`, `px-10 py-4` also appear. `disabled:opacity` has four values.

## 4. Layout and overflow risks

- **Presence avatars in the header** (`PresencePanel.tsx:34`): `flex shrink-0 items-center gap-1`, one `h-8 w-8` button per peer, no cap and no wrap; header is `grid h-14 grid-cols-[1fr_auto_1fr]` (`AppHeader:~56`). The left cell is `min-w-0` but the avatars are `shrink-0`, so with many peers they overflow into the centred search bar, and the world title (the only `truncate` item) collapses first. By contrast `PeerStack` caps at 3 plus "+N" (`MAX_VISIBLE=3`) in the file tree. Note `PresencePanel` returns an `aria-hidden` empty `mb-1.5` div when nobody is online, so the width jumps when peers join and leave. It also has a stray `mb-1.5` against a centred header row.
- **Header** is fixed `h-14`; right cluster shows `displayName (username)` with `truncate` plus Sign out; WrapUpInbox, GM toggle and name can crowd at narrow widths. Search dropdown is `w-[380px]` / `w-[300px]` absolutely centred (`WorldSearchBar:201,238`).
- **Fixed widths**: sidebar `WIDTH=260` (`CollapsibleSidebar:7`, inline style), right panel similar, rail `w-[56px]`, loading skeleton hard-codes `w-[260px]`. Duplicated numbers must be kept in sync by hand.
- **Peek-out tabs** `absolute right-0 top-[72px] ... translate-x-full` (`CollapsibleSidebar:63`, `CollapsibleRightPanel:58`): hard-coded 72px offset from the top, positioned outside their parent; clipped if a parent gains `overflow-hidden`.
- **Rail badges** in `WorldsSidebar` (`:539 -bottom-1 -right-1`, `:557 -right-2 -top-2`) sit outside the 40px tiles inside a column with `overflow-y-auto` (`:318`), which forces `overflow-x` to clip them.
- **Dialogs with no max-height or inner scroll** (panel can exceed the viewport): `NewWorldDialog` (`:75`), `ConfirmDialog` and `PromptDialog` (long `description`/`detail` has no scroll), `FolderDeleteDialog`, `CampaignDeleteDialog`, `FileTree:CampaignCreateDialog` (`:1852`), `ImportPdfButton:194` (preview), `PortraitPicker:108` has only an inner `max-h-[420px]` grid. `ImportJobPanel:362` uses `h-[90vh]` with no `max-h`; `ImportLauncher:263` `h-[90vh] max-h-[640px]`. Overlays are not portaled, so they inherit `overflow`/stacking from wherever the trigger sits (the hook comment says this explicitly).
- **`whitespace-nowrap`** only 3 uses (`ConnectClaude`, `PointerOverlay`, `GraphCanvas`) and the collaboration label in CSS; `truncate` 54 and `min-w-0` 53 for 160 files, so long names mostly rely on `truncate` where someone remembered it. `line-clamp` 0.
- **Wrapping lists**: `flex-wrap` 37 uses, e.g. tag rows, chips in `TagEditor` (each chip `max-w-[200px]` truncated), HP pills, `WrapUpDoneChips`. A wrapped chip row changes the sheet-header and sidebar height (no reserved height). `NoteTabs` scrolls horizontally (`overflow-x-auto`, tabs `max-w-[220px] shrink-0`) with no scroll affordance. Presence, party list (`ActivePartySection`, 1,118 lines) grow unbounded.
- **Tooltips/hover cards**: `PartyHoverCard` is `fixed z-[1000] w-72` with measured coordinates; no viewport-edge flipping seen beyond hand-written `dropUp` in two menus.
- **Viewport units**: `h-screen` x3, `min-h-screen` x2, `h-[90vh]` x2, `max-h-[60vh]` x3, `max-h-[70vh]`, `[85vh]`, `[92dvh]` (only the wrap-up dialog uses `dvh`).

## 5. Page / route map

Root: `app/layout.tsx` (fonts, theme, metadata). Shell for in-world pages: `(app)/layout.tsx` = `WorldSwitchProvider` + `WorldsSidebar` (56px rail) + `UpdateToast` + `WorldSwitchOverlay`; `(app)/loading.tsx`, `(app)/error.tsx`.

| Route | File | Main components |
|---|---|---|
| `/` | `page.tsx` | `AuthShell`, `LandingClient` (396 lines, collage, `<img>`), `ThemeToggle` |
| `/login`, `/login/forgot`, `/login/reset`, `/login/verify`, `/signup` | `login/*/page.tsx`, `signup/page.tsx` | `AuthShell` + `LoginForm`, `ForgotForm`, `ResetForm`, `VerifyView`, `SignupForm`, `AuthField`, `CheckEmailNotice` |
| `/oauth/authorize` | `oauth/authorize/page.tsx` | `AuthShell`, `ConsentForm` |
| `/join/[token]` | `join/[token]/page.tsx` | inline markup only (46 lines) |
| `/admin/login` | `admin/login/page.tsx` | inline markup |
| `/admin/users` | `admin/users/page.tsx` | local `UserTable`, `CreateUserForm`, `RoleSelect`, `RevokeButton`, `DeleteUserButton`, `DangerZone`; `admin/layout.tsx`, `AdminSignOut` |
| `/admin/server` | `admin/server/page.tsx` | `ServerSettingsForm` (881 lines, hex colours, 3 distinct button colours) |
| `/admin`, `/admin/templates`, `/admin/vault` | `page.tsx` x3 | 5 lines each (redirects) |
| `/home` | `(app)/(content)/home/page.tsx` (169) | inline markup, inline Fraunces |
| `/notes/[...path]` | `.../notes/[...path]/page.tsx` (361) | `NoteWorkspace`, `NoteSurface` (Tiptap), `NoteMenu`, `NoteSidebar`, `Outline`, `TagEditor`, `CollapsibleRightPanel`, `EndSessionButton`, sheet headers (`SheetHeader` -> `CharacterHeader`/`PersonHeader`/`CreatureHeader`/`ItemHeader`/`LocationHeader`), `CharacterSheet` (860), `ConnectionsPanel`, `MiniGraph`, `SlashMenu`, `AtMentionMenu`, `TableToolbar`, `DrawingOverlay`, `PointerOverlay`, `WrapUpDialog` |
| `/graph` (orrery), `/graph/classic`, `/graph-3d` | `(content)/graph*/page.tsx` | `OrreryCanvas`+`OrreryChrome`, `GraphCanvas` (2,023), `GraphCanvas3D` (2,219) |
| `/assets` | `assets/page.tsx` | `AssetsGallery` (390), `AssetTagEditor` |
| `/tags`, `/tags/[tag]` | `tags/*` | `TagsFilterBar`; `[tag]` is inline |
| `/me` | `(app)/me/page.tsx` | `MeDashboard`, `WorldChip`, `NewCharacterDialog`, `OpenSessionsStrip`, `SuggestionsPanel`, mobile drawer providers |
| `/me/characters/[id]` | `.../page.tsx` | `UserCharacterEditor` (707), `UserCharacterBody`, `ImportPdfButton` |
| `/settings` | `(app)/settings/page.tsx` | redirect (5 lines) |
| `/settings/profile` | | `ProfileForm`, `PasswordForm`, `ConnectClaude`, `ConnectedApps`, `McpUrl` |
| `/settings/members`, `/settings/users` | | local `MemberTable`, `MemberRoleSelect`; users is a 5-line redirect |
| `/settings/templates` | | `TemplatesEditor` (648, local `SectionCard`, `FieldRow`, `IconButton`) |
| `/settings/vault`, `/settings/import/[id]` | | `ImportLauncher` (468), `ImportJobPanel` (537) |
| `/settings/world` | | `ServerSettingsForm` |
| Content shell | `(app)/(content)/layout.tsx` (168) | `AppHeader`, `NoteTabBar`/`NoteTabs`, `CollapsibleSidebar` wrapping `SidebarHeader`, `NewSessionButton`, `ActivePartySection` (1,118), `FileTree` (1,930), `SidebarFooter`, `MobileNavDrawer`/`MobileNavInertBoundary` |
| Settings shell | `(app)/settings/layout.tsx` (100) | `AppHeader`, `SettingsHeading`, `SettingsTabs`, `FileTree`, `NoteTabBar` |

Size outliers (lines): GraphCanvas3D 2,219, GraphCanvas 2,023, FileTree 1,930, ActivePartySection 1,118, ServerSettingsForm 881, CharacterSheet 860, UserCharacterEditor 707, WorldsSidebar 665, TemplatesEditor 648.

## 6. Icons and imagery

- Library: `lucide-react ^1.8.0`, 56 files, about 47 distinct icons by static import grep (multi-line imports may add a few). Most used: `X` 20 files, `Loader2` 10, `Trash2` 6, `Plus` 6, `Sparkles` 5, `Check` 5. Sizes passed as numeric `size={...}` with 14 distinct values (above); no wrapper or default size.
- Inline `<svg>`: 13 in 10 files (`ThemeToggle` x2, `GraphCanvas` x2, `GraphCanvas3D` x2, `WrapUpTick`, `WrapUpDialog`, `PointerOverlay`, `DrawingOverlay`, `CheckEmailNotice`, `OrreryChrome`, `WorldsSidebar`). `FileTree` also maps folder paths to icons with hard-coded hex (`:157-169`).
- Imagery: 25 raw `<img>`, 0 `next/image`, no lint disable needed (the next lint plugin config is `recommended`, so warnings are not enforced). User avatar at `/api/users/:id/avatar?v=<avatarVersion>`; initials fallback on `p.color` background. Character/creature/person/item portraits in sheet headers use `object-contain` (item adds `p-2`); `ActivePartySection`, `UserCharacterEditor`, avatars use `object-cover`; picker is `PortraitPicker` (313 lines, upload + gallery tabs). Static assets in `server/public/`: `foot.png`, `landing.png`, `landing_01.png`, `og-image.png`, `landing/`; `app/icon.png`.

## 7. Tests and tooling for UI

- **No Storybook, no Playwright, no visual-regression, no component-test setup** (no `.storybook`, no `playwright.config`; no `@testing-library`/`jsdom`/`happy-dom`/`vitest` in either `package.json`). 
- Tests: Bun test (`bunfig.toml` ignores `.claude/**`). 87 test files repo-wide; 33 under `server/src/app/`, of which only logic modules touch UI: `world-chip.test.ts` (contrast 4.5:1 of chip pairs), `world-rail.test.ts`, `wrap-up-inbox.test.ts`, `note-tabs-storage.test.ts`, `notes/*.test.ts`, `sheet-header/util.test.ts`, `graph/orrery/*.test.ts`, `login/actions.test.ts`. 0 `.test.tsx`; no component renders are tested.
- Lint: root `eslint.config.mjs` = typescript-eslint + `@next/eslint-plugin-next` recommended. No stylelint, no Tailwind plugin, no rule enforcing the "no hex literals" or inline-style rules in `.claude/rules/frontend.md`. Prettier configured (`format` script); no Tailwind class sorting plugin.
- CI: `.github/workflows/pr.yml` (typecheck, lint, test); no UI checks.
- Dev server: `bun run dev` -> `scripts/gate.ts --pool dev --cost-mb 4500 --cwd server -- bun run server.ts` (gated, max 3, `PORT` 3100+slot). Production is Next + custom server (`server/server.ts`). Mockups live in `docs/design/mockups/` (BRIEF*.md, FEATURES.md, `a-illuminated-ledger.html`, proto-final/orrery), not wired to code.
- Rules doc says: all palette colours `var(--*)`, `Fraunces` for titles, display and edit states share font, tokens documented in a `DESIGN.md` that is missing.

## Biggest problems

1. No primitive layer: 237 raw buttons (137 distinct literal class strings), 87 inputs, 14 selects, 5 tablists, 6 tag chips, all hand-written; only the two confirm/prompt dialogs and `AuthField` are reusable.
2. Zero design tokens beyond colour: 14 radii, 17 shadow strings, about 20 font sizes (137 uses under 12px), z-index 0..9999 with no scale, and no Tailwind `@theme` so none of it is nameable.
3. `font-serif` (71 uses) resolves to Georgia/ui-serif, not Fraunces; Fraunces is applied by 19 inline styles and 1 CSS rule, so heading typography depends on who remembered which spelling.
4. About 24 arbitrary-value classes with spaces around `/` (14 files) likely emit no CSS, so those shadows silently vanish (dialogs, menus, graph chrome). Needs a browser check, then a lint.
5. Hex colours that do not flip with theme: tag chip text `#5E3A3F` (6 files), 11 folder-icon hex in `FileTree`, HP tone hexes, `PortraitPicker` error box, four different "dark wine" hover hexes; breaks the stated night-mode rule.
6. 12 hand-rolled dialogs, 5 of which skip `useModalA11y`, most with no Escape handler found and no max-height; none portaled; scrims at 6 different colours/opacities; `window.confirm`/`prompt` still used in places.
7. Menus and popovers: 8 hand-rolled implementations with 4 positioning strategies, 2 copied `MenuItem`s, z-index 20/30/50/1000/9999 with no ordering.
8. Presence avatars (`PresencePanel`) are uncapped and `shrink-0` in a fixed 56px header; they overflow into the centred search bar. `PeerStack` has the cap; `initials()` is copied 3x with different behaviour.
9. Giant client files mix primitives with feature logic (`FileTree` 1,930 incl. a create dialog, `ActivePartySection` 1,118 incl. hover cards and pills), so extraction needs splitting first; 138 inline `style` and 25 raw `<img>`.
10. No UI test or visual tooling: no Storybook/Playwright/component tests and no lint for hex, inline style or class-validity, so any cleanup has no regression net beyond manual browsing.
