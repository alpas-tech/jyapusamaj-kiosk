# Device storage

Generated 2026-12-23 by `node scripts/run.mjs storage:report` from the files on disk. Sizes in MB (10^6 bytes).

## Profiles

| Profile | MB | Contents |
|---|---|---|
| Low | 362 | app, data, small photos, drawings, map, codes, beds, recordings, narration in Nepal Bhasa, Nepali and English |
| Balanced | 833 | Low + large photos + authentic video |
| High | 1354 | Balanced + full-resolution photos |
| High with rendered films | 5361 | High + the English and Nepali story films (4007 MB) |
| Each pack language | about 105 | measured mean of the produced packs: narration 104 + text 1.3 |
| All produced pack languages | 736 | hi, zh-Hans, zh-Hant, ja, es, fr, it, pt |
| Projection: the 9 languages not produced yet | 945 | ko, de, ru, ar, th, bn, vi, nl, id (projection from the measured mean, not a measurement) |

Story films are optional: the story player plays the same story in every language from the shared photographs, with that language's narration and subtitles, so a language needs no film of its own. Rendered films exist only for English and Nepali.

## Parts

| Part | MB | Files |
|---|---|---|
| app | 4.2 | 14 |
| fonts | 6.0 | 23 |
| data | 7.4 | 3 |
| photosSmallWebp | 44 | 528 |
| photosLargeWebp | 152 | 528 |
| photosMasterWebp | 221 | 528 |
| photosSmallJpg | 48 | 530 |
| photosLargeJpg | 184 | 530 |
| photosMasterJpg | 300 | 530 |
| illustrations | 2.0 | 570 |
| map | 1.0 | 2 |
| qr | 3.1 | 1278 |
| beds | 5.8 | 4 |
| recordings | 3.7 | 2 |
| video | 135 | 9 |

## Languages

| Language | Text pack MB | Narration MB | Rendered films MB |
|---|---|---|---|
| new | in the core data | 7.5 | — |
| ne | in the core data | 115 | 2150 |
| en | in the core data | 114 | 1858 |
| hi | 2.3 | 121 | — |
| zh-Hans | 1.1 | 88 | — |
| zh-Hant | 1.1 | 88 (shared with zh-Hans) | — |
| ja | 1.3 | 123 | — |
| ko | not produced | not produced | — |
| es | 1.2 | 96 | — |
| de | not produced | not produced | — |
| fr | 1.3 | 100 | — |
| it | 1.2 | 104 | — |
| pt | 1.2 | 93 | — |
| ru | not produced | not produced | — |
| ar | not produced | not produced | — |
| th | not produced | not produced | — |
| bn | not produced | not produced | — |
| vi | not produced | not produced | — |
| nl | not produced | not produced | — |
| id | not produced | not produced | — |

## Findings

- Photos are stored twice, as JPEG and WebP (949 MB in all). 528 of 530 photos have WebP files; the others show the JPEG. On the kiosk (Android WebView, which decodes WebP) the JPEGs are needed only where WebP is missing, so generating the missing WebP files and leaving the JPEGs out of the device image would save about 532 MB.
- The rendered films are 4007 MB, more than everything else together, and every re-render adds the same amount again to the git history.
