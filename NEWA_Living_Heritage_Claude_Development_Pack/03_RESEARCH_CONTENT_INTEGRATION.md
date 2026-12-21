# 03 | Research-to-application integration

## Single source of truth
The application is static at runtime and data-driven at build time. Do not hardcode categories into screens. Every relevant finding has an auditable disposition and every eligible finding appears in an actual visitor screen or merged representation. Maintain normalized canonical records, not duplicated translations and media scattered across components. Use JSON Schema or Zod with strict validation and compiled indexes; schema version + migration tests.
## Minimum data contracts (illustrative field names, not actual data)
| Record | Required fields |
|---|---|
| Source | id, canonicalUrl, author/organization, title, accessedAt, publishedAt nullable, language, locator, accessStatus, evidenceSummary, credibility |
| Finding | id, topicIds, sourceRefs with locator, paraphrased claim, claimType, geographic/community scope, time/calendar, confidence, sensitivity, review, disposition, mergeTarget/exclusionReason, surfaceRefs |
| Category | id, parentId nullable, order, localized label/summary, real hero asset ref, topicIds, publication state |
| Topic | id, categoryRefs, locales new/ne/en, claimIds, aliases, mediaRefs, storyIds, activityIds, related edges, coordinates/precision if relevant, publication, version |
| Locale | title, summary, detail sections, alt text, labels, script and captions refs, glossaryRefs, translator/reviewer status, fallback status |
| Asset | id, mediaType, authenticity classification, source and rights IDs, path, mime, bytes, SHA-256, dimensions/duration, language, accessibility, processing lineage |
| Story | id, topicId, scene IDs, per-locale tracks and cue refs, required assets, duration, claim refs, review state |
| Activity | id, type, topic/claim refs, locale content, media, steps, answers/rationale, accessibility and review |
| Edge | fromId, toId, relation, source/finding IDs, locale label if needed |
All sample fields must be populated from research; absent factual fields explicitly null with reason. Do not fake dates/coordinates. Non-applicable vs missing distinct. Stable ID slugs with no path traversal or duplicate identifiers.
## Integration workflow
DISCOVERED → RESEARCHED → CROSS_CHECKED → STRUCTURED → CONTENT_GENERATED → MEDIA_READY → LOCALIZED → INTEGRATED → TESTED → RELEASE_ELIGIBLE. Also explicit pending_review, restricted, insufficient_evidence, licensing_block, unavailable_media, duplicate_merged, excluded. Human approval orthogonal to technical lifecycle. Each stage captures source/artifact versions, checksum, timestamp, evidence, errors and next action. Re-run only stale stages; a changed finding invalidates dependent scripts, quiz, labels, narration and published builds.
Transform verified findings into appropriate quick summaries, detailed panels, scene scripts, captions, translations, timelines, explanations of processes, interactive labels and quiz facts. Every claim is linked to finding ID(s) even when paraphrased. A relationship graph connects festival–food–instrument–place–period–community–ritual–object–word; links have evidence, not speculative recommendations. Build reverse lookups and locally searchable aliases across scripts and locales; normalize Unicode NFC without deleting meaningful marks. Include transliteration as reviewed search metadata, not invented display text.
## Compiled runtime
Suggested tree: content/{categories,topics,stories,activities,glossary,relationships,locales}; research/ private; assets/ approved and working media separated; manifests/{CONTENT,STORY,ASSET,AUDIO,VIDEO,TRANSLATION,PUBLICATION,KNOWLEDGE_GRAPH}_MANIFEST.json (use KNOWLEDGE_GRAPH.json if preferred). Build immutable public packs from allowlisted eligible records only. Include local search index, attribution pages, route IDs, static localized strings. No restricted or draft files, raw datasets, provider keys, unlicensed originals or private source notes inside APK/dist. Native validates install-time pack schema and signatures. Update manifests on every generation.
## Coverage and dev-only inspector
Build a local separate content-studio/inspection UI or static generated report with filters by category, status, locale, media type, review and license. Values computed from registries, not entered manually. Drill down from a missing item to finding → topic → asset → scene → route. Show explicit denominators:
- Traceability = findings with valid integrated/merged/pending/excluded disposition and evidence / all discovered findings; target 100%.
- Integration = eligible findings with valid visible surface (or traceable merge) / all eligible findings; target 100%.
- Topic accessibility = reachable eligible topic IDs / eligible IDs; target 100%.
- For each applicable media type: genuine rights-cleared linked assets / topics requiring type; report reviewed exceptions separately, never count generated as authentic. Locale coverage = reviewed required keys and tracks / required keys and tracks, per locale.
- Zero eligible orphan findings, missing files, unresolved refs, duplicate IDs or inaccessible route targets. Prevent exclusion gaming: reason, reviewer and date; log all changes.
Create reports/RESEARCH_COMPLETENESS.md, CONTENT_INTEGRATION_REPORT.md, MULTIMEDIA_COVERAGE_REPORT.md, LOCALIZATION_COVERAGE_REPORT.md and machine-readable equivalents. Every public screen/topic should be reachable by search and category, validated against compiled output; test localization, links, attribution and assets. In demo, explicit limited research/voice/rights state rather than false publication.
