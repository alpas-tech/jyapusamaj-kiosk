# Kiosk setup guide

For the people who install and look after the kiosk. The device must already be prepared as in [ANDROID_KIOSK_PROVISIONING.md](ANDROID_KIOSK_PROVISIONING.md).

## First start: nine steps

You can go back at any time and change everything later in the staff area.

| Step | What to do |
|---|---|
| 1 Welcome | Choose English or Nepali for the staff screens. The Nepali text is a draft that still needs review |
| 2 Name and place | For example "Kiosk 1", "Ground floor" |
| 3 Screen | Check that 1920 × 1080 is detected. Choose orientation and brightness. Some HDMI panels ignore brightness: use the panel's own buttons |
| 4 Language and sound | Visitor language at the start of each session (नेपाल भाषा, नेपाली or English), starting volume and the loudest volume a visitor may choose |
| 5 Visitor sessions | When the kiosk returns to the start after no touch (2 minutes at first), and the attract loop |
| 6 Accessibility | Text size, contrast, less motion and captions at the start of each session |
| 7 Staff PIN | 6 to 12 digits, typed twice. Easy ones such as 123456 are refused |
| 8 Exhibition content | Plug in the USB drive, wait a few seconds, press **Install** |
| 9 Kiosk mode | It must say "This app is device owner". Press **Finish and start** |

**Write the PIN down and keep it in a safe place.** Nobody can recover it. Without it the device must be reset.

## Open the staff area

1. Hold the **top-left corner** of the screen for 5 seconds. This also works when the exhibition is frozen.
2. Enter the PIN.

After five wrong entries you have to wait: 30 seconds at first, then longer. A restart does not shorten it. The staff area closes by itself after 5 minutes without a touch.

| Page | Contents |
|---|---|
| Overview | State of the kiosk, warnings |
| Screen and sound | Orientation, brightness, volume, visual quality, starting look (Day, Dusk or by time of day) |
| Language and access | Starting language, accessibility defaults |
| Visitors | Time until reset, attract loop |
| Opening hours | Hours and days, clock, time zone |
| Content | Install, check, go back to the previous version |
| Library | What the installed content contains |
| Diagnostics | Device information, event log |
| Security and system | Leave kiosk mode, PIN, restart, setup, USB debugging, device owner |

## Every day

- **Opening:** switch on the power. The exhibition starts by itself.
- **Closing:** switch off the power, or set opening hours. Outside them the screen is almost black and shows the hours. The device keeps running.
- **Clock:** the kiosk is offline. Check the clock every few months under Opening hours.
- **Cleaning:** switch the panel off first, because touches count as visitors.

## Leave kiosk mode and turn it on again

In kiosk mode visitors cannot leave the exhibition: Home, Back, Recents, the status bar and the power menu are blocked. Staff leave kiosk mode for maintenance, such as Android settings, Wi-Fi for an update or a check of the panel.

### Leave kiosk mode

1. Hold the **top-left corner** of the screen for 5 seconds. This works even when the exhibition is frozen. Tapping the logo in the exhibition also opens the PIN screen.
2. Enter the staff PIN.
3. Open **Security and system**.
4. Under **Kiosk mode**, press **Leave kiosk mode**.
5. Read the message and press **Continue**.
6. Enter the PIN **again**. Leaving kiosk mode always asks for it a second time.
7. Android Settings opens. Home, Back, Recents and the status bar work normally.

**The device is not protected now.** Do not leave it alone in front of visitors.

### Turn kiosk mode on again

Choose one of these:

- **Restart the device.** Kiosk mode always comes back after a restart, so switching the power off at closing time is enough.
- **From the app, without a restart:**
  1. Open the **NEWA** app from the Android app list.
  2. Hold the top-left corner for 5 seconds and enter the PIN.
  3. Open **Security and system** and press **Turn kiosk mode on**.
  4. The exhibition returns and is locked straight away.

### Check that it is locked

- Staff area → Overview → **Kiosk mode** says "Kiosk mode is on and locked".
- Swipe up from the bottom edge and press where Home would be: the exhibition stays on the screen.

### Do not confuse it with "Give up device owner"

**Security and system → Take out of service → Give up device owner** is permanent. Kiosk mode then stays off even after a restart, and setting it up again needs a computer (`npm run kiosk:install`, see [ANDROID_KIOSK_PROVISIONING.md](ANDROID_KIOSK_PROVISIONING.md)). Use it only before uninstalling the app or retiring the device. For maintenance, always use **Leave kiosk mode**.

### If it does not work

| Problem | What to do |
|---|---|
| The corner does nothing | Hold it for a full 5 seconds without moving. Touch exactly the top-left corner of the picture |
| "Too many wrong entries. Try again in …" | Wait. Restarting does not shorten it. The wait grows from 30 seconds to 60 minutes |
| PIN lost | There is no master PIN and no recovery. Factory reset the device and set it up again (provisioning guide, "Lost PIN") |
| No **Leave kiosk mode** button, only **Turn kiosk mode on** | Kiosk mode is already off |
| "Screen pinning only" | The app is not device owner, so the device is not fully locked. See the provisioning guide |
| The staff area closed by itself | It closes after 5 minutes without a touch. Open it again with the corner and the PIN |

## When something is wrong

| What you see | What to do |
|---|---|
| "The exhibition content is not installed yet" | Install a content package: [CONTENT_UPDATE_GUIDE.md](CONTENT_UPDATE_GUIDE.md) |
| "This kiosk needs attention" | It tries again by itself. Press **Try again**. If it returns, open Diagnostics, note the last errors, then Content → **Check integrity** |
| Frozen page | Wait one minute; it restarts by itself. Otherwise switch the power off and on |
| Dark screen, but the corner still opens the PIN screen | Check the opening hours. Then check Diagnostics for "WebView … is too old" |
| "Kiosk mode is off" at the bottom | Staff area → **Turn kiosk mode on** |
| "Screen pinning only" | The device owner is missing. See the provisioning guide |
| No sound | Check starting volume and loudest volume, then the panel's own volume |
| USB drive not found | The folder `newa-content-…` must be at the top level. Try FAT32 and another port. If "may not read USB drives yet" is shown, see step 3 of the provisioning guide |
| Animation is not smooth | Screen and sound → Visual quality → Low |
| Closed at the wrong time | Set the clock and time zone under Opening hours |

When you ask for help, give the app version, the content version and the last lines of the event log.
