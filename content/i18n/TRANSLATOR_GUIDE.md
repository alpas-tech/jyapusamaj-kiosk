# Translator guide: NEWA — The Living Heritage

Readers: museum visitors standing at a touchscreen in Lalitpur, Nepal. Many are hearing about the Newar people for the first time. Some text is spoken by a narrator.

**Work files.** `build/i18n/<lang>/in-NN.tsv` has rows `id<TAB>kind<TAB>English`. Write `build/i18n/<lang>/out-NN.tsv` with rows `id<TAB>translation`: every id once, no header, no line breaks or tabs inside a translation.

**First** write `build/i18n/<lang>/terms.json`: `{ "<term>": "<rendering>" }` for every term in `content/i18n/terminology.json`. A list `["main form", "stem or inflected form", …]` is allowed where the language inflects. Then use those renderings everywhere.

**Rules**
1. Translate meaning, in the natural, clear register of a good museum in your language. No word-for-word English syntax. No machine-translation tools or services: you are the translator.
2. Facts stay exact: numbers, years, names, "about", "one account says", "disputed". Never add, drop or improve a fact.
3. Newar cultural words are kept, not replaced: write *yomari*, not "dumpling". If the English explains the word, translate the explanation.
4. Nepal Bhasa is a language of its own. Never render it as "Nepali".
5. `ui` rows are buttons and labels: short, idiomatic, consistent. `option` rows are quiz answers: same grammatical form for all options. `label` rows sit on a picture: very short.
6. `narration` rows are read aloud: speakable sentences, no brackets, no abbreviations.
7. `child` rows speak to a child of about 8, warmly and simply.
8. Use your language's normal punctuation, quotation marks and digits (Western digits everywhere; no thousands separator other than what your language uses). Do not add em dashes.
9. Names of newspapers, licences and website titles stay as they are, or in the established transliteration of your script (カトマンズ・ポスト). Use one form throughout.
10. Address the visitor politely and in one consistent form (for example Sie, usted, vous, आप, です・ます).

11. Centuries in the form your language uses (siglo XVII, XVIIe siècle, 17世紀). In `narration` rows write them so that a voice reads them correctly.
12. If the English itself looks wrong or contradicts another row, translate it as it is and report the id. Do not correct facts silently.

**Check** with `python3 tools/i18n.py check <lang> NN`. It looks for missing rows, wrong script, lost numbers, shortened text and terms rendered differently. Fix real problems; a flag that is wrong in context (for example an inflected term) may stay, or add the form to `terms.json`.

All drafts are published as "AI draft, awaiting review" until a native speaker has reviewed them.
