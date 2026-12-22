# Source question findings

Checked 2026-12-21/22 against the sources cited in each topic (via `research/SOURCE_REGISTRY.json`) plus a few extra pages where the cited ones were silent (marked "extra"). Questions 1-32 come from `docs/SOURCE_QUESTIONS.md`; 33-34 were added later.
Nepal Sambat conversion used: NS year N runs from about October N+879 to October N+880 CE.

Paths are relative to `content/topics/` unless they start with `content/` or `manifests/`. Where a string is also copied into `content/stories/`, `content/quizzes/quiz-bank.json` or `content/timelines/master-timeline.json`, those copies need the same change (the generated copies are listed under each question).

## Summary

| Verdict | Count | Questions |
|---|---|---|
| error | 11 | 5, 6, 7, 17, 18, 21, 24, 27 (spelling note only), 28, 30, 33 (wording only) |
| both documented | 13 | 1, 2, 3, 4, 11, 13, 14, 15, 23, 25, 26, 32, 34 |
| not a contradiction | 9 | 8, 10, 12, 16, 19, 20, 22, 29, 31 |
| unresolved | 1 | 9 |

Q27 and Q33 are counted as errors because the wording should change, but in both cases the existing text is defensible; see notes.

---

## 1. Rato Machhindranath: "about a month" vs "about two months"
**Verdict: both documented.**
- src-fest-001 (Wikipedia): the chariot tours Lalitpur "on a tour that lasts a month". src-rit-007 and src-fest-008 (Kathmandu Post): "month-long". src-rit-062 (Rubin Museum): the festival spans "about two months". src-fest-006 (NepJOL): the journey "can last from one to four months, depending on the lunar calendar".
- Proposed change (make the story match the summary without losing the variation):
  - File: `spirituality/rato-machhindranath-bunga-dyah.json` (story.scenes[3].narration) and `content/stories/story-rato-machhindranath-bunga-dyah.json` (scenes[3].narration and .spoken)
  - Old: `rides a tall chariot through Patan for about two months`
  - New: `rides a tall chariot through Patan for a month or more`

## 2. Chitrakar: "Pum" or "Pun"
**Verdict: both documented** (two romanisations of the same word).
- src-gapa-034 (Toffin): "Citrakār painter caste (New. Pum)". src-arch-043 (Wikipedia, Paubha): "known as Pun (पुं)". Extra: en.wikipedia.org/wiki/Chitrakar also "pun (पुं)". The Devanagari ends in anusvara, which is romanised as either m or n.
- Proposed change (optional, for consistency):
  - File: `arts/newar-mask-making.json` quiz[0].explain (and quiz-bank questions[20].explain)
  - Old: `called Pum in Nepal Bhasa`
  - New: `called Pun (also written Pum) in Nepal Bhasa`

## 3. Siddhi Narasimha to Shrinivasa: 1641 / 1657 / 1661; abdication 1685 or 1687
**Verdict: both documented.** The dates are different events.
- src-hist-023 and src-hist-025 (Wikipedia): Shrinivasa shared duties from 1641, was joint ruler from 1649, was recognised as king when his father went into religious exile in 1657, and was crowned in 1661. Siddhi Narasimha died in Varanasi in 1661. src-hist-025 gives the abdication as 1685; src-hist-024 (Kingdom of Lalitpur) gives 1687. src-hist-025 also gives 1687 as the year he died.
- The only misleading string is the Siddhi Narasimha summary, which gives 1661 as the end of his reign but also says he renounced the throne.
  - File: `history/siddhi-narasimha-malla.json` summary
  - Old: `King of Patan from 1619 to 1661 who made`
  - New: `King of Patan from 1619 until he renounced the throne in 1657, who made`
  - Then old: `He later renounced the throne for a religious life.` New: `He died in Varanasi in 1661.`
- The rest (1641 shared rule, "in the 1680s", "1685 ... (1687 in some sources)") is correct as written.

## 4. Chittadhar Hridaya: 1940 or 1941-45
**Verdict: both documented.** He was sentenced in 1940 and served 1941-1945.
- Extra: en.wikipedia.org/wiki/Chittadhar_Hridaya: "in 1940, he was sentenced to six years in jail"; "began his sentence on January 20, 1941"; released "11 November 1945". src-gapa-005 / src-lang-006: crackdown in 1940, writers released in 1945. src-lang-007: "1941-1945 are known as the jail years".
- Proposed change (so "1940" does not read as the start of the prison term):
  - File: `history/rana-period.json` story.scenes[3].narration (and `content/stories/story-rana-period.json` scenes[3].narration/.spoken)
  - Old: `In 1940 the government jailed many writers.`
  - New: `In 1940 the government sentenced many writers to prison.`
  - File: `cultural-preservation/nepal-bhasa-revival.json` story.scenes[2].narration (and its story file)
  - Old: `In 1940 the regime jailed writers such as Chittadhar Hridaya`
  - New: `In 1940 the regime sentenced writers such as Chittadhar Hridaya to prison`
- The 1940 timeline label ("Rana crackdown jails Nepal Bhasa writers") and the 1941-1945 entries can stay.

## 5. NS 345 = "1215 CE"; NS 336 = "1217 CE"
**Verdict: error** (both conversions are wrong).
- NS 345 = Oct 1224 to Oct 1225 CE. The 1215 figure is in src-lang-002 (Wikipedia, Ranjana), which is itself inconsistent with the NS year. Supporting the NS year: src-arch-006 (Kathmandu Post) and extra sources diplomatnepal.com and timesofoman.com (ANI) say the gold Prajnaparamita at Kwa Baha is believed to date from the reign of Abhaya Malla, who reigned 1216-1255 (extra: en.wikipedia.org/wiki/Abhaya_Malla), so 1215 is too early. (The Kathmandu Post headline "898-year-old" does not fit either date and should not be used.)
- NS 336 = Oct 1215 to Oct 1216 CE. The "1217" is in src-gapb-002 (Kathmandu Post). Extra: Rising Nepal (risingnepaldaily.com/news/87726) repeats "since 336 Nepal Sambat" but adds "during the reign of King Amar Malla", who reigned 1530-1560; the start date is therefore weakly supported.
- Proposed changes:
  - `scripts/ranjana-script.json` timeline[1].date (and master-timeline events[35].date): Old `1215 CE (NS 345)` New `c. 1225 CE (NS 345)`; sortYear 1215 to 1225.
  - `scripts/ranjana-script.json` description: Old `Nepal Sambat 345 (1215 CE)` New `Nepal Sambat 345 (about 1225 CE)`
  - `scripts/ranjana-script.json` history: Old `dated gold-ink manuscript of 1215 CE` New `dated gold-ink manuscript of about 1225 CE`
  - `festivals/sikali-jatra.json` timeline[0].date (and master-timeline events[36].date): Old `Nepal Sambat 336 (1217 CE)` New `Nepal Sambat 336 (1215–1216 CE)`; sortYear 1217 to 1216.
  - `festivals/sikali-jatra.json` history: Old `since Nepal Sambat 336 (1217 CE); this date comes from a single source.` New `since Nepal Sambat 336 (1215–1216 CE); the source gives 1217 CE, which does not match the Nepal Sambat year, and the date is not confirmed elsewhere.`

## 6. Araniko to Tibet "1278"
**Verdict: error.**
- src-gapa-003 (Wikipedia, Araniko): Kublai's decree 1260; Arniko met Phagpa in Tibet in 1261; reached Shangdu by the end of 1262. src-gapa-001 (Rubin): invited in 1261. src-gapa-002 (Nepali Times): 1260. Only src-arch-051 (Wikipedia, Nepalese sculpture) has 1278, with no support elsewhere.
- Proposed changes:
  - `architecture/newar-pagoda-architecture.json` timeline[2] (and master-timeline events[40]): date Old `1278 CE` New `1260–1262 CE`; sortYear 1278 to 1261; sources add `src-gapa-003`.
  - `architecture/newar-pagoda-architecture.json` history: Old `in 1278 he led Newar craftsmen to Tibet` New `in 1260–1261 he led Newar craftsmen to Tibet`
  - `craftsmanship/lost-wax-metal-casting.json` history: Old `In 1278 Araniko led Newar craftsmen` New `In 1260–1261 Araniko led Newar craftsmen`; its timeline entry date `1278 CE` to `1260–1262 CE`, sortYear 1261, add source `src-gapa-003`.

## 7. Kumbheshwar: one of two five-storey temples "in Nepal" or "in the valley"
**Verdict: error** ("in Nepal" is broader than the sources).
- src-arch-012 (Wikipedia, complex): one of only two free-standing five-storied temples, with Nyatapola, "in Kathmandu valley". Extra: en.wikipedia.org/wiki/Nyatapola_Temple: "one of only two five storey temples in the Kathmandu Valley". src-arch-011 and src-arch-013 give no area.
- File: `heritage-sites/kumbheshwar-temple.json` summary. Old `one of only two free-standing five-storey temples in Nepal` New `one of only two free-standing five-storey temples in the Kathmandu Valley`

## 8. Seto Machhindranath: starts at Jamal, or Jana Baha to Durbar Marg
**Verdict: not a contradiction.**
- src-fest-049 (Wikipedia): the image is carried from Jana Baha "to Durbar Marg where the actual procession begins"; "On the first day, the chariot is pulled from Jamal, Durbar Marg"; the image is said to have been found at Jamal, "the exact spot where the Chariot is made". Jamal is at the Durbar Marg end, so both describe the same starting point. No change needed.

## 9. Amar Malla: 1460 and about 1513
**Verdict: unresolved: needs a cultural reviewer.**
- src-fest-037 (Wikipedia, Pahan Charhe): Amar Malla started the palanquin procession "in Nepal Sambat 580 (1460)". src-arch-018 (Wikipedia, Khokana): Rudrayani temple built "during the reign of Amar Malla during 1570 B.S (1513 AD)" and elsewhere "15th century". Extra: en.wikipedia.org/wiki/Amara_Malla gives Amara (Narendra) Malla of Kantipur as reigning 1530-1560 and credits him with the Khokana Rudrayani temple; neither 1460 nor 1513 falls in that reign. No source checked names a second King Amar Malla. The two dates do not fit the documented reign.
- Proposed hedges:
  - `festivals/pahan-charhe.json` timeline[0].label (and master-timeline events[65]): Old `Amar Malla credited with starting the palanquin procession` New `Amar Malla credited with starting the palanquin procession (date as given by Wikipedia; other sources date his reign 1530–1560)`
  - `heritage-sites/khokana.json` timeline[0].label (and master-timeline events[68]): Old `Rudrayani temple rebuilt under Amar Malla` New `Rudrayani temple rebuilt under Amar Malla (sources differ on the date)`
  - `heritage-sites/khokana.json` description: Old `King Amar Malla rebuilt it around 1513` New `King Amar Malla rebuilt it, around 1513 according to one source,`

## 10. "Arniko" and "Araniko"
**Verdict: not a contradiction** (spelling variants of one name; Wikipedia gives Aniko, Anige, Araniko, Arniko).
- The altNames entry is correct. For consistency in quizzes only:
  - `history/nepal-sambat-era.json` quiz[1].options[1] (and quiz-bank questions[234].options[1]): Old `Arniko` New `Araniko`
  - `history/lalitpur-city.json`: `the sculptor Arniko is said to have been born here` and `The sculptor Arniko is said to have been born in Yala.` could become `Araniko`. Optional.

## 11. "Newars were not allowed to join the army until 1951"
**Verdict: both documented, but only one cited source states the 1951 date.**
- src-gapa-007 (Wikipedia, Newar caste system): "Newars were not admitted in the army till 1951 A.D." src-gapa-006 (Kamal P. Malla, Himal): the Gorkhali army and civil administration "did not recruit the Newars"; civil posts opened partly from 1804. src-gapa-004 (Rana dynasty) does not mention Newars and the army. A web search found nothing else on the 1951 date. The story also skips the exceptions that src-gapa-007 mentions.
- Proposed softening:
  - `history/rana-period.json` story.scenes[1].narration (and `content/stories/story-rana-period.json`): Old `but Newars were not allowed to join the army until 1951.` New `but Newars were generally kept out of the army; one account says they were not admitted until 1951.`
  - Timeline[9] label (and master-timeline events[195]): Old `End of Rana rule; Newars admitted to the army` New `End of Rana rule; Newars admitted to the army, according to one account`; sources: keep `src-gapa-007`, drop `src-gapa-004` (silent on this).

## 12. Sino-Tibetan vs Tibeto-Burman
**Verdict: not a contradiction.** Tibeto-Burman is the branch of Sino-Tibetan that Newar belongs to (src-lang-001; src-gapa-001 Rubin: "a Tibeto-Burman language"). Optional: in `language/nepal-bhasa.json` summary, Old `A Sino-Tibetan language` New `A Tibeto-Burman (Sino-Tibetan) language`.

## 13. Yomari shape: fish, or egg/teardrop
**Verdict: both documented.**
- src-fest-035 (Wikipedia, Yomari Punhi): "dough shaped like fish". src-fest-036 / src-food-003 (Kathmandu Post): "a unique teardrop shape", and "some refer to it as a fish and others as gajur". src-food-032/033 (OnlineKhabar): said to resemble a fig. src-food-008: like a conch with a pointy tip.
- Proposed: `festivals/yomari-punhi.json` description: Old `shaped like a fish,` New `shaped like a teardrop, which some compare to a fish,`. The child text "shaped like fish or little gods" can stay.

## 14. Kumbheshwar linga: silver-sheathed or golden
**Verdict: both documented** (different sources describe different parts).
- src-arch-012 (Wikipedia, complex): devotees worship "the embossed silver sheath worn by the temple's sacred linga" in the pavilion in the pond. src-fest-044 (ISTB, Vienna): "one of the two golden Śivaliṅga icons", used once a year, mostly a coiled snake. A golden linga with a silver sheath is possible but no source checked says so.
- Proposed: `heritage-sites/kumbheshwar-temple.json` description: Old `a silver-sheathed linga is placed in a pavilion` New `a linga is placed in a pavilion (described as golden by one source and as wearing an embossed silver sheath by another)`. The festival topic can stay as it is.

## 15. Khokana: about 8 km or about 10 km
**Verdict: both documented** (different reference points).
- src-arch-018 and src-arch-019: "about 8 km south of Kathmandu". src-gapb-002 (Kathmandu Post): "10kms from the city's core".
- Proposed: `festivals/sikali-jatra.json` description: Old `about 10 km from the city core` New `about 8 to 10 km from central Kathmandu`

## 16. Rajkulo: 11.2 km or about 14 km
**Verdict: not a contradiction** (two different routes).
- src-lang-034 (Nepali Times): the Patan Rajkulo "used to be 11.2 kms from Tika Bhairab to Darbar Square". src-gapc-026 (Ratopati): "approximately 14.2 km Rajkulo system from Nallu-Tika Bhairav to Saptapatal".
- Proposed (clarify only): `cultural-preservation/saptapatal-pond.json` description: Old `the roughly 14 km rajkulo from Nallu–Tika Bhairav` New `the roughly 14 km rajkulo route from Nallu and Tika Bhairav to the pond`

## 17. Lalitpur independent 1482-1768
**Verdict: error** (the fact row leaves out 1597-1619).
- src-hist-040 (Country Study): Sivasimha Malla conquered Patan in 1597 and united it with Kathmandu. src-hist-024: between 1597 and 1603 Patan came under Kantipur; independence declared in 1619 (src-hist-023).
- `history/history-of-lalitpur.json` facts[0]: Old `Lalitpur was an independent Malla kingdom from 1482 until 1768.` New `Lalitpur was a Malla kingdom from 1482 until 1768, though Kathmandu ruled it from about 1597 to 1619.`

## 18. Pahan Charhe: Chilla "March–April"
**Verdict: error** (the date range is attached to the month, but it is the festival's date range).
- src-hist-027 (Wikipedia, Nepal Sambat): Chilā, 5th month, February–March. Extra: en.wikipedia.org/wiki/Chila_(month): "roughly aligns with March". src-fest-037: 2025 festival on 28-30 March. The festival falls late in Chilla, so it is in March or early April.
- `festivals/pahan-charhe.json` description: Old `Chilla, the fifth month of Nepal Sambat (March–April).` New `Chilla, the fifth month of Nepal Sambat, and falls in March or early April.`

## 19. "The larger dhimay, made from a hollowed log"
**Verdict: not a contradiction** (the translators' guess that this means the dha is not supported).
- src-music-024 (Wikipedia, Musical instruments of Nepal), dhimay entry: "A larger dhimay. Double headed drum ... Uttis log hollowed out". src-music-009: the instrument is also called mā. src-music-022 says the dha is also a hollow trunk, but the gloss belongs to mā dhime. No change needed.

## 20. Oku Bahal and Uku Bahal
**Verdict: not a contradiction** (spelling variants; `heritage-sites/uku-bahal.json` lists Oku Bahal in altNames; src-gapc-022 uses "Oku Bahal").
- For consistency inside one topic: `craftsmanship/kuber-singh.json` nepalBhasa[0].meaning: Old `held this role in Oku Bahal` New `held this role in Uku Bahal`

## 21. "Nepal Sambat 818 (1689 CE)"
**Verdict: error.** NS 818 = Oct 1697 to Oct 1698 CE.
- src-gapc-035 (OnlineKhabar) gives "Nepal Sambat 818 (1689 AD)" for the Malati Chowk record. Extra: en.wikipedia.org/wiki/Bhupatindra_Malla: the Malati Chowk palace in Bhaktapur was completed in NS 818 under Bhupatindra Malla (reigned from 1696), which fits 1697-98 and not 1689. The NS 345 part of this question is covered in Q5.
- `agriculture/rice-planting-rituals.json` history: Old `Nepal Sambat 818 (1689 CE)` New `Nepal Sambat 818 (1697–1698 CE)`
- Same file, timeline[0] (and master-timeline): date Old `1689 CE (Nepal Sambat 818)` New `1697–1698 CE (Nepal Sambat 818)`; sortYear 1689 to 1698.
- Same file, description: Old `a 1689 inscription in Bhaktapur` New `an inscription of Nepal Sambat 818 (1697–1698) in Bhaktapur`

## 22. Mahaprajna ordained 1928 but expelled 1926
**Verdict: not a contradiction.** Two ordinations.
- src-gapc-019 (Bechert and Hartmann): about 1924 Mahaprajna took the pravrajya in Tibet; he was expelled from Nepal; "In the year 1928 he again received, in Kusinagar, an ordination as śrāmaṇera in the Theravada tradition". src-gapc-018: the 1926 exiles "had been ordained under the Tibetan Buddhist tradition".
- Proposed clarification: `spirituality/theravada-revival.json` description: Old `Mahaprajna, who received novice ordination at Kushinagar in 1928,` New `Mahaprajna, first ordained in the Tibetan tradition and later expelled, who received Theravada novice ordination at Kushinagar in 1928,`

## 23. Dewali: Newar or non-Newar
**Verdict: both documented.** The name is used both ways.
- src-food-017 (Joshi 2022, PDF table): chatamari is eaten at "Dewali, Sithinakha". src-rit-005 (Manandhar 2020, PDF): the lineage puja "is also found among the Non-Newars, and they call it 'Dewali' Puja" and hold it less often. Extra: bhaktapur.com/discover/dugu-puja: "Some people call it dewali puja or digu puja".
- Proposed: `food/chatamari.json` socialSignificance: Old `Used at Dewali, when lineage members` New `Used at Dewali (Digu Puja), when lineage members`. `rituals/digu-dyah.json` can stay.

## 24. Gunakamadeva: 10th century or Licchavi
**Verdict: error** ("Licchavi").
- src-fest-009 (Wikipedia, Indra Jatra): started by Gunakamadeva in the 10th century. Extra: en.wikipedia.org/wiki/Gunakamadeva: a Thakuri ruler, c. 949-994. src-music-032 (Himalayan Times) calls him a "Lichhavi king", but the Licchavi period ended in 879 CE (history-of-lalitpur.json).
- `dances/devi-pyakhan.json` history: Old `link to the Licchavi king Gunakamadeva` New `link to King Gunakamadeva`

## 25. Samyak (NS 135 = 1015) and Bhaskara Deva
**Verdict: both documented** (different traditions; one is a legend).
- src-fest-019 / src-fest-020: first Samyak "said to" be in NS 135 (1015 AD), and this conversion is correct. The Bharibharo story is told as a legend about a son of "king Bhaskar Dev" (src-fest-019). src-rit-015 / src-arch-007 (Rubin): Bhaskara Deva reigned 1045-1048. Extra: en.wikipedia.org/wiki/Bhaskaradeva: c. 1039-1047. So the legend and the 1015 date cannot both be literal.
- `festivals/samyak-mahadan.json` history: Old `One legend credits Bharibharo, son of King Bhaskar Dev,` New `A legend, which does not fit that date, credits Bharibharo, son of King Bhaskar Dev,`

## 26. Who killed Ghantakarna: a frog, or Gurumapa
**Verdict: both documented.**
- src-gapc-035 (OnlineKhabar): one version says a frog killed Ghantakarna; in another a tantric in frog form saves people. src-fest-047 (OnlineKhabar): frogs lured the demon into a swamp where it drowned; a version from Itumbahal "refers to the demon as Gurumappa". So the story is about how the frog brings about the death, and Gurumapa is a local name for the demon. No change needed. Optional: `agriculture/rice-planting-rituals.json` religiousSignificance Old `a frog killed the demon Ghantakarna` New `frogs caused the death of the demon Ghantakarna`.

## 27. "Bhutan" vs "bhuttan"
**Verdict: not a misprint** (both spellings appear in the sources). Counted as an error only because the spelling difference should be explained.
- src-gapc-007 (Wikipedia, "Bhutan (dish)", Nepali भुटन) and src-gapc-001 (Annapurna Express): "Bhutan". src-gapc-002 (Kathmandu Post): "bhuttan".
- `food/newar-buffalo-dishes.json` regionalVariations[0].note: Old `Bhutan is widely eaten in Nepal` New `Bhutan (also spelled bhuttan) is widely eaten in Nepal`

## 28. Löwdin 1985 or 1986
**Verdict: error** (1986 is wrong).
- Extra: BnF catalogue (catalogue.bnf.fr/ark:/12148/cb34922704p): *Food, ritual and society among the Newars*, Uppsala University, 1985, an Uppsala doctoral thesis. src-gapc-012 (Pandey) cites it as 1986; src-food-007 cites a 1998 Mandala Book Point edition.
- `food/newar-buffalo-dishes.json` audiences.advanced: Old `Per Löwdin's 1986 study` New `Per Löwdin's 1985 study`

## 29. Khin leads eight or nine instruments
**Verdict: not a contradiction** (lala khin plus eight others makes nine).
- src-music-018 (Record Nepal): the lala khin "is usually accompanied by eight other percussion instruments". src-music-016: dapha ensembles have "sets of nine different drums".
- To read the same way: `instruments/khin.json` facts[0]: Old `The lala khin leads the nine percussion instruments of a dapha ensemble.` New `The lala khin leads the eight other percussion instruments of a dapha ensemble.`

## 30. Baha: brick and timber; "stone courtyard" for children
**Verdict: error** (the cited sources do not support "stone").
- src-arch-031 (Wikipedia, Newar architecture): houses around bahals are built of brick, mud and carved wood. No cited source describes the paving as stone.
- `architecture/bahal-courtyard.json` audiences.child: Old `A baha is like a big stone courtyard` New `A baha is like a big open courtyard`

## 31. Gathamuga opens Gunla, or Gunla starts later
**Verdict: not a contradiction.**
- src-fest-047: the end of Gathamuga marks the start of Gunla and the festivals after it. src-gapc-035: Gathamuga falls "just before the Gun:laa festival commences". src-fest-018 (ISTB): Gunla begins two weeks before the Shrawan full moon. Gathamuga is the 14th of the waning moon, just before that new moon, so Gunla starts a day or two later. No change needed.

## 32. Balkumari temple dates
**Verdict: both documented** (the label already says so).
- src-gapa-020 (Kathmandu Post): established NS 790 (about 1669-70 CE); rebuilt, completed 10 July 2020. src-gapa-019 (Wikipedia): "constructed in 913 NS (1793 AD)", which fits 913 NS (1792-93). The 2020 date is the rebuilding, not a third founding date. No change needed.

## 33. Araniko: "Nepali artist" vs Newar artist
**Verdict: both supported.** Counted as an error only because a wording change is proposed. "Newar artist from Nepal" is supported.
- src-gapa-001 (Rubin): title "Attributed to Nepalese Artist Anige", subtitle "Newar Artist's Buddhist Monument", text "a young Newar artist". src-gapa-003 (Wikipedia): "Nepalese artist", born in the Kathmandu Valley; "his Newar caste is open to speculation". src-gapa-002 (Nepali Times): "Nepali artists".
- File: `manifests/IMAGE_MANIFEST.json` (caption, line ~18477; the same text is in `research/staging/photos-grpC.json` and generated `public/data/knowledge.json`)
- Old: `built for Kublai Khan under the Nepali artist Araniko`
- New: `built for Kublai Khan under Araniko, a Newar artist from Nepal`

## 34. Mohani: "Taleju temples open" vs only Kathmandu's
**Verdict: both documented.** The process step does not say that sources differ.
- src-fest-026 (Wikipedia, Mohani): the Taleju temples at Kathmandu, Patan and Bhaktapur Durbar Squares "are opened to the public on this day only". Extra: en.wikipedia.org/wiki/Taleju_Temple,_Kathmandu: opened once a year at Dashain. `spirituality/taleju.json` notes that one reference says the Patan temple is not open. The topic's own fact row and description already say that sources disagree.
- File: `festivals/mohani-dashain.json` process[2].detail
- Old: `Taleju temples open to the public.`
- New: `The Taleju temple in Kathmandu opens to the public; sources differ on Patan and Bhaktapur.`
