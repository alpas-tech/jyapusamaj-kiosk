# Recording kit: real voices for the kiosk

Every voice in the kiosk today is synthetic and is labelled that way. This kit replaces the synthetic voices with real people. Each recording you add replaces its synthetic clip automatically, and the kiosk then shows **"Recorded voice"** with the speaker's chosen credit.

## What to record

| File | Language | What it contains |
|---|---|---|
| `scripts-new.csv` | Nepal Bhasa | 156 terms and short texts, all from cited sources |
| `scripts-ne.csv` | Nepali | 476 museum objects and 563 topic and story narrations |
| `scripts-en.csv` | English | 279 museum objects and 563 topic and story narrations |

Open a file in Excel, Numbers or Google Sheets. Each row has:
- `save_as`: the file name;
- `text`: the exact text to read;
- `scriptHash`: copy it into `takes.json` (see "After the session").

`SCRIPT_COUNTS.md` gives the totals.

**Order of priority:**
1. **Nepal Bhasa.** Native speakers from Lalitpur. Nothing can replace this, and it is required before public opening.
2. **Nepali.** The museum objects first (they are short), then the stories.
3. **English.**

Read the text exactly as written. If a word in the text looks wrong, do not correct it while reading. Note the row instead and tell the content team, because the text must be corrected at its source first.

## Who records

- **Speakers:** native speakers with a clear, calm voice. Different voices for different sections are welcome.
- **Consent:** every speaker signs `CONSENT_FORM.md` before recording. The signed form stays on paper with Jyapu Samaj.
- **Credit:** the speaker chooses how they are credited: a full name, a first name or "Volunteer, Lalitpur".
- **Withdrawal:** a speaker may withdraw consent at any time. Their voice is then removed at the next update.
- **No cloning:** the recordings are never used to train or clone a synthetic voice.

## Equipment and room

- **Recorder:**
  - A phone works: iPhone Voice Memos set to "Lossless", or an Android recorder app set to WAV.
  - A USB microphone or a handheld recorder (Zoom H1n or similar) is better.
- **Room:** quiet, with soft furnishings: curtains, a bed, cushions. Avoid tiled rooms. Turn off fans, and keep traffic, phones and clocks away.
- **Position:** about 20 cm (a hand-span) from the microphone, slightly to the side so breath does not pop.
- **Format:** WAV, 44.1 or 48 kHz, mono or stereo. FLAC is also accepted. Do not send MP3 or M4A.

## During the session

1. Record 10 seconds of silence in the room once, at the start, so the room noise can be checked.
2. **One file per row**, named exactly as `save_as`, for example `col-16.wav`.
3. Leave about half a second of silence before and after the text.
4. If you make a mistake, stop and record the whole row again. Never join pieces.
5. Speak at a natural museum-guide pace, not fast.
6. Take a break every 30 to 40 minutes, and drink water.

## After the session

1. **Listen:** a second native speaker listens to every take and checks it against the text. Put their name in `checkedBy`.
2. **Files:** put the files in `production/recordings-src/<language>/`, for example `production/recordings-src/ne/col-16.wav`. Use `new` for Nepal Bhasa, `ne` for Nepali and `en` for English.
3. **Speaker:** add the speaker once to `content/recordings/speakers.json`. The file contains an example.
4. **Takes:** add one line per take to `content/recordings/takes.json`, with the `id` and `scriptHash` from the CSV. The file contains an example.
5. **Run:**

   ```sh
   node scripts/run.mjs recordings:intake    # checks each take and puts it in place
   npm run pipeline                          # or the single stages: audio:master, subtitles:align, collection:build, content:integrate
   ```

`production/RECORDINGS_STATUS.md` then lists how many takes are in use and why any take was not used. The usual reasons are: no consent recorded, the script changed after recording, or the file is missing.

Back up `production/recordings-src/` to the project's private Google Drive folder. It is not stored on GitHub, because it is recordings of identifiable people.

**Films:** the 172 films contain the narration as it was when they were rendered. After a batch of recordings is in use, render the films again (`tools/film.py`) so that they carry the real voices too.

## Also in this kit

- `CONSENT_FORM.md`: the consent form for speakers.
- `FIELD_SOUND.md`: recording real sound in Patan, which replaces the generated ambience.
- `MUSEUM_SHOOT.md`: photographing and filming the museum objects.
