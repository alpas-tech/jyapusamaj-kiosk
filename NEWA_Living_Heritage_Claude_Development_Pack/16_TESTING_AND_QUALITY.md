# 16 | Automated verification and production quality gates

## Testing strategy
Use unit tests (Vitest or equivalent), schema/manifest validation, browser Playwright end-to-end with touch viewport, screenshot/visual inspection, native Kotlin unit/instrumentation tests (Android emulator and real device), actual FFmpeg/ffprobe technical media verification. Run on packaged build, not only dev server. Test all routes from generated content index; for common templates verify every topic renders and all assets decode; targeted human review for all public culture/language and sensitive representations. Test fixtures marked non-public and excluded from release.

| ID / gate | Automated/observational evidence | Pass rule |
|---|---|---|
| Q01 Research traceability | finding disposition report and source IDs | 100% accounted, zero orphan refs; no fabricated sources |
| Q02 Integration | UI route/search/related edges crawler + coverage | 100% eligible findings surfaced/merged, every published topic reachable |
| Q03 Rights | manifest checker plus reviewed permission evidence | zero unknown/restricted assets in public build; credits complete |
| Q04 Authenticity | reviewer evidence, photos/video/audio type and provenance report | appropriate authentic media prioritized, labeled reconstruction, genuine exceptions |
| Q05 Localization | key parity, Unicode shaping screenshots, source-linked text and native review | complete reviewed new/ne/en across public UI/content incl. graphics |
| Q06 Voice | listening/native pronunciation evaluation, loudness, clip probes, track mapping | acceptable actual Newari, Nepali, English, no substitution; every public script approved |
| Q07 Player | play/pause/seek/scene/replay/caption/speed/language/back tests and cue inspection | zero broken tracks, ±250ms phrase-sync sampled target, no audio leak |
| Q08 Activities | per-type success/failure/reset, alternative keyboard/tap | every visible control works, relevant feedback and sourced quiz rationale |
| Q09 UX | full screenshot inventory 720p/1080p/actual viewport all locales; visual inspection | no overlaps/clips, touch and nav acceptance from 06; full-size readable |
| Q10 Accessibility | axe/semantic contrast plus touch and manual checks | no critical a11y failures; caption/transcript, focus, text scale, reduced motion |
| Q11 Offline | disable network/airplane mode, logs/requests, reboot all media | zero runtime external dependency; no broken local references |
| Q12 Startup and session | cold launch, idle/warning, reset, language restore, active playback exempt | safe reset and complete media cleanup, no user data |
| Q13 Security | native setup/PIN/expiry/attempts/bridge/OS-lock tests | actual managed locked state, no ordinary visitor escape, authorized exit works |
| Q14 Updates | valid/tampered/interrupt/space/rollback tests | signature verified, old pack recoverable, no partial activation |
| Q15 Performance | actual device profiling and 8h soak | meet agreed 15 budgets, no critical errors, sustained responsiveness |
| Q16 Deployment | build/install/boot on exact board, provision and recover | verified model/OS/ABI/WebView; signed install and version checks |
| Q17 Reproducibility | clean environment build/lockfiles/checksums/test report | commands actually ran, source and version tied to release |
| Q18 Community approval | documented Jyapu Samaj/native speaker/rights approval | qualified approval before public deployment, no false endorsements |

## Functional test matrix
For each locale and viewport: attract → language → home → category/topic → watch/listen/gallery → activity/search/related → back/home. Validate locale switch maps current scene, caption/audio lengths, paused playback and background lifecycle, missing asset fallback, poster and volume, long strings and script shaping. Exercise all visible action components in routes including administrator controls on appropriate device; test cancellation, retries, partial update, invalid PIN, setup interruption. Offline use network interception to fail on remote request and actual device airplane mode. Validate static build contains no development assets/duplicates/licenses absent/no secrets, relative local URLs, safe data parsing. Check corrupted images/video/audio via probe and real decode, no media accepted by extension alone.
## Cultural and visual QA
Inspect actual media against topic caption/claims; each generated reconstruction visibly marked and not presented as authentic. Audit true photo location/names, food/clothing/instrument depictions and local variations; check sacred content permission; distinguish factual claims/folklore. QA every major screenshot at presentation size for contrast, margins, readability, meaningful photos, repeated generic layouts and captions. Fix implementation, rerender screenshots and rerun affected tests, not just record defect. Inspect rendered story video frames and audio; native and cultural review are external evidence tasks, not automated passes.
## Reports
tests/results machine-readable and reports/TEST_RESULTS.md, DESIGN_QA_REPORT.md, MEDIA_COVERAGE, LOCALIZATION_COVERAGE, SECURITY_REPORT, PERFORMANCE_REPORT, KNOWN_LIMITATIONS, PRODUCTION_READINESS. Record command, exit code, date, git commit, manifest hashes, environment/device details, screenshots/logs, pass/fail/not_run/blocked and reason. No fake metrics. Severity critical = security/rights/misrepresentation/unsafe data/cannot navigate or play, high = locale/media/accessibility/major usability, medium/minor tracked. Zero critical/high unresolved for public release; all mandatory gates pass. Separate technically verified browser build, Android build, actual device verification and cultural release. If external gate blocked produce technical candidate with explicit caveat.
