# Language coverage

Measured by `node scripts/run.mjs i18n:report` from the files on disk. A language is offered to visitors only at 100 % text, narration and subtitles.

| Language | Status | Text (9679 strings) | Narration | Subtitles | Terms (92) | Topics complete (190) | Voice engine | Review |
|---|---|---|---|---|---|---|---|---|
| Hindi (hi) | offered | 100.0 % | 100.0 % | 100.0 % | 92 | 190 | kokoro | AI draft, no human review |
| Chinese (Simplified) (zh-Hans) | offered | 100.0 % | 100.0 % | 100.0 % | 92 | 190 | kokoro | AI draft, no human review |
| Chinese (Traditional) (zh-Hant) | offered | 100.0 % | 100.0 % | 100.0 % | 92 | 190 | kokoro | AI draft, no human review |
| Japanese (ja) | offered | 100.0 % | 100.0 % | 100.0 % | 92 | 190 | kokoro | AI draft, no human review |
| Korean (ko) | in preparation | 100.0 % | 0.0 % | 0.0 % | 92 | 0 | none verified | AI draft, no human review |
| Bengali (bn) | in preparation | 100.0 % | 0.0 % | 0.0 % | 92 | 0 | none verified | AI draft, no human review |
| Thai (th) | in preparation | 100.0 % | 0.0 % | 0.0 % | 92 | 0 | none verified | AI draft, no human review |
| Vietnamese (vi) | in preparation | 100.0 % | 0.0 % | 0.0 % | 92 | 0 | none verified | AI draft, no human review |
| Indonesian (id) | in preparation | 100.0 % | 0.0 % | 0.0 % | 92 | 0 | none verified | AI draft, no human review |
| Arabic (ar) | in preparation | 100.0 % | 0.0 % | 0.0 % | 92 | 0 | none verified | AI draft, no human review |
| Spanish (es) | offered | 100.0 % | 100.0 % | 100.0 % | 92 | 190 | kokoro | AI draft, no human review |
| French (fr) | offered | 100.0 % | 100.0 % | 100.0 % | 92 | 190 | kokoro | AI draft, no human review |
| German (de) | in preparation | 100.0 % | 0.0 % | 0.0 % | 92 | 0 | none verified | AI draft, no human review |
| Italian (it) | offered | 100.0 % | 100.0 % | 100.0 % | 92 | 190 | kokoro | AI draft, no human review |
| Portuguese (Brazil) (pt) | offered | 100.0 % | 100.0 % | 100.0 % | 92 | 190 | kokoro | AI draft, no human review |
| Russian (ru) | in preparation | 100.0 % | 0.0 % | 0.0 % | 92 | 0 | none verified | AI draft, no human review |
| Dutch (nl) | in preparation | 100.0 % | 0.0 % | 0.0 % | 92 | 0 | none verified | AI draft, no human review |

## Review stages

Three separate stages. Only the third makes a translation "reviewed", and only a named person can complete it (`content/translations/REVIEWS.json`).

| Language | 1. AI translation | 2. Technical integration (measured) | 3. Native-speaker review |
|---|---|---|---|
| Hindi (hi) | Claude (AI draft from the English source text) | complete: 100 % text, narration and subtitles; 0 low-confidence subtitle alignments to listen to | not reviewed |
| Chinese (Simplified) (zh-Hans) | Claude (AI draft from the English source text) | complete: 100 % text, narration and subtitles; 5 low-confidence subtitle alignments to listen to | not reviewed |
| Chinese (Traditional) (zh-Hant) | OpenCC s2tw conversion of the zh-Hans draft; converted from zh-Hans with OpenCC | complete: 100 % text, narration and subtitles; 5 low-confidence subtitle alignments to listen to | not reviewed |
| Japanese (ja) | Claude (AI draft from the English source text) | complete: 100 % text, narration and subtitles; 14 low-confidence subtitle alignments to listen to | not reviewed |
| Korean (ko) | Claude (AI draft from the English source text) | incomplete | not reviewed |
| Bengali (bn) | Claude (AI draft from the English source text) | incomplete | not reviewed |
| Thai (th) | Claude (AI draft from the English source text) | incomplete | not reviewed |
| Vietnamese (vi) | Claude (AI draft from the English source text) | incomplete | not reviewed |
| Indonesian (id) | Claude (AI draft from the English source text) | incomplete | not reviewed |
| Arabic (ar) | Claude (AI draft from the English source text) | incomplete | not reviewed |
| Spanish (es) | Claude (AI draft from the English source text) | complete: 100 % text, narration and subtitles; 1 low-confidence subtitle alignments to listen to | not reviewed |
| French (fr) | Claude (AI draft from the English source text) | complete: 100 % text, narration and subtitles; 0 low-confidence subtitle alignments to listen to | not reviewed |
| German (de) | Claude (AI draft from the English source text) | incomplete | not reviewed |
| Italian (it) | Claude (AI draft from the English source text) | complete: 100 % text, narration and subtitles; 0 low-confidence subtitle alignments to listen to | not reviewed |
| Portuguese (Brazil) (pt) | Claude (AI draft from the English source text) | complete: 100 % text, narration and subtitles; 4 low-confidence subtitle alignments to listen to | not reviewed |
| Russian (ru) | Claude (AI draft from the English source text) | incomplete | not reviewed |
| Dutch (nl) | Claude (AI draft from the English source text) | incomplete | not reviewed |

Nepal Bhasa, Nepali and English are core languages; see production/COVERAGE_REPORT.md. Nepal Bhasa text is sourced (not translated) and unverified; Nepali is an AI draft; neither has had native review.
