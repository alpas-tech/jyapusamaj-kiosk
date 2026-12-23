# Media storage and distribution

Measured sizes are in `reports/STORAGE_REPORT.md` (`node scripts/run.mjs storage:report`). This page explains the design and what still needs a decision.

## How a language gets its film without a video file

The story player is the film. It shows the shared photographs and plays the story in the visitor's language, with that language's narration, word-timed subtitles and narrator. Every language therefore has its story films. Each language adds only its narration and text, about 105 MB.

Rendered MP4 films exist for English and Nepali (4.0 GB together). They are optional:
- In Cinema, a story card opens the rendered film only when one exists in the visitor's language. Otherwise it opens the story player.
- In a story, the "Story film" button appears only when a film exists in the visitor's language. A Spanish visitor no longer gets a Nepali film with a note.

One video track cannot be shared between the languages of a rendered film. Each scene lasts as long as its narration in that language, and so does the whole film. Sharing pictures across languages is exactly what the story player does.

## Device images

Packages are signed, content-addressed and checked file by file on the kiosk (`docs/CONTENT_UPDATE_GUIDE.md`). Two options choose what goes on the device:

| Option | Leaves out | Also needed |
|---|---|---|
| `--no-films` | `media/films/` | Build the data first with `KIOSK_FILMS=none node scripts/run.mjs content:integrate && npm run build`. The package refuses data that still lists films |
| `--webp-only` | JPEG photo files that have a WebP twin | Nothing. The Android WebView shows the WebP files; every photo has WebP since 2026-12-23 |

Test package (2026-12-23): `--no-films --webp-only` gave 19,199 files and 1.56 GB, with the 8 pack languages included. Signature and every hash checked. The full package with films is about 5.5 GB.

**Recommended kiosk image:** `--no-films --webp-only`, with the English and Nepali films as an optional second package for kiosks with room.

## The git repository

- `.git` is about 7 GB. The rendered films are committed, and each re-render of every film adds about 4 GB more history.
- Not done, because it needs your permission:

| # | Change | Effect | Destructive? |
|---|---|---|---|
| 1 | Stop tracking `public/media/films/` (`git rm --cached`, add to `.gitignore`) and publish films as signed packages (GitHub Release assets: 2 GB per file, so one asset per language) | Future re-renders cost nothing in git; the files in history stay | No. Old commits keep the films |
| 2 | Move films (and maybe narration) to Git LFS | Smaller clones | No, but GitHub LFS has storage and bandwidth limits and costs past the free tier |
| 3 | Rewrite history to remove old film versions (`git filter-repo`) | `.git` would drop by several GB | **Yes.** Every clone must be replaced. Only with explicit approval |

Until you decide, films are re-rendered only when their content changes, and are pushed in parts of 450 MB or less.

## Offline

Nothing here adds anything online. Packages travel on USB or are downloaded on a computer, never by the kiosk at run time.
