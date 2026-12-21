# Kiosk security architecture

How the Android app `org.jyapusamaj.newa.kiosk` keeps a public touchscreen on the exhibition, and where its limits are. For maintainers. To set up a device, see [ANDROID_KIOSK_PROVISIONING.md](ANDROID_KIOSK_PROVISIONING.md).

## What it protects against

| Risk | Protection | What remains |
|---|---|---|
| A visitor leaves the exhibition | Device owner + lock task mode: Home, Recents, notifications, status bar and power menu are blocked; the app is the Home app | Without device owner only screen pinning is possible, and a visitor can end it |
| A visitor guesses the PIN | Growing lockout, stored on disk, not affected by the clock or a restart | Anyone who watches the PIN being typed knows it |
| Someone plugs in a USB drive with other content | Only packages signed with the project key are accepted; every file is checked against its hash | A drive can still take part in ordinary Android USB handling |
| The page is compromised or broken | No internet permission, fixed content security policy, small bridge without secrets | A page bug can still show wrong content until staff roll back |
| The page hangs or crashes | Heartbeat watchdog, automatic restart, safe screen | – |
| Physical access: opening the case, USB debugging, recovery mode, firmware flashing | Safe boot and USB file transfer are blocked; USB debugging can be blocked | **Not covered by software.** Lock the case and cover the ports and buttons |

## Parts

| Part (`android/app/src/main/java/org/jyapusamaj/newa/kiosk/`) | Task |
|---|---|
| `KioskActivity` | Home activity, visitor screen, watchdog, closed and safe screens |
| `WebHost`, `ContentServer` | Locked-down WebView; answers every request from local storage |
| `Bridge` | The JavaScript interface `NewaKiosk` |
| `KioskPolicy`, `DeviceAdmin`, `BootReceiver` | Device-owner rules, return after a crash or restart |
| `PinActivity`, `core/PinVault`, `core/RateLimiter`, `core/AdminSession` | Staff access |
| `core/ContentStore`, `core/PackageSignature`, `ContentTasks` | Signed content packages |
| `SetupActivity`, `AdminActivity` | Setup and staff area |

The app has no runtime dependencies beyond Android itself.

## Web page

- The page runs at `https://appassets.androidplatform.net/`. The app answers this address itself, first from the active content package, then from the files in the APK, otherwise 404. `sw.js` is always 404, so no service worker can keep an old version alive.
- The app does not have the `INTERNET` permission. Requests to any other address are also refused in the WebView.
- HTML is sent with a content security policy: own scripts only, no inline scripts, no `eval`, no frames.
- Popups, downloads, file choosers, JavaScript dialogs, long-press menus and all permission requests are refused. Web debugging works in debug builds only.
- Fullscreen for a single element (`requestFullscreen`) is not supported. The whole app is already full screen.

### Bridge `window.NewaKiosk`

| Method | Effect |
|---|---|
| `getConfig()` | Non-secret settings as JSON |
| `setVolume(percent)` | Sets media volume, never above the limit staff chose |
| `heartbeat(json)` | Sign of life. **Required**, see below |
| `logError(json)` | Adds an entry to the event log |
| `requestAdmin()` | Opens the native PIN screen, nothing more |
| `sessionReset()` | Returns the volume to its starting value |

No method returns the PIN, a hash or the staff state, and none can unlock anything. Events sent to the page: `newa:config`, `newa:pause`, `newa:resume`.

## Staff PIN

- 6 to 12 digits, chosen during setup. There is no default PIN, no master PIN and no hidden recovery.
- Stored as PBKDF2-HMAC-SHA256 (210,000 rounds, random salt), then an HMAC with a key in the Android Keystore. A copied file is useless on another device.
- Each attempt is counted before it is checked. From the fifth wrong entry the wait is 30 s, then 1, 5, 15, 30 and 60 minutes. Restarting the device starts the full wait again.
- Two ways to the PIN screen: hold the top-left corner for 5 seconds (native; works even when the page is frozen), or the logo in the page.
- The staff area closes after 5 minutes without a touch, or as soon as it leaves the screen. Leaving kiosk mode, changing the PIN, giving up device owner and blocking USB debugging ask for the PIN again.
- The PIN screen cannot be captured in screenshots.

## Kiosk mode

- As device owner the app also turns off the lock screen, blocks safe boot, new users, USB file transfer, installation from unknown sources and its own removal, and keeps the screen on while powered.
- **Leave kiosk mode** lasts until the next restart, or until staff turn it on again. A restart always returns to the exhibition.
- **Give up device owner** is permanent. Setting it again needs a computer.
- If the app dies, Android restarts it inside the lock. `stateNotNeeded` in the manifest is essential for this on Android 9: without it the lock ended and the launcher appeared. If the lock ends while kiosk mode is on, `DeviceAdmin` starts the kiosk again.

## Recovery

| Event | Reaction |
|---|---|
| No heartbeat for 30 s (45 s after loading) | The page is reloaded. On Android 8 and 9 the whole app restarts |
| Still no heartbeat | The screen is restarted |
| 5 crashes in 10 minutes | Safe screen; new attempt after 1, 2, 4 … up to 30 minutes, or by "Try again" |
| A new content version does not start 3 times | The previous version returns by itself (about 2 min 20 s) |
| Page has run for 12 h and nobody touched it for 10 min | The page is refreshed |

## Content packages

- `manifest.json` lists every file with size and SHA-256. `manifest.sig` is an ECDSA P-256 signature over the exact bytes of the manifest.
- The public key is in the APK: `android/app/src/main/res/raw/content_signing_public.pem`. The private key is `android/keys/content-signing.private.pem`. It is gitignored, exists only on the build computer and must be backed up offline.
- Import order: signature, then product, minimum app version and paths, then free space, then each file with its hash. The active version changes only after everything is complete. A power cut leaves the old version running, and the next import continues.
- If the private key is lost or stolen: create a new one, build a new APK and install it on every kiosk. The PEM file may hold several keys during a change. Remove a stolen key from it.

A signed older version is accepted, because staff may need it. Signing therefore proves origin, not that a version is current.

## Event log

Staff area → Diagnostics. At most 512 KB is kept per file, on the device only. It holds starts, crashes, page errors, content changes and staff sessions. It never holds a PIN.

## What was tested

On emulators (Android 14, WebView 113; Android 9, WebView 66), not on kiosk hardware:

- Lock against Home and Recents on both. Back, search, notifications, power menu and starting Settings on Android 14
- PIN lockout with changed clock and restart (Android 14); staff session ending in the background (Android 14) and after 5 minutes (Android 9)
- Blocking USB debugging (Android 9): the computer is cut off at once; clearing or removing the app over adb is refused
- Byte ranges, blocked external addresses, path traversal, no service worker
- Damaged, forged and incomplete packages; automatic and manual rollback
- Killed app, killed page process (Android 14), frozen page, crash loop, restart of the device

Not tested: Rockchip firmware, vendor navigation bars and gestures, HDMI and brightness control, real USB drives, Android 8 and 10 to 13, and operation over days.
