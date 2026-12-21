# Newa Heritage of Lalitpur: museum kiosk

An offline, touch-first museum kiosk about Newa civilization, Jyapu heritage, Lalitpur (Patan / Yala) and Jyapu Samaj. All of the app's content is generated from a structured, source-cited cultural knowledge repository. No cultural topic is hardcoded in the UI.

> **Documentation:** start with [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md) for what is finished and what is not, [docs/KIOSK_SETUP_GUIDE.md](docs/KIOSK_SETUP_GUIDE.md) to install, [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) and [docs/SCREEN_INVENTORY.md](docs/SCREEN_INVENTORY.md) to change the app.
> **Checks:** `npm run production:verify`, `npm run qa:flows`, `npm run qa:screens`, `npm run qa:soak`.
> **Android kiosk app:** `android/` (native wrapper with setup wizard, PIN and administration).

## Quick start

```bash
npm install
npm run pipeline      # research ingest → knowledge graph → content → media → build → browser test → reports
npm run preview       # serve the built kiosk at http://localhost:4173
npm run admin         # development-only content administration console (http://127.0.0.1:5174)
```

`dist/` is the deployable kiosk: static files with relative paths. On the device it is served by the bundled zero-dependency local server (`npm run kiosk:serve`, 127.0.0.1 only, HTTP Range support), and the kiosk never needs the network. `npm run kiosk:package` builds the installable bundle. That bundle contains the app, the server, a systemd unit, a Chromium kiosk launcher and SHA-256 sums. See `production/KIOSK_DEPLOYMENT.md` (Rockchip, 1920×1080) for installation and the on-device acceptance test.

Languages: **Nepal Bhasa is the default**, then Nepali, then English. Where verified Nepal Bhasa text does not exist, the UI says so and falls back visibly; it never presents Nepali or a machine guess as Nepal Bhasa.

## Layout

| Path | What it is |
|---|---|
| `content/topics/<category>/<id>.json` | **Single source of truth.** One cultural entity per file, validated by `content/schema/entity.schema.json`. |
| `content/categories/` | Category metadata (labels and blurbs) |
| `content/stories/`, `timelines/`, `quizzes/`, `relationships/`, `translations/` | Generated derivatives, plus the UI string bundles |
| `research/` | Research protocol and orchestration guide; source, fact-check, variation, findings, exclusion and coverage registries; `CULTURAL_REVIEW.md` worklist |
| `research/staging/` | Raw output from the research agents, one set of files per domain |
| `manifests/` | Content, asset (SVG reconstructions), story, translation, knowledge-graph and publication manifests; `MEDIA_PROVENANCE.json` (every photograph), `NARRATION_MANIFEST.json` (every voice clip and its measured loudness), `SUBTITLE_MANIFEST.json` (forced-alignment quality), `AUDIO_LICENSING.json` (every non-speech sound) |
| `production/` | Cinematic-production records: `PROGRESS.md`, voice evaluation, photo curation protocol and review queue, kiosk deployment guide |
| `content/translations/{ne,new}/` | Nepali drafts (all marked for native review) and sourced Nepal Bhasa (exact/alias matches only) |
| `content/characters/` | Original narrator characters and their per-language voice profiles |
| `tools/` | Python media tools (run in `tools/.venv`): `narrate.py`, `align.py`, `depth.py`, `ambient.py`, `film.py`, `voice_eval.py` |
| `reports/` | Research completeness, integration, multimedia, localisation and production-readiness reports |
| `scripts/` | Pipeline (`scripts/run.mjs <stage>`), illustration engine and validators |
| `src/` | Kiosk app (React + Vite), driven entirely by `public/data/knowledge.json` |
| `admin/` | Read-only maintainer console; kept out of the kiosk build |
| `public/media/` | `photos/` (licensed Wikimedia Commons photographs + depth maps), `narration/<lang>/` (AAC + WebVTT + word/viseme timing), `beds/` (original ambient loops), `films/<lang>/` (1080p story films), `illustrations/` (labelled SVG reconstructions, used only where no authentic photo exists) |

## Pipeline commands

The stages run in this order. `npm run pipeline` runs all of them.

- **Research:** `research:discover`, `research:ingest`, `research:validate`
- **Knowledge graph:** `knowledge:build`, `knowledge:relationships`
- **Derived content:** `content:generate`, `stories:generate`, `quizzes:generate`, `content:localize`
- **Media:** `assets:generate` (SVG reconstructions), `voice:jobs` (narration job lists per language), `photos:register` (curated photographs → provenance registry), `audio:master` (EBU R128 mastering; loudness measured on the delivered file), `subtitles:align` (forced-alignment subtitles + visemes), `audio:beds`
- **Python media tools** (not part of `pipeline`; slow, GPU): `npm run narrate:en|ne|new`, `npm run align`, `npm run depth`, `npm run beds:generate`, `npm run films:en|ne`. All are resumable and hash-keyed
- **Publication:** `content:integrate`, `content:index`
- **Checks and reports:** `content:audit`, `production:verify`, `coverage:report`

Every stage is idempotent and resumable. Narration, alignment, depth maps and films are keyed by content hashes, so unchanged items are skipped. `npm run pipeline:content` skips the browser test for fast content iteration. Photographs are curated with `npm run media:commons` (see `production/PHOTO_CURATION_PROTOCOL.md`); review corrections go in `research/staging/photo-review.json`.

The web research itself is not a script. It is done by Claude research agents following `research/RESEARCH_PROTOCOL.md`; see `research/ORCHESTRATION.md`.

## Adding or correcting content

1. Edit or add `content/topics/<category>/<id>.json` and run `npm run validate:entity -- <file>`.
2. Add any new sources to a `research/staging/sources-<domain>.json` file.
3. Bump `version` and run `npm run pipeline`.

The topic then appears in its category, search, the connections graph, the timeline (if it has dated events), the quiz (if it has questions), the stories (if it has a `story`) and the Nepal Bhasa word cards (if it has terms).

## Requirements for the media stages

- **Python environment:** `tools/.venv` (Python 3.12; torch/torchaudio 2.8, transformers 4.57, kokoro, opencv, pillow, librosa, uroman). Run tools that read downloaded files with `python -I`.
- **Voices:** Kokoro-82M (Apache-2.0) for English; `nepalgetonline/ngo-nepali-tts-v1` (Apache-2.0) for Nepali; `facebook/mms-tts-new` for Nepal Bhasa (**CC-BY-NC-4.0, non-commercial**). See `production/VOICE_EVALUATION_REPORT.md`. No voice is cloned from a real person.
- **Alignment:** torchaudio MMS_FA forced alignment. **Depth:** Depth-Anything-V2-Small (Apache-2.0).
- `ffmpeg`/`ffprobe`, ImageMagick (`magick`) and Google Chrome (`puppeteer-core`, for the browser test and QA screenshots).

## Honesty and cultural care

- Every published topic cites public sources and shows its confidence and verification level.
- Nothing has yet been reviewed by Newa or Jyapu community experts. Every topic says so, and `research/CULTURAL_REVIEW.md` is the reviewer worklist.
- Secret or initiation-only material is marked `restricted` and is never published.
- Photographs are licensed Wikimedia Commons images (CC0/PD/CC BY/CC BY-SA only), credited on screen, with full provenance in `manifests/MEDIA_PROVENANCE.json`. Photos from outside Patan say where they were taken. Depth-animated photos are labelled "animated photograph". Paintings and manuscripts are labelled as reproductions of artworks and are never animated.
- Where no truthful photograph exists, a generated reconstruction is shown and labelled as one.
- All narration is synthetic and labelled. The ambient beds are original synthetic compositions, labelled as such; no ceremonial or sacred music is used out of context.
- Subtitles come from forced alignment of the actual audio, never from estimated timings.
- Nepali texts are draft translations awaiting native review. Nepal Bhasa appears only where it was found in sources (Nepal Bhasa Wikipedia, MediaWiki localisation), and the Nepal Bhasa voice still needs native verification. **The kiosk is not cleared for public release** until the human checks listed in `reports/PRODUCTION_READINESS.md` are done.
