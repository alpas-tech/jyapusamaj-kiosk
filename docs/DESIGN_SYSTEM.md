# Design system (v2, branch `redesignv2`)

`src/design/tokens.css` is the only place where colour, type, space, touch size, shape, motion and layers are defined. Components are in `src/ui/`, screens in `src/screens/`, styles in `src/styles/<area>.css` (one file per area, imported in order by `src/styles.css`).

## Principles
1. **One thing at a time.** Each screen has one clear subject and at most two actions. Secondary information sits behind one button, not in badges everywhere.
2. **Photographs lead, surfaces are quiet.** Photographs sit in rounded cards with a soft scrim where text sits. Panels and lists are plain surfaces (`--surface`), never cream paper on top of a photograph.
3. **Everything within reach.** Navigation lives in the floating dock at the bottom; rooms of the current section in a slim tab row above it. Nothing important at the top edge.
4. **Calm motion with a purpose.** Screens fade and rise in (`screen-in`), lists stagger (`data-stagger`), pressed things shrink slightly. All of it stops with *Less movement*.

## Navigation
| Section | Rooms (tab row) |
|---|---|
| Home | — |
| Themes (`explore`) | Themes, Architecture, Music, Food, Dress, Companions; plus category, topic, connections, characters |
| Stories | Story films, Cinema, Listening room, Photographs; plus the story player (full screen, no dock) |
| Time & Place | Timeline, Festival year, Heritage map |
| Play | Games, Quiz, Nepal Bhasa, Nepal Lipi |
| Search | — |

## Colour
Two themes. **Day is the default.** Visitors switch with the sun/moon button in the dock (one tap, Day ↔ Dusk) or in Accessibility → Appearance (Day, Dusk, Auto). Auto follows the kiosk's own clock: Day from 06:00 to 18:00, Dusk otherwise; nothing is fetched. Staff set the starting look in the Android admin (Screen and sound → Starting look); every new visitor starts with it. The theme on screen is `html[data-theme]`; the chosen mode is `html[data-theme-mode]`. The `--ok` and `--bad` colours are darker in Day so they stay readable on white.
| Token | Dusk | Day (default) |
|---|---|---|
| `--bg` / `--surface` / `--surface-2` / `--surface-3` | #0E0C0B / #1C1815 / #26211C / #312A24 | #F3EDE4 / #FFFDF9 / #F4EEE5 / #E9E0D3 |
| `--ink` / `--ink-2` / `--ink-3` | #F5EFE6 / #C9BEB1 / #978B7E | #1E1813 / #5A4E44 / #7A6E63 |
| `--accent` (sindoor) | #D9573B | #B23A24 |
| `--gold` (highlights, eyebrows) | #E0B872 | #9A6B1F |
Text on a photograph always uses `--on-photo` over `rgb(var(--scrim) / …)`, in both themes. High contrast overrides everything with black, white and pale gold.

## Shape, depth, type
- Radii: `--r-sm` .6rem (small), `--r` 1.1rem (list items), `--r-lg` 1.8rem (cards, sheets, dock); controls are pills (`--pill`). No notched corners.
- Depth: `--e1` resting cards, `--e2` sheets and pop-ups. Glass (`--glass` + blur) only for the dock, room tabs and buttons over photographs; off when `data-quality=low`.
- Type: Eczar for headlines (`--t-hero` 5.4rem, `--t-1` 3.5rem, `--t-2` 2.4rem), Noto Sans for text (1.3rem). Scripts adjust sizes in `tokens.css`.

## Building blocks
`.btn` (+ `primary`, `glass`, `quiet`, `big`), `.seg`, `.chips`, `.pager`, `.rail`, `.paged`, `.card`, `.tile`, `.sheet`, `ScreenHead`. A list item is a `--surface` card with `--r`; a picture card is a `.tile`.

## Rules for new work
Use tokens, not literal colours. Logical properties only (`inset-inline-*`, `margin-inline-*`). Every visible string through `t()`, `useText()` or `<Tx>`. Every photograph shows its credit. Touch targets at least 48 px (68 px for primary). Check with `node scripts/qa/screens.mjs`, `npm run qa:flows` and `node scripts/qa/chooser.mjs`.

## Larger text (115 % and 130 %)
Type never shrinks below its setting. Instead, each screen gives way in this order: spacing, then secondary lines (alternate titles, counts, eyebrows), then extra lines of clamped text. The dock always stays on one row inside 1920 px (`[data-scale]` rules in `shell.css`). Language and review notes are never hidden.

## Language notes
Any text that is not reviewed text in the visitor's chosen language carries a `LangNote` naming the language actually shown and its status. On a topic page, the header summary and the reading card each carry their own note, because they can be in different languages (for example, a sourced Nepal Bhasa lead above a Nepali draft).

## While developing
`node scripts/qa/devshots.mjs <tag> <route>[@en|@ne|@day|@hc] …` takes screenshots from the dev server (port 5182) into `reports/screens-dev/`, without a full build.

---

# Earlier design system (v1, branch `redesign`)

`src/design/tokens.css` is the only place where colour, type, space, touch size, shape, motion and layers are defined. Components are in `src/ui/`, screens in `src/screens/`, all styles in `src/styles.css`.

## Unit
`1rem = 20 px` at 1920×1080 and scales with the screen, so 4K and 1280×720 panels show the same layout. `--touch` is 3.4 rem: 68 px, about 25 mm on a 32-inch 1080p panel. Nothing tappable is smaller than 48 px.

## Surfaces
- **Photograph**: the visitor stands in the place. Dark scrims only where text sits.
- **Paper** (`--paper`): long reading, lists, credits.
- **Material**: wood, brick or table, where the subject calls for it (food, architecture).

Corners are cut (`--notch`), as in carved timber, not rounded.

## Components
| Component | File | Notes |
|---|---|---|
| `Btn`, `Chips`, `Rail`, `Paged`, `usePages`, `Sheet`, `ScreenHead` | `ui/kit.tsx` | Horizontal rails and pages; no long scrolling, no hamburger menu |
| `Listen` | `ui/kit.tsx` | Companion portrait, play, subtitles, language and "synthetic voice" label |
| `Backdrop`, `Cover`, `TopicTile` | `ui/kit.tsx` | Photograph with credit; a drawing is always labelled as a drawing |
| `PhotoViewer`, `VideoStage`, `Seek`, `RecordingCard` | `ui/Viewer.tsx` | Pinch, drag, captions, speed, automatic return |
| `Anatomy`, `Steps` | `ui/Anatomy.tsx` | Numbered parts appear on a drawing only when their position is known |
| `Sill` | `App.tsx` | Home, back, search, language, volume, accessibility, finish: same place on every screen |

## Languages
- `LanguageSheet` (`ui/Languages.tsx`): native names in their own script, grouped by region, 8 large cards a page, search with the on-screen `Keyboard` (`ui/Keyboard.tsx`, layouts per script including kana and Hangul composition). Never a row of small flag buttons.
- Right-to-left (Arabic): use logical properties only (`inset-inline-*`, `margin-inline-*`, `padding-inline-*`). Direction icons carry `icon-dir` and flip; maps, seek bars, the wheel and pagers stay left-to-right.
- Text in pictures: none. Graphics take their words from the language pack.

## States
- **Large text** (115 %, 130 %): fewer items per page, never smaller type.
- **High contrast**: black, white and pale gold; photographs behind text are darkened.
- **Reduced motion**: no camera moves, no cross-fades, stills instead of loops.
- **Low quality** (`?quality=low` or native setting): no depth effect or background video.
- **Portrait** screens stack the same parts. On phones (web preview only) dense screens scroll.

## Rules for new work
Use tokens, not literal colours. Every visible string goes through `t()` or `Tx`. Every photograph shows its credit. Run `npm run qa:screens` and `npm run qa:flows`.
