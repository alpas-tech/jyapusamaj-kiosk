# Screen inventory

Routes are hash routes, for example `#/food/yomari`.

| Screen | Route | Source |
|---|---|---|
| Attract mode | start and after reset | `screens/Attract.tsx` |
| Welcome and language | after the first touch | `screens/Welcome.tsx` |
| Home: street of doorways | `#/` | `screens/Home.tsx` |
| Themes | `#/explore` | `screens/Explore.tsx` |
| Theme and sub-theme | `#/category/<id>/<sub>` | `screens/Explore.tsx` |
| Topic, with up to 9 chapters | `#/topic/<id>/<chapter>` | `screens/Topic.tsx` |
| Story player | `#/story/<id>` | `screens/Story.tsx` |
| Stories | `#/stories` | `screens/Galleries.tsx` |
| Video and films | `#/watch/<id>` | `screens/Galleries.tsx` |
| Photographs | `#/photos/<theme>` | `screens/Galleries.tsx` |
| Listening room | `#/listen` | `screens/Galleries.tsx` |
| Timeline | `#/timeline` | `screens/TimePlace.tsx` |
| Festival year | `#/calendar/<1-12>` | `screens/TimePlace.tsx` |
| Heritage map | `#/map/patan`, `#/map/valley` | `screens/TimePlace.tsx` |
| Architecture, music, food, clothing | `#/architecture`, `#/music`, `#/food`, `#/clothing` | `screens/Experiences.tsx` |
| Nepal Bhasa words | `#/language` | `screens/Letters.tsx` |
| Prachalit and Ranjana tracing | `#/script` | `screens/Letters.tsx` |
| Games: pairs, puzzle, order, words | `#/play/<game>` | `screens/Play.tsx` |
| Quiz | `#/quiz/<topic>` | `screens/Play.tsx` |
| Companions and guided walks | `#/guides/<who>` | `screens/Discover.tsx` |
| Web of connections | `#/connections/<topic>` | `screens/Discover.tsx` |
| Search with on-screen keyboard | `#/search` | `screens/Discover.tsx` |
| About Jyapu Samaj | `#/about` | `screens/About.tsx` |
| Sources and credits | `#/credits/<tab>` | `screens/About.tsx` |
| Accessibility, volume, finish, idle warning, error recovery, unknown page | over any screen | `App.tsx` |
| Setup wizard, PIN, administration | **native only** | `android/` |
