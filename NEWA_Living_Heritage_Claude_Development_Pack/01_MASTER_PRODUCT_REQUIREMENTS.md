# 01 | Master product requirements

## Product and audience
NEWA — The Living Heritage is a proposed digital cultural museum for Jyapu Samaj, Lalitpur. Make visitors feel present in real cultural life. The flagship visitor is a local Nepal Bhasa speaker, followed by Nepali-speaking families, students, elders and international visitors. No account, registration, advertising, internet dependency or personal data capture. The product is not an institutional website. The public surface is not a developer CMS.

## Experience and functional contract
| ID | Requirement | Acceptance |
|---|---|---|
| P01 | Attract, touch-to-begin, language choice, visually rich discovery | Attract resumes after reset; default language Newari |
| P02 | Fully populated culture categories, subcategories and topic pages | Every publishable topic reachable by category/search; no unused eligible findings |
| P03 | Three modes: quick discovery (30–60s), cinematic journey (2–5min), deep exploration (5–15min typical) | Topic supports suitable modes without redundant filler; actual scripts/media |
| P04 | Authentic images, real video and real audio per appropriate subject | Rights-cleared local files, topic-specific, accessible; omissions explicitly justified |
| P05 | Narration, multilingual subtitles, graphical localization, believable characters | All locales and synchronized playback validated; no language mislabeling |
| P06 | Interactive museum: music, food, clothing, architecture, timelines, maps, games, script practice | Touch-based, functional, source-linked and accessible |
| P07 | Offline search, browse, related stories, credits, about | Local index, useful result states, sources accessible without network |
| P08 | Native Android kiosk plus static web preview | Detect actual OS; true managed lockdown distinguished from browser demo |
| P09 | Initial setup, PIN admin and exit, diagnostics, update/rollback | Native authentication and integrity, no visitor escape through normal controls |
| P10 | Reproducible research-to-media pipeline | Versioned manifests, checksums and auditable builds; no fake commands |
| P11 | Inclusive public experience | Reachable controls, captions, keyboard/focus, contrast, large text, reduced motion |
| P12 | Operational reliability | Offline startup, long-run testing, device acceptance and documented deployment |

## Cultural scope and goals
Build a cultural encyclopedia, documentary theater, interactive museum, language center, local heritage archive and education center in one application. Start with the detailed catalog in 02; research expands rather than limits it. Planning targets: 25–35 categories/collections, 100+ subcategories, 300–500 topics, 2,000 atomic findings, 2,000 real photographs, 300 licensed footage assets, 500 audio assets, 100–150 cinematic stories, 300 short animated explanations, 1,000+ narration tracks and quiz items, 500 vocabulary entries, 100 heritage profiles, 6–10 original characters, 40+ activities. These are aspirational scale targets, NOT permission to pad counts, fabricate, reuse irrelevant media or waive verification. Derive final scope from verified evidence, meaningful media, rights, storage, languages and review. Report target vs actual including justified shortfalls.
Each major topic: locally translated title/summary/context, historical and contemporary significance, variations, referenced claims, authentic cover/gallery, appropriate video/audio, cited and labeled reconstructions when necessary, related items and quiz/activity where useful. Native-approved sacred information only. Every public card goes somewhere real.
## Runtime contract
Assume 1920×1080 landscape Android-based Rockchip, hardware unknown. Build adaptable layout and optimized pre-rendered 2D/2.5D/3D cinematic assets; use Kotlin/Android WebView for deployment when supported; React + TypeScript + Vite data-driven application; ordinary static host only for preview. Native integration and content studio separated. Confirm installed Android/WebView/ABI/codec version before declaring device support. See 13–15.
## Non-goals
No live internet or live generative AI during visitor sessions; no unauthorised scraping; no claim of real elder testimonials without recordings and consent; no fabricated calendar dates, official logos, histories or endorsements; no backend CRM or kiosk general web access. Do not ship dev tools or private research artifacts. No decorative clutter or inaccessible controls.
## Release definitions
Development preview: functional scope with conspicuously marked review restrictions; may use unpublished test fixtures outside production. Technical release candidate: reproducible optimized build, full integrated eligible content, automated tests, no critical defects. Public release: additional qualified cultural review, rights clearance, verified Nepal Bhasa quality and actual hardware/security acceptance. Production readiness is not a synonym for compilation. Obtain independent evidence for each gate (16). If the content/voice/device is blocked, ship only a clearly labeled candidate and list blockers; do not reduce the bar silently.
