# Localization

Two kinds of language:

- **Core**: Nepal Bhasa (`new`, default for every session), Nepali (`ne`), English (`en`, the source). They are part of the knowledge bundle.
- **Packs**: every other language in `content/i18n/languages.json`. A pack is loaded only when a visitor chooses it. Current figures: [LANGUAGE_COVERAGE.md](../production/LANGUAGE_COVERAGE.md).

## Language packs
| Part | Place |
|---|---|
| Registry: names, script, direction, keyboard, voice | `content/i18n/languages.json` |
| Terms that must be rendered the same way everywhere | `content/i18n/terminology.json`, per language `content/translations/packs/<lang>/terms.json` |
| Translations | `content/translations/packs/<lang>/strings.json` (id of the English sentence → text, with review state) |
| Voices and their licences | `content/i18n/voices.json`, respellings `content/i18n/pronunciation/` |
| Built pack | `public/data/packs/<lang>.json`, `index.json` (version, SHA-256, size, coverage), font `public/fonts/packs/` |

**Making a language**
1. `node scripts/run.mjs i18n:strings`, then `python3 tools/i18n.py batches <lang>`.
2. Translate the batches following `content/i18n/TRANSLATOR_GUIDE.md`; `python3 tools/i18n.py check <lang>`; `… merge <lang>`.
3. Voice: `tools/voice_samples.py <lang>` first, then `voice:jobs`, `tools/narrate.py`, `tools/align.py`, `audio:master`, `subtitles:align`.
4. `i18n:packs`, `i18n:report`, build, `scripts/qa/screens.mjs --lang <lang>`.

**The gate.** `i18n:packs` marks a pack `offered` only when 100 % of the strings are translated, every topic and story scene is narrated in that language, and every clip has measured subtitles. Other packs are built for testing and stay invisible. Testers open them with `?packs=all`, an address the kiosk application never uses.

**Ids and updates.** A translation belongs to the exact English sentence. When the English changes, the old translation is no longer used and the sentence counts as missing. Packs built for another content version still work; changed sentences fall back to English with a visible note.

**Installing.** Packs travel in the signed content package ([CONTENT_UPDATE_GUIDE.md](CONTENT_UPDATE_GUIDE.md)), which checks every file and can roll back. The kiosk settings offer the packs in the installed package as starting languages.

**Chinese.** Simplified and Traditional are two text packs that share one Mandarin narration.

**Scripts.** Each non-Latin pack carries a Noto font reduced to its own characters. Arabic mirrors the whole interface; maps, seek bars and page numbers stay left to right. Search has a keyboard per script, including Hangul composition and kana voicing.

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
