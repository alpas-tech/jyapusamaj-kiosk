# 07 | Screen inventory and interaction plan

Implement actual routes from generated data, not mockups. Public navigation: Home/Explore/Stories/Experience/Search plus Back, language, sound and accessibility. Attract and full player may simplify nav while retaining clear exit. Localize each screen, image labels, accessibility names and error messages. All content-driven tiles deep link to actual IDs.

| ID / screen | Layout and content | Touch behavior and acceptance |
|---|---|---|
| S01 Attract | Fullscreen rights-cleared Lalitpur video/photo montage, logo, minimal overlay | Tap anywhere/large start; no network; no loading on loop; quiet configurable |
| S02 Welcome/language | Heritage photo, three large choices with Nepal Bhasa first, optional approved spoken greetings | Default new; choose once per session; voice preview stops previous |
| S03 Home | Featured cinematic story with realistic poster; varied photos for major collections, persistent nav | Direct story play or browse; ≤3 touches to major experience |
| S04 All categories | Paginated or grouped photo-led grid, title and category filters | Back restores navigation; select meaningful category; no blank items |
| S05 Category/subcategory | Topic-specific hero, short narration option, photo cards organized by themes | Tap item, next page, see related; title and focus update |
| S06 Topic | Main real image/video poster, intro, watch/listen/gallery/deep dive, related | Actions open actual media/details; availability reflected accurately |
| S07 Quick discovery | 30–60s suitable media clip or short narrated illustrated facts | Replay, pause, go deeper |
| S08 Deep detail | Ivory readable editorial sections, authentic diagrams/images, source notes | Page next/previous, audio sync, enlarged text; no long uncontrolled scrolling |
| S09 Cinematic player | Full canvas video/2.5D, localized titles and caption band, seek/play/scenes | All controls work; language maps semantic scene; stop teardown on exit |
| S10 Photo gallery | Real hero plus thumbnails, captions/provenance, zoom and detail | Next/prev, touch zoom with button alternative; credits offline |
| S11 Video gallery | Authentic documentary/clip cards and duration | Play local clip with original audio and captions/dub where approved |
| S12 Audio listening | Photo, waveform/progress, voice/music labels and transcript | Seek, replay, separate narration/ambience controls; clear type |
| S13 Calendar/Jatras | Visual months or thematic cycle, researched dates and timezone/calendar caveat | Filter and open festival; unverified annual date not displayed as current |
| S14 Timeline | Horizontal chronological scenes, periods, sources | Scrub/tap and button navigation; disputes shown |
| S15 Heritage map | Bundled licensed map/illustrated plan, verified location pins, local map legend | Zoom buttons, list alternative, topic link; no external tiles |
| S16 Architecture explorer | Authentic detail photo/diagram, interactive hotspots, compare | Tap element, explanatory narration and label; reconstruction labeled |
| S17 Music/dance | Instrument photos/audio, performances and repertoire context | Tap real samples and pause/stop, accessible alternative; avoid sacred misuse |
| S18 Food | Ingredients and steps with real photo and actual prep video | Tap sequence, cultural context, accessible plate activity |
| S19 Clothing | Real textile/attire gallery, character overlay or clothing builder | Choose researched pieces, learn names, tap alternative |
| S20 Language | Vocabulary themes, meaning, authentic approved audio and script | Replay pronunciation, simple matching, no incorrect TTS fallback |
| S21 Script learning | Verified glyph/stroke guide and native approved audio | Trace/tap, clear board, no fake accuracy scoring |
| S22 Games/quizzes | Large illustrated options, feedback, rationale and references | Unlimited time, localized questions, restart and related link |
| S23 Guided characters | Original mascot leads topic journey over authentic scenes | Select story/guide, subtitle, mute/replay; fictional identity |
| S24 Heritage gallery | Filter by photo/video/archive/audio; detailed credits | Filter offline, local viewer, related topic |
| S25 Search | Search keyboard, culture aliases, photo results and category filter | Unicode-aware input incl. Nepali/Newari reviewed keyboard where needed, clear/reset, empty state suggestions |
| S26 About | Verified Jyapu Samaj institutional information and project context | No invented claims; authorized logo only |
| S27 Sources/credits | Topic source references, license attribution and generated labels | Offline details readable; no uncontrolled opening browser |
| S28 Accessibility | Large-text, caption, reduced-motion, volume/contrast options | Preview then apply; session resets defaults |
| S29 Idle warning | Localized countdown modal over paused/browsing context | Keep exploring or end; no warning while ongoing media |
| S30 Recoverable error | Specific missing/unplayable media or insufficient storage, simple back/retry | No crash, blank page, external URL; admin diagnostics capture error |
| A01 First setup | Native wizard: location/device, resolution/orientation, languages, volume, idle, accessibility, PIN, asset test, lockdown status | PIN confirmed, setup persisted; privileged mode clearly verified |
| A02 PIN | Native numeric keypad / hidden logo long press; masked digits, status, cancel | Secure failed-attempt handling; no PIN in JS; back to visitor |
| A03 Maintenance | Native protected settings: display/audio/languages/schedule, pack version, storage, diagnostics and security status | Auth required, meaningful controls disabled only with explanation |
| A04 Update | USB/select approved pack, validation, space, progress, activate or rollback | Signed pack required, atomic install, previous pack retained, failure safe |
| A05 PIN/change/exit | Reauth + confirmation, change PIN, admin logout, exit lock task or restart | No visitor access, expiration, clear distinction lock task vs demo |

Screens may share composable components but each workflow must be usable. In route inventory generate screenshots from actual production build, with shortest/longest localized labels and accessibility mode; test navigation and state transitions, not just visual existence. Place photos intentionally; vary editorial layout by category. Public content restricted to approved media and sources.
