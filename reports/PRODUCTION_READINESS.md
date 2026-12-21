# Production readiness

Generated 2026-12-21.

## Automated acceptance criteria

| Criterion | Status |
|---|---|
| Every published topic reachable (route + category + search) | pass |
| Every research finding traced to an outcome | pass |
| Every exclusion has a documented reason | pass |
| Every published claim has source references | pass |
| Every published category has ≥3 topics | pass |
| Every story playable (all scenes have picture + English narration) | pass |
| Every required multimedia asset exists | pass |
| Every photograph has licence + source provenance | pass |
| Narration loudness within spec | pass |
| Every narration clip within the speaking-rate bounds for its language (no dropped or rushed words) | FAIL |
| Every rendered film has a WebVTT subtitle track | pass |
| Schema-valid repository | pass |
| Production build + offline service worker + browser smoke test | pass |
| No sample/placeholder data (all entities sourced) | pass |
| Sensitive/sacred items held back from publication | pass |

## Production metrics

| Measure | Value |
|---|---|
| Narration clips (new / ne / en) | 156 (9 min) / 136 (37 min) / 563 (147 min) |
| Nepali narration progress | 136 of 563 clips; 48 awaiting regeneration (speaking rate out of bounds) |
| Forced-alignment subtitles (aligned / low-confidence) | new 156 / 80, ne 133 / 76, en 563 / 0 |
| Story scenes with an authentic photograph | 151 of 373 (others use the topic's photographs or a labelled reconstruction) |
| Images (artwork reproductions / museum objects / documented gaps) | 414 (15 / 9 / 70) |
| Story films, 1080p (new / ne / en) | 0 / 0 / 86 of 86 |
| Ambient beds / licensed recordings | 4 original synthetic / 1 |
| Topics with an authentic photograph (MEDIA_COVERAGE_REPORT) | 154 of 190 (35 documented gaps, 1 artwork/object only) |
| Authentic audio / video / human pronunciation (topics) | 4 / 3 / 0 |
| Image quality flags for review (low-res / soft / same-file reuse groups) | 16 / 3 / 47 |

## Smoke test

Passed: 323 routes visited in headless Chrome, 86 stories started, 0 console errors.

## Human acceptance requirements (not automatable; none claimed)

| Requirement | State |
|---|---|
| Native-speaker verification of Nepal Bhasa text and narration | NOT DONE — required before public release |
| Native review of Nepali draft translations and narration | NOT DONE — required before public release |
| Community cultural review (Jyapu Samaj / Newa experts) | NOT DONE — see research/CULTURAL_REVIEW.md |
| Human listening test of voices (naturalness) | NOT DONE — no automated score was fabricated |
| Test on the actual 32" Rockchip kiosk | NOT DONE — only CPU-throttled desktop Chrome tested |
| Commercial use of Nepal Bhasa audio | BLOCKED — mms-tts-new is CC BY-NC; replace for commercial deployment |
| Photograph identification review | NOT DONE — production/PHOTO_REVIEW_QUEUE.md lists every doubt, non-Patan instance and review correction |
| Licensed recordings of Newar music / instruments | PARTIAL — 2 Lalitpur music videos (dhime, bansuri) with sound; no recordings for the other instruments. Commons, Internet Archive and Openverse surveyed (manifests/MEDIA_SOURCE_REGISTRY.json); compatible items are only behind Freesound login (credentials needed) or need the rights holder's permission (Lahana radio, NC-licensed songs). Field recordings with the community would be the authentic replacement |
| Authentic video of festivals and dances | NOT AVAILABLE — only two openly licensed Newar music clips from Lalitpur were found (bundled on the dhime, bansuri and music topics); no festival or dance footage with a compatible licence |
| Human Nepal Bhasa pronunciation recordings | NOT AVAILABLE — no Lingua Libre Nepal Bhasa recordings; vocabulary audio is synthetic and labelled |

**Verdict:** technically complete for an internal / pilot install; **not cleared for public release** until the human requirements above are met.
