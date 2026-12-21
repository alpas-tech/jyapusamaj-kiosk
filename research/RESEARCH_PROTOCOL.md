# Research protocol (for every research agent)

Project root: `/Users/aswiniverma/Documents/AlpasProject/culture-kiosk`
Subject: Newa (Newar) civilization, Jyapu heritage, Lalitpur (Patan / Yala) and Jyapu Samaj.
Output becomes the live content of an offline museum kiosk. **What you write is what visitors read.**

## Hard rules
1. Every factual claim must come from a public source you actually opened (WebSearch + WebFetch / web-fetch agent). Never write from memory alone. If you cannot find a source, leave the field `null` / `[]`.
2. Never fabricate dates, names, numbers, quotations, Nepal Bhasa words or Devanagari spellings. Only include Devanagari/Nepal Bhasa terms you saw in a source; otherwise `null`.
3. Do not copy long passages. Paraphrase in your own words; short terms are fine.
4. Sacred / secret material (e.g. initiation-only tantric rites, secret agam shrine contents, restricted Kumari rites): do not publish details. Make the entity `"status": "restricted"` with a `statusReason`, or describe only what is publicly and openly performed.
5. Where sources disagree (dates, origin stories, Patan vs Kathmandu vs Bhaktapur practice), say so in `regionalVariations` / text and log it in `variations-<domain>.json`.
6. Prefer Lalitpur/Patan-specific and Jyapu-specific detail where it exists, but do not claim something is Lalitpur-specific unless a source says so.
7. Source quality order: academic / journal / university / UNESCO / Department of Archaeology / Lalitpur Metropolitan City / Kathmandu Valley Preservation Trust / established newspapers (Kathmandu Post, Republica, Himalayan Times, Nepali Times, Rising Nepal, OnlineKhabar English) / museum sites > reputable travel/cultural sites > blogs. Blogs alone → `"verification": "single-source"`, `"confidence": "low"` and `"status": "pending-review"`.
8. `"verification": "corroborated"` only if the core claims appear in ≥2 independent sources.
9. `"status": "published"` if: ≥1 decent source, confidence high or medium, nothing sensitive. Otherwise `pending-review` / `insufficient-evidence` / `restricted` with a `statusReason`.
10. Translation: set `title.ne` / `title.new` only from sources. `translationStatus` is usually `{"ne":"title-only","new":"title-only"}` (or `not-started` if no title found). Do not write translated body text.

## Files you write
Your domain key is given in your brief (e.g. `fest`). Use only your own file names / ID prefixes.

1. **Entities** – one file per topic: `content/topics/<category>/<id>.json`, valid against `content/schema/entity.schema.json` (read it first; every key required; `null` allowed where the schema allows).
   - `id`: kebab-case, stable. Use IDs from the shared ID list below when your topic is in it. You may create new IDs.
   - `related`: link to other entities by ID (any domain, use the shared list) with a short `relation` phrase. 3–8 links per entity is good. Links to IDs that end up not existing are reported, not fatal.
   - `visual`: pick a `template` and describe researched visual characteristics in `features` (e.g. for dhimay: "double-headed cylindrical drum", "played with a stick on one side and hand on the other"). `palette` = researched/typical colours (hex). This drives a generated illustration that is labelled as an artistic reconstruction.
   - `story`: for festivals, legends, historic events, crafts processes and other narratable topics, 3–6 scenes of factual narration (40–600 chars each, spoken aloud by TTS — plain sentences, no markdown, no brackets). `null` for topics where a story would be padding.
   - `quiz`: 1–3 questions answerable from the entity text itself.
   - `audiences.child` (simple, warm, 1–3 sentences), `audiences.tourist` (practical: what/where/when to see), `audiences.advanced` (scholarly nuance, or null).
   - `timeline`: dated events with sources (only if dates are sourced).
   - `version`: 1.
2. **Sources** – `research/staging/sources-<domain>.json`: array of
   `{ "id": "src-<domain>-001", "title": "...", "publisher": "...", "url": "https://...", "accessed": "2026-12-20", "type": "academic|government|unesco|news|museum|organization|encyclopedia|travel|blog|other", "reliability": "high|medium|low", "notes": "what it was used for" }`
3. **Discovered topics** – `research/staging/discovered-<domain>.json`: array of **every** topic you came across, including ones you did not turn into entities:
   `{ "topic": "Name", "proposedId": "kebab-id", "category": "...", "status": "integrated|merged|pending-review|insufficient-evidence|restricted|duplicate|out-of-scope|not-researched-time", "mergedInto": "id or null", "reason": "why, if not integrated", "sources": ["src-..."] }`
4. **Fact checks** – `research/staging/factchecks-<domain>.json`: key claims you cross-referenced:
   `{ "entityId": "...", "claim": "...", "sources": ["src-..."], "result": "corroborated|single-source|conflicting", "note": "..." }` (aim ≥1 per entity).
5. **Variations** – `research/staging/variations-<domain>.json`:
   `{ "entityId": "...", "topic": "...", "variants": [{ "place": "...", "practice": "...", "sources": ["src-..."] }] }`

Write valid JSON (no comments, no trailing commas). Validate as you go: `node scripts/validate-entity.mjs <file>`.

## Shared ID list (use these exact IDs when linking; owner domain in brackets)
These are *candidate* topics. If research does not support one (it may be misnamed, not distinct, or not Newa-specific), do not create it; log it in discovered-<domain>.json with the reason. Discover and add topics beyond this list.
history/jyapu/institutions [hist]: newar-people, jyapu-community, lalitpur-city, history-of-lalitpur, licchavi-period, malla-period, shah-unification, kathmandu-valley, jyapu-samaj-lalitpur, guthi-system, sana-guthi, si-guthi, nepal-sambat-era, siddhi-narasimha-malla, newar-caste-structure, 2015-earthquake-and-recovery, ashoka-stupas-of-patan
festivals [fest]: rato-machhindranath-jatra, bhoto-jatra, yenya-indra-jatra, gai-jatra-saparu, mataya, mohani-dashain, swanti-tihar, mha-puja, sithi-nakha, yomari-punhi, gunla, pahan-charhe, krishna-janmashtami-patan, nepal-sambat-new-year, ghode-jatra, bisket-jatra, samyak-mahadan, holi-in-newar-tradition, kumari-jatra, chaturmasa, buddha-jayanti
food [food]: samay-baji, bara-wo, chatamari, yomari, kwati, choila, aila, thwon, lakhamari, sapu-mhicha, juju-dhau, newari-bhoj, lapte-leaf-plate, beaten-rice-baji, takha, swan-puka, haku-chhoila, gwaramari, kachila, alu-tama
clothing [cloth]: haku-patasi, jyapu-attire-male, jyapu-attire-female, bhaju-topi, ga-shawl, newar-jewellery, tisa-ornaments, janku-attire, ihi-attire, kumari-attire
rituals/spirituality [rit]: ihi-bel-bibaha, bahra-chuyegu, kayta-puja, janku-ceremony, macha-janko, newar-wedding, newar-death-rites, rato-machhindranath-bunga-dyah, karunamaya, kumari-of-patan, newar-buddhism, vajrayana, hindu-buddhist-syncretism, vajracharya-priests, shakya-community, dyah-chhen, ajima-mother-goddesses, digu-dyah, nasa-dyah, ganesh-worship, kumbheshwar-shiva
music/instruments/dances [music]: dhime, dha, khin, naykhin, pashchima, bansuri, ponga, babhu, ta, jhyali, gunla-bajan, dapha-bhajan, charya-nritya, lakhe-dance, kartik-nach, mahakali-pyakhan, devi-pyakhan, newar-music-tradition, nasa-dyah-music-guild, dhime-baja-groups
architecture/sites/crafts/arts [arch]: patan-durbar-square, krishna-mandir, golden-temple-hiranya-varna-mahavihar, mahabouddha-temple, kumbheshwar-temple, rato-machhindranath-temple, bungamati, khokana, pimbahal-pokhari, manga-hiti, hiti-water-system, bahal-courtyard, pati-rest-house, newar-pagoda-architecture, tiki-jhya-window, sundari-chowk, mul-chowk, keshav-narayan-chowk-patan-museum, uku-bahal, chaitya, lost-wax-metal-casting, newar-wood-carving, paubha-painting, newar-pottery, stone-carving, repousse-metalwork, harati-temple
language/scripts/agriculture/folklore/preservation [lang]: nepal-bhasa, ranjana-script, prachalit-script, bhujimol-script, nepal-sambat-calendar, newar-literature, jyapu-agriculture, rice-cultivation, ropain-transplanting, newar-farming-tools, dyah-lwahan, jyapu-folk-songs, rato-machhindranath-legend, lakhe-legend, gurumapa-legend, kumari-legend, nepal-bhasa-revival, newar-heritage-preservation, jyapu-identity-movement, khwapa-lalitpur-yala-names
