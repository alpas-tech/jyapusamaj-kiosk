# Cinematic production: progress log

This file persists across sessions. Update it as each workstream changes state.
Directive: the "Authenticity-first cinematic production" directive (2026-12-20), which supersedes the SVG-and-macOS-say approach.

## Decisions (with evidence)

| Area | Decision | Evidence / reason |
|---|---|---|
| Machine | Apple M1 Max, 32 GB, MPS GPU, ~31 GB free disk | `uname`, `system_profiler` |
| ML env | `tools/.venv` (uv, Python 3.12, torch 2.8.0 / torchaudio 2.8.0, transformers 4.57.3) | torch 2.16 broke transformers/VITS imports; Whisper on MPS produces garbage, so ASR runs on CPU |
| English voice | **Kokoro-82M** (Apache-2.0), British voices | Round-trip CER 1.8% (Whisper large-v3-turbo) vs 3.5% for macOS `say`; ~0.15× real time |
| Nepali voice | **nepalgetonline/ngo-nepali-tts-v1** (Apache-2.0; trained on CC-BY/CC0 data; cloning disabled) | CER 13% female / 18% male by Whisper, which itself makes Nepali spelling and spacing errors; ~5× real time on MPS fp32. fp16 and batching on MPS give NaN; CPU is 20× real time |
| Nepal Bhasa voice | **facebook/mms-tts-new** (CC-BY-NC-4.0, non-commercial) is the only existing model | No Nepal Bhasa ASR exists, so it cannot be scored automatically. Samples in production/voice-eval/ need native listening. Not public-release ready |
| Naturalness scoring | Not automated | A UTMOS predictor would execute remote GitHub code; that was refused. Human listening required |
| Nepal Bhasa text | Sourced only: Nepal Bhasa Wikipedia (CC BY-SA), translatewiki.net / MediaWiki i18n (UI terms), sourced terminology | The directive forbids unverified translation |
| Nepali text | Draft translations of the researched English scripts, labelled `draft-needs-review` | Keeps facts traceable to the same sources |
| Photos | Wikimedia Commons, licence-filtered (CC0 / PD / CC BY / CC BY-SA), curated per topic, provenance registry | — |
| Living photos | Whole-picture pan and zoom only (≤ 7 % zoom, ≤ 1 % drift); nothing inside the photo moves | The depth parallax (Depth-Anything-V2) warped faces into doubled, stretched shapes (visitor screenshot, 2026-12-22); removed from the app and from `tools/film.py` (render version 6) |
| Characters | Original rigged 2.5D vector character family, dressed per researched clothing entities; viseme lip-sync from forced alignment | Realistic 3D character rendering with lip-sync is not achievable at quality locally; documented |
| Alignment | torchaudio MMS_FA forced alignment (language-agnostic via uroman) for word timings | Replaces estimated cue timing |

## Workstreams (state as of 2026-12-23)

- [x] **W0** Voice evaluation → `production/VOICE_EVALUATION_REPORT.md`, `production/voice-eval/`
- [x] **W1** Commons photo curation, **complete**: 402 photos for 155 entities (12 artwork reproductions), 390 depth maps, 70 documented gaps, 0 provenance problems. Groups A–D plus C2, which finished group C after an interruption. Originally 4 agents (groups A–D in `build/photo-group-*.txt`); protocol `production/PHOTO_CURATION_PROTOCOL.md`; tool `scripts/media/commons.mjs`; output `research/staging/photos-grp*.json` + `photo-gaps-grp*.json`. Commons downloads use the standard-size thumbnails from imageinfo (`iiurlwidth`) behind a cross-process lock with pacing, because upload.wikimedia.org answers original-file requests with 429 / retry-after 600. Commons audio survey (`scripts/media/commons-audio.mjs`) still to do once the agents finish (the API returns 429 under load). The first category pass found only non-Newar recordings (Gandharva sarangi, Bhaktapur snake charmers), which are not used outside their context.
  - Hand-back review (main agent; **not** a human review) is recorded in `research/staging/photo-review.json` and applied by `photos:register`. Its overrides can set `kind: artwork` (paintings, paubhas, manuscripts: credited as "Reproduction of an artwork", never depth-animated, shown with a frame icon), correct a caption, or set `withdraw`. Group D's kayta-puja candidate was withdrawn as probably Bare chuyegu and is recorded as a gap. The Patan Kumari's personal name was removed from the displayed caption. `commons.mjs select --kind artwork` sets the kind at selection time. All groups are done; open doubts are in `production/PHOTO_REVIEW_QUEUE.md`. Protocol rule 4 now covers children (no identifiable child in a private rite, no minor's name in a caption). Low-resolution exceptions (kumha-pyakhan, chatamari, tayo) are recorded in each record's `curationNote`.
- [x] **W2** Nepal Bhasa sourcing → `content/translations/new/` (50 exact/alias titles, 42 voiceable leads, 5 UI strings, 114 pronunciation terms; `SOURCING_REPORT.md`). Only `match: exact|alias` items are used.
- [x] **W3** Nepali drafts → `content/translations/ne/{stories,entities,quizzes,categories}.json`, ui.ne.json reviewed. All `draft-machine-translation-needs-native-review`.
- [x] **W4** Narration: `tools/narrate.py <lang>` (resumable, hash-keyed) from `build/narration-jobs-<lang>.json` (`npm run`: `node scripts/run.mjs voice:jobs`). en 563/563 (Kokoro); new 156/156 (MMS, synthetic, unverified); ne 563/563 (finished 2026-12-22; synthetic Nepali, not Nepal Bhasa); the eight pack languages 563/563 each. Mastering: `audio:master`. −16 LUFS integrated with a look-ahead limiter when the crest factor exceeds headroom; static gain for clips < 3 s (loudnorm forces dynamic mode there); the **delivered AAC file is re-measured**, and the ceiling is lowered until it is ≤ −1.0 dBTP (target −1.5) → `manifests/NARRATION_MANIFEST.json`. The previous manifest recorded loudnorm's prediction, which hid AAC overshoot up to +1.5 dBTP; fixed.
- [!] **W4 finding** The Nepali TTS dropped words on long texts (alignment scores exposed it). Fixed by sentence-chunked synthesis with per-chunk rate checks; 48 clips are regenerating with the remaining narration. See VOICE_EVALUATION_REPORT.md, "Production finding".
- [~] **W5** Alignment: `tools/align.py <lang>` → `*.align.json`; `subtitles:align` → VTT + `*.timing.json` (words + visemes) + `manifests/SUBTITLE_MANIFEST.json` (low-confidence list). Re-run for ne as clips land.
- [x] **W6** Depth parallax **retired** (it distorted faces). `LivingPhoto` is a CSS pan-and-zoom of the whole picture; none under reduced motion or `quality=low`. `tools/depth.py` and the depth maps are no longer used.
- [x] **W7** Characters: `content/characters/characters.json` (spec + dress sources), `voice-profiles.json`, rig `src/components/Narrator.tsx` (breath, blink, gaze, nod, 8-viseme lip sync); QA gallery `#/characters`.
- [~] **W8** Commons audio survey: no licensed Newar music or Patan ambience recordings were found (searches: Newar music, dhime/dhimay, bhajan, Gai/Indra Jatra, temple bells, Kathmandu ambience). The only hits were non-Newar (Gandharva sarangi, snake charmers) or spoken name pronunciations, none usable in context. Lingua Libre has Nepali (`nep`) recordings but no Nepal Bhasa ones. A final retry of 4 rate-limited searches is pending.
   Original beds `tools/ambient.py` → `audio:beds` (Opus, −26 LUFS, fixed gain, loop-safe), Web Audio engine with ducking `src/components/bed.ts`; registry `manifests/AUDIO_LICENSING.json`. Licensed recordings pending the Commons survey.
- [~] **W9** UI redesign done (dark museum, photo-first, Nepal Bhasa default, honest `LangNote` fallbacks, SVG icons). Remaining: About page with photo credits and language explanation; Timeline/Language/Connections/Search photo polish.
- [x] **Cleanup** Retired the `say` audio, estimated-cue subtitle and slideshow video stages (`media.mjs` now only generates labelled SVG reconstructions); deleted `public/media/{audio,video,subtitles}` and `AUDIO_MANIFEST`/`VIDEO_MANIFEST`; admin console reads the new manifests. Term audio IDs are `term-` + sha1(term)[0:12] (the earlier hex-prefix IDs collided).
- [~] **W10** 1080p films: `tools/film.py` (H.264 High@4.1, CRF 23 capped at 4.5 Mb/s, about 33 MB/min). Reconstructions are rasterised with Chrome (`scripts/media/rasterize.mjs`); on-screen labels come from the UI bundles; writes are atomic (`.part` then rename). Render version 7 (2026-12-24): upright pictures shown whole over a blurred fill, no photo reused in consecutive shots; en 86/86 and ne 86/86 re-rendered, `media-validate.mjs --frames` 0 problems, contact sheets in `reports/screens/films/`. **Not committed**: committing adds about 3.4 GB to git history; waiting for the storage decision (`docs/MEDIA_DISTRIBUTION.md`).
- [x] **Media round 3** (2026-12-22, brief `research/MEDIA_ROUND3.md`): 124 more licence-checked photos (agents r3a 61, r3b 57, r3c2 6; staging `photos-r3*.json`, gaps `photo-gaps-r3*.json` and `media-gaps-r3c.json`); `museum.mjs` gained The Met Open Access (v1.1 search). One Kartik Naach video (CC BY 2.0) and one public-domain Boudha metal-workers recording (repoussé topic only). No licensed recording of a Patan festival was found, so story beds stay synthetic and labelled. Coverage: a real cover photo on 165/190 topics and 165/373 story scenes. Doubts in `production/PHOTO_REVIEW_QUEUE.md`. Scannable codes (`media:qr`) for every cited source and media page.
- [~] **W11** QA tool `scripts/qa/screens.mjs` (1920×1080, `--cpu N` throttle, fps + console errors → `reports/screens/`). Full QA + readiness pending.

## Resume checklist (new session)
1. `npm run pipeline` runs every stage; or one at a time:
2. `node scripts/run.mjs photos:register && node scripts/run.mjs audio:master && tools/.venv/bin/python -I tools/align.py ne && node scripts/run.mjs subtitles:align && node scripts/run.mjs content:integrate && npm run build:test` (`npm run build` only for a release: it copies 3.5 GB)
3. `node scripts/qa/screens.mjs` for visual QA.

## Languages (directive 5, 2026-12-21)
Measured figures: `production/LANGUAGE_COVERAGE.md`. Work files `build/i18n/<lang>/` (not in git; merge with `tools/i18n.py merge <lang>` to keep them).
Per language: batches 01-04 → 05-17 → merge → `voice:jobs` → `tools/narrate.py <lang>` → `tools/align.py <lang>` → `audio:master` → `subtitles:align` → `content:integrate` → `i18n:packs` → `i18n:report` → build → `screens.mjs --lang <lang>`.
Order: es, hi, fr, ja, it, pt, zh-Hans (zh-Hant with OpenCC), then de, ko, ru, ar, nl, id, vi, th, bn.
State 2026-12-24: text complete in all 20 languages (9,679 strings; AI drafts); screen QA done in all 17 packs. VoxCPM2 passed the read-back trial for de, nl, ru, id, vi, ko, ar, th; Bengali held back (`VOICE_EVALUATION_REPORT.md`). The full narration (`tools/narrate-langs.sh de ko ru nl ar th vi id`, resumable, disk watchdog) needs about 14 GB of free memory: with the VM and the Android emulator open it thrashed and swap filled the disk, so it was stopped after 1 of 563 German clips.
Nepali narration is done; films re-render without depth (version 6), which also replaces the old burned-in credit in `story-rice-cultivation`.

## Museum collection (2026-12-25)

The project owner asked for the Jyapu Samaj Museum's online catalogue (https://museum.jyapusamaj.org.np/) to be the kiosk's main feature.
- Import: `node scripts/media/jyapu-museum.mjs` (polite, resumable; originals in `production/collection-src/`, gitignored) → `content/collection/objects.json`: 489 objects, 1,046 photographs, 44 objects without one.
- The catalogue's text is **Nepali with an English gloss**, not Nepal Bhasa; object names mix Nepal Bhasa and Nepali and are not tagged as either. Shown as written; fallbacks labelled.
- `node scripts/run.mjs collection:build` (after `content:integrate`) → `public/data/collection.json`, WebP photos in `public/media/collection/` (28 MB), readings in `public/media/collection/audio/`, `production/COLLECTION_TOPIC_LINKS.md`.
- Screens: `#/collection`, `#/collection/<catalogue id>`; first in the dock after Home; the home hero opens on an object; search includes objects; Credits name the catalogue.
- Readings (synthetic, labelled): English 279/279 done. Nepali 476/476 done (finished 2026-12-28, 0 rate-check failures; read-back CER 0.14–0.51 on samples, errors mostly in Nepal Bhasa object names, native listening pending). Runner: `tools/narrate-collection.sh <lang>…` (restarts every 25 clips, stops below 4 GB free disk); then `collection:build`. Git automatic maintenance is turned off for this repository (`gc.auto 0`, `maintenance.auto false`): its repack of the media history filled the disk and left multi-GB temporary packs.
- Open: written permission from Jyapu Samaj (dependency 20), link review, AI drafts of the English glosses for the packs.

## Real media first (2026-12-28)
- Kiosk config `media: { ambience, characters }`, both **off by default** (web `src/core/store.ts`, Android `KioskConfig` + staff-area toggles in 19 admin languages). Off: generated ambience is silent (real field recordings still play), narrator figures are replaced by a plain symbol, and the Companions cards show a real photograph from the companion's walk.
- Recording intake `recordings:intake` (`scripts/pipeline/recordings.mjs`): a consented human take replaces its synthetic clip, the synthetic one kept aside in `synthetic/` and restored if consent is withdrawn or the script changes. Labels `recorded-voice` + speaker credit through audio:master, publish, registry and collection; the app shows "Recorded voice" (new UI key in all packs). `narrate.py` never overwrites a human take. Tested end to end with a stand-in take and reverted byte-identical; the test caught collection audio being re-encoded by file date, now by content hash.
- Recording kit `recordings:kit` → `production/recording-kit/`: scripts-new.csv 156, scripts-ne.csv 1039 (476 objects), scripts-en.csv 842 (279 objects), README, consent form draft, FIELD_SOUND.md, MUSEUM_SHOOT.md. Original takes are gitignored (`production/recordings-src/`, private Drive backup).
- Not done: no real recordings exist yet; films still carry the synthetic narration until re-rendered after recordings arrive.

## Release 1.0.0 (2026-12-28)
- Release signing key created (`android/keys/newa-release.jks`, PKCS12, RSA 4096, CN=NEWA Living Heritage Kiosk; passwords in gitignored `android/keystore.properties`). Owner must keep two offline backups with the content-signing key.
- `./gradlew testDebugUnitTest lintDebug assembleRelease`: tests pass, lint 10 warnings and no errors; APK 63 MB, signature verified with apksigner (cert SHA-256 9b837b18…b67da), not debuggable, no films or narration inside.
- Delivery folder `build/release/newa-kiosk-1.0.0/` (APK, sha256, INSTALL.txt) next to `build/content-package/newa-content-2026.12.28.2.zip`. Not yet installed on the real kiosk.
