# Design QA report

Date: 2026-12-21. Everything here was run on the production build in desktop Chrome, on a Mac. **No test has been run on the 32-inch Rockchip kiosk.** Android results are in the last section.

## Automated checks
| Check | Command | Result |
|---|---|---|
| Every screen, topic, chapter and story opens; images load; narration plays; no console error; no request leaves the device | `npm run production:verify` | 323 routes, 190 topics, 86 stories, 0 failures |
| Behaviour: idle warning and reset, media protection, language switch, admin gesture, quiz, games, search, recovery | `npm run qa:flows` | 22 of 22 |
| Stability: 156 screen changes in one page | `npm run qa:soak` | Memory steady at 9 MB, growth 0.08 MB per round |
| 49 screens photographed and checked for cut text, small targets, broken images | `npm run qa:screens` | See below |

| Screens at | Screens with a finding |
|---|---|
| 1920×1080, Nepal Bhasa | 1 (one long photo credit is shortened) |
| 1920×1080, Nepali | 1 (same) |
| 1920×1080, English | 1 (same) |
| 1920×1080, largest text, Nepali | 1 (page number slightly cut in the listening room) |
| 1920×1080, high contrast | 1 (same photo credit) |
| 1080×1920 portrait | 2 (long lists that slide sideways) |
| Phone, 390×844 (web preview only) | Usable; dense screens scroll |

The checks do not judge beauty or accuracy. Screenshots of the main screens were also looked at by the builder (an AI). No person has reviewed them.

## Defects found and fixed in this redesign
- Nepali conjuncts broke in the title font: font patched.
- Numbers on drawings pointed at the wrong parts: shown only where the position is known.
- Titles hidden behind background photographs; film controls hidden behind the bottom bar.
- Long Nepali titles pushed buttons off the clothing, music, food and architecture panels.
- Largest text size overflowed 12 screens: those screens now show fewer items per page.
- The on-screen keyboard stayed Devanagari after switching to English.
- Puzzle photographs with blank sky could not be solved: 40 suitable photographs selected.
- A Nepali draft had a wrong Nepal Sambat year (1194 for 1114): corrected.

## Known issues
- Under very heavy computer load, three behaviour tests timed out once. They passed in both repeat runs.
- Some topics share a photograph with another topic.
- The memory test covers minutes, not days. An eight-hour run on the device is still needed.
