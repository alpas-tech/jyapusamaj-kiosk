# 17 | Release, deployment, documentation and operations

## Delivery bundle
Deliver working repository, lockfiles, build scripts and actual code; original authored media and source registry (only distributable assets/rights), content schema, approved local content pack(s), generated static web build, Android wrapper source and verified APK if SDK/signing environment available, release checksums/signature metadata, SBOM/dependency licenses, fonts, credits, original branding, realistic mascot assets, actual playable cinematic videos and local narration/captions; private development studio/coverage tool, source/claim and provenance reports, UI screenshots and tests. Keep research-only/restricted items separate, not public archive. Do not claim that the specification itself is an application.

## Release tree
    release/<version>/
      web-dist/                    # browser preview, no false lockdown
      android/                     # APK + build info if actually built
      content-standard/            # signed manifest and pack(s)
      content-economy/             # alternative if applicable
      SHA256SUMS.txt
      RELEASE_NOTES.md
      PRODUCTION_READINESS.md
      INSTALLATION_GUIDE.md
      OPERATOR_GUIDE.md
      CONTENT_UPDATE_GUIDE.md
      SECURITY_AND_RECOVERY.md
      LICENSES_AND_ATTRIBUTION/
      test-evidence/
Use packageIDs/versionCode/versionName final authorized values, app signing certificate record, pinned Gradle/SDK versions and release build reproducibility. Keep signing/private generation secrets outside repo and packs. If only self-signed development APK exists, label as test; produce signing steps for authorized release, do not generate universal release PIN. Record checksum actual archive files. Web preview uses local static server, not opening file:// and not claimed secure kiosk.
## Installer sequence
1. Verify physical board model, Android/API, ABI, storage, screen/touch mapping, WebView/codec, sound and managed-device capability (inventory 13). Confirm backup, owner consent and maintenance recovery before provisioning; never casually factory reset.
2. Verify release signatures/hashes and permissions; choose media profile based on actual capacity; copy signed package via authorized local USB.
3. Install appropriate signed APK using managed provisioning/EMM or authorized installer. Device owner and allowed lock-task configuration per 14; use current vendor/Android docs. Verify app lock, screen wake schedule, safe boot and re-entry.
4. Complete protected first-run setup, create PIN, choose default new, sound cap, brightness/idle/quality/accessibility, check content pack. Don't expose public preview if not locked/approved.
5. Test real device: language and actual voice, touch reach, video decode/seek, peak volume, all display controls, offline restart, PIN and lock-task exit (with authorized installer), full-day soak and signed content update/rollback. Record exact hardware and tests.
6. Have authorized Jyapu Samaj representative and relevant native speakers review publication/rights/cultural appropriateness and approve release. Do not publish culturally restricted or unlicensed content; if approval pending keep candidate private.
## Operations
Document daily startup/shutdown and audio/cleaning guidance appropriate to device; status indicator only in admin. Staff can restart, inspect storage and content version, set schedule, choose quality, adjust default sound, authorized USB signed update, rollback, change PIN and exit/reenter. Log health/events locally with rotation, no visitor identifiers, no secrets; export only authorized diagnostics. Provide recovery guide for failed boot/pack/forgot PIN via authorized EMM or documented re-provision (warn if data loss); no backdoors. Archive prior compatible signed content and keys securely. Schedule maintenance checks; research/source updates trigger stale claim/media/translation review and regenerated tested signed pack. No remote runtime dependency.
## Acceptance and handoff
Write actual deployment and build commands with environment prerequisites, exact build/pack versions, supported hardware table, sign-off checklist and owner responsibilities. Deliver technical, language/cultural/rights and hardware status independently. Do not call an untested device release production-certified. If APK/signing/tools missing, include executable source and precise blocker, how to obtain authorized input and continuation command; keep remaining tasks tracked.
