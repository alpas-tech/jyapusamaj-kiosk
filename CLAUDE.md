# NEWA — The Living Heritage

Offline museum kiosk for Jyapu Samaj, Lalitpur (32" Android touchscreen, 1920×1080). React 18 + TypeScript + Vite, a content pipeline in `scripts/` and `tools/`, and an Android wrapper in `android/`.

## Rules that must not be broken
- **Branches:** `main` keeps the previous design. The redesign, Android and multilingual work go on `redesign`. Never push them to `main` unless asked.
- **Nepal Bhasa is the default language and is not Nepali.** Never write Nepal Bhasa ourselves: only sourced text. Every fallback names the language really shown.
- **No invention:** content comes from cited sources. No made-up scores, reviews, word timings or completion figures. AI translations are drafts until a named person has reviewed them.
- **Media:** only files with a verified licence, credited in the app. Synthetic voices, drawings and ambience are labelled. No voice cloning of real people.
- **Kiosk security lives in Android only.** The web page must never contain a PIN, an admin screen or a way to unlock.
- **Nothing online at run time.** No remote embeds, fonts or translation services.
- Never commit `android/keys/`, keystores, APKs or `local.properties`.

## Commands
| Task | Command |
|---|---|
| Whole content pipeline | `npm run pipeline` (one stage: `node scripts/run.mjs <stage>`) |
| Build | `npm run build` (release; copies 3+ GB of media) · tests on this machine: `npm run build:test` (links media) |
| Screens and layout | `node scripts/qa/screens.mjs [route …] --lang es` |
| Behaviour | `npm run qa:flows` · languages: `node scripts/qa/chooser.mjs` |
| Every route | `node scripts/run.mjs production:verify` |
| Hard-coded text | `PSEUDO=1 node scripts/run.mjs i18n:packs`, build, `screens.mjs --lang xx`; run `i18n:packs` again without `PSEUDO` afterwards |
| Language coverage | `node scripts/run.mjs i18n:report` → `production/LANGUAGE_COVERAGE.md` |
| Android | `cd android && ./gradlew testDebugUnitTest assembleDebug` |

## Languages
Read `docs/LOCALIZATION_ARCHITECTURE.md` first. Screens take text only through `useT()`, `useText()` and `<Tx>`. Use logical CSS (`inset-inline-start`, `margin-inline-*`), never left/right. A language is offered to visitors only when the coverage gate passes; do not bypass it.

## Machine limits
One heavy media job at a time (narration, films, depth). More fills the swap and the disk. All media tools can be stopped and resumed.

## Where things are
Status `production/PROGRESS.md`, `docs/PRODUCTION_READINESS.md` · design `docs/DESIGN_SYSTEM.md` · audio `docs/AUDIO_GUIDELINES.md` · kiosk `docs/KIOSK_SECURITY_ARCHITECTURE.md`, `docs/CONTENT_UPDATE_GUIDE.md` · open source questions `docs/SOURCE_QUESTIONS.md`
