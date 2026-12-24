# Nepal Bhasa language technology: what exists, what was tested, what it means

Researched and measured 2026-12-23 and 2026-12-24 on the build machine (Apple M1 Max, 32 GB, CPU inference). Nepal Bhasa here means
Newar, ISO 639-3 `new`. It is **not** Nepali (`npi`/`ne`). Every number in this file was measured in this session or is
quoted from the named source. Raw results are in `research/staging/nb-*.json`.

Status labels used below:
- **sourced-unverified**: copied from a licensed Nepal Bhasa source, not checked by a speaker.
- **AI draft**: produced by a machine translation or speech model. Never shown to visitors as Nepal Bhasa until a named native reviewer approves it.
- **native review required**: this is a public-release gate for every Nepal Bhasa string and clip, whatever its origin.

## 1. Summary

- **Text.** There is no usable machine translation into Nepal Bhasa that runs offline. MADLAD-400-3B-MT (Apache-2.0, the
  only open model with a Newari token) was run on this machine: **0 of 50** sourced topic titles, **0 of 22** sourced UI
  labels and **0 of 100** GATITOS words were reproduced; most outputs copy English, slip into Nepali or invent content
  (section 4.1). NLLB-200 has no Newari. The only online system (Google Translate) is ruled out by the kiosk's
  no-network rule. So Nepal Bhasa text must keep coming from **sourced human text** (Nepal Bhasa Wikipedia, MediaWiki
  messages, sourced vocabulary) and from native writers.
- **Lexicons.** GATITOS (CC BY 4.0, 4,001 entries) and English Wiktionary (CC BY-SA, 428 lemmas plus a rule-based IPA
  module) are open and usable as **reviewer aids**, not as display text. The standard dictionary (Manandhar, EFEO) is
  look-up only without permission. CLDR has no Newari locale (no month, weekday or number names).
- **Speech.** One Newari voice exists, MMS-TTS `new` (CC BY-NC 4.0, non-commercial only), and one Newari recogniser,
  MMS-1b-all with the `new` adapter (same licence). Used as an automatic read-back check, the recogniser gets
  **24 % character error** on the kiosk's 42 synthetic topic narrations against **29 %** on 200 real native
  utterances (Nwāchā Munā). So the synthetic leads are, to this model, about as recognisable as human read speech;
  single-word term clips are much worse (59 %). This is a gross-failure detector, **not** a pronunciation verdict.
- **Fixable defects found.** The voice silently skips visarga written as an ASCII colon (4 leads) and every Newa-script
  (Prachalit) character (3 leads). Re-synthesising sentence by sentence with ः restored lowered the recogniser's error on
  the 6 worst leads from 0.338 to 0.280 (optimistic: same model picked and scored the takes).
- **Release gate.** Every Nepal Bhasa string and clip is *sourced-unverified* or *AI draft* until a named native reviewer
  (ideally from Patan, via the Jyapu Samaj) approves it. No measurement here replaces that.

## 2. Resources

### 2.1 Dictionaries, lexicons and locale data

| Resource | URL | Licence | Covers | Use in kiosk | Tested | Result |
|---|---|---|---|---|---|---|
| **GATITOS English→Newari lexicon** (Google, part of SMOL) | https://huggingface.co/datasets/google/smol (`gatitos/en_new.jsonl`, `new_en.jsonl`) | **CC BY 4.0** | 4,001 English entries → Newari (4,467 reverse). Words and short phrases translated out of context by contracted translators | Reviewer input and an MT check list. Not for display as is | Yes | 48 of the 235 kiosk UI labels match a GATITOS entry exactly; 38 of those have no sourced value yet. Quality is mixed: some targets are Nepali forms (मेटाउन "delete" has the Nepali infinitive -उन; बन्द), and senses are context-free ("Play" → कासा/प्याखँ/नाटक). Of the 10 that overlap with already-sourced labels, only संगीत, कासा and इतिहास agree. File: `research/staging/nb-gatitos-ui-candidates.json` |
| **English Wiktionary, Newar** | https://en.wiktionary.org/wiki/Category:Newar_lemmas | CC BY-SA 4.0 (text and Lua modules) | 428 lemmas (388 nouns, 7 verbs), English glosses; 425 carry `{{new-IPA}}` | Glosses as reviewer input; IPA as a pronunciation aid | Yes | Glosses for 428/428 lemmas retrieved. Only 4 of the kiosk's 114 registry terms are Wiktionary lemmas |
| **Wiktionary `Module:new-IPA`** (rule-based Devanagari → IPA) | https://en.wiktionary.org/wiki/Module:new-IPA | CC BY-SA 4.0 | Any Devanagari Newar spelling (`{{new-IPA|term}}`) | Pronunciation aid for reviewers; possible TTS respelling input | Yes | IPA produced for **114/114** registry terms (e.g. ज्यापू [d͡ʑjapuː], पौभा [pəubʱa], तिकिझ्या: [tikid͡ʑʱjaː]). It transcribes spelling by rule: it is not a recorded or native-checked pronunciation, keeps some final schwas (चिकित्सक [t͡ɕikitsəkə]) and does not model Lalitpur speech. File: `research/staging/nb-wiktionary-lexicon.json` |
| Nepal Bhasa Wiktionary | https://new.wiktionary.org (redirects to Incubator `Wt/new`) | CC BY-SA | Incubator test wiki only; small | — | Checked | Not a live project; nothing to import |
| Unicode CLDR | https://github.com/unicode-org/cldr | Unicode licence | — | — | Yes | **No `new` locale** (`common/main/new.xml` and `seed/main/new.xml` both 404). CLDR has only the language name (en "Newari", ne "नेवारी"), a population figure, script Deva, and the Newa-script numbering system `newa` (𑑐–𑑙). No Nepal Bhasa month, weekday or number names exist in CLDR. |
| translatewiki.net / MediaWiki core | https://translatewiki.net | GPL-2.0+ | ~217 MediaWiki core messages | Already used (`content/translations/new/ui.json`) | Partly | The API is behind a Cloudflare challenge (HTTP 403 for scripts) this time, so other projects' Newari messages could not be surveyed |
| Mozilla Pontoon, Newari | https://pontoon.mozilla.org/new/ | MPL/CC0 per project | Common Voice and Terminology projects | — | Yes | **0 of 2,330 strings approved** (0 % localised) |
| Manandhar & Vergati, *Newari–English Dictionary* (1986), DSAL | https://dsal.uchicago.edu/dictionaries/manandhar | © École française d'Extrême-Orient, "no part may be stored, transmitted … or reproduced" | Kathmandu Newar, the standard reference dictionary | Look-up by a human reviewer only | Read terms | Cannot be copied into the kiosk or used as MT data without EFEO permission |
| Newar Online Dictionary (Toronto/UVA) | https://nod.utm.utoronto.ca/ | "All rights reserved" | Newar–English–Nepali–Italian glossary built from published word lists | Human look-up only | Read terms | No licence or download |
| Tatoeba | https://tatoeba.org | CC BY 2.0 FR | 17 Newari sentences, 0 linked to English | — | Yes | Too small to matter |
| Kansakar, *A Sociolinguistic Survey of Newar / Nepal Bhasa* (LinSuN, TU, 2011) | https://portal.tu.edu.np/downloads/Newar_2023_09_20_21_35_07.pdf | Report, no open licence | Dialect word lists, lexical similarity | Background for dialect questions | Read | See section 3 |

### 2.2 Machine translation

| System | URL | Licence | Newari? | Use | Tested | Result |
|---|---|---|---|---|---|---|
| **MADLAD-400-3B-MT** (Google), int8 CTranslate2 conversion | https://huggingface.co/google/madlad400-3b-mt · https://huggingface.co/Nextcloud-AI/madlad400-3b-mt-ct2-int8 | **Apache-2.0** | Yes: `<2new>` token present in the 256k vocabulary | Offline drafting only | Yes (2026-12-24, CPU, beam 4) | **Not usable, not even as a draft source.** 50 topic titles vs sourced titles: 0 exact, mean character similarity 0.17, chrF 13.8; 35/50 outputs contain English. 22 UI labels vs sourced labels: 0 exact, 14/22 contain English, several pure hallucinations (Home → "News 2017/09/30", Play → a date). 100 GATITOS words: 0 match a human target ("thank you" → Nepali धन्यवाद, not सुभाय्). 20 summary sentences: 13 look Nepal-Bhasa-like by a marker heuristic, but with content errors (Patan's monastery courtyards became "मस्जिद", mosques). Machine output kept only as evidence: `research/staging/nb-madlad-mt-check.AI-DRAFT.json` |
| MADLAD-400 7B / 10B | same family | Apache-2.0 | Yes | Drafting | No | 7B-BT GGUF q4 is 4.7 GB, 10B larger; not tried because of the 10 GB download budget and the 3B result |
| NLLB-200 | https://huggingface.co/facebook/nllb-200-distilled-600M | CC BY-NC 4.0 | **No**: 202 language tokens, only `npi_Deva` (Nepali); no `new_Deva` | — | Checked tokenizer | Not usable for Nepal Bhasa |
| Community NLLB fine-tunes for Newari (`Saran-Gangster/nllb-adapted-for-newari-v2`, `…-formal-v1`) | huggingface.co | None declared; NLLB base is CC BY-NC | Claimed | — | No | No card, no licence, ~2 downloads; not evaluated |
| IndicTrans2 | https://github.com/AI4Bharat/IndicTrans2 | MIT | No (22 scheduled Indian languages; Newari is not one) | — | No | — |
| Google Translate "Nepalbhasa (Newari)" (added June 2024, PaLM 2) | https://support.google.com/translate/answer/15139004 | Paid Cloud API, key required, content leaves the machine | Yes | **Not used** (online, paid, against the no-runtime-network and no-send-content rules) | No | Note only. Nepali Times reports the community contributed ~500,000 translations before launch |
| Academic English–Newari NMT | — | — | — | — | Searched | No English–Newari parallel corpus or NMT paper with released data was found. Machinetranslate.org lists Google as the only Newari MT API |

### 2.3 Speech recognition (automatic read-back check)

| System | URL | Licence | Newari? | Tested | Result |
|---|---|---|---|---|---|
| **MMS-1b-all**, adapter `new` | https://huggingface.co/facebook/mms-1b-all (`adapter.new.safetensors`, 9 MB on a 3.9 GB base) | **CC BY-NC 4.0** | **Yes** | Yes (all 156 delivered clips + 200 native utterances) | Read-back of every Nepal Bhasa narration clip (42 topic leads, 114 terms, 9.4 min) against the exact text sent to the voice: topic leads **mean CER 0.241** (median 0.247; 2 ≤ 0.10, 24 ≤ 0.25, **0 > 0.50**); terms **mean 0.592** (60/114 > 0.50; < 4 characters 0.77, ≥ 8 characters 0.39). Reference point on real native speech: 0.293 (next row). 20 Newa-script characters in the text are outside the model's vocabulary. Build-time check only, not shipped. File: `research/staging/nb-asr-check.json` |
| MMS-1b-l1107 | https://huggingface.co/facebook/mms-1b-l1107 | CC BY-NC 4.0 | Yes (adapter exists) | No | Older sibling of mms-1b-all |
| MMS-1b-fl102 | https://huggingface.co/facebook/mms-1b-fl102 | CC BY-NC 4.0 | No (FLEURS 102 languages) | — | — |
| Whisper | — | MIT | No Newari | Earlier | Forced to Nepali it is only a weak proxy (VOICE_EVALUATION_REPORT) |
| Nwāchā Munā benchmark models (Kathmandu University) | arXiv 2603.07554 / CHiPSAL 2026 | Not stated | Yes | No | Paper: Nepali Conformer fine-tuned with augmentation 17.59 % CER; zero-shot 52.54 %; Whisper-Small similar |
| Meelen, O'Neill & Coto-Solano 2024 (ComputEL-7) | https://aclanthology.org/2024.computel-1.12/ | Paper | Newar ASR, romanised | No | 12 % CER on romanised transliteration (as cited by Nwāchā Munā) |

### 2.4 Text-to-speech and speech data

| Resource | URL | Licence | Covers | Use | Tested | Result |
|---|---|---|---|---|---|---|
| **MMS-TTS `new`** (VITS) | https://huggingface.co/facebook/mms-tts-new | **CC BY-NC 4.0** | One speaker; trained on MMS religious-text read speech | In use (non-commercial deployment only) | Yes | Every Devanagari character in its vocabulary except "?" (VOICE_EVALUATION_REPORT). Read back by MMS-1b-all `new`: leads 0.241 CER, near the 0.293 of native speakers; single words unreliable. **Defects:** visarga written as ASCII ":" is not spoken (4 leads); Newa-script words are skipped though still in the subtitles (`topic-bisket-jatra`, `topic-mohani-dashain`, `topic-nepal-bhasa`). Sentence-level re-synthesis with ः restored: 6 worst leads 0.338 → 0.280, 5 of 6 better (section 4.3). Dialect and naturalness: unknown until a native listener rates it |
| Other Newari TTS (Piper, Coqui, Indic-Parler, espeak-ng, Kokoro) | — | — | **None found.** espeak-ng lists Nepali (`ne`) but no Newari; Piper has neither | — | Checked | No second engine exists |
| **Common Voice, Newari (`new`)** | https://commonvoice.mozilla.org | CC0 | Locale exists but is **not contributable**: 0 % site localisation, **0 sentences**, **0 recorded hours, 0 speakers** (API `stats/languages`, fetched 2026-12-22) | Future CC0 data source if the community opens it | Yes | Nothing to train on today |
| **Nwāchā Munā** speech corpus | https://huggingface.co/datasets/ilprl-docse/Nwacha_Muna_A_Newari_ASR_Dataset | **No licence on the dataset card** (paper says "openly release") | 5.39 h, 4,575/576/576 utterances, 18 speakers (Banepa, Dhulikhel, Panauti, **Patan**), mostly read formal sentences; texts from Nepal Bhasa Wikipedia, OSCAR, newspapers, Bloom Library, textbooks | ASR calibration only, locally; not redistributed, not used for training | Yes: test split, first 200 utterances (10.3 min), local measurement only | MMS-1b-all `new` on native human speech: **mean CER 0.293**, median 0.281, 90th percentile 0.50; 21/200 ≤ 0.10, 92/200 ≤ 0.25. Better than the paper's zero-shot 52.54 %, worse than its fine-tuned 17.59 %. No utterance text or audio copied into the repo (no licence declared); the 238 MB parquet sits in the session scratchpad only |
| KU `DOAIxILPRL-KU/newari_test` | huggingface.co | "unknown", gated | 100k–1M Newari/Nepali text rows | — | No | Licence unknown, gated |
| OpenSLR | https://www.openslr.org | various | Nepali TTS (SLR43) and ASR (SLR54); **no Newari** | — | Checked | — |
| Google FLEURS / FLORES+ | — | CC BY-SA | Nepali only (`npi_Deva`); no Newari | — | Checked FLORES+ file list | — |
| Bible.is / MMS-lab recordings | — | Copyrighted recordings; MMS released only models | Probably source of MMS Newari voice | — | — | Not obtainable as data |
| Let's Read Nepal (Asia Foundation) children's books in Nepal Bhasa | https://asiafoundation.org | Usually CC BY 4.0 (check per book) | 6+ stories | Possible CC text source for reading practice, not heritage content | No | — |

## 3. Lalitpur (Yala) variety

- Kathmandu (Yẽ) and Lalitpur/Patan (Yala) Newar are normally grouped as one variety, *Yeṃ-Yala bhāy*, the standard used in
  media and academia. English Wikipedia ("Newar language", Dialects) says: "Due to the similarity between Kathmandu and
  Lalitpur Newar, it is often grouped as one." Kansakar's verb-morphology grouping (2011) places Kathmandu, Lalitpur,
  Kirtipur, Chitlang and Lele together, apart from Bhaktapur (Khwopa) and Thimi.
- Kansakar 2011, Table 3.3 (210-word lists): Bhaktapur shares only **58 %** of the list with Kathmandu. Badikhel Pahari,
  spoken on the edge of Lalitpur district, shares **25 %** with Kathmandu and is a separate case. Lalitpur city itself was
  not measured separately in that table, consistent with it being treated as the standard variety.
- Table 3.4/3.5 give the kind of differences that matter for narration: lexical (Kathmandu *lukha* vs other valley
  dialects *khapa* "door"; *lə:* vs *na:* "water") and vowel shifts (*mikha* vs *mikhe* "eyes"; *dzhipĩ* vs *dzhipu*
  "we"). The "other valley" column mostly reflects Bhaktapur-type speech.
- **Consequences for the kiosk.** (1) Wikipedia text is in the standard Yeṃ-Yala written form, which suits Lalitpur.
  (2) No source documents systematic Patan-specific pronunciation; any Patan features (and Jyapu community vocabulary)
  have to come from Patan speakers in review. (3) The MMS voice's dialect is undocumented. (4) Spelling is not
  standardised (visarga as ः or ASCII ":", अय्‌लाः/अयला), so a house style must be fixed by the reviewer.

## 4. Experiments on this machine

All runs on CPU with `nice`, while a film render was also running. Scripts and logs are in the session scratchpad
(`/private/tmp/claude-501/s/839788553484/scratchpad/nb/`); results in `research/staging/`.

### 4.1 Machine translation: MADLAD-400-3B-MT (int8, CTranslate2)

Inputs were English text whose Nepal Bhasa counterpart is already sourced, so outputs could be compared with human text.

| Test | n | Result |
|---|---|---|
| Topic titles vs sourced Nepal Bhasa titles | 50 | 0 exact; mean character similarity 0.17; corpus chrF 13.8; 35 contain Latin letters |
| UI labels vs sourced labels | 22 | 0 exact; mean similarity 0.14; 14 contain Latin letters; hallucinations such as Home → "News 2017/09/30", Search → a Nepali sentence about a COVID-19 lockdown |
| GATITOS words and phrases vs human targets | 100 | 0 matches; 26 of the first 40 contain English; "thank you" → धन्यवाद (Nepali), "hello" → हेल्लो |
| English summaries (no parallel text exists) | 20 | Marker heuristic: 13 Nepal-Bhasa-like, 7 undetermined (several left in English). Asked for Nepali (`<2ne>`), all 20 come out Nepali-like, so the `<2new>` tag does change the output. Content errors: "185 मस्जिदया दरबार" (mosque courtyards) for Patan's monastery courtyards; names respelt (Vajracharya → वाज्राचारी) |

Run time: about 20 minutes for ~210 segments. The 235-label UI draft step was skipped as unnecessary. Conclusion:
3B output would cost a reviewer more than writing from scratch, and would risk Nepali or invented content passing as
Nepal Bhasa. The 7B/10B models were not tested (download size; disk has ~16 GB free and is shared). File:
`research/staging/nb-madlad-mt-check.AI-DRAFT.json` (**AI draft, never for display**).

### 4.2 ASR read-back of the delivered narration (MMS-1b-all + `new` adapter)

- All 156 clips in `public/media/narration/new/` were transcribed and compared with their source text in
  `production/audio-src/new/*.json` (CER after NFC, removing punctuation, spaces, ZWJ/ZWNJ/LRM). Results in the table
  of section 2.3. This covers the "about 30 clips" sample asked for many times over.
- Calibration on native human speech (Nwāchā Munā test split, 200 utterances, 18-speaker corpus that includes Patan):
  0.293. Topic leads score 0.241, so the recogniser understands the synthetic voice about as well as real readers.
- Caveats. MMS-TTS and MMS-ASR come from related MMS training data, which can flatter the voice. Low CER does not show
  correct or natural pronunciation, right stress or Lalitpur speech. CER on 1–3-word clips is noise. Spelling
  conventions differ between corpora, which inflates every figure. **This is not a substitute for native review.**
- Worst leads (candidates for review first): `topic-dapha-bhajan` 0.41, `topic-nepal-bhasa` 0.40, `topic-charya-nritya`
  0.40, `topic-nepal-sambat-calendar` / `-era` 0.39, `topic-rato-machhindranath-jatra` 0.39.

### 4.3 Sentence-level re-synthesis (MMS-TTS `new`)

Six leads (the 4 with ASCII-colon visarga and the 2 other worst) were re-synthesised one sentence at a time, with
":" after Devanagari spoken as ः, best of 4 seeds per sentence by ASR CER, 0.35 s pauses. Same metric for both arms:

| Lead | Whole text, production seed | Sentence by sentence |
|---|---|---|
| bhujimol-script | 0.171 | 0.224 |
| bisket-jatra | 0.304 | 0.275 |
| lalitpur-city | 0.282 | 0.235 |
| nepal-bhasa | 0.420 | 0.290 |
| dapha-bhajan | 0.452 | 0.333 |
| charya-nritya | 0.400 | 0.320 |
| **Mean** | **0.338** | **0.280** |

5 of 6 improved. Seeds were chosen by the same ASR that scores them, so the gain is an upper bound. Audio was kept in
the scratchpad; nothing in `public/media` was replaced. Newa-script words are still not spoken by either method (the
voice has no such characters); the reviewer must decide whether to give a Devanagari reading for narration only.
File: `research/staging/nb-tts-sentence-resynth.json`.

### 4.4 Lexicon checks (earlier in this session)

GATITOS vs the 235 UI labels and Wiktionary IPA for the 114 registry terms: see section 2.1 and the two staging files.

### 4.5 Not tested, and why

- MADLAD 7B/10B, community NLLB Newari fine-tunes: download size or no licence.
- Any Newari TTS other than MMS: none exists.
- Naturalness / MOS: no Newari-capable automatic rater exists, and an automatic score would not replace listeners.
- translatewiki.net survey of non-MediaWiki projects: blocked by a Cloudflare challenge.

## 5. Recommendations

### 5.1 What the kiosk can responsibly use now

1. **Sourced text only.** Keep Nepal Bhasa display text to attributable human sources (Nepal Bhasa Wikipedia leads,
   MediaWiki messages, sourced vocabulary), labelled *sourced-unverified* until reviewed. Where no Nepal Bhasa source
   exists, show the fallback and name the language really shown. **Do not use MADLAD, NLLB or GATITOS output as display
   text.**
2. **MMS-TTS `new` narration only in a non-commercial deployment** (CC BY-NC 4.0), labelled synthetic and unverified,
   crediting Meta MMS. If the kiosk charges entry, sells anything through it or is run commercially, the Nepal Bhasa
   audio has to be replaced.
3. **Two cheap voice fixes worth applying, after review:** speak ASCII-colon visarga as ः (spoken form only; the
   display spelling is the reviewer's call) and synthesise per sentence with an ASR gross-failure check (reject sentences
   above ~0.5 CER). Keep the MMS-1b-all read-back as a **build-time check only** (also CC BY-NC; never shipped).
4. **Reviewer aids, not content:** GATITOS candidates (CC BY 4.0, credit Google), Wiktionary glosses and rule-based IPA
   (CC BY-SA, credit Wiktionary) can be shown to reviewers to speed up their work.

### 5.2 What needs a native speaker or the Jyapu Samaj

- **Release gate:** a named native reviewer, ideally from Patan, approves every Nepal Bhasa string and clip. Start with
  the 114 terms (`content/translations/new/pronunciation.json`) and the six worst leads listed in 4.2.
- Decide a **house spelling** (visarga ः vs ":", अय्‌लाः/अयला, use of Prachalit/Ranjana script alongside Devanagari).
- Listen to the MMS voice: is its pronunciation acceptable for Lalitpur visitors? Which words does it get wrong?
- Supply Jyapu and Patan-specific vocabulary and local names for festivals, foods and places that Wikipedia lacks.
- Write (not translate by machine) the UI labels that have no sourced value; 38 have GATITOS candidates to start from.

### 5.3 What would unlock better quality

| Step | Who | Unlocks |
|---|---|---|
| **Record native narrators in Patan** (Jyapu Samaj members; written consent and a licence to the kiosk) | Jyapu Samaj, project team | Replaces CC BY-NC synthetic audio; authentic Lalitpur speech; no commercial restriction |
| **EFEO permission** to quote Manandhar & Vergati entries | École française d'Extrême-Orient | Cited glosses and spellings in the term registry |
| **Nwāchā Munā licence** from the ILPRL/Kathmandu University authors | Dataset authors | Keep the calibration set; a fine-tuned Newari ASR (paper reports 17.6 % CER) as a better automatic check |
| **Common Voice Newari** sentence collection and recording (CC0) | Newar community, Mozilla | Open speech data for a future voice not bound by BY-NC |
| Newari speech or TTS model under a permissive licence, trained on consented recordings | A university partner (e.g. KU ILPRL, TU Central Department of Linguistics) | A voice usable commercially |
| CLDR `new` locale (months, weekdays, numbers, Nepal Sambat names) | Native contributors via the CLDR survey tool | Proper dates and numbers in Nepal Bhasa |
| Licence clarification for Newar Online Dictionary and Let's Read Nepal books | Rights holders | More open reviewer reference and simple reading text |
