import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildVisitFiles } from '../engine/lib/build.js';

const mk = (slug, extra = {}) => ({
  slug, date: '2026-01', title: 't', company: 'c', industry: 'i', profile: [], blocks: [], ...extra
});
const inputs = (visits) => ({
  shell: '{{title}}{{description}}{{main}}',
  visitsJs: '/* VISITS:start */[]/* VISITS:end */',
  visitsHtml: '<!-- cover:start --><!-- cover:end -->',
  visits
});

test('buildVisitFiles rejects an unsafe slug, hidden visits included', () => {
  assert.throws(() => buildVisitFiles(inputs([mk('../index')])), /invalid slug: \.\.\/index/);
  assert.throws(() => buildVisitFiles(inputs([mk('Bad Slug', { hidden: true })])), /invalid slug: Bad Slug/);
});

test('buildVisitFiles builds a page per visible visit with a valid slug', () => {
  const files = buildVisitFiles(inputs([mk('ok-one'), mk('ok-two', { hidden: true })]));
  assert.deepEqual(Object.keys(files).sort(), ['visit-ok-one.html', 'visits.html', 'visits.js']);
});
