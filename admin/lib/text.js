// Small text helpers shared by the admin (browser) and tools/tests (Node).
// No DOM, no Node APIs: plain functions only.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);
}

// Escape, then turn line breaks into <br>.
export function nl2br(s) {
  return escapeHtml(s).replace(/\r?\n/g, '<br>');
}

export function brToNl(html) {
  return String(html).replace(/\s*<br\s*\/?>\s*/gi, '\n');
}

// One-line version of a multi-line title. A break between two Latin letters or
// digits becomes a space; a break next to Chinese text or punctuation disappears.
export function flattenTitle(t) {
  return String(t).replace(/([A-Za-z0-9]?)\s*\n\s*([A-Za-z0-9]?)/g, (m, a, b) => (a && b ? a + ' ' + b : a + b));
}

// Site paths keep Chinese as-is but encode spaces, matching the existing pages.
export function encodePath(p) {
  return String(p).replace(/ /g, '%20');
}

export function decodePath(p) {
  return String(p).replace(/%20/g, ' ');
}

const ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&nbsp;': ' ' };

function codePointChar(n) {
  return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : '';
}

// Strip tags and decode entities in a single pass, so &amp;nbsp; stays "&nbsp;".
export function plainText(html) {
  return String(html)
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:amp|lt|gt|quot|nbsp|#\d+|#[xX][0-9a-fA-F]+);/g, (m) => {
      if (ENT[m]) return ENT[m];
      return codePointChar(m[2] === 'x' || m[2] === 'X' ? parseInt(m.slice(3, -1), 16) : parseInt(m.slice(2, -1), 10));
    })
    .replace(/\s+/g, ' ')
    .trim();
}

// Cut to n characters (counting Chinese characters as one each), adding … when cut.
export function truncate(s, n) {
  const chars = [...String(s)];
  return chars.length > n ? chars.slice(0, n).join('') + '…' : String(s);
}

// '2026-11-13' or '2026-11' -> sortable key; '' sorts last.
export function dateKey(d) {
  if (!d) return '0000-00-00';
  return d.length === 7 ? d + '-01' : d;
}

// '2026-11-13' -> '11月13日'; '2026-11' -> '11月'; '' -> ''.
export function dateLabel(d) {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(d || '');
  if (!m) return '';
  return m[3] ? `${+m[2]}月${+m[3]}日` : `${+m[2]}月`;
}

// Guess the short company name used on cards: drop the legal suffix and a trailing 信息科技.
export function inferShort(company) {
  let s = String(company).trim();
  for (const suffix of ['股份有限公司', '有限责任公司', '有限公司']) {
    if (s.endsWith(suffix)) { s = s.slice(0, -suffix.length); break; }
  }
  if (s.endsWith('信息科技')) s = s.slice(0, -4);
  return s;
}

// Article slug: lowercase letters, digits and single hyphens, at most 40 characters.
export function isValidSlug(s) {
  return typeof s === 'string' && s.length <= 40 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s);
}

// Split pasted text into paragraphs: on blank lines, or on every line break when
// the text has no blank lines (WeChat copies paragraphs with single breaks).
export function splitPaste(text) {
  const t = String(text).replace(/\r\n?/g, '\n').trim();
  if (!t) return [];
  const parts = /\n\s*\n/.test(t) ? t.split(/\n\s*\n/) : t.split('\n');
  return parts.map((p) => p.trim()).filter(Boolean);
}
