# Nepal Bhasa sourcing report

Retrieved 2026-12-20. Status: **sourced, not verified**. Every string here needs native-speaker review before public release.

The build tooling did not write, translate or correct any Nepal Bhasa. Every string was copied from the source named next to it. The only change was collapsing repeated whitespace in leads.

## Coverage

| Output | Coverage |
|---|---|
| `entities.json`: entities with a Nepal Bhasa title | **65 / 190** published entities |
| of which `match: exact` or `alias` (safe to show as the entity's title after review) | 50 (49 exact, 1 alias) |
| of which `match: broader` / `partial` (reference only) | 14 broader, 1 partial |
| `entities.json`: entities with a lead | **56** (42 of these are exact/alias matches) |
| `ui.json`: UI keys matched | **5 / 83** (search, home, language, history, related) |
| `pronunciation.json`: unique Devanagari terms | **114** (from 118 Devanagari entries among the 461 records; 4 terms have more than one romanization; IPA available for 0) |

## Method

1. **English Wikipedia langlinks.** For each entity, the title, its parts and its Latin-script alt names were checked on en.wikipedia (`prop=langlinks&lllang=new`, redirects resolved). This produced about 35 hits. Several were wrong and were rejected (see below).
2. **Title dump.** Many new.wikipedia articles have no langlink, so the full `newwiki-latest-all-titles-in-ns0` dump from dumps.wikimedia.org was searched for Devanagari names. The search keys came from the entity data, plus common Devanagari spellings of the proper nouns. These keys were only used to look up titles. They are not output.
3. **Full-text search.** A small number of `list=search` queries were run. This found म्हः पूजा, नाय्खि बाज and तपाःलं.
4. **Fetching.** Each candidate was fetched with `prop=extracts&exintro&explaintext|revisions|pageprops`. The revision id and Wikidata item are recorded in each entry.
5. **Manual review.** Each candidate was checked for topic match, and for Nepal Bhasa grammar rather than Nepali. The markers used were ख/खः, -या genitive, -पिं/-त plural, धाःगु/धाइ, दु, -गु participles, नखः, द्यः and similar. Each entry's `checks` field records the evidence.

Wikimedia rate-limited the generic User-Agent with HTTP 429, so full-text search for all 190 entities was dropped in favour of the dump. Entities with no Devanagari key may still have an article that this method missed.

## Exclusions (candidate found but rejected)

| Entity | Candidate | Reason |
|---|---|---|
| patan-durbar-square | पाटन दरवार क्षेत्र (langlinked) | The title is a **Nepali** phrase (दरवार क्षेत्र). The lead is a garbled Nepali/Nepal Bhasa mix (रूपे, सिँगारिए, धरोहरया). The project's own Nepal Bhasa term is यल लायकु. |
| samay-baji | (lead only) | The lead mixes Nepali (समुदायको पारम्परिक परिकार) into a Nepal Bhasa sentence. The title was kept. |
| newar-wedding | (lead only) | The text of article इहिपा is **Hindi** (विवाह एक अनुबंध है …). The title was kept and flagged broader, because the article covers marriage in general. |
| mha-puja | sentences 2+ | These sentences have broken legacy-font conversion (बाैद्ध, ताअायु, यार्इ) and a Nepali -को form. Only sentence 1 was kept. |
| pati-rest-house | पति | Redirects to भातः ("husband"). |
| hiti-water-system | हिति | The article is about taps/valves (Q656656), not stone water spouts. |
| kathmandu-valley | स्वनिगः | The article is about valleys in general (Q39816). नेपालमण्डल was used instead (alias). |
| navadurga-dance | नवदुर्गा | This is a village development committee (VDC) in Dadeldhura. |
| mahakali-pyakhan | महाकाली | Redirects to Mahakali Zone. |
| lalitpur-name-legend | ललित | The article is about the Sanskrit word. |
| kumari-legend (langlink) | कुमारी गाविस, नुवाकोट जिल्ला | en:Kumari resolves to a VDC. The generic article कुमारी was used instead (broader). |
| swan-puka | बःहँय् | Langlink for en:Swan. The article is about the bird. |
| newar-buffalo-dishes | भुटान | en:Bhutan alt-name collision. |
| dyo-pyakhan-bode, juju-dhau, bisket (extra) | थिमि, ख्वप नगरपालिका | Place articles, not the topic. |
| sikali-jatra | खोकना | Place article, not the festival. It was used for the khokana entity. |
| chaitya | खास्ति चैत्य | The article is about Boudhanath, not chaityas in general. |
| swasthani-shree-panchami-sila-chahre | श्रीपञ्चमी, सिला, महाशिवरात्रि | Each covers only one part of a combined entity. |
| nepal-scripts-revival | नेपाल लिपि | The article is about the script, not the revival. It was used for prachalit-script (broader). |
| asta-matrika-dance-patan | नेवा: प्याखं | The article covers Newar dance in general, which is too broad. |
| newar-seasonal-folk-songs | लोक संगीत, म्ये | Generic articles on folk music and song. |
| dhime | धिमे | Redirects to नेवाः बाजं (Newar instruments in general). |
| ihi-bel-bibaha, naykhin | (leads) | The article bodies are reprinted newspaper essays with bylines, not encyclopedic leads. They may raise third-party copyright questions. Titles were kept. |
| khokana, kirtipur, harisiddhi, thecho-village | (leads) | Bot stubs: administrative unit, household count and coordinates only. |
| newar-jewellery | (lead) | The article is a list of ornament names, not prose. The list could later be a source of names for review. |

No entity had a Nepali string labelled as Nepal Bhasa in the source data used here. Titles that are **identical in Nepali** were kept because their leads are Nepal Bhasa: बाँसुरी, नेपाल सम्बत, रञ्जना लिपि, नेपाल लिपि, थेरवाद, चर्या, हिरण्यवर्ण/रुद्रवर्ण महाबिहार. Their `checks` field says this. On their own they are not evidence of Nepal Bhasa.

## No article found (125 entities)

There is no usable new.wikipedia article for most craft, attire, dance, music-instrument, rite-of-passage, food, Jyapu-specific and modern-history entities. Examples: Jyapu community/Samaj/Museum/Day, Rajkulo, Araniko, Lakhe, Gathamuga, Ghode Jatra, Bhoto Jatra, Kumbheshwar, Krishna Mandir, Licchavi/Malla/Rana periods, 2015 earthquake, Guthi Bill, chatamari, choila, thwon, dhime, dha, khin, Kayta Puja, Bare Chuyegu and Janku. Nepal Bhasa for these has to come from other licensed sources or from the native-speaker review.

## UI vocabulary (`ui.json`)

- The source is MediaWiki core `languages/i18n/new.json`, which has only about 217 messages. Those translations were contributed through translatewiki.net by Eukesh, आलोक and राम प्रसाद जोशी. Values were cross-checked live with `meta=allmessages&amlang=new` and compared with `amlang=ne` to rule out the Nepali fallback.
- `searchbutton` is locally overridden on new.wikipedia to थ्व खँग्वः, so the core `search` message (मालादिसँ) was used.
- `language` uses the MediaWiki core autonym नेपाल भाषा from `Names.php`, not a translatewiki message. Note that new.wikipedia's article title is spelled नेपालभाषा, without the space.
- `home` (मू पौ, "main page"), `history` (इतिहास, identical to Nepali) and `related` (स्वापू दुःगु) are *close* matches, not exact ones. Details are in each note.
- Core has no Nepal Bhasa message for back, next, previous, play, pause, listen, close, sources, about, quiz and similar. These keys are `null`. Extension i18n (ULS, Vector, WikimediaMessages) was checked and added nothing usable.

## Pronunciation registry (`pronunciation.json`)

- One entry per unique NFC-normalised Devanagari term, with romanization copied verbatim. Romanization conventions vary between sources: some use IAST-style diacritics (bhusyāḥ, mhaṅ phu lā?), some use plain English spellings (Jyapu, Kipu).
- No source provides IPA, so `ipa` and `ttsRespelling` are `null` everywhere.
- Five entries carry a `note`: four are shared with Nepali (आरती, ललित, महर्जन, डंगोल) and one is a long Sanskritised motto rather than a term.
- 343 of the 461 records have only a romanized form and no Devanagari, so they are not in the registry.

## Caveats about Nepal Bhasa Wikipedia

- **Quality is uneven.** Most of the wiki's roughly 70k articles are bot-generated place stubs. Many cultural articles are one sentence long (कुमारी, योमरी, चर्या, नेपालमण्डल).
- **Contamination.** Some articles contain Hindi (इहिपा), Nepali mixed into Nepal Bhasa (समय् बजि, पाटन दरवार क्षेत्र), or broken legacy-font conversions (म्हः पूजा). Visarga is written inconsistently, either ः or an ASCII colon (भुजिंम्व:, नेवा:). Typos are kept verbatim, for example योमरी पुन्हिनेपाल.
- **Spelling and dialect.** Spelling is not standardised: अय्‌लाः vs अयला, गणेद्यः vs गनेद्यः, भुजिंम्वः vs भुंजिम्वः. Articles may reflect Kathmandu (येँ) usage rather than Lalitpur (यल) usage.
- **Facts.** Facts in the leads have not been checked. For example, यल देय् dates the kingdom of Lalitpur from 1482.
- **Special characters.** Several leads contain Newa-script (Unicode Newa block, U+11400) text in brackets: बिस्का जात्रा, नेपालभाषा, मोहनी नखः. Check that the kiosk fonts can render it. Some leads contain invisible characters (ZWNJ in अय्‌लाः, LRM in मोहनी नखः).
- **Licence.** Leads are CC BY-SA 4.0. Attribute "Wikipedia contributors" with the article or permalink, and release any adapted text under the same licence.
