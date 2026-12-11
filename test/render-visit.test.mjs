import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderVisit, renderMain, pageTitleOf, descriptionOf } from '../engine/lib/render-visit.js';

const SHELL = '<title>{{title}} — 国际企业家100俱乐部</title><meta name="description" content="{{description}}" />\n{{main}}<footer></footer>';

const base = {
  slug: 'demo',
  title: '走进演示公司\n共探未来',
  company: '演示科技有限公司',
  industry: '科技创新',
  profile: [
    { label: '行业', value: '科技创新' },
    { label: '资质', value: '' },
    { label: '官网', value: '<a href="https://x.com">x.com</a>' }
  ],
  blocks: [
    { type: 'image', size: 'l', images: [{ src: 'Event Photos/企业参访/demo/aa-web.jpg', caption: '合影' }] },
    { type: 'text', html: '导语<b>加粗</b>' },
    { type: 'text', html: '第二段' },
    { type: 'image', size: 'm', ratio: '7/6', images: [{ src: 'a b-web.jpg', caption: '左', pos: '25% 50%' }, { src: 'c-web.jpg', caption: '', alt: '右图' }] },
    { type: 'quote', text: '第一行\n第二行', cite: '— IE100 俱乐部' },
    { type: 'image', size: 's', images: [{ src: 'd-web.jpg', caption: '小图' }] }
  ]
};

test('the first text block is the lead, later ones are plain paragraphs', () => {
  const html = renderMain(base);
  assert.match(html, /<p class="lead">导语<b>加粗<\/b><\/p>/);
  assert.match(html, /<p>第二段<\/p>/);
});

test('empty profile rows are left out; labels are escaped, values kept as HTML', () => {
  const html = renderMain(base);
  assert.ok(!html.includes('资质'));
  assert.match(html, /<dt>官网<\/dt><dd><a href="https:\/\/x.com">x.com<\/a><\/dd>/);
});

test('only the first image loads eagerly; spaces in paths are encoded', () => {
  const html = renderMain(base);
  assert.match(html, /<img src="Event%20Photos\/企业参访\/demo\/aa-web.jpg" alt="合影" \/>/);
  assert.equal((html.match(/loading="lazy"/g) || []).length, 3);
  assert.match(html, /src="a%20b-web.jpg"/);
});

test('size classes go on the figure or the pair; large adds none', () => {
  const html = renderMain(base);
  assert.match(html, /<div class="visit-pair size-m">/);
  assert.match(html, /<figure class="visit-fig size-s">/);
  assert.match(html, /<figure class="visit-fig">\n/);
});

test('pair images carry ratio and focus; alt falls back to caption; empty caption has no figcaption', () => {
  const html = renderMain(base);
  assert.match(html, /alt="左" loading="lazy" style="aspect-ratio:7\/6;object-position:25% 50%" \/><figcaption>左<\/figcaption>/);
  assert.match(html, /alt="右图" loading="lazy" style="aspect-ratio:7\/6" \/><\/figure>/);
});

test('quote lines become <br> and the cite is written', () => {
  const html = renderMain(base);
  assert.match(html, /<p>第一行<br>第二行<\/p>\n\s*<cite>— IE100 俱乐部<\/cite>/);
});

test('banner uses the title with <br>, the industry and the company as subtitle', () => {
  const html = renderMain(base);
  assert.match(html, /<span class="eyebrow">企业参访 · 科技创新<\/span>/);
  assert.match(html, /<h1 class="visit-title">走进演示公司<br>共探未来<\/h1>/);
  assert.match(html, /<p>演示科技有限公司<\/p>/);
  assert.match(html, /<div class="visit-co">演示科技有限公司<\/div>/);
});

test('page title and description are derived unless given', () => {
  assert.equal(pageTitleOf(base), '走进演示公司共探未来');
  assert.equal(descriptionOf(base), '导语加粗');
  assert.equal(pageTitleOf({ ...base, pageTitle: '自定义' }), '自定义');
  const page = renderVisit({ ...base, description: 'a "quoted" text' }, SHELL);
  assert.match(page, /<title>走进演示公司共探未来 — 国际企业家100俱乐部<\/title>/);
  assert.match(page, /content="a &quot;quoted&quot; text"/);
});

test('user text is escaped in title, caption and company', () => {
  const html = renderMain({ ...base, title: '<script>', company: 'A&B', blocks: [{ type: 'image', size: 'l', images: [{ src: 'x.jpg', caption: '<i>' }] }] });
  assert.ok(!html.includes('<script>'));
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /A&amp;B/);
  assert.match(html, /<figcaption>&lt;i&gt;<\/figcaption>/);
});

test('renderVisit fills each slot once, so slot text cannot inject into another slot', () => {
  const v = { ...base, pageTitle: 'A{{description}}', description: 'D{{main}}' };
  const out = renderVisit(v, SHELL);
  assert.match(out, /^<title>A\{\{description\}\} — /);
  assert.match(out, /content="D\{\{main\}\}" \/>/);
  assert.equal(out.split('PAGE BANNER').length - 1, 1);
});

test('align l/r adds align-l / align-r to 中 and 小 only; centre and 大 add nothing', () => {
  const img = (size, align) => ({ type: 'image', size, align, images: [{ src: 'x-web.jpg' }] });
  const pair = { type: 'image', size: 's', align: 'r', images: [{ src: 'a-web.jpg' }, { src: 'b-web.jpg' }] };
  const html = renderMain({ ...base, blocks: [img('m', 'l'), img('s', 'c'), img('l', 'r'), pair] });
  assert.match(html, /<figure class="visit-fig size-m align-l">/);
  assert.match(html, /<figure class="visit-fig size-s">/);
  assert.match(html, /<figure class="visit-fig">\n/);
  assert.match(html, /<div class="visit-pair size-s align-r">/);
  assert.doesNotMatch(html, /align-c|align-undefined/);
});
