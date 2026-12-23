# Production readiness

**Verdict (2026-12-23): ready for a supervised pilot. Not ready for public opening.** The software is complete enough to judge; the missing parts need people, permissions or the real device. Numbers update in [reports/PRODUCTION_READINESS.md](../reports/PRODUCTION_READINESS.md).

## Must be done before opening
| # | What | Who | Why it cannot be done by software |
|---|---|---|---|
| 1 | Translate and check Nepal Bhasa: interface, titles, summaries, stories | Nepal Bhasa translator and a second reader | No dependable machine translation exists; inventing text would be false |
| 2 | Record Nepal Bhasa narration | Native speakers, with written consent | Present voice is synthetic, unverified and licensed for **non-commercial** use only |
| 3 | Check the Nepali drafts | Nepali editor | AI drafts, none reviewed |
| 4 | Check facts, dress of the characters, and what may be shown | Jyapu Samaj cultural committee | Community authority. Worklist: `research/CULTURAL_REVIEW.md` |
| 5 | Check doubtful photo identifications | Someone who knows the places | `production/PHOTO_REVIEW_QUEUE.md` |
| 6 | Test on the real 32-inch Rockchip kiosk for a full day | Installer | Video decoding, heat, touch and WebView version differ by device |
| 8 | Review each pack language before it is offered as reviewed | A native speaker per language | Pack text is an AI draft; the app labels it "draft translation" until a named reviewer signs it off |
| 7 | Provision the kiosk as device owner and set the PIN | Installer | Lock-down needs a factory-reset device |

## Missing content
| Wanted | State |
|---|---|
| Nepal Bhasa interface | 22 of 220 strings; the rest show Nepali, labelled |
| Nepal Bhasa titles | 50 of 190 topics; an opening paragraph on 42 |
| Nepali narration | 563 of 563 clips: synthetic Nepali voice of AI-drafted text, labelled, not reviewed |
| Story films | The story player plays every story in every offered language from the shared photographs. Rendered films: English 86, Nepali 86; Nepal Bhasa none (needs human narration) |
| Authentic photographs | 165 of 190 topics have a real cover photo; 165 of 373 story scenes. The rest show a labelled drawing. Gaps and the searches tried are in `research/staging/photo-gaps-*.json` |
| Authentic video | 2 Newar music clips from Lalitpur and 1 Kartik Naach performance (CC BY 2.0). No other festival, dance, cooking or craft video with a usable licence was found |
| Recordings of single instruments | None verified. The app says so and stays silent |
| Field recordings | 1: metal workers in Boudha (public domain), on the repoussé page only. Story backgrounds are synthetic and labelled: no licensed Patan festival recording exists online |
| Human pronunciation of words | None |
| Other languages | Packs with every string, narration and subtitle pass the gate and can be offered; see `production/LANGUAGE_COVERAGE.md` (generated, never edited by hand) |

The quickest remedy for the last four is one or two days of filming and recording with Jyapu Samaj.

## Licences to respect
- Photographs: credit is shown in the app and must remain. Share-alike terms apply to changed versions.
- Map: © OpenStreetMap contributors, ODbL.
- Nepal Bhasa voice: CC BY-NC 4.0. Remove or replace before any commercial use.
- Jyapu Samaj's emblem is not included and needs written permission.
