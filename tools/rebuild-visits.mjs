// Regenerate every visit page, visits.js and visits.html from content/visits/*.json.
// Usage: node tools/rebuild-visits.mjs          write changed files
//        node tools/rebuild-visits.mjs --check  exit 1 if any file is out of date
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { buildVisitFiles } from '../engine/lib/build.js';

const check = process.argv.includes('--check');
const read = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const visits = readdirSync('content/visits')
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(read('content/visits/' + f)));

const files = buildVisitFiles({
  shell: read('engine/templates/visit-shell.html'),
  visitsJs: read('visits.js'),
  visitsHtml: read('visits.html'),
  visits
});

let stale = 0;
for (const [path, content] of Object.entries(files)) {
  if (existsSync(path) && read(path) === content) continue;
  stale++;
  if (check) console.log('out of date: ' + path);
  else { writeFileSync(path, content); console.log('wrote ' + path); }
}
for (const v of visits) {
  if (v.hidden && existsSync('visit-' + v.slug + '.html')) {
    console.log('note: ' + v.slug + ' is hidden but visit-' + v.slug + '.html still exists; delete it in the same commit');
  }
}
if (!stale) console.log('all visit files up to date');
process.exit(check && stale ? 1 : 0);
