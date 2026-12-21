# Research orchestration

Most pipeline stages are ordinary scripts. Two steps are not, because they need judgement that a script cannot exercise:

1. **Web research**: finding sources, reading them, weighing their reliability and writing accurate paraphrases.
2. **Cultural judgement**: deciding what is sacred or restricted, and resolving conflicting accounts.

Step 1 is done by Claude research agents. Step 2 belongs to human community reviewers (see `CULTURAL_REVIEW.md`). The `npm run research:*` commands do **not** pretend to browse the web. They merge, normalise and validate what the agents wrote.

## How a research round works

1. **Brief agents by domain.** Each agent gets a domain key (`hist`, `fest`, `food`, `cloth`, `rit`, `music`, `arch`, `lang`) and the rules in `RESEARCH_PROTOCOL.md`.
2. **Agents write staging and entity files.** Each agent writes `research/staging/{sources,discovered,factchecks,variations}-<domain>.json` and one schema-valid entity per topic in `content/topics/<category>/<id>.json`, checking each with `npm run validate:entity -- <file>`.
3. **Run the pipeline.** `npm run pipeline` (about 15–25 minutes on a clean run, because of TTS and video; later runs skip unchanged work) runs these stages:
   - `research:discover` merges the discovery logs and reconciles them with the entity files.
   - `research:ingest` dedupes sources by URL into `SOURCE_REGISTRY.json` (domain IDs become aliases), then builds the fact-check, variation, findings and exclusion registries.
   - `research:validate` checks every entity against the schema and confirms every source ID exists.
   - `knowledge:build` and `knowledge:relationships` build the graph, reverse links and local recommendations.
   - `content:generate`, `stories:generate`, `quizzes:generate` and `content:localize` produce the derived educational formats.
   - `assets:generate`, `audio:generate`, `subtitles:generate` and `videos:render` produce the multimedia.
   - `content:integrate` and `content:index` build `public/data/knowledge.json` and the search index.
   - `content:audit`, `production:verify` and `coverage:report` produce the gap list, a build plus headless-browser test, and the reports.
4. **Read the outputs.** Read `reports/CONTENT_INTEGRATION_REPORT.md` and the admin console (`npm run admin`). Gaps fall into two groups:
   - **Technical gaps** (missing assets, broken links, invalid files): fix them and re-run.
   - **Research gaps** (thin categories, dangling links to topics nobody wrote, "not-researched-time" discoveries): start a follow-up research round for exactly those topics.

## Adding or correcting a topic

Edit or add `content/topics/<category>/<id>.json`, add any new sources to a staging file, bump `version`, then run `npm run pipeline`. The topic appears in every relevant category, search result, timeline, graph, quiz and story list. No React code changes are needed.

## Follow-up research queue

Open the queue with:

```
node -e "const t=require('./research/DISCOVERED_TOPICS.json').topics;console.log(t.filter(x=>['not-researched-time','insufficient-evidence'].includes(x.status)).map(x=>x.id+': '+x.reason).join('\n'))"
```

It lists topics that were discovered but not researched, or that lacked evidence. Dangling links in `manifests/KNOWLEDGE_GRAPH.json` are a second source of follow-up topics.
