# Kiosk deployment: Rockchip 32" touch display, 1920×1080, offline

**Audience:** the technician installing the kiosk.
**Status:** the bundle, server and launcher are tested on macOS (Apple M1) only. They have **not** been tested on the Rockchip device. Section 6 is the on-device acceptance test, and it must pass before the kiosk opens to the public.

## 1. What the bundle contains

`npm run build && npm run kiosk:package` produces `build/kiosk-package/newa-kiosk-<date>.tar.gz`:

| File | Purpose |
|---|---|
| `dist/` | The kiosk app. Static files, no external requests. Holds the knowledge base, photographs, narration, subtitles, beds and films. |
| `server.mjs` | Zero-dependency Node static server. Binds to 127.0.0.1 only, supports HTTP Range (audio/video seeking), blocks path traversal. |
| `newa-kiosk-server.service` | systemd unit for the server (sandboxed, restarts on failure) |
| `kiosk-launch.sh` | Waits for the server, then runs Chromium in kiosk mode and relaunches it if it exits |
| `SHA256SUMS` | Integrity check for the copy on the device |
| `DEPLOYMENT.md` | This guide |

The kiosk never needs the internet. All fonts, media and data are local. No analytics. No accounts.

## 2. Requirements

- **Operating system:** Rockchip board running Linux, e.g. Debian, Ubuntu or Armbian on RK3399, RK3566 or RK3588.
- **Browser and runtime:** Chromium 100 or later, and Node.js 18 or later.
- **Storage:** at least 8 GB free. The bundle is about 2.4 GB today (photographs ~0.4 GB, narration ~0.15 GB, English films ~1.7 GB); Nepali films will add about 1.7 GB. Allow headroom for one update alongside, plus about 100 MB of browser cache.
- **Android-based kiosks:** see section 7.
- **Display:** 1920×1080 at scale factor 1. The UI is designed for this size and is tested at it.
- **Hardware video decoding:** H.264 hardware decoding in Chromium depends on the OS image (V4L2/rkmpp patches), and many stock Chromium builds decode in software. Films are only used in the `low` quality profile; the normal story player uses photographs, WebGL and audio, and does not decode video.

## 3. Install (Linux)

```sh
sudo useradd -m kiosk                                   # if no kiosk user exists
sudo mkdir -p /opt/newa-kiosk && sudo tar -xzf newa-kiosk-<date>.tar.gz -C /opt/newa-kiosk --strip-components=1
cd /opt/newa-kiosk && sha256sum -c SHA256SUMS --quiet  # must print nothing
sudo cp newa-kiosk-server.service /etc/systemd/system/ && sudo systemctl enable --now newa-kiosk-server
# graphical autologin for user "kiosk", then autostart the launcher, e.g. ~/.config/autostart/newa-kiosk.desktop:
#   [Desktop Entry]
#   Type=Application
#   Name=Newa kiosk
#   Exec=/opt/newa-kiosk/kiosk-launch.sh
```

Turn off screen blanking and power-saving in the desktop session, or with `xset s off -dpms` under X11. The app has its own attract screen and idle reset: after a period with no touch it returns to the Nepal Bhasa attract screen.

## 4. Quality profiles

The app picks a profile automatically: `high` if `navigator.hardwareConcurrency ≥ 6` and `deviceMemory ≥ 4`, otherwise `balanced`. It uses `low` when reduced motion is requested. To force a profile, use either:

- a URL parameter in the launcher, e.g. `http://127.0.0.1:8080/?quality=balanced`; or
- `localStorage.setItem('kiosk.quality', 'balanced')`, run once in DevTools.

| Profile | Living photographs | Story playback |
|---|---|---|
| `high` | WebGL depth parallax at full resolution | Live: photographs, narrator, word-highlighted subtitles, ducked bed |
| `balanced` | WebGL parallax at reduced resolution | Live, as above |
| `low` | Ken Burns pan (no WebGL) | Pre-rendered 1080p film (WebVTT subtitles, labelled if in a fallback language) when one exists, otherwise the live player without parallax |

Paintings and manuscripts (artwork reproductions) are never depth-animated in any profile.

## 5. Updating content

Rebuild on the maintenance machine with `npm run pipeline`, `npm run build` and `npm run kiosk:package`. Copy the new bundle over `/opt/newa-kiosk/` and restart the server. The service worker's cache name is a hash of the build, so the kiosk picks up the new version on its next load. The server marks `index.html` and `sw.js` `no-cache`.

## 6. On-device acceptance test (must pass before public opening)

Run each check on the real device at 1920×1080 with the real touch panel. Record the results in `reports/PRODUCTION_READINESS.md`.

1. **Cold start.** After power-on, the attract screen appears in under 60 s, unattended.
2. **Offline.** Unplug the network and reboot. Everything still works.
3. **Touch.** Every control responds to one tap. There is no accidental pinch-zoom or swipe-back, and no text selection.
4. **Frame rate.** Open Chromium's FPS meter (`--show-fps-counter` in a test run). Living photographs should hold at least 50 fps in the chosen profile; if they don't, drop one profile.
5. **Audio.** Narration plays in each language and the bed ducks under it. Volume is comfortable from 1 m in the real room.
6. **Subtitles.** Word highlighting matches the voice in all three languages.
7. **Low profile.** A film plays with sound and its soft subtitle track, and seeking works.
8. **Long run.** After 8 hours of the attract loop plus random touches, there is no memory growth over about 300 MB in `chrome://memory-internals` and no crash. The launcher restarts the browser if it does crash.
9. **Language reset.** After an idle reset, the screen returns to Nepal Bhasa.

## 7. Android-based Rockchip kiosks

Use the project's own Android app (`android/`), not a third-party kiosk browser. It serves the content from local storage over its own localhost server with range requests, locks the device as device owner, and keeps the PIN and the staff area in native code only. Set up: `docs/ANDROID_KIOSK_PROVISIONING.md` and `docs/KIOSK_SETUP_GUIDE.md`. Content updates: `docs/CONTENT_UPDATE_GUIDE.md`. Before opening, run `docs/PHYSICAL_DEVICE_ACCEPTANCE.md` on the real device.

## 8. Public-release blockers that are not technical

These are listed in `reports/PRODUCTION_READINESS.md`. The kiosk is technically deployable for supervised trials, but it is **not cleared for public release** until the following are done:

- Native-speaker verification of Nepal Bhasa: text, pronunciation and the MMS synthetic voice. The MMS model is also **non-commercial (CC-BY-NC-4.0)**.
- Native review of the Nepali drafts.
- Community and cultural review of content and photographs: `research/CULTURAL_REVIEW.md` and `production/PHOTO_REVIEW_QUEUE.md`.
