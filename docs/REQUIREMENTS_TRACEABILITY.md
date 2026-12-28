# Requirements traceability matrix

NEWA — The Living Heritage · branch `redesignv2` · audited 2026-12-23, updated 2026-12-25, against the six directives in `build/specs/directives.md`.

**How to read this.** Each row is one testable requirement, with duplicates across directives merged. **Status** was set by inspecting the repository: code, `public/data/knowledge.json`, manifests, media folders, Android sources and test outputs. A document's claim was never accepted on its own. Passing tests count as evidence only for behaviour, never for content.

| Code | Directive |
|---|---|
| D1 | Mandatory research-to-application integration |
| D2 | Authenticity-first cinematic production |
| D3 | Mandatory authentic multimedia acquisition and integration |
| D4 | Master kiosk experience, branding, UI/UX and localization |
| D5 | Global multilingual and authentic multimedia experience |
| D6 | Phase: complete authenticity, multimedia and global localization enhancement (current) |

Statuses:
- **Done**: concrete evidence in the repository.
- **Partial**: some evidence, with a gap.
- **Not started**: no evidence.
- **Blocked-human**: needs a named person (reviewer, translator, community).
- **Blocked-external**: needs hardware, credentials, rights or material that does not exist openly.

Measured baseline (2026-12-23):
- Content: 190 topics in 20 categories; 86 stories with 373 scenes (165 with a real photo); 538 licensed photos (165 topics have a hero photo).
- Authentic media: 3 authentic video clips; 2 field recordings; 4 synthetic story beds.
- Narration: 563 clips each in en, ne, hi, zh, ja, es, fr, it, pt; 156 in Nepal Bhasa.
- Films: en 86 and ne 86 (3.7 GB).
- Nepal Bhasa text: 22 of 235 UI strings; titles on 47–50 of 190 topics; 42 opening paragraphs; 0 story scripts.
- Offered packs: hi, zh-Hans, zh-Hant, ja, es, fr, it, pt.
- Held back (text complete, narration in progress): ko, de, ru, ar, th, bn, vi, nl, id (updated 2026-12-24).
- Tests: behaviour flows 22/22 (2026-12-23); Android unit tests 51/51 (2026-12-22).

## Summary by area

| Area | Done | Partial | Not started | Blocked-human | Blocked-external | Total |
|---|---|---|---|---|---|---|
| Content & research (CR) | 23 | 13 | 0 | 2 | 0 | 38 |
| Nepal Bhasa (NB) | 9 | 5 | 0 | 9 | 1 | 24 |
| Other languages (LG) | 16 | 4 | 1 | 3 | 0 | 24 |
| Narration & voice (NV) | 9 | 7 | 1 | 2 | 0 | 19 |
| Subtitles & alignment (ST) | 6 | 1 | 2 | 1 | 0 | 10 |
| Photographs (PH) | 10 | 10 | 3 | 1 | 0 | 24 |
| Video (VD) | 3 | 5 | 0 | 0 | 7 | 15 |
| Audio & ambience (AU) | 6 | 4 | 1 | 1 | 3 | 15 |
| Films & cinematic (FM) | 5 | 7 | 3 | 1 | 0 | 16 |
| Characters (CH) | 4 | 5 | 1 | 1 | 0 | 11 |
| Interface & design (UI) | 22 | 5 | 0 | 1 | 0 | 28 |
| Accessibility (AX) | 7 | 2 | 1 | 0 | 0 | 10 |
| Games & activities (GM) | 4 | 3 | 0 | 0 | 1 | 8 |
| Search (SR) | 5 | 0 | 0 | 0 | 0 | 5 |
| Kiosk & Android security (KS) | 23 | 0 | 0 | 2 | 2 | 27 |
| Content updates (CU) | 6 | 0 | 0 | 1 | 1 | 8 |
| Offline, deployment, storage (OD) | 10 | 6 | 0 | 0 | 1 | 17 |
| Quality assurance (QA) | 8 | 4 | 0 | 2 | 1 | 15 |
| Museum collection (MC) | 6 | 2 | 1 | 2 | 1 | 12 |
| Documentation & process (DOC) | 8 | 2 | 0 | 0 | 0 | 10 |
| **All** | **190** | **85** | **14** | **29** | **18** | **336** |

**Reading the totals.** Most "Done" rows are software and pipeline work. The rows that decide how the museum looks, sounds and reads to a visitor are mostly Partial or Blocked:
- Nepal Bhasa content.
- Real footage and sound.
- Variety in the films.
- Human review.
- The real device.

## The 25 most important open gaps, by visitor impact

| # | Gap | Rows | Status | What would close it |
|---|---|---|---|---|
| 1 | The default language is mostly not shown in Nepal Bhasa: 22 of 235 interface strings, titles on 47 of 190 topics, no summaries, no stories or quizzes. A visitor starting in Nepal Bhasa sees labelled Nepali almost everywhere | R-NB-003…007 | Blocked-human | Nepal Bhasa translator and second reader; evaluate draft-assist options first (gap 19) |
| 2 | No Nepal Bhasa narration of stories or topics and no Nepal Bhasa films; only 156 short synthetic clips | R-NB-009, R-FM-002 | Blocked-human | Text first, then consented native recordings or a verified, commercially usable voice |
| 3 | Films feel like slideshows: one template, whole-photo pan/zoom, 208 of 373 scenes are drawings, no real footage | R-FM-005…007, R-FM-004 | Partial / Not started | Cut in real footage, add templates by subject, title sequences, sound effects |
| 4 | Only 3 authentic video clips. Nothing for Rato Machhindranath Jatra, other jatras, cooking, garments, crafts, agriculture or architecture | R-VD-001…011 | Blocked-external | Filming day(s) with Jyapu Samaj, or rights-holder permissions |
| 5 | The same 4 synthetic beds play under 86 stories. No instrument or dhime recordings, so instrument pages are silent | R-AU-002…004, R-AU-011, R-GM-006 | Partial / Blocked-external | Field recordings; Freesound access (R-AU-013); more topic-specific beds |
| 6 | 9 of the 20 target languages are not yet offered: ko, de, ru, ar, th, bn, vi, nl, id. Text and fonts are done; narration is being generated for 8, and Bengali's voice is held back | R-LG-005, R-NV-007 | Partial (2026-12-24) | Finish narration and subtitles, then screen QA |
| 7 | 208 story scenes have no real photo, and there is no scene-by-scene review | R-PH-004, R-PH-005 | Partial | Per-scene decision list; field photography for scenes that can be photographed |
| 8 | 25 topics have no real cover photo; 74 have one photo or none | R-PH-002, R-PH-003 | Partial | More searches (Openverse key, archives) and field photography |
| 9 | Every translation is an unreviewed AI draft: Nepali and all 8 packs | R-LG-010, R-LG-011, R-LG-024 | Blocked-human | One native reviewer per language |
| 10 | No human listening test of the voices or of how cultural terms are pronounced, in any language | R-NV-009, R-NV-015, R-AU-014 | Blocked-human | Listening panel |
| 11 | No community cultural review of facts, sensitive items or character dress | R-CR-034, R-CH-009, R-QA-010 | Blocked-human | Jyapu Samaj cultural committee |
| 12 | Never run on the real 32" Rockchip kiosk: decoding, heat, touch, WebView, brightness, operation over days | R-KS-024, R-KS-027, R-OD-015 | Blocked-external | Device access and a full-day test |
| 13 | Screen QA done in all 17 pack languages; clipping fixed (2026-12-24) | R-QA-002, R-UI-024, R-LG-014 | Done | Re-run when packs change |
| 14 | The Nepal Bhasa voice is non-commercial (CC BY-NC) | R-NB-019, R-NV-016 | Blocked-external | Client decision, or replacement recordings |
| 15 | Characters are simple 2.5D figures: no walking or pointing, not in films, no conversations | R-CH-003…008, R-NV-018 | Partial / Not started | Richer rig and poses; characters in films; dialogue scenes |
| 16 | 104 of 190 topics have no story | R-CR-010 | Partial | Choose suitable topics and write sourced scripts |
| 17 | Only 49 of 746 interactive hotspots are placed on a picture | R-CR-013, R-GM-008 | Partial | Place hotspots on real photos |
| 18 | No title sequences, music or sound effects in films; no colour or typography review | R-FM-004, R-FM-013, R-AU-010 | Partial / Not started | Film template upgrade plus human review |
| 19 | Nepal Bhasa technology research done (`research/NEPAL_BHASA_TECHNOLOGY.md`): machine translation unusable, voice defects measured; Patan variety still needs speakers | R-NB-011…013 | Done / Partial (2026-12-24) | Evaluation note with test sentences; anything produced stays a draft for native review |
| 20 | Android setup, admin and PIN screens only in English and Nepali; none in Nepal Bhasa | R-LG-015 | Partial | Nepal Bhasa staff strings (translator) |
| 21 | 148 low-confidence subtitle alignments (Nepal Bhasa 80, Nepali 44, ja 14, zh 5, pt 4, es 1) | R-ST-003 | Blocked-human | Listen and fix |
| 22 | Credit and label clipping fixed and re-tested | R-QA-012 | Done | — |
| 23 | About 4 GB of films committed to git; every re-render adds the same again | R-OD-009, R-OD-010 | Partial | Git LFS or a release-asset store (needs authorisation); one shared picture track |
| 24 | 15 discovered topics never researched; core categories thin (community institutions 3, Jyapu community 5, agriculture 5) | R-CR-001, R-CR-031 | Partial | Research these first: they are the client's own subject |
| 25 | Android-native acceptance checklist written (`docs/PHYSICAL_DEVICE_ACCEPTANCE.md`); not yet run on the device | R-KS-023 | Done (checklist) | Run it on the kiosk (gap 12) |

Housekeeping issues that do not reach visitors but mislead staff and reviewers:
- Stale `translationStatus` (R-CR-008).
- Reports dated 2026-12-21 (R-CR-024, R-DOC-003).
- Missing npm aliases (R-CR-025).
- Empty "Automático"/"Auto" pack folders tracked in git (R-QA-013).

## 1. Content and research (CR)

| ID | Requirement | Source | Status | Evidence (inspected 2026-12-23) | Gap / next action |
|---|---|---|---|---|---|
| R-CR-001 | The application itself is the knowledge repository; no researched finding left only in documents | D1§1, §14; D2§16; D3§14; D4§13 | Partial | `research/RESEARCH_COVERAGE.json`: 394 discovered, 190 published, 0 untraced | 15 topics still "DISCOVERED (NOT YET RESEARCHED)", 16 "REQUIRES CULTURAL REVIEW", 40 "INSUFFICIENT EVIDENCE". Research the 15, re-try evidence for the 40 |
| R-CR-002 | Find new categories and topics without being told (beyond the first list) | D1§2 | Done | 20 categories, 190 published entities (`public/data/knowledge.json`), 394 discovered topics | — |
| R-CR-003 | 10-step process for each topic: sources, cross-reference, missing information, verification status | D1§2 | Done | `research/SOURCE_REGISTRY.json` (418 sources), `FACT_CHECK_REGISTRY.json` (327 checks), `RESEARCH_FINDINGS.json` (197) | — |
| R-CR-004 | Regional and community variations; Lalitpur/Patan specifics; no assumption that all Newa communities do the same | D1§2; D2§2 | Partial | `regionalVariations` filled on 137/190 entities; `research/CULTURAL_VARIATIONS.json` | 53 entities have no variation note. Check whether each is truly uniform or just not researched |
| R-CR-005 | One central, machine-readable repository is the single source of truth | D1§3 | Done | `content/topics/<20 categories>/`, built to `public/data/knowledge.json` (contentVersion 192) by `knowledge:build` / `content:integrate` | — |
| R-CR-006 | Entity schema with the 37 listed fields (multilingual title, alt names, NB terms, significance, process, related items, sources, confidence, verification, translation status, media, narration, quiz, version …) | D1§3 | Done | Every entity carries id, category, subcategory, title{en,ne,new}, altNames, nepalBhasa, summary … sources, confidence, verification, translationStatus, photos, videos, recordings, voice, quiz, version, formats | — |
| R-CR-007 | Schema validation; missing facts get an "unavailable / pending review" state, never invented | D1§3 | Done | `content/schema/`, ajv, `npm run validate:entity`; e.g. hotspot x/y left `null` rather than invented | — |
| R-CR-008 | Translation status per entity is accurate | D1§3; D4§10 | Partial | `translationStatus.ne` = "not-started" on 147 entities, yet `i18n.ne.title`/`summary` exist on 190/190 | Stale field. It misleads admin coverage. Regenerate it from the actual translation files |
| R-CR-009 | Several text formats per topic: quick summary, detailed, child, tourist, advanced | D1§4 | Done | `audiences.child/tourist/advanced`, `formats[]` on entities | — |
| R-CR-010 | Cinematic scripts and scene-by-scene storyboards for every suitable topic | D1§4; D2§10 | Partial | 86 stories, 373 scenes for 190 topics (`content/stories/`) | 104 topics have no story. Decide which are suitable and write scripts from sources |
| R-CR-011 | Historical timelines | D1§4, §6 | Done | 332 timeline events; `#/timeline` | Timeline events have no photographs (0/332) |
| R-CR-012 | Cultural comparisons; illustrated facts | D1§4 | Partial | `facts[]` present; no comparison format found in `src/` or the data | Add a comparison view (e.g. Patan vs Bhaktapur variants) from `regionalVariations` |
| R-CR-013 | Interactive hotspots | D1§4; D2§11; D5§4 | Partial | 746 hotspot labels, but only 49 have x/y positions | Place the remaining 697 on real photos, or drop them |
| R-CR-014 | Screens built from data; no cultural topic hard-coded in React components | D1§6; D3§14 | Partial | Generated from data, but 15 topic ids are hard-coded as featured picks in `src/screens/Home.tsx`, `Play.tsx`, `About.tsx`, `Experiences.tsx` | Move the featured picks into `content/experience/*.json` |
| R-CR-015 | A new validated topic appears in navigation, search and related content on its own | D1§6 | Done | `content:integrate` → `knowledge.json`, `search-index.json` (276 docs = 190 topics + 86 stories), graph | — |
| R-CR-016 | Knowledge graph that links festivals↔food↔instruments↔clothing↔sites… | D1§7 | Done | `content/relationships/graph.json`: 197 nodes, 1146 edges; `manifests/KNOWLEDGE_GRAPH.json`; `#/connections` | 197 nodes vs 190 published: check that the 7 extra are unpublished and never linked |
| R-CR-017 | Related-content recommendations computed locally, no backend | D1§7 | Done | `entity.recommendations`, `connections` | — |
| R-CR-018 | Coverage registry with the full lifecycle and extra statuses | D1§8 | Done | `RESEARCH_COVERAGE.json` lifecycle + byOutcome (merged, restricted, excluded …) | Generated 2026-12-21; regenerate |
| R-CR-019 | No discovered topic silently disappears | D1§8, §13 | Done | 394 traced with an outcome, 0 untraced; `EXCLUDED_FINDINGS.json` 83 with reasons | — |
| R-CR-020 | Automated coverage validation (content:audit, coverage:report) | D1§9; D3§16 | Done | `scripts/pipeline/production.mjs`, `verify.mjs`; `npm run content:audit`, `coverage:report` | — |
| R-CR-021 | Required research files (8) | D1§10 | Done | All 8 present in `research/` | — |
| R-CR-022 | Required content directories | D1§10 | Done | `content/topics/<20 categories>`, `stories`, `timelines`, `quizzes`, `translations`, `relationships`, `map`, `experience` (an equivalent layout) | — |
| R-CR-023 | Required manifests (D1 list of 8) are current | D1§10 | Partial | All present; `CONTENT_MANIFEST`, `KNOWLEDGE_GRAPH`, `TRANSLATION_MANIFEST` dated 2026-12-20, `PUBLICATION_MANIFEST` 2026-12-21 | Re-run the pipeline stages that write them |
| R-CR-024 | Required reports (5) are current | D1§10 | Partial | All 5 in `reports/`, generated 2026-12-21. Their numbers are out of date (e.g. 414 images vs 538 now; 153 hero photos vs 165; "Nepali films 0" vs 86) | Regenerate (`coverage:report`, `production:verify`) |
| R-CR-025 | The 18 named npm commands | D1§11 | Partial | 15 present in `package.json`. `audio:generate`, `subtitles:generate`, `videos:render` are missing under those names; equivalents are `narrate:*`, `subtitles:align`, `films:*` | Add aliases |
| R-CR-026 | Master pipeline command; can resume; same result when re-run | D1§11 | Done | `npm run pipeline` (`scripts/run.mjs`); narration/film jobs keyed by hash, atomic `.part` writes | — |
| R-CR-027 | Documented orchestration for steps that need Claude's own reasoning | D1§11 | Done | `research/ORCHESTRATION.md`, `RESEARCH_PROTOCOL.md` | — |
| R-CR-028 | Development-time admin/inspection console, no backend, kept apart from the kiosk | D1§12 | Done | `admin/` (`npm run admin`) reads the manifests | — |
| R-CR-029 | Every published topic can be reached | D1§13; D3§18; D5§20 | Done | Smoke test: 323 routes, 86 stories, 0 console errors (`reports/PRODUCTION_READINESS.md`, 2026-12-21) | Re-run `production:verify` on the current build |
| R-CR-030 | Every published claim cites sources | D1§13 | Done | 0 entities with empty `sources` | — |
| R-CR-031 | Every published category has meaningful content | D1§13 | Partial | Smallest categories: community-institutions 3, arts 4, language 4, scripts 4, cultural-preservation 4, agriculture 5, jyapu-community 5 | Thin for "Jyapu Samaj" and agriculture, which are core to the client. Prioritise research there |
| R-CR-032 | No sample data, no invented history, no unlicensed content | D1§13 | Done | Bundle `notice`; every entity sourced; provenance registry | Subject to R-CR-034 |
| R-CR-033 | Sensitive or sacred information held back | D1§13; D3§5 | Done | 4 "RESTRICTED CULTURAL INFORMATION"; photo protocol rule 4 (private rites, minors) | — |
| R-CR-034 | Cultural verification by community experts before public release | D1§13; D2§17 | Blocked-human | `verification`: 175 corroborated, 14 single-source, 1 conflicting; `research/CULTURAL_REVIEW.md` worklist; nothing reviewed | Jyapu Samaj cultural committee review |
| R-CR-035 | Open questions about the English source text answered | D1§2 | Blocked-human | `docs/SOURCE_QUESTIONS.md`, `SOURCE_QUESTIONS_FINDINGS.md` | Questions need local knowledge holders |
| R-CR-036 | End-to-end trace: source → finding → entity → script → asset → narration → screen | D1§8; D2§16; D3§14 | Partial | Separate pieces exist (`RESEARCH_COVERAGE`, `TOPIC_MEDIA_MAPPING.json`, `NARRATION_MANIFEST`, `PUBLICATION_MANIFEST`) | No single per-finding trace report. Add one to `coverage:report` |
| R-CR-037 | Nepal Bhasa terminology on each entity | D1§3 | Partial | `nepalBhasa[]` on 147/190 entities, but only 51 have a Devanagari term (others give romanisation only) | Needs a Nepal Bhasa speaker / sourced dictionary |
| R-CR-038 | Cultural authenticity registry | D2§19 | Done | `manifests/MEDIA_AUTHENTICITY_REGISTRY.json`, `research/CULTURAL_REVIEW.md` | — |

## 2. Nepal Bhasa (NB)

| ID | Requirement | Source | Status | Evidence | Gap / next action |
|---|---|---|---|---|---|
| R-NB-001 | Nepal Bhasa is the default language of every new session | D2§3; D4§10; D5§3; D6§2 | Done | `reset()` in `src/App.tsx` sets `getConfig().defaultLang`, falling back to `new`; flow "attract to welcome to home, Nepal Bhasa by default" passes (`reports/qa/flows.json`, 22/22, 2026-12-23) | Risk: setup/admin can change the default language (D4§17). Consider locking it to `new` or warning staff |
| R-NB-002 | Nepal Bhasa never confused with Nepali; every fallback names the language really shown | D2§3; D5§3, §5; CLAUDE.md | Done | Fallback chain new→ne→en per text with a visible note (`docs/LOCALIZATION_ARCHITECTURE.md`); labels such as `synthetic-voice-draft-translation` vs `synthetic-voice-unverified-nepal-bhasa` | — |
| R-NB-003 | Interface fully in Nepal Bhasa | D2§3; D4§10; D5§4 | Blocked-human | `public/data/ui.json`: new 22 of 235 keys (en 235, ne 236) | Translator plus a second reader (about 213 strings) |
| R-NB-004 | Topic titles in Nepal Bhasa | D2§3; D5§5 | Blocked-human | `title.new` on 47/190; `i18n.new` on 50/190 (Nepal Bhasa Wikipedia) | 140 titles need a translator |
| R-NB-005 | Topic summaries and descriptions in Nepal Bhasa | D4§10; D5§4 | Blocked-human | 0 summaries; 42 opening paragraphs (`i18n.new.lead`) copied from Nepal Bhasa Wikipedia, `sourced-unverified` | Translator |
| R-NB-006 | Story scripts and scene narration text in Nepal Bhasa | D2§3; D5§4 | Blocked-human | 0 of 86 stories, 0 of 373 scenes have Nepal Bhasa text | Translator |
| R-NB-007 | Quizzes, games and instructions in Nepal Bhasa | D2§3; D5§4 | Blocked-human | 0 of 331 quiz questions | Translator |
| R-NB-008 | Real Nepal Bhasa narration samples where a model exists | D6§2; D2§4 | Done | 156 clips, 9 min (42 topic openings + 114 terms), `public/media/narration/new/`, facebook/mms-tts-new | Synthetic, unverified, CC BY-NC (R-NB-019) |
| R-NB-009 | Nepal Bhasa narration of stories and topics | D2§5; D3§11; D5§10 | Blocked-human | 0 of 373 scene clips; story scenes carry only `voice.en`/`voice.ne` | Needs text first (R-NB-006), then consented native recordings or a voice that is commercially usable and verified |
| R-NB-010 | Nepal Bhasa story films | D2§19 | Blocked-human | `public/media/films/` holds en and ne only | Depends on R-NB-009 |
| R-NB-011 | Research Nepal Bhasa dictionaries, open language resources, machine translation and low-resource multilingual models | D6§2 | Done | `research/NEPAL_BHASA_TECHNOLOGY.md`: dictionaries, corpora, licences; MADLAD-400-3B tested on 50 titles: 0 correct (`research/staging/nb-madlad-mt-check.AI-DRAFT.json`) | Machine translation is not usable; text stays with a translator (external dependency 1) |
| R-NB-012 | Research Nepal Bhasa TTS: neural models, licensed datasets, phonetic generation, training or adapting a voice | D2§4; D6§2 | Partial | `research/NEPAL_BHASA_TECHNOLOGY.md`: TTS models and datasets, speech-recognition read-back of the narration (CER 0.24 vs 0.29 for native speakers), voice defects found (visarga, Newa script) | Fixes only after native review; consented recordings for a better voice |
| R-NB-013 | Lalitpur/Patan speech and language variants | D2§3; D3§5; D5§5; D6§2 | Partial | Research note on the Lalitpur variety in `research/NEPAL_BHASA_TECHNOLOGY.md` | Validation by Patan speakers |
| R-NB-014 | Pronunciation registry for cultural terms | D2§3, §5; D4§24 | Done | `docs/NEPAL_BHASA_PRONUNCIATION_REGISTRY.json` (114 items), `content/translations/new/pronunciation.json` | Unverified (R-NB-017) |
| R-NB-015 | Reviewed multilingual terminology dictionary | D5§5 | Partial | `content/i18n/terminology.json` (92 terms), per-pack `terms.json` | Not reviewed by anyone |
| R-NB-016 | Original names kept, with explanation and transliteration in other languages | D2§3; D5§5 | Done | Terminology enforced in packs (92 terms per pack, `LANGUAGE_COVERAGE.md`) | — |
| R-NB-017 | Native-speaker check of all Nepal Bhasa text and pronunciation before public release | D2§5; D3§11; D5§5; D6§2 | Blocked-human | Nothing is `verified` (`docs/LOCALIZATION_ARCHITECTURE.md`) | Named native reviewers |
| R-NB-018 | Unverified translation and pronunciation marked honestly | D6§2 | Done | Status `sourced-unverified`; voice label `synthetic-voice-unverified-nepal-bhasa`; bundle notice | — |
| R-NB-019 | Nepal Bhasa voice licence allows the intended use | D2§4; D5§10 | Blocked-external | mms-tts-new is CC BY-NC 4.0 (`content/i18n/voices.json`, `commercial: false`) | Client to confirm non-commercial status, or replace with consented recordings |
| R-NB-020 | Nepali narration never labelled Nepal Bhasa | D2§5; D3§11; D4§12; D5§5; D6§2 | Done | Separate `narration/ne` and `narration/new` folders; labels per clip; `LangNote` | — |
| R-NB-021 | Nepal Bhasa is a built-in core language package | D5§16 | Done | `core: true` in `content/i18n/languages.json`; inside `knowledge.json` | — |
| R-NB-022 | Ranjana and Prachalit scripts, with verified fonts and accurate text | D4§5; D5§14 | Partial | `public/fonts/NithyaRanjanaNU-Regular.otf`, `NotoSansNewa.ttf`; `content/experience/newa-letters.json` (letter-by-letter map, "needs review by a script expert") | Review by a script expert |
| R-NB-023 | Generate Nepal Bhasa text wherever reliable resources allow | D6§2 | Partial | Only exact/alias matches from sourced material are used (50 titles, 42 openings, 22 UI strings) | Depends on R-NB-011 results |
| R-NB-024 | Native Nepal Bhasa speech and pronunciation recordings | D3§4, §5, §10; D5§9 | Blocked-human | None (`docs/PRODUCTION_READINESS.md`) | Record with consent (R-AU-013) |

## 3. Other languages (LG)

| ID | Requirement | Source | Status | Evidence | Gap / next action |
|---|---|---|---|---|---|
| R-LG-001 | Language registry that can grow (20 targets) | D5§3; D6§3 | Done | `content/i18n/languages.json`: 20 entries with native name, script, direction, keyboard, voice | — |
| R-LG-002 | English complete (source) | D2§3; D4§10 | Done | UI 235 keys; all content; narration 563 | — |
| R-LG-003 | Nepali complete as a secondary language | D2§3; D3§11; D4§10 | Done | UI 236; `i18n.ne` titles and summaries 190/190; stories 86/86; quiz 331/331; narration 563; films 86 | All AI drafts (R-LG-011) |
| R-LG-004 | Hindi, zh-Hans, zh-Hant, Japanese, Spanish, French, Italian, Portuguese packs | D5§3; D6§3 | Done | `production/LANGUAGE_COVERAGE.md`: 9552/9552 strings, 100 % narration and subtitles, 92 terms, 190 topics each; `public/data/packs/*.json` | AI drafts, no human review (R-LG-010) |
| R-LG-005 | Korean, German, Russian, Arabic, Thai, Bengali, Vietnamese, Dutch, Indonesian | D5§3; D6§3 | Partial | Text 9,679/9,679 strings in all 9 (AI drafts, `content/translations/packs/<lang>/`); fonts for ko, ar, th, bn; VoxCPM2 narration passed read-back for 8 and is being generated (2026-12-24); Bengali voice held back | Finish narration, then audio:master, subtitles:align, i18n:packs, screen QA; Bengali voice needs a second check |
| R-LG-006 | Evaluate languages beyond the 20 | D5§3; D6§3 | Not started | No evaluation found (e.g. Tibetan, Maithili, Bhojpuri) | Short evaluation (tourism relevance, translation and voice quality, storage) |
| R-LG-007 | Incomplete packs never advertised | D5§3 | Done | Gate in `i18n:packs`: `offered` only at 100 %; `?packs=all` for testers only | — |
| R-LG-008 | Chinese scripts share one spoken Mandarin | D5§3 | Done | `speech: "zh"`; one `narration/zh` folder; zh-Hant via OpenCC | — |
| R-LG-009 | Separate review statuses: AI translation, technical integration, native verification | D6§3 | Partial | Pack files have one `status` (`draft-machine-assisted`) and `reviewedBy` (null); the index has `review: "draft"` | Add a technical-integration status (set by the gate and screen QA) and a native-verification status per pack and per string |
| R-LG-010 | Native review of each pack language | D5§20; D6§3 | Blocked-human | `reviewedBy: null` for all 8 packs | One native reviewer per language |
| R-LG-011 | Native review of the Nepali drafts | D2§3; D5§20 | Blocked-human | All `draft-machine-translation-needs-native-review` | Nepali editor |
| R-LG-012 | Localise all topics and detailed explanations, not just menus | D5§4; D6§3 | Done | Packs translate the long texts (9317 text entries in `es.json`.t) | — |
| R-LG-013 | Localise quizzes, games and interactive instructions | D5§4; D6§3 | Done | Quiz text present in pack `t`; games use `t()` | — |
| R-LG-014 | Localise maps, timelines and festival calendars | D5§4 | Done | Maps, timelines and calendars screen-tested in every pack language (see R-QA-002) | — |
| R-LG-015 | Localise Android setup, admin and PIN screens | D4§10; D5§4; D6§3 | Partial | Staff screens in 19 languages: `values-<lang>/strings.xml`, staff language list by endonym, RTL for Arabic, 51 unit tests pass (2026-12-23). The 17 new ones are AI drafts | Nepal Bhasa staff strings (translator); review by native speakers; check on the device (`PHYSICAL_DEVICE_ACCEPTANCE.md` A5) |
| R-LG-016 | Localised error messages and accessibility controls | D4§10; D5§4 | Done | `errorTitle`, `mediaError`, accessibility labels through `t()` | — |
| R-LG-017 | Pack contents: UI, content, terms, search, narration, subtitles, transcripts, overlay labels, dialogue, fonts, review metadata, audio QA metadata, checksums, version, compatibility | D5§16 | Partial | `public/data/packs/index.json`: version, sha256, bytes, fonts, review, contentVersion, coverage; pack has ui, t, voice | No audio-review metadata, no transcripts (R-ST-009) |
| R-LG-018 | Administrators can install approved packs through secure updates | D5§16 | Done | `docs/CONTENT_UPDATE_GUIDE.md` "Adding or updating a language"; signed package (R-CU-002) | Tested on emulator only |
| R-LG-019 | Lazy loading by language: only the active pack is loaded | D5§18 | Done | `src/i18n/packs.ts` loads `data/packs/<lang>.json` on selection | — |
| R-LG-020 | Same terms across languages and topics | D5§6 | Done | Terms 92/92 for each offered pack (`LANGUAGE_COVERAGE.md`) | — |
| R-LG-021 | Reusable translation pipeline (12 steps) | D5§6 | Done | `tools/i18n.py batches/check/merge`, `content/i18n/TRANSLATOR_GUIDE.md`, `i18n:strings`/`i18n:packs`/`i18n:report` | — |
| R-LG-022 | No translation service at run time | D5§6; CLAUDE.md | Done | No `http(s)://` in `src/`; flow "works with the network cut" passes | — |
| R-LG-023 | Changed English source invalidates old translations | D5§6 | Done | Translations keyed by the exact English sentence (`LOCALIZATION_ARCHITECTURE.md`) | — |
| R-LG-024 | Avoid literal machine translation that distorts meaning | D5§6 | Blocked-human | Translator guide exists; quality can only be judged by native readers | Covered by R-LG-010 |

## 4. Narration and voice (NV)

| ID | Requirement | Source | Status | Evidence | Gap / next action |
|---|---|---|---|---|---|
| R-NV-001 | Voice evaluation report (accuracy, naturalness, licence, cost, offline use) | D2§4, §19 | Done | `production/VOICE_EVALUATION_REPORT.md` (round-trip CER: Kokoro 1.8 %, Nepali 13–18 %) | Covers en/ne/new; the pack voices appear only in `reports/qa/voice-samples.json` |
| R-NV-002 | Test samples before mass generation | D2§5; D5§10 | Done | `tools/voice_samples.py`, `production/voice-samples/`, `production/voice-eval/` | — |
| R-NV-003 | Narration made during development and stored; no live TTS | D2§5; D5§10 | Done | `public/media/narration/<lang>/*.m4a` | — |
| R-NV-004 | English narration | D2§5, §19 | Done | 563 clips, 147 min, Kokoro-82M (Apache-2.0) | — |
| R-NV-005 | Nepali narration | D2§5, §19 | Done | 563 clips, 145 min, ngo-nepali-tts-v1 (Apache-2.0) | Voices AI-draft text; review pending |
| R-NV-006 | Narration for the 8 produced pack languages | D5§10; D6§3 | Done | `manifests/NARRATION_MANIFEST.json` counts: 563 each (hi 164 min, zh 131, ja 164, es 128, fr 132, it 135, pt 124) | — |
| R-NV-007 | Narration for ko, de, ru, ar, th, bn, vi, nl, id | D5§10; D6§3 | Partial | VoxCPM2 (Apache-2.0) with synthetic reference voices; trial read-back CER 0.02–0.15 for de, nl, ru, id, vi, ko, ar, th (`VOICE_EVALUATION_REPORT.md` 2026-12-24); the full run (`tools/narrate-langs.sh`) stalls on this machine: VoxCPM2 needs about 13 GB (float32 is forced on Apple GPUs; CPU bfloat16 measured at 10× real time and 10.5 GB), and with other programs open macOS swaps until the disk fills | Run it with about 14 GB free memory (external dependency 19), then complete the pipeline; Bengali needs a further check or another licensed voice; listening check per language (R-NV-009) |
| R-NV-008 | Voice profile per character, the same in every story | D2§5; D3§11; D4§12 | Partial | `content/characters/voice-profiles.json`; roles mapped to f/f2/m/m2 voices in `content/i18n/voices.json` | Single-voice languages (Nepal Bhasa MMS, fr ff_siwis …) use one voice for every character |
| R-NV-009 | Natural, expressive, non-robotic narration confirmed by listening | D2§5; D5§10; D6§3 | Blocked-human | No automated naturalness score (UTMOS refused as remote code); no listening test | Listening panel per language |
| R-NV-010 | Loudness normalised, no clipping | D2§13 | Done | −16 LUFS, delivered file ≤ −1.0 dBTP; `loudnessOutOfSpec: []` in `NARRATION_MANIFEST.json` | — |
| R-NV-011 | No dropped or rushed words (speaking-rate check) | D2§5; D5§10 | Partial | 2026-12-21 report: FAIL; fixed by synthesising sentence by sentence (VOICE_EVALUATION_REPORT "Production finding") | Re-run `production:verify` and record that the check now passes |
| R-NV-012 | Pronunciation dictionary for each language | D5§10 | Partial | `content/i18n/pronunciation/`: es, fr, it, pt only; Nepal Bhasa registry | Add hi, ja, zh, ne, en respellings for cultural terms |
| R-NV-013 | Synthetic speech labelled, never presented as a human recording | D3§11; D4§12; D5§19 | Done | Per-clip `label: synthetic-voice*`; notice "All narration is synthetic speech" | — |
| R-NV-014 | No cloning of real people's voices | D2§4; D3§7; D5§19 | Done | Stock voices only; `voices.json` note | — |
| R-NV-015 | Pronunciation of cultural terms checked | D3§11; D5§10; D6§3 | Blocked-human | None checked | Native listeners per language |
| R-NV-016 | Voices cleared for commercial use | D5§10 | Partial | Kokoro and NGO Nepali Apache-2.0; Nepal Bhasa MMS non-commercial | See R-NB-019 |
| R-NV-017 | Optional spoken welcome in each language | D5§13 | Not started | Nothing in `src/screens/Welcome.tsx` or `Attract.tsx` | Short welcome clip per offered language |
| R-NV-018 | Character dialogue (conversations) in each language | D2§9; D4§15; D5§11 | Partial | One speaking role per scene (`voice.*.voice`); no exchanges between two characters | Script dialogue scenes where the sources support them |
| R-NV-019 | Masters kept as well as runtime files | D2§13 | Partial | Delivered AAC in `public/media/narration`; sources in `production/audio-src/<lang>/` (job JSON); no WAV masters confirmed | Confirm where masters are kept, or document that they can be regenerated from hashes |

## 5. Subtitles and alignment (ST)

| ID | Requirement | Source | Status | Evidence | Gap / next action |
|---|---|---|---|---|---|
| R-ST-001 | Timings from real forced alignment, never estimated | D2§14; D4§15; D5§12 | Done | `manifests/SUBTITLE_MANIFEST.json`: torchaudio MMS_FA; every language aligned 563/563 (new 156/156) | — |
| R-ST-002 | A separate subtitle track for each language | D2§14 | Done | VTT + `timing.json` per clip per language | — |
| R-ST-003 | Low-confidence alignments checked by listening | D2§17 | Blocked-human | 148 flagged: new 80, ne 44, ja 14, zh 5, pt 4, es 1 | Listen and fix |
| R-ST-004 | One shared timeline for narration, subtitles, highlights and lip sync | D2§14; D4§15 | Done | Flow "subtitles follow the narration clock" passes | — |
| R-ST-005 | Pause, resume, replay, seek and language change keep sync | D2§14; D4§11 | Done | Flows "changing language keeps the place in a story" and "native pause and resume hold the story" pass | — |
| R-ST-006 | Scene length set per language | D2§14; D4§15; D5§12 | Done | Per-language `duration` in `voice.<lang>` | — |
| R-ST-007 | Films carry a soft subtitle track | D4§15 | Done | `films.<lang>.subtitles` VTT on 172 films | — |
| R-ST-008 | Better subtitle placement and typography in films | D6§8 | Partial | `line:82%` fixed position (`tools/film.py`) | No visual review recorded |
| R-ST-009 | Transcripts in each language | D5§4, §16 | Not started | No transcript view in `src/` | Offer a transcript panel built from the VTT/timing files |
| R-ST-010 | Captions and annotations for the authentic videos | D3§9; D5§8 | Not started | The 3 clips have translated titles and descriptions, no timed annotations | Add context notes (what is being played or danced) |

## 6. Photographs (PH)

| ID | Requirement | Source | Status | Evidence | Gap / next action |
|---|---|---|---|---|---|
| R-PH-001 | Authentic photographs come first | D2§6; D3§2; D4§7; D5§7 | Done | 538 licensed photos in `manifests/MEDIA_PROVENANCE.json` (Commons, AIC, CMA, The Met) | — |
| R-PH-002 | A real cover photo for every topic | D3§4, §18; D4§13 | Partial | `photos.hero` on 165/190; 25 topics show a labelled drawing | Gaps documented in `research/staging/photo-gaps-*.json`; field photography needed (R-EXT) |
| R-PH-003 | Several supporting photos for each topic | D3§4 | Partial | Photos per topic: 0 → 25, 1 → 49, 2 → 49, 3 → 43, 4+ → 24 | 74 topics have one photo or none |
| R-PH-004 | Real photos in story scenes | D3§12; D6§7 | Partial | 165/373 scenes have a photo; 208 use a labelled reconstruction | Many gaps are historical scenes (truthfully unphotographable); the rest need field photos |
| R-PH-005 | Review all 208 scenes without a photo | D6§7 | Partial | Topic-level gap records exist (about 70 entities) | No per-scene review of all 208 recorded. Produce a scene-by-scene decision list |
| R-PH-006 | Provenance registry with every required field | D2§6; D3§7 | Done | 538 records with sourceUrl, creator, licence, attributionRequired, shareAlike, downloaded, modifications, authenticity, entityId, kind, reviewNote | — |
| R-PH-007 | Licence checked before bundling; public ≠ reusable | D2§6; D3§7; D5§19; D6§4 | Done | Licence filter (CC0/PD/CC BY/CC BY-SA); "0 provenance problems" (`PROGRESS.md` W1) | — |
| R-PH-008 | Credits shown in the app | D3§18; CLAUDE.md | Done | `#/credits`; credit line on photos | Text is cut off on `credits_photos` in es/ne/new (R-QA-012) |
| R-PH-009 | No external image URLs at run time | D2§6; D3§17 | Done | No URLs in `src/`; offline flow passes | — |
| R-PH-010 | Thumbnails, responsive sizes, WebP | D3§8; D4§22 | Partial | small/large/master; WebP for 404 of 530 photos (`reports/STORAGE_REPORT.md`) | Make WebP for the rest; then leave JPEGs off the device (about 532 MB) |
| R-PH-011 | Colour/exposure correction, noise reduction, careful restoration | D3§8 | Not started | No correction step found in `scripts/media/commons.mjs` or `photos:register` | Optional; any correction must be recorded in `modifications` |
| R-PH-012 | Resolution checked, no excessive upscaling | D3§8 | Done | 16 low-res / 3 soft flags; exceptions recorded in `curationNote` | — |
| R-PH-013 | Duplicates detected | D3§6, §8 | Done | 47 same-file reuse groups flagged | — |
| R-PH-014 | Unmodified archival originals kept where allowed | D3§8 | Partial | `master` is the Commons standard-size thumbnail (original-file requests rate-limited, HTTP 429) | Fetch originals for archival use when rate limits allow |
| R-PH-015 | No stretching or warping of people or objects | D6§7 | Done | Depth parallax retired; whole-picture pan/zoom ≤ 7 %; film renderer v7 shows upright pictures whole over a blurred fill (`tools/film.py` `frame_fit`); 172 films re-rendered and frames inspected (`reports/screens/films/`, 2026-12-24) | — |
| R-PH-016 | Digitally altered or animated images labelled | D2§11; D3§18 | Done | "animated" label; `kind: artwork` shown as reproduction | — |
| R-PH-017 | Respect private rites, minors and sensitive practices | D3§5; D6§7 | Done | Protocol rule 4; ihi-attire and kayta-puja photos withdrawn; Kumari's name removed | — |
| R-PH-018 | Doubtful identifications checked by someone who knows the places | D2§17 | Blocked-human | `production/PHOTO_REVIEW_QUEUE.md` (117 lines) | Local reviewer |
| R-PH-019 | Panoramic photographs | D3§4, §5 | Not started | None found | Commons/Openverse search, or field capture |
| R-PH-020 | Historical/archival photos, manuscripts, paintings | D3§4, §5 | Partial | 12–15 artwork reproductions, museum objects (AIC/CMA/Met) | Manuscript and early-photo search (e.g. Internet Archive, national archives) |
| R-PH-021 | Searches in Nepal Bhasa, Nepali, alternative spellings; Openverse, Flickr, Internet Archive, museums | D3§3; D5§7; D6§4 | Partial | Commons, AIC, CMA, Met, Wellcome, Internet Archive used; Openverse quota exhausted; Flickr only via Commons | Openverse API key (free registration) would unblock it |
| R-PH-022 | Every discovery attempt, rights decision and rejection reason recorded | D6§4 | Partial | `MEDIA_SOURCE_REGISTRY.json` (10 searches, `rejected`, `blockedOnCredentials`); photo gap files | Search log is incomplete compared with the work described in `PROGRESS.md` |
| R-PH-023 | Photo-to-reconstruction transitions and historical comparisons | D2§11 | Not started | No comparison or transition component in `src/` | — |
| R-PH-024 | Detailed architectural zoom | D2§11 | Partial | `src/ui/Viewer.tsx` photo viewer with zoom | No guided detail tours |

## 7. Video (VD)

| ID | Requirement | Source | Status | Evidence | Gap / next action |
|---|---|---|---|---|---|
| R-VD-001 | Authentic licensed videos integrated | D3§4, §18; D5§8; D6§5 | Partial | 3 clips in `public/media/video/` (Lalitpur cultural programme 2014, bansuri ensemble 2019, Kartik Naach CC BY 2.0) on 4 topics | D6§5 says this is insufficient |
| R-VD-002 | Rato Machhindranath Jatra footage | D5§8; D6§5 | Blocked-external | None with a usable licence found (`MEDIA_SOURCE_REGISTRY.json` rejected list) | Permission from rights holders, or filming with Jyapu Samaj |
| R-VD-003 | Other jatras and festivals | D5§8; D6§5 | Blocked-external | None | Same |
| R-VD-004 | Traditional cooking | D3§5; D5§8; D6§5 | Blocked-external | None | Same |
| R-VD-005 | Clothing and garment demonstrations | D3§5; D5§8; D6§5 | Blocked-external | None | Same |
| R-VD-006 | Dhime and other music performances | D5§8; D6§5 | Partial | 2 Lalitpur music clips (dhime, bansuri) | More instruments |
| R-VD-007 | Dance performances | D3§5; D5§8; D6§5 | Partial | 1 Kartik Naach clip | Patan dances (Asta Matrika, Kartik Naach in Patan Durbar Square …) |
| R-VD-008 | Architecture walkthroughs | D3§5; D5§8; D6§5 | Blocked-external | None | Filming in Patan Durbar Square / bahals |
| R-VD-009 | Agriculture | D3§5; D5§8; D6§5 | Blocked-external | None | Filming in Khokana/Bungamati fields |
| R-VD-010 | Metalwork, wood carving, pottery, other crafts | D3§5; D6§5 | Blocked-external | None | Filming in Patan workshops |
| R-VD-011 | Community activities | D6§5 | Partial | Cultural programme clip only | — |
| R-VD-012 | Playable local MP4s, no remote embeds | D3§9, §17; D5§8; D6§5 | Done | H.264/AAC MP4s with posters; `#/watch` | — |
| R-VD-013 | Processing: trim, colour, titles, notes, localised narration and subtitles | D3§9; D5§8 | Partial | Transcode, level-matching and poster done (`scripts/pipeline/production.mjs`) | No trims, title cards, notes or localised voice-over on the clips |
| R-VD-014 | Original documentary audio kept | D5§8; D6§5 | Done | "unedited apart from transcoding and audio level-matching" (`manifests/AUTHENTIC_VIDEO.json`) | — |
| R-VD-015 | Video quality checks and metadata | D3§6 | Done | sha256, duration, LUFS and true peak per clip (`public/media/video/*.json`) | — |

## 8. Audio and ambience (AU)

| ID | Requirement | Source | Status | Evidence | Gap / next action |
|---|---|---|---|---|---|
| R-AU-001 | Licensed authentic recordings | D2§12; D3§10; D5§9; D6§6 | Partial | 2 field recordings: `rec-boudha-metalworkers-2014` (Boudha, public domain, repoussé topic only), `rec-patan-thunderstorm-2014` | — |
| R-AU-002 | Recordings of dhime and other single instruments | D3§5, §10; D5§9 | Blocked-external | None verified; instrument pages stay silent ("The app says so") | Field recordings with musicians (R-EXT) |
| R-AU-003 | Soundscapes specific to each topic, not one track for unrelated stories | D6§6 | Partial | 4 synthetic beds across 86 stories: dawn 36, legend 34, warm 8, workshop 8 | Make more topic-specific beds; get licensed field recordings |
| R-AU-004 | The 12 named soundscapes (settlement, courtyard, fields, kitchen, festival, procession, workshop, heritage site, performance, morning, evening, seasonal) | D2§12 | Partial | 4 moods only | 8 missing |
| R-AU-005 | Synthetic audio labelled | D2§12; D3§10; D5§9 | Done | `kind: original-synthetic-ambient`; `manifests/AUDIO_LICENSING.json` | — |
| R-AU-006 | Music and sound licensing registry | D2§12 | Done | `manifests/AUDIO_LICENSING.json`, `MEDIA_LICENSE_REGISTRY.json` | — |
| R-AU-007 | Music ducks automatically under speech | D2§13 | Done | `src/components/bed.ts` (Web Audio); sidechain in `tools/film.py` | — |
| R-AU-008 | Loudness matched across sources | D2§13 | Done | Beds −26 LUFS, recordings −28, video −18, narration −16 | — |
| R-AU-009 | Layered audio: narration, dialogue, music, ambience, instruments, effects | D2§13 | Partial | Narration + bed + recordings | No sound-effect layer, no instrument layer |
| R-AU-010 | Scene sound effects | D2§10, §12 | Not started | None | Add effects where recordings exist |
| R-AU-011 | Traditional music library | D2§19; D4§21 | Blocked-external | No licensed Newar music beyond the 2 video soundtracks | Rights holders (e.g. Lahana radio, NC-licensed songs) or community recording |
| R-AU-012 | Sacred or ceremonial music never used out of context | D2§12; D3§10; D5§9; D6§6 | Done | Non-Newar recordings rejected; recording used only on its own topic | — |
| R-AU-013 | CC BY 4.0 Patan recordings on Freesound | D6§4 | Blocked-external | 5 items in `MEDIA_SOURCE_REGISTRY.json` `blockedOnCredentials` (Freesound login/API key) | Freesound account (free) |
| R-AU-014 | Audio quality judged by listening | D2§13, §17 | Blocked-human | None | Listening panel |
| R-AU-015 | Listening room | D4§6 | Done | `#/listen` (`ListenScreen`) | Only 2 recordings to listen to |

## 9. Films and cinematic stories (FM)

| ID | Requirement | Source | Status | Evidence | Gap / next action |
|---|---|---|---|---|---|
| R-FM-001 | Playable cinematic films | D2§10, §19; D3§9 | Done | 86 en (1.7 GB) and 86 ne (2.0 GB) 1080p H.264, render version 6 | — |
| R-FM-002 | Nepal Bhasa films | D2§19 | Blocked-human | None | Depends on R-NB-009 |
| R-FM-003 | Films in the pack languages, or the same story with that language's narration | D5§8, §12 | Partial | Pack languages play the scene player with their own narration and subtitles; films only offered when `films[lang]` exists (`src/screens/Story.tsx:48`) | Reasonable storage choice (R-OD-011); write it into the requirements as the accepted design |
| R-FM-004 | Story shape: strong opening, atmosphere, music, effects, subtitles, real ending | D2§10 | Partial | Fade in/out, crossfades, ducked bed, soft subtitles (`tools/film.py`) | No title sequence, no sound effects, no music |
| R-FM-005 | Several story styles (documentary, character, reconstruction, object, architecture, festival, food, music, lesson) | D2§10 | Partial | Every film uses the same photo + narration + crossfade template | Make templates by subject |
| R-FM-006 | Not a repetitive slideshow | D2§10; D3§12; D6§8 | Partial | Whole-picture pan/zoom; 208 of 373 scenes are drawings | The main visitor-facing quality gap; needs real footage and varied cutting |
| R-FM-007 | Real documentary footage inside the films | D3§12; D6§8 | Not started | `tools/film.py` uses photos and drawings only | Cut in the 3 clips where they fit; more footage needed (R-VD) |
| R-FM-008 | Characters inside the films | D3§12; D6§8 | Not started | No narrator/character in `tools/film.py` | — |
| R-FM-009 | Representative frames from every film inspected | D6§8 | Partial | No contact sheet or frame log for the 172 films found | Contact sheet per film (ffmpeg tile) plus a review note |
| R-FM-010 | Automated media check across the whole library | D6§8; D3§16 | Partial | ffprobe/loudness checks for authentic video and recordings (`production.mjs`); narration loudness check | No decode check of all 172 films recorded |
| R-FM-011 | Player: video, scenes, play/pause, replay, seek, speed, language, volume, subtitles, full screen, auto-return, recovery | D4§15 | Done | `src/screens/Story.tsx`, `src/ui/Viewer.tsx` (`SPEEDS`, `Seek`, `VolumeControl`, `mediaError`, auto-close 12 s after the end) | — |
| R-FM-012 | Text burned into films matches the language | D4§11; D5§15 | Done | Film labels come from the UI bundles per language (`tools/film.py` `_labels`) | — |
| R-FM-013 | Review of colour consistency, typography and emotional storytelling | D6§8 | Not started | No review recorded | Human review of a sample of films |
| R-FM-014 | Reconstructions clearly marked | D1§5; D2§7; D3§18; D5§7 | Done | "Artistic reconstruction" label on every drawing and film scene | — |
| R-FM-015 | Animated explanations: processions, preparation, construction | D1§5 | Partial | 570 SVG illustration files; `process-animation` format | Few are animated sequences |
| R-FM-016 | Every published story plays | D1§13; D3§18 | Done | Smoke test started 86/86 stories (2026-12-21) | Re-run on the current build |

## 10. Characters (CH)

| ID | Requirement | Source | Status | Evidence | Gap / next action |
|---|---|---|---|---|---|
| R-CH-001 | Family of 8 original characters with design specifications | D2§8; D3§13; D4§14 | Done | `content/characters/characters.json` (8 characters, dress sources) | — |
| R-CH-002 | Consistent face, age, clothing, ornaments, voice, personality | D2§8; D5§11 | Done | Spec plus one rig (`src/components/Narrator.tsx`) | — |
| R-CH-003 | Realistic stylised 3D or premium 2.5D, not cartoons | D2§8; D3§13; D4§14; D5§11 | Partial | Rigged 2.5D vector figures; realistic 3D documented as not achievable locally | Human judgement on quality; a commissioned illustrator could raise it |
| R-CH-004 | Blinking, breathing, gaze, expressions, gestures, walking, sitting, pointing, handling objects | D2§9; D4§14 | Partial | Breath, blink, gaze, nod, visemes | No walking, sitting, pointing or object handling |
| R-CH-005 | Accurate lip sync from alignment | D2§9; D4§14; D5§11 | Partial | 8 visemes driven by `timing.json` | Visemes come from word timings, not phonemes |
| R-CH-006 | Characters placed in photo and video settings | D3§13; D4§14; D5§11 | Partial | Shown over photos in the scene player and guides | Not in films |
| R-CH-007 | Conversations between characters | D2§9 | Not started | — | See R-NV-018 |
| R-CH-008 | Mascot branding and reusable character assets | D2§8; D4§3 | Partial | Brand mark; `#/characters` gallery | No mascot lock-up in the brand set |
| R-CH-009 | Dress and representation checked by the community | D2§8, §17 | Blocked-human | `research/CULTURAL_REVIEW.md` | Cultural committee |
| R-CH-010 | Characters act as guides | D4§14 | Done | `#/guides` (`GuidesScreen`) | — |
| R-CH-011 | Heavy animation prepared in advance; no real-time 3D | D4§14; D5§11 | Done | Light SVG rig only | — |

## 11. Interface and design (UI)

| ID | Requirement | Source | Status | Evidence | Gap / next action |
|---|---|---|---|---|---|
| R-UI-001 | A museum, not a website; photo-first premium design | D2§15; D4§1, §7 | Done | Redesign W9; screenshots in `reports/qa/screens-*.json` | Needs a design review by people |
| R-UI-002 | Brand set: primary, secondary, horizontal and mono logos, icon, adaptive icon, patterns, animated reveal | D4§3 | Done | `public/brand/` (logos in 3 variants × colour/mono, mark, patterns), `android/.../mipmap-anydpi-v26/ic_launcher.xml` with monochrome, reveal in `src/ui/Logo.tsx`/`Attract.tsx` | — |
| R-UI-003 | Splash screen | D4§3 | Partial | Web welcome/attract only; no Android splash theme found | Add a splash theme in `styles.xml` |
| R-UI-004 | Brand colours and central design tokens | D4§4 | Done | `src/design/tokens.css` | — |
| R-UI-005 | Typography for Nepal Bhasa, Nepali and English, bundled | D4§5 | Done | `public/fonts/NotoSansDevanagari.ttf`, `Eczar.ttf`, `NotoSans.ttf` | — |
| R-UI-006 | Fonts for CJK | D5§14 | Done | Subset fonts `public/fonts/packs/{ja,zh-Hans,zh-Hant}.woff2` | — |
| R-UI-007 | Fonts for Hangul, Arabic, Thai, Bengali (and Cyrillic checked) | D5§13, §14; D6§9 | Done | `public/fonts/packs/` subsets for Hangul (ko), Arabic, Thai, Bengali; Cyrillic covered by the base fonts; screenshots checked (ar right to left, th, bn) | — |
| R-UI-008 | All 29 visitor screens | D4§6 | Done | Routes in `src/App.tsx`: attract, welcome, chooser, home, explore, category/sub, topic, story, watch, photos, listen, timeline, calendar, map, architecture, music, food, clothing, language, script, play, quiz, guides, search, accessibility, about, credits, session warning, error panel | — |
| R-UI-009 | Home, back, language, volume and accessibility controls on every screen | D4§6 | Done | `Dock` in `src/App.tsx` | — |
| R-UI-010 | Large touch targets; no hover-only actions; no hamburger menu | D4§9 | Done | Screen QA `small` list empty (es/ne/new) | — |
| R-UI-011 | Main experiences within 2–3 touches | D4§9 | Done | Dock sections → room tabs | — |
| R-UI-012 | Little scrolling; paged browsing | D4§9 | Done | `usePages` in screens | — |
| R-UI-013 | 1920×1080 and other resolutions | D4§9 | Done | Screen QA at 1920×1080, 1080×1920, 390×844, ×1.3 | — |
| R-UI-014 | Living backgrounds, including looping background video | D4§7 | Partial | Pan/zoom living photos; attract can show videos | No looping background footage (little footage exists) |
| R-UI-015 | Attract mode: branding, video, photos, music, rotation, touch to begin, admin controls | D4§8 | Done | `src/screens/Attract.tsx`; Android `attractEnabled/Seconds/Sound/Volume/Sources` (`KioskConfig.java`) | — |
| R-UI-016 | Language chooser: native names, Nepal Bhasa first, search, groups, pages, large targets | D5§13; D6§9 | Done | `src/ui/Languages.tsx`; `scripts/qa/chooser.mjs`; `reports/screens/lang-*.jpg` | — |
| R-UI-017 | Right-to-left layout | D5§13; D6§9 | Partial | `src/styles/rtl.css`; logical CSS (only 4 intentional left/right rules: seek bar, map); Arabic screenshots `reports/screens/lang-ar-*.jpg` | No real Arabic content to test with (R-LG-005) |
| R-UI-018 | Adjustments by script: font sizes, line heights, wrapping | D5§13, §14; D6§9 | Partial | `src/design/names.css`, `src/styles/scale.css` | Checked only for es and pseudo-text |
| R-UI-019 | On-screen keyboards for each script | D5§13 | Partial | `src/i18n/keyboards.ts` (deva, latn, kana, hangul, arab, thai, beng, cyrl …); flow "search finds a topic with the on-screen keyboard" | Only Latin/Devanagari tested in flows |
| R-UI-020 | Changing language keeps the topic and playback position | D4§11; D5§12 | Done | Flows "changing language keeps the topic", "… the place in a story" | — |
| R-UI-021 | Language kept during a visit; Nepal Bhasa restored after reset | D6§9 | Done | `reset()` in `src/App.tsx`; flow "idle session warns, then resets everything" | — |
| R-UI-022 | No SaaS look, emoji, heavy gradients or glassmorphism | D2§15; D4§7 | Done | SVG icon set `src/ui/icons.tsx` | Needs human design review |
| R-UI-023 | No English text baked into images; labels placed by the app | D4§11; D5§15 | Done | `src/ui/Anatomy.tsx` places labels; numbered drawings | — |
| R-UI-024 | Every screen still looks right with longer translations | D5§13; D6§9 | Done | `screens.mjs` over all 49 routes in hi, zh-Hans, zh-Hant, ja, es, fr, it, pt, de, nl, ko, ru, id, vi, ar, th, bn (2026-12-23/24): clipped labels fixed (Cinema cards, explore tiles, guide names, dock labels with hyphenation); the remaining flags are scrolling lists (listen, anatomy) that are meant to scroll | — |
| R-UI-025 | About Jyapu Samaj, credits and an explanation of the languages | D4§6 | Done | `src/screens/About.tsx` (`AboutScreen`, `CreditsScreen`) | — |
| R-UI-026 | Error recovery screens | D4§6 | Done | `Recover`/`ErrorPanel`, `NotFound`, media error panel; flow "an unknown address offers a way home" | — |
| R-UI-027 | Offline heritage map | D4§6 | Done | `content/map/` (24 places, OSM ODbL basemaps), `#/map` | — |
| R-UI-028 | Jyapu Samaj's official emblem used only with permission | D4§3 | Blocked-human | Emblem not included (`docs/PRODUCTION_READINESS.md`) | Written permission |

## 12. Accessibility (AX)

| ID | Requirement | Source | Status | Evidence | Gap / next action |
|---|---|---|---|---|---|
| R-AX-001 | Text size | D4§9 | Done | 3 sizes in `AccessSheet` | — |
| R-AX-002 | High contrast | D4§9 | Done | Toggle; `reports/qa/screens-new-hc.json` | — |
| R-AX-003 | Captions | D4§9 | Done | Toggle drives VTT tracks | — |
| R-AX-004 | Reduced motion | D4§9 | Done | Toggle; no pan/zoom under reduced motion | — |
| R-AX-005 | Roles and labels for assistive technology | D4§23 | Done | role/aria on dock, sheets, switches | — |
| R-AX-006 | Descriptions of media for accessibility | D5§12 | Partial | Captions on photos and videos | No audio description |
| R-AX-007 | Accessibility settings localised | D5§13; D6§3 | Done | Through `t()` in 11 languages | — |
| R-AX-008 | Accessibility defaults in setup | D4§17 | Done | `setup_accessibility` in `SetupActivity.java` | — |
| R-AX-009 | Screen-reader (TalkBack) test | D4§23 | Not started | — | Emulator TalkBack pass |
| R-AX-010 | Audit against museum accessibility standards (contrast, sizes) | D4§2, §23 | Partial | `docs/ACCESSIBILITY_GUIDELINES.md` (19 lines) | No recorded contrast audit |

## 13. Games and activities (GM)

| ID | Requirement | Source | Status | Evidence | Gap / next action |
|---|---|---|---|---|---|
| R-GM-001 | Quiz bank linked to topics | D1§4, §6 | Done | 331 questions; every entity has at least one | — |
| R-GM-002 | Quizzes localised | D2§3; D5§4 | Partial | ne 331/331; 8 packs | No Nepal Bhasa (R-NB-007) |
| R-GM-003 | Cultural games | D4§6 | Done | match, memory, order, puzzle (`src/screens/Play.tsx`); flows for puzzle, order, memory, quiz pass | — |
| R-GM-004 | Language learning: vocabulary cards and pronunciation | D1§5; D4§6 | Partial | 397 vocabulary items; 118 with a Nepal Bhasa term and synthetic voice | No human pronunciation (R-NB-024) |
| R-GM-005 | Script tracing | D1§5 | Done | `#/script` tracing (`src/screens/Letters.tsx`) | Letter map needs expert review (R-NB-022) |
| R-GM-006 | Instruments played with real sounds | D1§5; D3§5 | Blocked-external | No instrument recordings | R-AU-002 |
| R-GM-007 | Architecture, food, clothing and music explorers | D3§5; D4§6 | Done | `src/screens/Experiences.tsx` | Content depth limited by photos and footage |
| R-GM-008 | Interactive lessons with hotspots | D2§10; D3§12 | Partial | 49 placed hotspots | R-CR-013 |

## 14. Search (SR)

| ID | Requirement | Source | Status | Evidence | Gap / next action |
|---|---|---|---|---|---|
| R-SR-001 | Every published topic searchable | D1§13 | Done | `public/data/search-index.json` 276 docs (190 topics + 86 stories) | File timestamp 2026-12-20 is older than `knowledge.json`; confirm `content:index` runs in `pipeline` |
| R-SR-002 | Alternative names, Nepal Bhasa terms and transliterations searched | D5§6 | Done | `names` field in `SearchScreen` (`src/screens/Discover.tsx`) | — |
| R-SR-003 | Search in the visitor's language | D5§4; D6§3 | Done | Visitor-language title and summary indexed at run time | Nepal Bhasa limited to 50 titles |
| R-SR-004 | On-screen search keyboard per script | D5§4, §13 | Done | `src/ui/Keyboard.tsx`; flow passes | — |
| R-SR-005 | A search index in each language pack | D5§16 | Done | Built at run time from the pack text (equivalent) | — |

## 15. Kiosk and Android security (KS)

| ID | Requirement | Source | Status | Evidence | Gap / next action |
|---|---|---|---|---|---|
| R-KS-001 | Native Android WebView wrapper | D4§16 | Done | `android/` (`KioskActivity`, `WebHost`, `ContentServer`); `app-debug.apk` built 2026-12-21 | — |
| R-KS-002 | Immersive full screen | D4§16 | Done | Immersive system-bar handling in the activity code | — |
| R-KS-003 | Device-owner provisioning | D4§16; D6§11 | Done | `DeviceAdmin.java`, `docs/ANDROID_KIOSK_PROVISIONING.md`; tested on emulators | On a real device: R-KS-024 |
| R-KS-004 | Lock-task mode; Home, Recents and notifications blocked | D4§16; D6§11 | Done | `startLockTask`, `setLockTaskPackages`, `setStatusBarDisabled` (`KioskPolicy.java`); tested on Android 14 and 9 emulators | — |
| R-KS-005 | Device restrictions (safe boot, users, USB file transfer, unknown sources, uninstall) | D4§16 | Done | `DISALLOW_*`, `setUninstallBlocked`, `setKeyguardDisabled` | — |
| R-KS-006 | Starts by itself after boot | D4§16; D6§11 | Done | `BootReceiver` (BOOT_COMPLETED), `addPersistentPreferredActivity` | — |
| R-KS-007 | Crash and boot recovery, watchdog | D4§16 | Done | `Watchdog.java`, `CrashLoop.java`, page heartbeat (`useHeartbeat`); emulator tests | — |
| R-KS-008 | Screen kept awake | D4§16 | Done | `FLAG_KEEP_SCREEN_ON`, `STAY_ON_WHILE_PLUGGED_IN` | — |
| R-KS-009 | Secure local configuration | D4§16 | Done | `KeystoreHmac.java`, `TextStore.java` | — |
| R-KS-010 | First-run setup wizard with all the listed fields | D4§17; D6§11 | Done | `SetupActivity.java`/`Forms.java`: place, display/resolution, orientation, language, volume, PIN, idle time, attract, accessibility, content check, kiosk mode | Setup offers en/ne as staff language only |
| R-KS-011 | No shared default PIN; secure PIN created at setup | D4§17, §18; D6§11 | Done | `PinVault.java` PBKDF2WithHmacSHA256; `PinPolicy.java`; `PinTest` 15/15 | — |
| R-KS-012 | Hidden 5-second logo press → native PIN keypad | D4§18 | Done | `AdminMark` in `src/App.tsx` → `requestAdmin()`; `PinActivity.java`; flow "holding the mark for five seconds asks the native app" passes | — |
| R-KS-013 | Lockout after failed attempts, session expiry, documented recovery | D4§18 | Done | `RateLimiter.java`, `AdminSession.java`; tested with a changed clock (`docs/KIOSK_SECURITY_ARCHITECTURE.md`) | — |
| R-KS-014 | PIN and confirmation before leaving kiosk mode | D4§18; D6§11 | Done | `exit_kiosk`/`exit_body` in `AdminActivity.java` | — |
| R-KS-015 | No PIN in JavaScript, static files or web storage | D4§18; CLAUDE.md | Done | Flow "the page holds no PIN, no admin screen and no way to unlock" passes | — |
| R-KS-016 | Admin dashboard (21 items, including brightness, schedule, coverage, storage, logs, integrity, USB, PIN change, restart, exit) | D4§19 | Done | `AdminActivity.java` strings: nav_display, nav_schedule, nav_coverage, library, diagnostics, log, verify, rollback, pin_change, restart_app, exit_kiosk; brightness in `BaseActivity.java` | Brightness on Rockchip HDMI untested |
| R-KS-017 | Admin kept apart from the visitor interface | D4§19 | Done | Native activities only | — |
| R-KS-018 | Session lifecycle: warning, continue, stop media, clear state, reset settings, back to attract; no reset during playback | D4§20; D6§11 | Done | `src/core/session.ts`; flows "no reset while a video plays", "no reset while narration plays", "idle session warns, then resets" | — |
| R-KS-019 | No visitor data kept | D4§20 | Done | `sessionStorage.clear()` on reset; no analytics | — |
| R-KS-020 | Opening schedule | D4§19 | Done | `core/Schedule.java` | — |
| R-KS-021 | Android unit tests | D4§25 | Done | `android/app/build/test-results`: 51 tests, 0 failures (ContentStore 20, KioskLogic 11, Pin 15, WebServing 5), 2026-12-22 | — |
| R-KS-022 | Emulator acceptance (Android 14, WebView 113; Android 9, WebView 66) | D6§11 | Done | `docs/KIOSK_SECURITY_ARCHITECTURE.md` "What was tested" | — |
| R-KS-023 | Exact acceptance checklist for the physical device | D6§11 | Done | `docs/PHYSICAL_DEVICE_ACCEPTANCE.md` (provisioning, PIN, lock task, boot, USB update, rollback, decode, heat, 8 h, staff languages A5); `KIOSK_DEPLOYMENT.md` points to it | Running it needs the device (R-KS-024) |
| R-KS-024 | Test on the real 32" Rockchip kiosk | D2§18; D4§22; D5§18; D6§11 | Blocked-external | Not tested: firmware, vendor navigation bars, HDMI, brightness, real USB drives, Android 8 and 10–13, operation over days | Hardware access (R-EXT) |
| R-KS-025 | Provision the real kiosk as device owner and set its PIN | D6§11 | Blocked-human | Needs a factory-reset device | Installer on site |
| R-KS-026 | Signed release APK | D4§25 | Blocked-human | Only `app-release-unsigned.apk` and `app-debug.apk` | Client-held release keystore |
| R-KS-027 | Hardware performance (decoding, heat, memory over days) | D2§18; D6§11 | Blocked-external | Desktop soak and CPU throttling only | R-KS-024 |

## 16. Content updates (CU)

| ID | Requirement | Source | Status | Evidence | Gap / next action |
|---|---|---|---|---|---|
| R-CU-001 | Versioned packages with integrity checks | D4§21 | Done | `manifest.json` with SHA-256 per file (`core/ContentManifest.java`) | — |
| R-CU-002 | Signed packages | D6§11 | Done | ECDSA P-256 (`PackageSignature.java`, `SHA256withECDSA`); key in `res/raw/content_signing_public.pem` | — |
| R-CU-003 | USB import with validation | D4§19, §21 | Done | `ContentTasks.java` (StorageManager volumes); emulator virtual USB, 95–506 MB packages | — |
| R-CU-004 | Automatic and manual rollback | D4§21; D6§11 | Done | Auto-rollback after 3 failed starts; `rollback` in admin; `ContentStoreTest` | — |
| R-CU-005 | Survives a power cut during import | D4§21 | Done | Active version switches only after a complete import; incomplete packages tested | — |
| R-CU-006 | Package build script | D4§21 | Done | `npm run kiosk:package` (`scripts/kiosk-package.mjs`) | — |
| R-CU-007 | Custody and offline backup of the signing key | D4§21 | Blocked-human | `android/keys/` gitignored; "must be backed up offline" | Client to name the key holder |
| R-CU-008 | Full 2.7 GB package on real USB and a real kiosk | D6§11 | Blocked-external | "Not tested" (`docs/CONTENT_UPDATE_GUIDE.md`) | R-KS-024 |

## 17. Offline, deployment and storage (OD)

| ID | Requirement | Source | Status | Evidence | Gap / next action |
|---|---|---|---|---|---|
| R-OD-001 | Works fully offline | D3§17; D4§21; D5§20; D6§10 | Done | Flow "works with the network cut after the first load"; service worker `scripts/pipeline/sw.mjs` | — |
| R-OD-002 | No remote fonts, CDNs, embeds or AI services | D3§17; D4§21 | Done | 0 `http(s)://` references in `src/`; fonts in `public/fonts/` | — |
| R-OD-003 | All media local | D3§17, §18 | Done | `public/media/` (films 3.7 G, narration 957 M, photos 819 M, video 128 M …) | — |
| R-OD-004 | Hardware-friendly H.264 | D4§22 | Done | High@4.1, CRF 23, ≤ 4.5 Mb/s | Confirm decoding on the device |
| R-OD-005 | Efficient audio formats | D4§22 | Done | AAC narration, Opus beds | — |
| R-OD-006 | Quality profiles (standard/economy) | D2§18; D3§17; D5§18 | Done | Low 352 MB / Balanced 788 / High 1258 / High + films 5265 (`reports/STORAGE_REPORT.md`); `quality()` in `src/components/media.tsx` | — |
| R-OD-007 | Lazy loading, selective preloading, memory cleanup | D4§22 | Done | Soak: 156 screens, heap growth 0.08 MB per cycle (`reports/qa/soak.json`, desktop) | — |
| R-OD-008 | Measured storage per profile and per language package | D5§18; D6§10 | Done | `reports/STORAGE_REPORT.md` (2026-12-23): about 105 MB per pack; the 9 missing packs are a projection only | — |
| R-OD-009 | Audit of large-media storage (about 4 GB of films in git) and a versioned asset store | D6§10 | Partial | 516 film files tracked in git; repo pack 4.63 GiB + 2.55 GiB loose objects; no LFS; storage report states each re-render adds about 4 GB to history | Recommend Git LFS or a release-asset store for films; migration needs explicit authorisation (R-EXT). No history rewrite |
| R-OD-010 | Shared visuals reused across languages | D5§12, §18; D6§10 | Partial | Pack languages reuse photos and drawings through the scene player; the en and ne films are two full renders (1.7 + 2.0 GB) | Consider one picture track with separate audio and subtitle tracks |
| R-OD-011 | Separate narration, subtitle and overlay packages per language | D5§12; D6§10 | Partial | Narration and subtitles in per-language folders | Film overlays are baked into each language's film |
| R-OD-012 | Smaller device image | D6§10 | Partial | JPEG + WebP both stored (853 MB) | Leave JPEGs off once WebP exists for all 530 photos (about 532 MB saved) |
| R-OD-013 | Kiosk deployment package and documents | D2§19; D4§25 | Done | `kiosk:package`, `production/KIOSK_DEPLOYMENT.md`, `docs/KIOSK_SETUP_GUIDE.md` | KIOSK_DEPLOYMENT §7 is stale (R-KS-023) |
| R-OD-014 | Android installation package | D4§25 | Partial | Debug APK (44 MB) and an unsigned release APK | R-KS-026 |
| R-OD-015 | Startup time and smoothness on the device | D4§22; D5§18 | Blocked-external | Not measured on hardware | R-KS-024 |
| R-OD-016 | Production build tested under realistic limits | D2§18 | Partial | `screens.mjs --cpu N` throttling; soak on desktop | Real device |
| R-OD-017 | Fonts subset and measured | D5§14 | Done | Pack fonts reduced to their own characters; fonts 6.0 MB in total | — |

## 18. Quality assurance (QA)

| ID | Requirement | Source | Status | Evidence | Gap / next action |
|---|---|---|---|---|---|
| R-QA-001 | Screenshots of every major screen | D2§17; D4§23 | Done | `scripts/qa/screens.mjs`: 49 routes per language (en, ne, new, es, pseudo xx, high contrast, portrait, ×1.3) | — |
| R-QA-002 | Visual test in every offered language | D5§13, §20 | Done | `screens.mjs` over all 49 routes in hi, zh-Hans, zh-Hant, ja, es, fr, it, pt, de, nl, ko, ru, id, vi, ar, th, bn (2026-12-23/24): clipped labels fixed (Cinema cards, explore tiles, guide names, dock labels with hyphenation); the remaining flags are scrolling lists (listen, anatomy) that are meant to scroll | Re-run after each pack change |
| R-QA-003 | Behaviour tests | D4§25 | Done | `reports/qa/flows.json`: 22/22 pass (2026-12-23) | — |
| R-QA-004 | Long-running stability | D4§23 | Partial | Desktop soak of 6 cycles (2026-12-21) | 8-hour run on the device |
| R-QA-005 | Pseudo-localisation for hard-coded text | CLAUDE.md; D5§13 | Done | `reports/qa/screens-xx.json` | — |
| R-QA-006 | Every route checked on the current build | D1§13; D5§20 | Partial | Last readiness report 2026-12-21 (with a speaking-rate FAIL, since fixed) | Re-run `production:verify` |
| R-QA-007 | Separate review statuses for cultural, language, visual, audio and technical quality, with no invented scores | D2§17 | Partial | `verification`, `confidence`, translation status, photo `reviewNote`, narration loudness | No combined per-dimension status table; nothing invented |
| R-QA-008 | Automated audio checks | D2§13, §17 | Done | Loudness and true peak re-measured on delivered files | — |
| R-QA-009 | Automated image checks | D2§17; D3§16 | Done | Low-res, soft and duplicate flags | — |
| R-QA-010 | Character identity and dress accuracy reviewed | D2§17 | Blocked-human | — | R-CH-009 |
| R-QA-011 | Kiosk performance measured | D2§17 | Blocked-external | — | R-KS-024 |
| R-QA-012 | Known screen defects fixed | D4§23 | Done | Credits card overflow fixed (`discover.css`, 2026-12-23); `credits`, `credits/photos` show no findings in any language | — |
| R-QA-013 | Repository hygiene | D6§12 | Partial | Empty pack folders tracked in git: `content/translations/packs/{es Automático, fr Auto, hi स्वतः, it Automatico, ja 自動, pt Automático, zh-Hans 自动}/strings.json` (`strings: {}`) | Remove (needs a commit) and find the script that writes them |
| R-QA-014 | Human review of visuals and listening | D2§17 | Blocked-human | — | Review panel |
| R-QA-015 | Passing tests are not treated as product readiness | D4§23; D6§1 | Done | This matrix separates technical from content/human status | — |

## 19. Documentation and process (DOC)

| ID | Requirement | Source | Status | Evidence | Gap / next action |
|---|---|---|---|---|---|
| R-DOC-001 | The 19 design and kiosk documents | D4§24 | Done | All present in `docs/` | `ICONOGRAPHY_GUIDELINES.md` (9 lines) and `ANIMATION_GUIDELINES.md` (14) are thin |
| R-DOC-002 | Voice evaluation report, pronunciation dictionary, provenance registry, QA report | D2§19 | Done | `production/VOICE_EVALUATION_REPORT.md`, `docs/NEPAL_BHASA_PRONUNCIATION_REGISTRY.json`, `manifests/MEDIA_PROVENANCE.json`, `docs/DESIGN_QA_REPORT.md` | — |
| R-DOC-003 | Honest, current readiness report | D4§24; D5§20 | Partial | `docs/PRODUCTION_READINESS.md` (2026-12-23) still says "Nepali being re-rendered" (86 ne films exist); `reports/PRODUCTION_READINESS.md` dated 2026-12-21 | Refresh both |
| R-DOC-004 | Progress saved across sessions | D2§20; D5§21; D6§12 | Done | `production/PROGRESS.md` | W10 line out of date (ne films finished) |
| R-DOC-005 | CLAUDE.md updated for the multilingual work | D5§21 | Done | `CLAUDE.md` Languages section | — |
| R-DOC-006 | Master product requirements, storytelling architecture and audio production specifications | D5§21 | Partial | `docs/AUDIO_GUIDELINES.md`, `content/schema/`; no storytelling-architecture document; this matrix serves as the requirements list | Write `docs/STORYTELLING_ARCHITECTURE.md` |
| R-DOC-007 | Requirements traceability matrix | D6§1 | Done | This file | Keep updating it |
| R-DOC-008 | External dependencies in one list | D6§12 | Done | Section "External dependencies" below | — |
| R-DOC-009 | `main` untouched; work on redesignv2 | D6§12; CLAUDE.md | Done | `main` at b39b7bae "Return main to the previous design"; current branch redesignv2 | — |
| R-DOC-010 | Work committed in verified milestones | D6§12 | Done | e.g. "Story films re-rendered without depth parallax, part 1–10 of 10" | — |

## 20. Museum collection (MC)

Added 2026-12-25 at the project owner's request: the Jyapu Samaj Museum's own online catalogue (https://museum.jyapusamaj.org.np/) becomes the kiosk's main feature.

| ID | Requirement | Source | Status | Evidence (inspected 2026-12-25) | Gap / next action |
|---|---|---|---|---|---|
| R-MC-001 | Every object and field of the museum catalogue in the kiosk | Owner 2026-12-25 | Done | `content/collection/objects.json`: 489 of the 489 objects the catalogue states, with accession no., material, measurement, weight, condition and description where the catalogue has them; 1,046 photographs (44 objects have none in the catalogue) | Refresh with `scripts/media/jyapu-museum.mjs` when the museum adds objects (`docs/CONTENT_UPDATE_GUIDE.md`) |
| R-MC-002 | The collection is the main highlight | Owner 2026-12-25 | Done | First dock section after Home; the home hero opens on a museum object and alternates objects with topic scenes; a wide collection card leads the journeys (`src/screens/Home.tsx`, screenshots `reports/screens/home-*.jpg`) | — |
| R-MC-003 | Text shown as the museum wrote it, with its real language named | CLAUDE.md; D6§2 | Done | Nepali and the museum's English gloss split mechanically, never rewritten; Nepali is labelled Nepali (never Nepal Bhasa) with the fallback note in Nepal Bhasa and pack languages; object names are shown untagged because the catalogue mixes Nepal Bhasa and Nepali names | — |
| R-MC-004 | Photographs whole, never cropped or stretched | D6§7 | Done | `object-fit: contain` on every collection picture; WebP derivatives keep the aspect ratio (`scripts/pipeline/collection.mjs`); checked on screenshots | — |
| R-MC-005 | Online resources while the kiosk stays offline | Owner 2026-12-25; CLAUDE.md | Done | A scannable code for every object's online record and for the catalogue (`media:qr`, 489 + 1 codes) | — |
| R-MC-006 | Audio for every object | Owner 2026-12-25 | Partial | Synthetic readings of the catalogue's own text, labelled, for every object that has text: English 279 of 279 objects with an English description; Nepali 476 of 476 (ngo-nepali-tts-v1, finished 2026-12-28, 0 rate-check failures; runner `tools/narrate-collection.sh`); 13 objects have no catalogue text and so no reading; Whisper read-back CER en 0–0.07, ne 0.14–0.51 on samples, the errors mostly in Nepal Bhasa object names | Native listening check of the Nepali readings, especially the object names (dependency 2); no recordings of the objects exist |
| R-MC-007 | Video for objects | Owner 2026-12-25 | Partial | The museum has no video. Object pages link to related topics' story films and licensed footage, on an exact-name match only: 11 objects linked (`production/COLLECTION_TOPIC_LINKS.md`), 8 wrong matches blocked (`content/collection/link-overrides.json`) | A reviewer to confirm links and suggest more; footage of objects in use would need field production (dependency 9) |
| R-MC-008 | Search finds museum objects | D4 | Done | `SearchScreen` scores object names, materials and descriptions in Nepali and English | — |
| R-MC-009 | Catalogue text in the pack languages | D5 | Not started | Pack visitors see the museum's English gloss, labelled; 24 interface strings drafted in all 17 packs | AI drafts of the English glosses (about 600 short strings), labelled as drafts |
| R-MC-010 | Nepal Bhasa descriptions of the objects | CLAUDE.md | Blocked-human | The catalogue has none; we may not write Nepal Bhasa | Nepal Bhasa translator (dependency 1) |
| R-MC-011 | Permission to show the museum's catalogue text and photographs | D6§4; CLAUDE.md (media rules, Jyapu Samaj identity) | Blocked-external | Used at the project owner's request; the website states no licence; recorded as `permission-pending` in the data and in Credits | Written permission from Jyapu Samaj (dependency 20) |
| R-MC-012 | Object-to-topic links and doubtful names reviewed | D6§1 | Blocked-human | 11 links listed for review; the iron ताः objects were unlinked from the cymbals topic as doubtful | Someone from the museum or the cultural committee (dependency 6) |

## External dependencies

These are the only things that software work cannot supply. Everything else in this matrix can go ahead without them.

| # | What is needed | From whom | Why | Unblocks |
|---|---|---|---|---|
| 1 | Nepal Bhasa translation of the interface (about 213 strings), 140 titles, 190 summaries, 86 stories (373 scenes) and 331 quiz questions, checked by a second reader | Nepal Bhasa translator (Patan usage preferred) and a reviewer | The rules forbid inventing Nepal Bhasa; no machine translation is reliable enough to publish | R-NB-003…007, R-SR-003, R-GM-002 |
| 2 | Nepal Bhasa narration recorded with written consent, plus pronunciation of the 114 registry terms | Native speakers from Lalitpur, with consent forms | The synthetic voice is unverified and non-commercial; human pronunciation examples do not exist anywhere openly | R-NB-009, R-NB-010, R-NB-024, R-FM-002, R-GM-004 |
| 3 | A decision on whether the kiosk counts as non-commercial use, which the CC BY-NC Nepal Bhasa voice requires | Client (Jyapu Samaj) | Licence condition | R-NB-019 |
| 4 | Review of all Nepali drafts | Nepali editor | All AI drafts | R-LG-011 |
| 5 | Review of each pack language (hi, zh-Hans, zh-Hant, ja, es, fr, it, pt; later the other 9) | One native reviewer per language | AI drafts are labelled "draft" until a named person approves them | R-LG-010, R-LG-024 |
| 6 | Cultural review: facts, the 16 topics marked "requires cultural review", sensitive or sacred items, character dress, the open source questions | Jyapu Samaj cultural committee | Community authority over its own heritage | R-CR-034, R-CR-035, R-CH-009, R-QA-010 |
| 7 | Checking doubtful photo identifications | Someone who knows Patan's sites and rites | `production/PHOTO_REVIEW_QUEUE.md` | R-PH-018 |
| 8 | Review of the Devanagari-to-Prachalit letter map and Ranjana use | Nepal Lipi / Ranjana script expert | Letter-by-letter mapping is not a spelling authority | R-NB-022, R-GM-005 |
| 9 | One or two days of field production with Jyapu Samaj, under consent and the community's rules on private or sacred rites. Filming: Rato Machhindranath Jatra (seasonal), another jatra, cooking (e.g. yomari, samay baji), dressing in haku patasi, crafts (metal, wood, pottery), agriculture, Patan dances, a bahal walkthrough. Recording: dhime and single instruments, courtyard, field and kitchen ambience. Photos for the 25 topics without a cover and the scenes that can be photographed | Jyapu Samaj with a camera and sound operator | No openly licensed material exists for these (searches in `manifests/MEDIA_SOURCE_REGISTRY.json`, `research/staging/photo-gaps-*.json`) | R-VD-002…011, R-AU-001…004, R-AU-011, R-PH-002…005, R-FM-006, R-FM-007, R-GM-006 |
| 10 | Permission from rights holders for known footage and music (e.g. Lahana radio, NC-licensed songs) | Rights holders, approached by the client | Not licensed for redistribution | R-AU-011, R-VD-006, R-VD-007 |
| 11 | A free Freesound account (5 CC BY 4.0 Patan recordings) and an Openverse API key (needs an e-mail registration) | Client or project owner | Authorised access needs credentials; the agent may not register accounts under someone's identity | R-AU-013, R-PH-021 |
| 12 | Written permission to use the Jyapu Samaj emblem | Jyapu Samaj | Official identity is kept separate | R-UI-028 |
| 13 | Access to the real 32" Rockchip kiosk: model, Android and WebView versions, a factory reset for device-owner provisioning, an installer for a full-day test, and real USB drives | Client / installer | Decoding, heat, touch, vendor navigation bars, brightness and USB cannot be emulated | R-KS-024, R-KS-025, R-KS-027, R-CU-008, R-OD-015, R-QA-004, R-QA-011 |
| 14 | Custody of the release keystore and the content-signing private key, with an offline backup | Client (named key holder) | Signing proves where updates come from; a lost key means reinstalling every kiosk | R-KS-026, R-CU-007 |
| 15 | Authorisation to move films to Git LFS or a release-asset store (and the hosting choice or cost). No history rewrite or deletion without it | Repository owner | Each re-render adds about 4 GB to the repository | R-OD-009 |
| 16 | A listening and viewing panel: naturalness, cultural-term pronunciation, 148 low-confidence alignments, a sample of films | Native listeners per language, one design reviewer | Naturalness and correctness cannot be scored automatically, and no score may be invented | R-NV-009, R-NV-015, R-ST-003, R-FM-013, R-QA-014 |
| 17 | Policy decision: may staff change the default visitor language away from Nepal Bhasa in setup? | Client | D4 asks for a configurable default; D5/D6 require Nepal Bhasa for every new session | R-NB-001 |
| 18 | Bengali voice only: a Bengali listener to judge the VoxCPM2 trial, or, if it fails, another licensed offline voice. No paid service is needed for the other 8 languages (VoxCPM2 passed) | A Bengali speaker | Read-back could not confirm Bengali | R-NV-007 |
| 19 | About 14 GB of free memory for roughly 60 hours of narration (8 languages × 563 clips): close the virtual machine and the Android emulator on this Mac during the run, or run `tools/narrate-langs.sh` on another Apple-silicon Mac or a CUDA machine | Project owner | VoxCPM2 thrashes in swap and fills the disk otherwise (measured 2026-12-24) | R-LG-005, R-NV-007 |
| 20 | Written permission from Jyapu Samaj to show the museum catalogue's text and photographs in the kiosk (the website states no licence) | Jyapu Samaj (museum) | The kiosk distributes the catalogue; public access is not a licence | R-MC-011 |
