# Audio

## What plays
| Sound | Origin | Label shown |
|---|---|---|
| Narration, English | Kokoro-82M stock voices (Apache-2.0) | Synthetic voice |
| Narration, Nepali | Stock Nepali model voices, male and female | Synthetic voice |
| Narration, Nepal Bhasa | Meta MMS `new` (**CC BY-NC 4.0**) | Synthetic voice, not verified |
| Music videos | Two licensed clips recorded in Lalitpur | Creator, place, licence |
| Field recording | One Patan recording | Recordist, place, licence |
| Background beds | Four original synthetic ambiences | "Not traditional music" |

No real person's voice has been cloned.

## Rules
- Narration is levelled to −16 LUFS, true peak −1.5 dB (`manifests/NARRATION_MANIFEST.json`).
- One foreground sound at a time. Beds duck under speech.
- An instrument without a verified recording stays silent and says so.
- No sacred or ceremonial music as background.
- Words are pronounced from [NEPAL_BHASA_PRONUNCIATION_REGISTRY.json](NEPAL_BHASA_PRONUNCIATION_REGISTRY.json), whose entries all still need a native speaker.

## Before a commercial installation
The Nepal Bhasa voice is licensed for non-commercial use only. Replace it with recordings by native speakers. That is also the best result: 156 clips, about 9 minutes.

## Recording a person
Quiet room, 48 kHz/24-bit, 20 cm from the microphone, one file per clip id, with written consent that names this kiosk. Put WAV files in `production/audio-src/new/`, then run `audio:master`, `align`, `subtitles:align` and `content:integrate`.
