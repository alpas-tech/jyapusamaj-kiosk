# Voice Evaluation Report

Generated 2026-12-20 by `tools/voice_eval.py`, with raw data in `production/voice-eval/results.json`. Every number
below was measured on this machine (Apple M1 Max, 32 GB). Sample WAVs for human listening are in
`production/voice-eval/`. **No human listening test has taken place yet.** Naturalness, warmth and pronunciation
authenticity are unscored and need native listeners.

## Method
- Identical test sentences went to every engine: three English and three Nepali sentences about Lalitpur, Rato
  Machhindranath and Jyapu farmers. For Nepal Bhasa, the first six sourced terms from the Nepal Bhasa vocabulary
  entity were used (ज्वजलपा, लसकुस, सुभाय्, म्हं फु ला?, तारेमाम, भवान सरन).
- **Intelligibility** is measured by round-trip ASR. Whisper large-v3-turbo transcribes each clip on CPU, and the
  character error rate (CER) is computed against the input after normalisation. Whisper's own Nepali spelling variants
  inflate the Nepali CER. Whisper on MPS and `ngo-nepali-asr-v2` both emitted garbage tokens and were rejected as
  judges.
- **Technical checks** cover finite samples, peak level, clipping and silence.
- **Speed** is reported as RTF (generation time ÷ audio duration; lower is faster).
- A neural MOS predictor (UTMOS) was considered and **not used**: it can only be loaded by executing remote code from a
  third-party repository.

## Results

| Engine | Licence | Language | Mean CER | RTF | Defects | Notes |
|---|---|---|---|---|---|---|
| Kokoro-82M bf_emma / bm_george / bf_isabella / bm_fable | Apache-2.0 | English (British G2P) | 0.018 | 0.14–0.18 (MPS) | 0 | The only consistent error is "Machhindranath" |
| Kokoro-82M af_heart / af_bella / am_michael / am_fenrir | Apache-2.0 | English (American G2P) | 0.023 | 0.18–0.30 (MPS) | 0 | |
| macOS `say` Rishi (previous engine) | macOS system voice | English (Indian) | 0.035 | 0.15 | 0 | Robotic concatenative quality; Apple's macOS licence places limits on using system-voice output in distributed or commercial products |
| ngo-nepali-tts-v1 nepal_female | Apache-2.0 | Nepali | 0.130 | 5.0–6.8 (MPS fp32) | 0 | Dropped a sentence-initial word (हरेक) once |
| ngo-nepali-tts-v1 nepal_male | Apache-2.0 | Nepali | 0.176 | 4.9 | 0 | Same drop; slightly less clear |
| facebook/mms-tts-new | **CC-BY-NC-4.0** | Nepal Bhasa | not measurable | 0.17 (CPU) | 0 | Every character in vocabulary except "?". Nepali-ASR proxy CER 0.62 on single words (weak proxy, see below) |
| ngo-nepali-tts-v1 on Nepal Bhasa text | Apache-2.0 | (Nepali model) | not measurable | 6.8 | 0 | Nepali-ASR proxy CER 0.83. Not trained on Nepal Bhasa. **Not used for Nepal Bhasa** |

Engines tested and rejected, or unavailable:

| Engine | Reason |
|---|---|
| ai4bharat/indic-parler-tts | Gated model; no Hugging Face credential available. Retry if a token is provided |
| Piper | No Nepali or Nepal Bhasa voice |
| ngo CPU bf16 | RTF 18–20, too slow |
| ngo float16 on MPS | Produces NaN |
| ngo batched on MPS | Produces NaN, so generation runs one clip at a time |
| OpenBible Nepali VITS / F5 | CC-BY-SA. Bible-domain single-speaker voice; ngo has two speakers and is newer, so not prioritised |
| Commercial cloud TTS (Azure, Google) | No Nepal Bhasa voice exists in either service. Nepali voices would need paid credentials and send content off-machine; not required while the local quality is acceptable |

**Nepal Bhasa proxy.** No Nepal Bhasa ASR exists. As a weak signal, Whisper was forced to Nepali and its Devanagari
output compared with the input. On isolated words Whisper is unreliable for any engine, so these figures only rank the
two engines (MMS 0.62 versus ngo 0.83). They do not measure correctness. The test will be repeated on sourced Nepal
Bhasa sentences.

## Decisions

| Language | Engine | Status label in app |
|---|---|---|
| English | Kokoro-82M with character voice profiles (`content/characters/voice-profiles.json`) | "Synthetic narration" |
| Nepali | ngo-nepali-tts-v1, using the **draft AI translation** of the narration text | "Synthetic narration · draft translation awaiting native review" |
| Nepal Bhasa | facebook/mms-tts-new, applied **only to Nepal Bhasa text taken from attributable sources** (Nepal Bhasa Wikipedia leads, sourced vocabulary). Nothing is translated into Nepal Bhasa by AI | "Synthetic Nepal Bhasa · unverified pronunciation · non-commercial model licence" |

## Constraints that remain public-release blockers
1. **Nepal Bhasa narration accuracy needs native-speaker verification.** Text and pronunciation must both be checked.
   Use `content/translations/new/pronunciation.json`, which lists every term with status `needs-native-review`.
2. **mms-tts-new is CC-BY-NC-4.0.** Its audio may be used only in a non-commercial deployment. If the kiosk is
   commercial or revenue-generating, the Nepal Bhasa audio must be replaced, ideally by recordings from an
   authorised native speaker under a written release.
3. **Nepali draft translations need native review** before the Nepali audio can be called final.
4. **No voice cloning was used.** All voices are stock speakers of open-licensed models. If a real community narrator
   is recorded later, their written consent is required.

## Character voice profiles
See `content/characters/voice-profiles.json`. Story narrators are chosen by topic category:

| Narrator | Categories |
|---|---|
| Grandfather | History, folklore, heritage sites, preservation |
| Grandmother | Festivals, rituals, food, clothing, spirituality |
| Musician | Music, instruments, dances |
| Farmer | Agriculture, Jyapu community, institutions |
| Artisan | Crafts, architecture, arts |
| Guide | Topic overviews, language |

For Nepali, ngo has only two speakers (female and male), so they are mapped by character. Nepal Bhasa has one MMS
speaker.

## Production finding (2026-12-21): the Nepali model drops words on long inputs

The forced-alignment scores of Nepali clips collapsed on long texts. For example, `topic-newar-wood-carving` scored 0.26. The cause: given more than about 200 characters at once, `ngo-nepali-tts-v1` stops after roughly 14–17 s and **silently drops the rest of the text**. Those clips ran at 16–22 characters per second, against a natural 11–13. The original rate bound of 6–22 chars/s let them through, and 51 clips were affected.

**Fix** (`tools/narrate.py`):
- Nepali text is now synthesised sentence by sentence, in chunks of at most 150 characters (overlong sentences are split at commas), joined with 0.28 s pauses.
- Each chunk is rate-checked against 7–15.5 chars/s and retried with new seeds.
- A cached clip outside the bound is regenerated automatically.

The repaired example clip runs 30.5 s at 11.4 chars/s, with a mean alignment score of 0.84 (was 0.26).

**Ongoing safeguards:**
- `content:audit` and the readiness report (`coverage:report`) recompute the rate from each clip's measured duration, not from the flag stored at generation.
- The audit lists every out-of-bounds clip.
- The forced-alignment score now serves as an automatic content check for every language that has an aligner.

## Trial (2026-12-24): VoxCPM2 for de, nl, ru, id, vi, ko, ar, th, bn

**Engine.** `openbmb/VoxCPM2` (Apache-2.0, commercial use allowed), run offline in `tools/narrate.py`. Each narrator role takes its timbre from a fixed reference clip in `production/audio-src/voice-refs/`. These are synthetic Kokoro clips from the kiosk's own English narration, so no real person's voice is cloned. Output is stored at 24 kHz.

**Test.** Two clips per language: a long topic introduction (`topic-jyapu-agriculture`, 17–22 s, female guide) and a story scene (`story-araniko-2`, 10–13 s, male artisan). Each clip was read back by two offline speech recognisers and compared with the script. The table gives the character error rate (CER), with punctuation and case ignored. Raw results are in `reports/qa/voxcpm-trial-mms.json`.

| Language | MMS-1b-all topic / scene | Whisper large-v3-turbo topic / scene | Decision |
|---|---|---|---|
| German | 0.105 / 0.014 | — | Use |
| Dutch | 0.085 / 0.041 | — | Use |
| Russian | 0.077 / 0.047 | — | Use |
| Indonesian | 0.047 / 0.022 | — | Use |
| Arabic | 0.038 / 0.044 | — | Use |
| Vietnamese | 0.126 / 0.154 | 0.036 / 0.034 | Use |
| Korean | 0.274 / 0.175 | 0.038 / 0.018 | Use (MMS is weak in Korean; Whisper reads it almost exactly) |
| Thai | 0.041 / 0.109 | 0.036 / 0.141 | Use |
| Bengali | 0.336 / 0.133 | not usable (Whisper wrote Devanagari) | **Held back.** MMS lost the opening words of the topic clip, and no second recogniser could confirm the text. Needs a further check: more clips, or a Bengali listener |

**What the numbers say, and what they do not.**
- A low error rate means the words can be recognised. It says nothing about naturalness, stress or how cultural terms are pronounced.
- Most of the remaining errors are proper names: Jyapu, Newar, Phagpa, Kathmandu.
- No naturalness score was computed and none is claimed.
- Every language still needs a listening check by a native speaker (R-NV-009, R-NV-015).

**Speed.** On this machine generation runs at about 2.5–3.8 times real time, so a full language (563 clips, about 2.5 h of speech) takes roughly 7–9 hours. One Thai run under heavy memory pressure (swap full) ran at 248 times real time, so narration runs only as the single heavy job and restarts every 40 clips to release memory (`tools/narrate-langs.sh`).

**Memory (measured 2026-12-24).** VoxCPM2 uses about 13 GB on the Apple GPU, because the package forces float32 there (bfloat16 glitches). On the CPU with bfloat16 it ran at 10× real time and still peaked at 10.5 GB. With a virtual machine, an Android emulator and an IDE open on this 32 GB Mac, the full run made one clip in eight minutes while swap grew until the disk had under 2 GB free, so it was stopped. The run needs about 14 GB of free memory. `tools/narrate-langs.sh` resumes where it stopped and stops itself if free disk falls below 2 GB.
