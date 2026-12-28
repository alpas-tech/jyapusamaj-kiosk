# Android kiosk provisioning

From an empty Android device to a locked kiosk, with a computer. For the person who prepares the device. Daily use is in [KIOSK_SETUP_GUIDE.md](KIOSK_SETUP_GUIDE.md).

## You need

- The kiosk: Android 8 to 14, 1920 × 1080, at least 8 GB free storage
- Android System WebView **87 or newer**
- A computer with `adb`, and a USB data cable (or the adb connection the vendor describes)
- The signed APK and a content package folder `newa-content-<version>`

## 1. Build the APK

Needs JDK 17, the Android SDK (platform 36) and a current web build in `dist/`.

```sh
cd android
export JAVA_HOME=/path/to/jdk-17
echo "sdk.dir=/path/to/Android/sdk" > local.properties    # once
./gradlew testDebugUnitTest lintDebug assembleRelease
```

The result is in `android/app/build/outputs/apk/release/`. It is about 63 MB (1.0.0) and contains the page, texts, small photographs and the collection data, but no films or narration.

**Signing.** Without a keystore the APK is unsigned and cannot be installed. Create one once:

```sh
keytool -genkeypair -v -keystore newa-release.jks -alias newa -keyalg RSA -keysize 4096 -validity 10000
```

Then create `android/keystore.properties` (gitignored):

```properties
storeFile=newa-release.jks
storePassword=…
keyAlias=newa
keyPassword=…
```

**This project's key exists** (created 2026-12-28): `android/keys/newa-release.jks`, passwords in `android/keystore.properties`, certificate SHA-256 `9b837b186338fe3b894e4bcb9e4aac306724cfc2ea453e9c38586b7da66b67da`. Both files are gitignored. Keep two offline backups of them together with `android/keys/content-signing.private.pem`.

`storeFile` is relative to `android/`. Keep an offline backup of the keystore **and** of `android/keys/content-signing.private.pem`. With a different keystore, updates are refused and each kiosk needs a factory reset. Raise `versionCode` in `android/app/build.gradle` for each release.

Do not put a debug build in a public place: it allows web debugging.

## Shortcut: one command

After step 2 below (factory reset, no account, USB debugging on), `npm run kiosk:install` does steps 3 and 4 from this computer:
- it checks the Android version, screen density, WebView and free storage;
- it installs the app and makes it device owner;
- it allows USB drives and sends the newest content package.

Then finish step 5 on the screen. Written 2026-12-28; not yet run against a real kiosk, so read its messages and fall back to the manual steps below if one fails.

## 2. Prepare the device

1. Factory reset. In the Android setup, **add no account** and skip Wi-Fi.
2. Enable developer options (tap the build number seven times) and turn on USB debugging.
3. Set the date, time and time zone.
4. Connect the computer and check:

```sh
adb devices                                        # exactly one device
adb shell getprop ro.build.version.release
adb shell wm size
adb shell wm density
adb shell dumpsys webviewupdate | grep "Current WebView"
```

- **WebView older than 87:** the page stays dark. Install a newer WebView from the board vendor, or a firmware update. Whether another WebView is accepted depends on the firmware.
- **Density:** the design expects 1920 × 1080 at density 160. If the board reports 240, the page has only 1280 × 720 units. Use `adb shell wm density 160`.

## 3. Install and lock

```sh
adb install app-release.apk
adb shell dpm set-device-owner org.jyapusamaj.newa.kiosk/.DeviceAdmin
```

Expected: `Success: Device owner set to package …`

| Message | Remedy |
|---|---|
| "already some accounts on the device" | Remove all accounts, or factory reset without adding one |
| "already several users" | Remove the other users, or factory reset |
| "device owner is already set" | Another management app is installed. Remove it or factory reset |
| Unknown command, or device admin not supported | The firmware lacks this function. Ask the vendor. Without it the kiosk is only pinned, which is not enough for a public place |

Android 11 and newer: allow the app to read USB drives. The second command matters: Android saves this setting late, and without it a restart soon afterwards lost it.

```sh
adb shell appops set --uid org.jyapusamaj.newa.kiosk MANAGE_EXTERNAL_STORAGE allow
adb shell appops write-settings
```

If you allow it on the screen instead (setup step 8, **Allow USB drives**), check it again after the first restart.

Android 8 to 10 need nothing: the device owner grants this itself.

## 4. Copy the content

**USB drive.** Copy the folder `newa-content-<version>` to the top level of a FAT32 drive, plug it in and install it during setup. This needs no extra space on the kiosk.

**Computer, Android 8 to 10.** After step 3:

```sh
adb push newa-content-<version> /sdcard/
```

The kiosk needs twice the space until you remove the copy: `adb shell rm -r /sdcard/newa-content-<version>`

**Computer, Android 11 and newer.** `adb push` into the app folder failed in our test, so send a tar stream. Open the app once first, so that the folder exists. In the parent folder of the package:

```sh
V=newa-content-<version>
D=/sdcard/Android/data/org.jyapusamaj.newa.kiosk/files/incoming
adb shell mkdir -p $D
COPYFILE_DISABLE=1 tar --no-xattrs -cf - $V | adb shell "tar -xf - -C $D && chmod -R a+rwX $D/$V"
```

(`COPYFILE_DISABLE=1` and `--no-xattrs` are for macOS.) This copy is deleted while it is imported.

## 5. Finish on the screen

```sh
adb shell am start -n org.jyapusamaj.newa.kiosk/.KioskActivity
```

If Android shows "Viewing full screen", tap **Got it**.

Go through the setup in [KIOSK_SETUP_GUIDE.md](KIOSK_SETUP_GUIDE.md). Then check:

```sh
adb shell dumpsys activity activities | grep mLockTaskModeState     # LOCKED
```

`PINNED` means the device owner is missing.

## 6. Acceptance test on the real device

Our tests ran on emulators only. Do this on each new board model before opening:

- [ ] Home, Back, Recents, swipes from **all four** edges and the vendor's own floating or navigation buttons do not leave the exhibition
- [ ] Hardware buttons, the remote control and a USB keyboard do not leave it
- [ ] Touch is accurate in all corners; the picture fills the panel
- [ ] A film with sound plays without stutter; jumping forward and back works
- [ ] Volume and brightness settings have an effect
- [ ] Pull the power plug and reconnect it: the exhibition returns by itself, and the clock is right
- [ ] A content package installs from the USB drive you will use
- [ ] Five wrong PINs cause a wait
- [ ] It runs for 24 hours; then check the memory and the event log in Diagnostics

If the clock is wrong after a power cut, the board has no working clock battery. Opening hours are ignored while the year is before 2025.

At the end, consider staff area → Security and system → USB debugging → **Block**. The connection to the computer ends at once. App updates then need debugging to be allowed again first, in the staff area.

## Update the app

```sh
adb install -r app-release.apk
```

Settings, PIN and content stay. If USB debugging is blocked, allow it first in the staff area.

## Lost PIN

There is no master PIN. Factory reset the device from its recovery menu and provision it again. The recovery key combination depends on the board, so note it before you close the case.

A computer does not help: Android refuses to clear or uninstall the device-owner app over adb (tested on Android 9).

## Reinstall the app without losing the content

With the storage permission (Android 11 and newer: "All files access", step 3; Android 8 to 10: storage write permission, granted by the app itself as device owner), the content is kept in `/sdcard/NEWA-kiosk-content/`. `npm run kiosk:install` grants both kinds. Android does not delete that folder when the app is uninstalled, so a reinstall needs no content copy.

1. Staff area → Security and system → **Give up device owner**. A device-owner app cannot be uninstalled otherwise.
2. `adb uninstall org.jyapusamaj.newa.kiosk`
3. `npm run kiosk:install -- --app-only`. This installs the app, makes it device owner and grants the storage permission again.
4. On the screen the app shows "Checking the exhibition content" while it checks every kept file against the signed package (a few minutes). Then the exhibition starts.
5. Settings and the PIN are **not** kept (they never leave app-private storage), so go through the setup again. The content step shows the version as already installed.

If a kept file is missing or changed, the content is not used and the event log says so. Install the package again: only the damaged files are copied.

A **factory reset** erases the kept content too.
An update with the same key (`adb install -r`) never needs any of this: settings, PIN and content all stay.

## Take out of service

Staff area → Security and system → **Give up device owner**. Then uninstall the app as usual, or factory reset.
