// The committed site files must be exactly what the engine renders from content/visits.
// If one fails: node tools/rebuild-visits.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { renderVisit } from '../engine/lib/render-visit.js';
import { renderVisitsJs, renderVisitsHtml } from '../engine/lib/render-list.js';

const readText = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const visits = readdirSync('content/visits')
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readText('content/visits/' + f)));

test('every visit page matches its content file', () => {
  const shell = readText('engine/templates/visit-shell.html');
  assert.ok(visits.length >= 4);
  for (const v of visits) {
    if (v.hidden) continue;
    assert.equal(renderVisit(v, shell), readText('visit-' + v.slug + '.html'), 'visit-' + v.slug + '.html is out of date');
  }
});

test('visits.js and visits.html match the content files', () => {
  const js = readText('visits.js');
  const html = readText('visits.html');
  assert.equal(renderVisitsJs(js, visits), js, 'visits.js is out of date');
  assert.equal(renderVisitsHtml(html, visits), html, 'visits.html is out of date');
});
