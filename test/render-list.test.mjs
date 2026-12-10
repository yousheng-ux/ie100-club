import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sortVisits, toCard, hostOf, renderVisitsJs, renderCover, renderVisitsHtml } from '../engine/lib/render-list.js';

const v = (slug, date, extra = {}) => ({
  slug, date, title: slug + '标题', company: slug + '有限公司', industry: '制造工业',
  profile: [], blocks: [{ type: 'image', size: 'l', images: [{ src: 'Event Photos/' + slug + '-web.jpg', caption: slug + '合影' }] }, { type: 'text', html: slug + '导语' }],
  ...extra
});

test('sortVisits puts newest first, month-only dates on the 1st, hides hidden ones', () => {
  const list = [v('a', '2026-09-18'), v('b', '2026-11'), v('c', '2026-11-13'), v('d', '2026-12-01', { hidden: true }), v('e', '2026-11-01')];
  assert.deepEqual(sortVisits(list).map((x) => x.slug), ['c', 'b', 'e', 'a']);
});

test('hostOf prefers the explicit host, else the first part of 接待', () => {
  assert.equal(hostOf({ host: '蔡总 · 总经理', profile: [] }), '蔡总 · 总经理');
  assert.equal(hostOf({ profile: [{ label: '接待', value: '李继庚董事长 · 创始人' }] }), '李继庚董事长');
  assert.equal(hostOf({ profile: [] }), '');
});

test('toCard derives the list entry', () => {
  assert.deepEqual(toCard(v('x', '2026-11', { short: 'X 公司', region: '新加坡', title: 'X\n标题' }), true), {
    href: 'visit-x.html', title: 'X标题', company: 'X 公司', host: '', ind: '制造工业', reg: '新加坡', date: '11月', img: 'Event%20Photos/x-web.jpg', featured: true
  });
});

test('renderVisitsJs replaces only the text between the markers', () => {
  const src = 'head\n  var VISITS = /* VISITS:start */[]/* VISITS:end */;\ntail';
  const out = renderVisitsJs(src, [v('a', '2026-01'), v('b', '2026-02')]);
  assert.ok(out.startsWith('head\n  var VISITS = /* VISITS:start */['));
  assert.ok(out.endsWith(']/* VISITS:end */;\ntail'));
  const arr = JSON.parse(/VISITS:start \*\/([\s\S]*)\/\* VISITS:end/.exec(out)[1]);
  assert.deepEqual(arr.map((c) => [c.href, !!c.featured]), [['visit-b.html', true], ['visit-a.html', false]]);
});

test('renderVisitsJs refuses a file without markers', () => {
  assert.throws(() => renderVisitsJs('var VISITS = [];', []), /markers not found/);
});

test('renderCover derives kicker, title, who and summary unless overridden', () => {
  const html = renderCover(v('x', '2026-11', { short: 'X 公司', title: '走进X\n共探' }));
  assert.match(html, /<span class="visit-kicker">制造工业<\/span>/);
  assert.match(html, /<h2><a href="visit-x.html">走进X<br>共探<\/a><\/h2>/);
  assert.match(html, /<p class="who">X 公司<\/p>/);
  assert.match(html, /<p class="sum">x导语<\/p>/);
  assert.match(html, /<img src="Event%20Photos\/x-web.jpg" alt="x合影" \/>/);
  const o = renderCover(v('x', '2026-11', { cover: { kicker: 'K', title: 'T', whoNote: '· 小巨人', sum: 'S' } }));
  assert.match(o, /<p class="who">x有限公司 <span>· 小巨人<\/span><\/p>/);
  assert.match(o, /<p class="sum">S<\/p>/);
});

test('renderVisitsHtml puts the newest visible visit between the cover markers', () => {
  const src = 'a<!-- cover:start -->old<!-- cover:end -->b';
  const out = renderVisitsHtml(src, [v('a', '2026-01'), v('b', '2026-02')]);
  assert.match(out, /^a<!-- cover:start -->\n {6}<article class="visit-cover reveal">[\s\S]*visit-b\.html[\s\S]*<\/article>\n {6}<!-- cover:end -->b$/);
});

test('renderVisitsJs keeps a title containing */ from ending the marker region early', () => {
  const src = 'var VISITS = /* VISITS:start */[]/* VISITS:end */;\ntail';
  const title = '坏*/标题 /* VISITS:end */ 尾';
  const out = renderVisitsJs(src, [v('a', '2026-01', { title })]);
  assert.ok(out.endsWith('/* VISITS:end */;\ntail'));
  const json = out.slice(out.indexOf('/* VISITS:start */') + 18, out.lastIndexOf('/* VISITS:end */'));
  assert.ok(!json.includes('*/'));
  assert.equal(JSON.parse(json)[0].title, title);
});
