# Typography

All fonts are bundled in `public/fonts/` under the SIL Open Font License; the licence files sit beside them.

| Use | Font | Scripts |
|---|---|---|
| Titles | Eczar | Devanagari, Latin |
| Text and controls | Noto Sans, Noto Sans Devanagari | Latin, Devanagari |
| Prachalit (Nepal Lipi) | Noto Sans Newa | Newa, U+11400–1147F |
| Ranjana | Nithya Ranjana NU | Newa code points drawn as Ranjana |

- `lang` is always set (`new`, `ne`, `en`); line height and title size change with it, because Devanagari needs more room above and below.
- Never letter-space, force capitals on, or break inside a Devanagari word.
- **Eczar is patched.** Its Nepali language system lacked the reph feature, so र् conjuncts broke when text was tagged `ne`. `tools/fontfix.py` removes that language system. Run it again if the font is replaced.
- Shaping was checked with HarfBuzz and by eye in Chrome. It has not been checked on the kiosk's own WebView version.

## Language packs
Noto Sans SC, TC, JP, KR, Bengali, Thai and Arabic are subset per pack to the characters the pack uses (`tools/packfont.py` → `public/fonts/packs/<code>.woff2`) and loaded as "Pack Text" when the pack loads. The chooser shows each language's name in its own script from small `public/fonts/names/` subsets. Script-specific line height and title size are set on `html[data-script]` in `src/design/tokens.css`.

## Ranjana and Prachalit
Script samples are converted from Devanagari one letter at a time (`content/experience/newa-letters.json`). Historical spelling can differ. **No expert in the scripts has reviewed them**, and the script screen says so. Do not use them for engraving, printing or tattoos.
