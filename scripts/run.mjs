#!/usr/bin/env node
// Pipeline CLI. Usage: node scripts/run.mjs <stage> [--force]
// `pipeline` runs every stage in order. Stages are idempotent: unchanged inputs are skipped.
import * as research from './pipeline/research.mjs';
import * as knowledge from './pipeline/knowledge.mjs';
import * as content from './pipeline/content.mjs';
import * as media from './pipeline/media.mjs';
import * as publish from './pipeline/publish.mjs';
import * as verify from './pipeline/verify.mjs';
import * as voice from './pipeline/voice.mjs';
import * as prod from './pipeline/production.mjs';
import * as i18n from './pipeline/i18n.mjs';
import * as qr from './pipeline/qr.mjs';
import * as registry from './pipeline/registry.mjs';
import * as storage from './pipeline/storage.mjs';
import * as collection from './pipeline/collection.mjs';
import * as recordings from './pipeline/recordings.mjs';

const force = process.argv.includes('--force');
const STAGES = {
  'research:discover': research.discover,
  'research:ingest': research.ingest,
  'research:validate': () => research.validate({ strict: process.argv.includes('--strict') }),
  'knowledge:build': knowledge.build,
  'knowledge:relationships': knowledge.relationships,
  'content:generate': content.generate,
  'content:localize': content.localize,
  'stories:generate': content.stories,
  'quizzes:generate': content.quizzes,
  'assets:generate': media.assets,
  'voice:jobs': voice.jobs,
  'photos:register': prod.photos,
  'audio:master': prod.audioMaster,
  'subtitles:align': prod.subtitles,
  'audio:beds': prod.beds,
  'video:process': prod.videos,
  'media:qr': qr.qr,
  'storage:report': storage.storage,
  'content:integrate': publish.integrate,
  'collection:build': collection.build,
  'recordings:intake': recordings.recordingsIntake,
  'recordings:kit': recordings.recordingsKit,
  'i18n:strings': i18n.strings,
  'i18n:packs': i18n.packs,
  'i18n:report': i18n.report,
  'media:registry': registry.registry,
  'content:index': publish.index,
  'content:audit': publish.audit,
  'coverage:report': publish.report,
  'production:verify': verify.verify,
};
const ORDER = ['research:discover', 'research:ingest', 'research:validate', 'knowledge:build', 'knowledge:relationships',
  'content:generate', 'stories:generate', 'quizzes:generate', 'content:localize', 'assets:generate',
  'voice:jobs', 'recordings:intake', 'photos:register', 'audio:master', 'subtitles:align', 'audio:beds', 'video:process', 'media:qr', 'content:integrate', 'collection:build', 'i18n:strings', 'i18n:packs', 'i18n:report', 'media:registry', 'storage:report', 'content:index', 'content:audit', 'production:verify', 'coverage:report'];

const name = process.argv[2];
try {
  if (name === 'pipeline') {
    const skip = new Set((process.env.SKIP || '').split(',').filter(Boolean));
    for (const s of ORDER) if (!skip.has(s)) await STAGES[s]();
  } else if (STAGES[name]) await STAGES[name]();
  else { console.log(`Unknown stage "${name}". Stages:\n  pipeline\n  ${Object.keys(STAGES).join('\n  ')}`); process.exit(2); }
} catch (e) { console.error(`\n✗ ${name} failed: ${e.stack || e.message}`); process.exit(1); }
