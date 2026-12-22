# Design system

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
