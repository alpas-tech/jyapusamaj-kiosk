# Localization

Languages: Nepal Bhasa (`new`, default), Nepali (`ne`), English (`en`).

## Where text lives
| Text | Files | State |
|---|---|---|
| Interface | `content/translations/ui.en.json`, `ui.ne.json`, `new/ui.json` | English and Nepali complete. Nepal Bhasa only where a source gave the word |
| Topic titles and summaries | `content/topics/`, `ne/entities.json`, `new/entities.json` | Nepali draft complete. Nepal Bhasa from matching Nepal Bhasa Wikipedia articles only |
| Descriptions, history, significance, symbolism, practices, regional and visitor notes, facts, steps, parts, timeline, captions | `ne/long.json` | Nepali draft complete |
| Source titles, photo credits, web addresses | — | Left in the original language on purpose |
| Stories, quizzes | `ne/stories.json`, `ne/quizzes.json` | Nepali draft complete |
| Android setup and administration | `android/app/src/main/res/` | See [KIOSK_SETUP_GUIDE.md](KIOSK_SETUP_GUIDE.md) |

## Fallback
Nepal Bhasa → Nepali → English, for each text separately. The screen names the language actually shown and its review state. Nepali is never presented as Nepal Bhasa.

## Review states
`source` (written in English from cited sources), `draft` (AI translation, not reviewed), `sourced-unverified` (copied from a Nepal Bhasa source, not checked by a speaker), `verified` (a named reviewer has approved it). **Nothing is `verified` yet.**

## Nepal Bhasa is not finished
There is no dependable automatic translation into Nepal Bhasa, so the project does not invent it. Completing the default language needs a translator. Order of work: about 198 interface strings, the 140 topics without a Nepal Bhasa title, then stories. Paste approved text into the `new/` files with `status: "verified"` and the reviewer's name, and run `npm run content:integrate`.

## Rules in code
- `t(key)` for interface, `tx.*` and `<Tx>` for content; both set `lang` on the element.
- No text inside images. Numbers on drawings are placed by the app.
- Changing language keeps the page, the chapter and, in a story, the scene and position within it.
