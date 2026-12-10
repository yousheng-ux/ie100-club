// Replace one marked element's content in an HTML source string, leaving every
// other byte untouched. Markers: data-cms (plain text), data-cms-html (rich text),
// data-cms-img (<img> src, or background-image on any other element).

import { nl2br, escapeHtml } from './text.js';

const ATTR = { text: 'data-cms', html: 'data-cms-html', img: 'data-cms-img' };
const VOID = new Set(['img', 'br', 'hr', 'input', 'meta', 'link', 'source']);

function reEsc(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Make a path safe inside url('…') inside a style="…" attribute. Existing % escapes are kept.
const URL_ENC = { "'": '%27', '"': '%22', '(': '%28', ')': '%29', '\\': '%5C', '<': '%3C', '>': '%3E', ' ': '%20' };
function cssUrlSafe(value) {
  return String(value).replace(/['"()\\<> ]/g, (c) => URL_ENC[c]);
}

function locate(source, key, kind) {
  const attr = ATTR[kind];
  if (!attr) throw new Error('unknown kind: ' + kind);
  const re = new RegExp('\\s' + reEsc(attr) + '="' + reEsc(key) + '"', 'g');
  const hits = [...source.matchAll(re)];
  if (hits.length !== 1) throw new Error(`${attr}="${key}" found ${hits.length} times`);
  const at = hits[0].index;
  const openStart = source.lastIndexOf('<', at);
  const openEnd = source.indexOf('>', at) + 1;
  const tag = /^<([a-zA-Z][a-zA-Z0-9]*)/.exec(source.slice(openStart))[1].toLowerCase();
  return { openStart, openEnd, tag };
}

function closeOf(source, tag, from) {
  const re = new RegExp('<(/?)' + tag + '\\b[^>]*>', 'gi');
  re.lastIndex = from;
  let depth = 1;
  let m;
  while ((m = re.exec(source))) {
    if (m[1]) depth--;
    else if (!m[0].endsWith('/>')) depth++;
    if (depth === 0) return m.index;
  }
  throw new Error('no closing </' + tag + '>');
}

// Does the source contain this marker (exactly once or more)? Used to find every
// file that shares a key such as footer.about.
export function hasKey(source, key, kind) {
  return new RegExp('\\s' + reEsc(ATTR[kind]) + '="' + reEsc(key) + '"').test(source);
}

export function splice(source, key, kind, value) {
  const { openStart, openEnd, tag } = locate(source, key, kind);
  if (kind === 'img') {
    let open = source.slice(openStart, openEnd);
    if (tag === 'img') {
      if (!/\ssrc="[^"]*"/.test(open)) throw new Error('img without src: ' + key);
      open = open.replace(/\ssrc="[^"]*"/, () => ' src="' + escapeHtml(value) + '"');
    } else {
      if (!/url\((['"]?)[^'")]*\1\)/.test(open)) throw new Error('no background-image url: ' + key);
      open = open.replace(/url\((['"]?)[^'")]*\1\)/, () => "url('" + cssUrlSafe(value) + "')");
    }
    return source.slice(0, openStart) + open + source.slice(openEnd);
  }
  if (VOID.has(tag)) throw new Error(`<${tag}> cannot hold text: ${key}`);
  const closeStart = closeOf(source, tag, openEnd);
  const inner = kind === 'text' ? nl2br(value) : String(value);
  return source.slice(0, openEnd) + inner + source.slice(closeStart);
}
