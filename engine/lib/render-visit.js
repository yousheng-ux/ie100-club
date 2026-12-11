// visit JSON + visit-shell.html -> complete article page (visit-<slug>.html).
// The output follows the structure of the hand-written visit pages exactly.

import { escapeHtml, nl2br, flattenTitle, encodePath, plainText, truncate } from './text.js';

export function pageTitleOf(v) {
  return v.pageTitle || flattenTitle(v.title);
}

export function leadOf(v) {
  const b = (v.blocks || []).find((x) => x.type === 'text');
  return b ? b.html : '';
}

export function descriptionOf(v) {
  return v.description || truncate(plainText(leadOf(v)), 120);
}

export function firstImageOf(v) {
  for (const b of v.blocks || []) if (b.type === 'image' && b.images && b.images.length) return b.images[0];
  return null;
}

// 中 / 小 can sit left or right of the column (no text wrap); 大 fills it, so align is ignored.
function sizeClass(size, align) {
  if (size !== 'm' && size !== 's') return '';
  return ' size-' + size + (align === 'l' || align === 'r' ? ' align-' + align : '');
}

function imgTag(img, ratio, lazy) {
  const styles = [];
  if (ratio) styles.push('aspect-ratio:' + ratio);
  if (img.pos) styles.push('object-position:' + img.pos);
  const alt = img.alt || img.caption || '';
  return '<img src="' + escapeHtml(encodePath(img.src)) + '" alt="' + escapeHtml(alt) + '"' +
    (lazy ? ' loading="lazy"' : '') +
    (styles.length ? ' style="' + escapeHtml(styles.join(';')) + '"' : '') + ' />';
}

function caption(img) {
  return img.caption ? '<figcaption>' + escapeHtml(img.caption) + '</figcaption>' : '';
}

function renderBlocks(v) {
  const I = '          ';
  const out = [];
  let firstText = true;
  let firstImage = true;
  for (const b of v.blocks || []) {
    if (b.type === 'text') {
      out.push(I + (firstText ? '<p class="lead">' : '<p>') + b.html + '</p>');
      firstText = false;
    } else if (b.type === 'quote') {
      out.push(I + '<blockquote class="visit-pull">\n' +
        I + '  <p>' + nl2br(b.text) + '</p>\n' +
        (b.cite ? I + '  <cite>' + escapeHtml(b.cite) + '</cite>\n' : '') +
        I + '</blockquote>');
    } else if (b.type === 'image' && b.images && b.images.length === 1) {
      const img = b.images[0];
      out.push(I + '<figure class="visit-fig' + sizeClass(b.size, b.align) + '">\n' +
        I + '  ' + imgTag(img, b.ratio, !firstImage) + '\n' +
        (img.caption ? I + '  ' + caption(img) + '\n' : '') +
        I + '</figure>');
      firstImage = false;
    } else if (b.type === 'image' && b.images && b.images.length === 2) {
      const figs = b.images.map((img) => {
        const f = I + '  <figure class="visit-fig">' + imgTag(img, b.ratio, !firstImage) + caption(img) + '</figure>';
        firstImage = false;
        return f;
      });
      out.push(I + '<div class="visit-pair' + sizeClass(b.size, b.align) + '">\n' + figs.join('\n') + '\n' + I + '</div>');
    }
  }
  return out.join('\n\n');
}

function renderProfile(v) {
  return (v.profile || [])
    .filter((r) => r.value && String(r.value).trim())
    .map((r) => '            <div><dt>' + escapeHtml(r.label) + '</dt><dd>' + r.value + '</dd></div>')
    .join('\n');
}

export function renderMain(v) {
  return `  <!-- ===== PAGE BANNER ===== -->
  <section class="page-banner visit-article-banner">
    <div class="banner-bg" style="background-image:url('KV%20Image/FTU%20Image/Image3.jpg')"></div>
    <div class="wrap banner-inner">
      <span class="eyebrow">企业参访 · ${escapeHtml(v.industry)}</span>
      <h1 class="visit-title">${nl2br(v.title)}</h1>
      <p>${escapeHtml(v.subtitle || v.company)}</p>
    </div>
  </section>

  <!-- ===== 正文：左侧企业档案（随页面停留）· 右侧图文 ===== -->
  <section class="block">
    <div class="wrap">
      <div class="visit-body">
        <aside class="visit-profile">
          <a href="visits.html" class="learn back-link">返回企业参访</a>
          <div class="visit-co">${escapeHtml(v.company)}${v.companyEn ? '<span>' + escapeHtml(v.companyEn) + '</span>' : ''}</div>
          <dl class="visit-kv">
${renderProfile(v)}
          </dl>
        </aside>

        <article class="prose visit-prose">
${renderBlocks(v)}

          <a href="visits.html" class="learn visit-back-end">返回企业参访</a>
        </article>
      </div>
    </div>
  </section>

`;
}

export function renderVisit(v, shell) {
  // One pass, so text inside one slot is never mistaken for another slot.
  const slots = { title: escapeHtml(pageTitleOf(v)), description: escapeHtml(descriptionOf(v)), main: renderMain(v) };
  return shell.replace(/\{\{(title|description|main)\}\}/g, (_, k) => slots[k]);
}
