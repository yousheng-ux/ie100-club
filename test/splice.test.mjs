import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { splice, hasKey } from '../admin/lib/splice.js';

const SRC = `<section>
  <h1 data-cms="p.title">旧标题<br>第二行</h1>
  <div data-cms-html="p.body"><p>段落 <strong>粗</strong></p><div>内层</div></div>
  <img src="old.jpg" alt="x" data-cms-img="p.img" />
  <div class="bg" style="background-image:url('old bg.jpg')" data-cms-img="p.bg"></div>
  <p data-cms="p.dup">a</p><p data-cms="p.dup">b</p>
  <img src="y.jpg" data-cms="p.void" />
</section>`;

test('text: escapes the value, turns newlines into <br>, keeps everything else', () => {
  const out = splice(SRC, 'p.title', 'text', '新<标题>\n下一行');
  assert.equal(out, SRC.replace('旧标题<br>第二行', '新&lt;标题&gt;<br>下一行'));
});

test('html: replaces the whole inner HTML, nested same-name tags included', () => {
  const out = splice(SRC, 'p.body', 'html', '<p>新</p>');
  assert.equal(out, SRC.replace('<p>段落 <strong>粗</strong></p><div>内层</div>', '<p>新</p>'));
});

test('img: swaps the src of an <img>', () => {
  const out = splice(SRC, 'p.img', 'img', 'KV%20Image/uploads/ab12cd34-web.jpg');
  assert.equal(out, SRC.replace('src="old.jpg"', 'src="KV%20Image/uploads/ab12cd34-web.jpg"'));
});

test('img: swaps a background-image url on other elements', () => {
  const out = splice(SRC, 'p.bg', 'img', 'new.jpg');
  assert.equal(out, SRC.replace("url('old bg.jpg')", "url('new.jpg')"));
});

test('refuses missing, duplicated and void-element keys', () => {
  assert.throws(() => splice(SRC, 'p.none', 'text', 'x'), /found 0 times/);
  assert.throws(() => splice(SRC, 'p.dup', 'text', 'x'), /found 2 times/);
  assert.throws(() => splice(SRC, 'p.void', 'text', 'x'), /cannot hold text/);
  assert.throws(() => splice(SRC, 'p.title', 'nope', 'x'), /unknown kind/);
});

test('a data-cms key does not match a data-cms-html key with the same name', () => {
  assert.throws(() => splice(SRC, 'p.body', 'text', 'x'), /found 0 times/);
  assert.ok(hasKey(SRC, 'p.body', 'html'));
  assert.ok(!hasKey(SRC, 'p.body', 'text'));
});

test('every marker on every page can be spliced, changing exactly one region', () => {
  const pages = readdirSync('.').filter((f) => f.endsWith('.html'));
  let count = 0;
  for (const f of pages) {
    const src = readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
    for (const [attr, kind] of [['data-cms', 'text'], ['data-cms-html', 'html'], ['data-cms-img', 'img']]) {
      for (const m of src.matchAll(new RegExp(' ' + attr + '="([^"]+)"', 'g'))) {
        const out = splice(src, m[1], kind, 'ZZMARKZZ');
        const i = out.indexOf('ZZMARKZZ');
        const before = out.slice(0, i);
        const after = out.slice(i + 8);
        assert.ok(src.startsWith(before) && src.endsWith(after), f + ' ' + m[1]);
        if (kind !== 'img') assert.ok(!/data-cms/.test(src.slice(before.length, src.length - after.length)), f + ' ' + m[1] + ' swallows a nested marker');
        count++;
      }
    }
  }
  assert.ok(count > 200, 'expected the existing markers, found ' + count);
});
