// Validate one or more entity files (or all under content/topics) against the schema.
import fs from 'node:fs';
import path from 'node:path';
import Ajv from 'ajv';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const schema = JSON.parse(fs.readFileSync(path.join(root, 'content/schema/entity.schema.json'), 'utf8'));
const ajv = new Ajv({ allErrors: true });
const validate = ajv.compile(schema);
function walk(d) { return fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.json') ? [path.join(d, e.name)] : []) : []; }
const files = process.argv.length > 2 ? process.argv.slice(2) : walk(path.join(root, 'content/topics'));
let bad = 0;
for (const f of files) {
  let data;
  try { data = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { console.log(`✗ ${f}: invalid JSON – ${e.message}`); bad++; continue; }
  const problems = [];
  if (!validate(data)) problems.push(...validate.errors.map(e => `${e.instancePath || '/'} ${e.message}${e.params?.allowedValues ? ' ' + e.params.allowedValues.join('|') : ''}`));
  const cat = path.basename(path.dirname(f));
  if (data.category && cat !== data.category && path.basename(path.dirname(path.dirname(f))) === 'topics') problems.push(`file is in topics/${cat} but category is ${data.category}`);
  if (data.id && path.basename(f, '.json') !== data.id) problems.push(`file name must equal id (${data.id})`);
  for (const q of data.quiz || []) if (q.answer >= q.options.length) problems.push(`quiz answer index out of range: ${q.q}`);
  if (problems.length) { bad++; console.log(`✗ ${path.relative(root, f)}\n   ${problems.join('\n   ')}`); }
  else if (process.argv.length > 2) console.log(`✓ ${path.relative(root, f)}`);
}
console.log(`${files.length - bad}/${files.length} valid`);
process.exit(bad ? 1 : 0);
