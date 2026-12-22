# Media round 3: replacing drawings and synthetic media with authentic, licensed material

Goal: wherever a real photograph, film or recording exists under a usable licence, the kiosk shows it instead of a drawing or synthetic sound. Where none exists, the gap is recorded honestly and the labelled drawing stays.

## Allowed sources (official APIs, no key, no login)
- Wikimedia Commons: `scripts/media/commons.mjs` (photos), `scripts/media/commons-audio.mjs` (sound). Search more deeply than earlier rounds: structured "depicts" data (`haswbstatement:P180=Q…`, find the Q-id on Wikidata), category trees, Nepali (Devanagari) and Nepal Bhasa search terms, alternative spellings (e.g. Dhimay/Dhime, Pyakhan/Pyakhaan, Jatra/Yatra), place names (Patan, Lalitpur, Yala, Kirtipur, Khokana, Bungamati, Thecho, Bhaktapur, Kathmandu).
- Museum open access with CC0 images: `scripts/media/museum.mjs` (Art Institute of Chicago, Cleveland). The Metropolitan Museum API (`https://collectionapi.metmuseum.org/public/collection/v1/`, no key, `isPublicDomain: true` only) may be added to that tool.
- Internet Archive (`https://archive.org/advancedsearch.php`, `https://archive.org/metadata/<id>`): only items whose `licenseurl` is CC0, public domain, CC BY or CC BY-SA.
- Openverse: anonymous searches are limited to 10 a day; do not use it.
- Not allowed: YouTube, Facebook, Instagram, TikTok, Pinterest, stock sites, news photos, anything behind a login, anything whose licence is not stated on the source page. Do not bypass any restriction.

## Licences
Only CC0, public domain, CC BY, CC BY-SA (any version). Reject NC, ND, GFDL-only, "all rights reserved", "used with permission", unknown. The licence must be stated by the source for that exact file.

## Identification (most important)
A file is used for a topic only if its title, description, categories, "depicts" data or the uploader's text says it shows that very thing (the festival, dance, dish, instrument, place). A generic picture that only looks similar is not used: no "a Nepali drum" for the dhime, no "Kathmandu street" for a Patan scene, no Hindi wedding for a Newar wedding. Record the reason in `--evidence`. Captions say only what is really there, including the place (Bhaktapur is not Patan). If in doubt, list it in `production/PHOTO_REVIEW_QUEUE.md` and do not use it.

## People, sacred and private
- No children as the subject of a private rite (Ihi, Bahra, Janko of a child), no private funerals, no restricted rites or secret shrine interiors (research/RESEARCH_PROTOCOL.md rule 4).
- Public festivals and processions photographed in public are fine.
- Sacred or ceremonial music is attached only to its own topic, never used as background elsewhere.

## Where records go
- Photos: `research/staging/photos-<domain>.json` (written by the tools; `--role hero|gallery|story`, `--scene <story audio id>` for a story scene).
- Gaps (searched, nothing usable): `research/staging/photo-gaps-<domain>.json`, `{ "entityId", "searched": [...], "reason" }`.
- Video: `research/staging/video-<domain>.json` in the same format as `video-commons.json` (original kept in `production/video-src/`, `originalFile`, `originalSha256`, licence, creator, sourceUrl, `entityIds`, place, recorded, description, permissions).
- Sound: `research/staging/audio-<domain>.json` in the same format as `audio-fieldrec.json` (original in `production/audio-src/recordings/`).

## Budget and machine
Disk is tight: at most 1.5 GB of new originals per agent. Video: prefer short clips (≤ 4 min) and ≤ 1080p originals. Run one ffmpeg or ImageMagick job at a time, and keep requests polite (one at a time, retry slowly on errors). Another heavy job (narration) is running on this machine.

## Do not
Edit app code, pipeline code, translations or other agents' staging files. Do not run `npm run build` or the whole pipeline.
