# Photo curation protocol (W1)

Goal: authentic, licence-verified photographs for each published topic, with full provenance. Use them in place of
generated SVG illustrations wherever a real photo exists.

## Tool
`node scripts/media/commons.mjs` (run from the project root):
- `cats "<terms>"` finds Commons category names. Categories give much better results than free-text search.
- `find <entityId> "<terms>" [--cat "Category:X"] [--limit 24]` writes build/commons/<entityId>/candidates.json and
  contact-sheet.png. **Open the contact sheet with the Read tool and look at it** before selecting anything. Numbers on the
  sheet are candidate `n`. Only licence-compatible files are listed (CC0 / PD / CC BY / CC BY-SA); everything else is
  rejected automatically. Do not try to bypass the filter.
- `select <entityId> <n> --role hero|gallery|story --domain <yourDomain> --caption "..." --location "..." --evidence "..." [--scene <audioId>]`
  downloads the file, makes local derivatives and appends a provenance record to research/staging/photos-<domain>.json.

## Rules
1. **Correct identification is mandatory.** Select a file only when its Commons title, description or category *and*
   the picture itself both show it depicts this topic. Put that justification in `--evidence`, for example "Commons
   category 'Krishna Mandir, Patan'; octagonal stone shikhara visible". When unsure, do not select.
2. **Prefer Patan (Lalitpur)**, then other Newar towns in the Kathmandu Valley. Never use a non-Newar or non-Nepali
   substitute. Generic Hindu or Buddhist imagery from India and similar sources is not acceptable. If only a Kathmandu or
   Bhaktapur example exists, use it and state that in `--location` and the caption. For a festival, a Kathmandu instance
   is acceptable only if the caption says so.
3. **Captions must be factual.** Base them only on the Commons description and the topic entity; add nothing invented.
   Keep them to 140 characters or fewer, in English.
4. **Respect sacred contexts.** Do not select photos of restricted or secret rites, or of inner sanctums where
   photography is forbidden. Avoid close-ups of private mourning (death rituals) and avoid images that mock or exoticise
   people. Public festivals, street processions, exteriors and museum objects are fine.
   **Children:** do not select close or identifiable images of a specific child in a private rite of passage (Ihi,
   Bahra/gufa seclusion, Bare chuyegu, Kayta) or in a ritual office, and never put a minor's personal name in a caption
   (the Patan Kumari is captioned by office, not name). Crowds at public festivals are fine. (Added at review, 2026-12-20.)
5. **Quality.** Pick sharp, well-exposed images with the subject clearly visible. Prefer landscape for hero images (16:9
   screens). Avoid watermarks, borders, collages and heavy filters.
6. **Quantity per published entity:** 1 hero, plus 0–3 gallery images. For entities with a story, also aim for one
   `--role story --scene <audioId>` image per scene, where the scene's content can be matched truthfully. Reusing the
   hero for a scene is allowed. Scene audioIds are in content/stories/story-<x>.json (`scenes[].audioId`, with
   `heading` and `narration` describing each scene).
7. **Gaps.** If no suitable licensed photo exists, append an entry to research/staging/photo-gaps-<domain>.json with
   `{entityId, searched:[terms/categories], reason}`. Gap entities keep the labelled reconstruction illustration. Never
   force a wrong photo to fill a gap.
8. Do not edit entity files, app code or other agents' staging files. Network: Commons API only (the tool handles it).
9. Disk is tight: the tool deletes originals after making derivatives. Do not download anything outside the tool.
