# Content update guide

Films, narration, photographs and texts reach the kiosk as a signed folder on a USB drive or from a computer. The app itself does not change.

## On the computer: build a package

Needs Node.js 20 and the private key `android/keys/content-signing.private.pem`.

```sh
npm run build                                   # makes dist/
node scripts/content-package.mjs build          # makes build/content-package/newa-content-<date>/
node scripts/content-package.mjs verify build/content-package/newa-content-<date>
```

The full package has about 6,200 files and 2.7 GB. Building takes seconds, because media files are hard-linked instead of copied when they are on the same disk. Test the result in a browser before you package it.

| Option of `build` | Meaning |
|---|---|
| `--version 2027.01.10` | Name of the version. Default: today's date |
| `--out /Volumes/USB` | Write directly to the USB drive |
| `--since <older package or its manifest.json>` | Leave out files the kiosk already has. Much smaller, but it works **only** on a kiosk that has that older version. Check it with `verify … --partial` |
| `--min-app 2` | Refuse installation on apps with a lower `versionCode` |
| `--dist DIR`, `--key FILE` | Other web build, other private key |

Keep the `manifest.json` of each version you deliver. You need it for `--since`.

### Adding or updating a language
A language pack is part of the content, so it travels in the same signed package; there is no separate download. Before `npm run build`:

```sh
python3 tools/i18n.py merge <lang>              # checked translations → content/translations/packs/<lang>/
node scripts/run.mjs i18n:packs                 # public/data/packs/<lang>.json with version and sha256
node scripts/run.mjs i18n:report                # production/LANGUAGE_COVERAGE.md
```

### Updating the museum collection
The Collection room shows the Jyapu Samaj Museum's own online catalogue (https://museum.jyapusamaj.org.np/). When the museum adds or corrects objects there, refresh the kiosk copy before `npm run build`:

```sh
node scripts/media/jyapu-museum.mjs             # fetches only what is new; cached pages and photos stay in production/collection-src/
node scripts/run.mjs media:qr                   # a scannable code for each object's online record
node scripts/run.mjs collection:build           # public/data/collection.json, WebP photos, narration jobs
# readings of new descriptions (synthetic voices), then collection:build again to encode them:
tools/.venv/bin/python tools/narrate.py en --jobs=build/narration-jobs-collection-en.json --out=production/audio-src/collection-en
tools/.venv/bin/python tools/narrate.py ne --jobs=build/narration-jobs-collection-ne.json --out=production/audio-src/collection-ne
```

To refetch a corrected object, delete its `production/collection-src/html/item-<id>.html` first. The text is shown exactly as the catalogue writes it; correct it in the museum's catalogue, not in the kiosk. Links from objects to kiosk topics are listed in `production/COLLECTION_TOPIC_LINKS.md`; a wrong link is blocked in `content/collection/link-overrides.json`.

Only packs whose text, narration and subtitles are complete are marked `offered`, and only those appear in the manifest's `coverage.languages` and in the kiosk's settings. A smaller `--since` package that carries just a new pack, its fonts and its narration is enough for a kiosk that already has the previous version.

## On the USB drive

```
USB drive
└── newa-content-2027.01.10
    ├── manifest.json
    ├── manifest.sig
    └── objects/
```

- FAT32 is the safest format. Folder at the top level, not inside another one and not zipped.
- Eject the drive properly. Then you can check the copy with `verify /Volumes/USB/newa-content-…`

### Real voices, sound and video
Synthetic voices are replaced by people, one recording at a time: the kit is in `production/recording-kit/` (scripts per language, recording guide, consent form, field-sound and museum-shoot guides). Each take is listed in `content/recordings/takes.json`, the speaker once in `content/recordings/speakers.json`, and `node scripts/run.mjs recordings:intake` puts valid takes in place (status in `production/RECORDINGS_STATUS.md`). Re-run `recordings:kit` after texts change, so the scripts and their hashes stay current.

Generated ambience and the drawn narrator figures are **off by default**; staff area → Visitor → "Generated background sound" / "Drawn narrator figures" switches them on.

### Simplest: one command, no Google Drive
From the computer that built the package (no download, zip or Drive login):

```sh
npm run kiosk:install                  # kiosk on a USB cable: checks it, installs or updates the app, locks it on first install, sends the content
npm run kiosk:usb -- /Volumes/<drive>  # or: copy the content to a USB drive, check every file on it, eject
```

Then on the kiosk: staff area → Content → **Install** (the PIN is always needed to change content). `kiosk:install` takes `--app-only`, `--content-only` and `--no-lock` (test boards only).

### Through Google Drive
Only when the package has to travel to another computer first.

Drive only carries the package; the kiosk installs it into its own storage and plays from there, never from Drive.

```sh
cd build/content-package
zip -0 -r -q newa-content-<date>.zip newa-content-<date>        # one uncompressed file instead of ~24,000
shasum -a 256 newa-content-<date>.zip > newa-content-<date>.zip.sha256
```

1. Upload the `.zip` and the `.sha256` file to the project's Drive folder (private until Jyapu Samaj has given written permission for the catalogue).
2. On the computer at the site, download both, check `shasum -a 256 -c newa-content-<date>.zip.sha256`, unzip, and copy the folder `newa-content-<date>` to the top level of the USB drive.
3. Run `verify` on the copy if Node.js is available, then install on the kiosk as below.

## On the kiosk

1. Plug in the drive.
2. Hold the top-left corner for 5 seconds, enter the PIN, open **Content**.
3. Press **Install** next to the version and confirm. Do not unplug the drive while it copies.
4. Wait for "Version … is installed", then press **Close staff area**.
5. Watch the exhibition start. Open one film and one narration.

The old version keeps running until everything is checked. Files that did not change are not copied again. If it is interrupted, start again: it continues where it stopped.

From a computer instead of a drive: step 4 of [ANDROID_KIOSK_PROVISIONING.md](ANDROID_KIOSK_PROVISIONING.md).

## Go back

- **By itself:** a new version is on trial until the page has reported three signs of life. If it does not start three times, the previous version returns after about 2 minutes. This does not detect wrong texts or a missing film, so look at the exhibition yourself.
- **By hand:** Content → **Go back to previous version**. The kiosk keeps the current and the previous version.

## Messages

| Message | Meaning |
|---|---|
| Not signed by the project, or it was changed | Built with another key, or `manifest.json` was edited. Build it again |
| The package is incomplete | Copy interrupted, or a `--since` package on a kiosk without the older version |
| A file is damaged or was changed | Copy it again, perhaps to another drive |
| Needs a newer version of the app | Update the APK first |
| Not enough free storage | Content → **Free unused space**. A full package needs its full size once more only where files changed |

## Signing key

- `node scripts/content-package.mjs keygen` creates the pair. It refuses to overwrite an existing key. For this project the key already exists.
- Never commit, mail or copy the private key to a kiosk. Keep an offline backup. The public key is part of the source code.
- **Change the key:** move the old private key away and run `keygen`. The new public key is added below the old one, so both are trusted. Build and install a new APK on all kiosks. Then remove the old block from `content_signing_public.pem` in the next release. If the old key was stolen, remove it at once.

## What was tested

- The full package was built and verified on a Mac.
- On emulators, packages of 95 to 506 MB were installed from a virtual USB drive and from a computer, including damaged, forged and incomplete ones, and rollback.
- **Not tested:** the full 2.7 GB package on a kiosk, and real USB drives. Measure the time of the first full installation on site.
