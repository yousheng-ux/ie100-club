import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeHtml, nl2br, brToNl, flattenTitle, encodePath, decodePath, plainText,
  truncate, dateKey, dateLabel, inferShort, isValidSlug, splitPaste
} from '../engine/lib/text.js';

test('escapeHtml escapes the five HTML characters and handles null', () => {
  assert.equal(escapeHtml(`<a href="x">'&'</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
  assert.equal(escapeHtml(null), '');
});

test('nl2br escapes then converts line breaks', () => {
  assert.equal(nl2br('a<b\nc\r\nd'), 'a&lt;b<br>c<br>d');
});

test('brToNl turns <br> variants into newlines', () => {
  assert.equal(brToNl('a<br>b <br/> c<BR />d'), 'a\nb\nc\nd');
});

test('flattenTitle joins Chinese lines without a space and Latin lines with one', () => {
  assert.equal(flattenTitle('IE100会员企业参访系列之\n走进黑芝麻智能科技'), 'IE100会员企业参访系列之走进黑芝麻智能科技');
  assert.equal(flattenTitle('IE100走进广东港博电力科技，\n观摩新能源企业国际化实力'), 'IE100走进广东港博电力科技，观摩新能源企业国际化实力');
  assert.equal(flattenTitle('Black\nSesame'), 'Black Sesame');
});

test('encodePath and decodePath only touch spaces', () => {
  assert.equal(encodePath('Event Photos/企业参访/a b.jpg'), 'Event%20Photos/企业参访/a%20b.jpg');
  assert.equal(decodePath('Event%20Photos/企业参访/x.jpg'), 'Event Photos/企业参访/x.jpg');
});

test('plainText strips tags, decodes basic entities and collapses spaces', () => {
  assert.equal(plainText('公司网址：<a href="x">www.bst.ai</a> &amp;  more'), '公司网址：www.bst.ai & more');
});

test('truncate counts characters and adds an ellipsis only when cut', () => {
  assert.equal(truncate('一二三四五', 3), '一二三…');
  assert.equal(truncate('一二三', 3), '一二三');
});

test('dateKey sorts month-only dates as the 1st and empty dates last', () => {
  assert.equal(dateKey('2026-11'), '2026-11-01');
  assert.equal(dateKey('2026-11-13'), '2026-11-13');
  assert.equal(dateKey(''), '0000-00-00');
});

test('dateLabel formats full and month-only dates', () => {
  assert.equal(dateLabel('2026-11-13'), '11月13日');
  assert.equal(dateLabel('2026-09'), '9月');
  assert.equal(dateLabel(''), '');
  assert.equal(dateLabel('soon'), '');
});

test('inferShort drops the legal suffix and a trailing 信息科技', () => {
  assert.equal(inferShort('广州博依特智能信息科技有限公司'), '广州博依特智能');
  assert.equal(inferShort('广东港博电力科技有限公司'), '广东港博电力科技');
  assert.equal(inferShort('天津斯巴克瑞汽车电子股份有限公司'), '天津斯巴克瑞汽车电子');
  assert.equal(inferShort('黑芝麻智能科技'), '黑芝麻智能科技');
});

test('isValidSlug accepts lowercase words joined by single hyphens', () => {
  for (const ok of ['boyite', 'black-sesame', 'a1-b2']) assert.ok(isValidSlug(ok), ok);
  for (const bad of ['', 'Boyite', 'black--sesame', '-x', 'x-', 'a b', '博依特', 'x'.repeat(41)]) assert.ok(!isValidSlug(bad), bad);
});

test('splitPaste splits on blank lines, or on every line when there are none', () => {
  assert.deepEqual(splitPaste('第一段\n还是第一段\n\n第二段\r\n\r\n\r\n第三段'), ['第一段\n还是第一段', '第二段', '第三段']);
  assert.deepEqual(splitPaste('一\n二\n\n'), ['一', '二']);
  assert.deepEqual(splitPaste('  '), []);
});

test('plainText decodes &nbsp; and numeric entities in one pass, and turns <br> into a space', () => {
  assert.equal(plainText('a&nbsp;b'), 'a b');
  assert.equal(plainText('&#65;&#x42;&#x1F600;'), 'AB😀');
  assert.equal(plainText('&amp;nbsp; &amp;#65;'), '&nbsp; &#65;');
  assert.equal(plainText('一行<br>二行<br/>三行<br />四行'), '一行 二行 三行 四行');
});
