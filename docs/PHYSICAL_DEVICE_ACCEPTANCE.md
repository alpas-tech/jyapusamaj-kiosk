# Acceptance test on the real kiosk

The Android app has been tested only with unit tests (`cd android && ./gradlew testDebugUnitTest`) and on emulators. **Nothing here is certified on the real 32-inch Rockchip kiosk until this list has been run on it.** Run it on every new board model, and again after any Android system update.

Fill in the result column: Pass, Fail, or Not possible, plus the date and your initials. Keep the filled-in copy with the device records.

Before you start:
- Use the real panel at 1920×1080 with the real touch layer, in the room where it will stand.
- Install the release APK signed with the release key; a debug APK does not count.
- Use a content package built with the profile you will ship (`docs/MEDIA_DISTRIBUTION.md`).

## A. Setup and provisioning

| # | Check | How | Pass if | Tested in development | Result |
|---|---|---|---|---|---|
| A1 | Device-owner provisioning | Factory reset, then `docs/ANDROID_KIOSK_PROVISIONING.md` §2 | `dpm` reports the app as device owner | Emulator (Android 9 and 14) | |
| A2 | First-time setup | Start the app the first time | The setup screen asks for a new PIN before anything else; the exhibition does not start without one | Emulator; `PinTest` | |
| A3 | Secure PIN creation | Try 1234, 0000, 1111, a 3-digit PIN, then a good PIN | Trivial and short PINs are refused with a reason; a good PIN is accepted | `PinTest.policyRefusesTrivialPins`, `policyChecksLengthAndDigits` | |
| A4 | PIN not readable | `adb shell run-as` is blocked on release builds; check the staff area's diagnostics | No PIN or PIN hash is visible anywhere; the web page has no PIN code (`npm run qa:flows`, "the page holds no PIN") | `PinTest.storedFormHasNoPinAndNewSaltEachTime`, `copiedFileIsUselessWithoutTheDeviceKey` | |
| A5 | Staff-screen languages | In setup, choose Arabic, then Thai, then Japanese, then English for the staff language | Every staff screen switches language; Arabic is laid out right to left; no text shows as boxes; the PIN screens stay usable in every language. The 17 new staff translations are AI drafts until a speaker of each language has reviewed them | `aapt2 dump configurations` lists 19 languages in the APK; unit tests | |

## B. Lock-down

| # | Check | How | Pass if | Tested in development | Result |
|---|---|---|---|---|---|
| B1 | Lock-task mode | Press Home, Back and Recents; swipe from all four edges; press the vendor's floating or navigation buttons | The exhibition stays in front every time | Emulator only. **Vendor buttons can only be tested on the board** | |
| B2 | Hardware keys | Power (short press), volume keys, a remote control, a USB keyboard (Alt+Tab, Esc, Ctrl+Alt+Del) | None leaves the exhibition | No (emulator has no vendor keys) | |
| B3 | PIN-protected administration | Hold the mark for 5 s, enter a wrong PIN 5 times, then the right PIN | The staff area opens only with the right PIN; after 5 wrong PINs even the right one is refused for a while | `PinTest.lockoutBlocksEvenTheRightPin`, `lockoutGrowsToOneHour`; flows test "holding the mark" | |
| B4 | Lockout survives restart | During a lockout, pull the power and restart | The wait is still in force | `PinTest.restartOfTheAppKeepsTheLock`, `rebootStartsTheLockAgain` | |
| B5 | PIN-protected kiosk exit | Staff area → exit the exhibition | Exit needs the PIN, and the staff session ends after its time limit | `PinTest.sessionExpiresAndFreshPinWorksOnce` | |
| B6 | No exit from the web page | Navigate to `#/admin` and other invented routes | An "unknown page" screen; no admin screen exists in the web page | flows test "the page holds no PIN…" | |

## C. Start, sessions and attract mode

| # | Check | How | Pass if | Tested in development | Result |
|---|---|---|---|---|---|
| C1 | Automatic start | Pull the power plug, wait 10 s, reconnect | The attract screen appears in under 60 s with no one touching anything | Emulator boot; `BootReceiver` | |
| C2 | Clock after power cut | Check the time in the staff area after C1 | The time is right. If not, the board has no clock battery: opening hours are ignored while the year is before 2025 | `KioskLogicTest.openingHours` | |
| C3 | Session reset | Choose Spanish, open a topic, then leave the kiosk alone | A warning, then the attract screen; the next visitor starts in **Nepal Bhasa** | flows test "idle session warns, then resets everything" | |
| C4 | No reset during media | Start a story, then a video, and do not touch | No reset while narration or video plays; reset follows after it ends | flows tests "no reset while narration plays", "no reset while a video plays" | |
| C5 | Attract mode | Leave idle for 10 minutes | Photographs change on their own; any touch opens the welcome screen | flows test "attract to welcome to home" | |
| C6 | Opening hours | Set closing time 2 minutes ahead | At closing time the screen shows the closed state; it reopens at opening time | `KioskLogicTest.openingHours`, `overnightOpeningBelongsToTheEveningBefore` | |

## D. Offline media and performance

| # | Check | How | Pass if | Tested in development | Result |
|---|---|---|---|---|---|
| D1 | Offline | Unplug the network (and Wi-Fi off), reboot | Every screen, story, video and language works | `npm run qa:flows` on a local server; no remote URLs in the build | |
| D2 | Touch | Tap every corner and the dock; try pinch and two-finger swipe | Every control answers one tap; no zoom, no text selection, no swipe-back | Desktop browser only | |
| D3 | Video | Play the Kartik Naach video and a story film; seek back and forward | No stutter; seeking works; sound is in sync | Desktop Chrome only. **Hardware decoding differs by board** | |
| D4 | Moving photographs | Watch a story for 2 minutes in each quality profile (high, balanced, low) | Smooth pan and zoom; if it stutters, choose the next lower profile | Desktop only | |
| D5 | Narration and subtitles | Play one story in Nepal Bhasa, Nepali, English and two pack languages | Voice is clear at 1 m; subtitles follow the voice; the background sound drops under speech | flows test "subtitles follow the narration clock" | |
| D6 | Scripts | Open the language chooser and a topic in Devanagari, Chinese, Japanese and every other offered script | All characters render; none show as boxes | `node scripts/qa/chooser.mjs` (desktop) | |
| D7 | 24-hour run | Attract mode plus occasional touches for 24 hours | No crash; memory steady (Diagnostics); event log free of errors | `KioskLogicTest.watchdogReloadsThenRestarts`, `crashLoopBacksOffAndEndsOnTheSafeScreen` | |
| D8 | Heat | Feel the back of the case after D7 | It does not get uncomfortably hot; no throttling stutter in D4 | No | |

## E. Content updates

| # | Check | How | Pass if | Tested in development | Result |
|---|---|---|---|---|---|
| E1 | Signed update from USB | Staff area → Content → install from the USB drive you will use | Installs; the new version shows in Content | `ContentStoreTest.installThenUpdateReusesUnchangedFiles`, `acceptsAPackageFromTheRealScript` | |
| E2 | Forged or damaged package | Change one byte in `manifest.json` on a copy and try to install it | Refused with a clear message; the running version stays | `refusesEditedManifest`, `refusesForeignSignature`, `tamperedFileLeavesTheRunningVersionAlone` | |
| E3 | Interrupted copy | Pull the USB drive halfway through, then insert it again | The import continues; nothing half-installed is shown | `cancelledImportContinuesLater` | |
| E4 | Rollback | Install a second version, then roll back in the staff area | The earlier version runs; roll forward works too | `manualRollbackAndForward`, `silentVersionIsRolledBack` | |
| E5 | Not enough space | Install a package larger than the free space | Refused before copying | `refusesWithoutSpace`, `firstInstallMeasuresTheRealDisk` | |

## F. After acceptance

- Staff area → Security and system → USB debugging → **Block**.
- Record the board model, Android version, WebView version, app version and content version.
- Store the release key and the content-signing key as in `docs/KIOSK_SECURITY_ARCHITECTURE.md`. They are never stored on the kiosk.
