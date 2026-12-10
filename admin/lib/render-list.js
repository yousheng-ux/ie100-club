// All visits -> the VISITS list inside visits.js and the cover inside visits.html.

import { escapeHtml, nl2br, encodePath, plainText, truncate, dateKey, dateLabel } from './text.js';
import { pageTitleOf, leadOf, firstImageOf } from './render-visit.js';

// Visible visits, newest first. Ties keep the input order.
export function sortVisits(visits) {
  return visits
    .filter((v) => !v.hidden)
    .map((v, i) => ({ v, i }))
    .sort((a, b) => (dateKey(b.v.date) < dateKey(a.v.date) ? -1 : dateKey(b.v.date) > dateKey(a.v.date) ? 1 : a.i - b.i))
    .map((x) => x.v);
}

export function hostOf(v) {
  if (v.host != null) return v.host;
  const row = (v.profile || []).find((r) => r.label === '接待');
  return row ? plainText(row.value).split(' · ')[0] : '';
}

export function toCard(v, featured) {
  const img = firstImageOf(v);
  const card = {
    href: 'visit-' + v.slug + '.html',
    title: pageTitleOf(v),
    company: v.short || v.company,
    host: hostOf(v),
    ind: v.industry || '',
    reg: v.region || '',
    date: dateLabel(v.date),
    img: img ? encodePath(img.src) : ''
  };
  if (featured) card.featured = true;
  return card;
}

const START = '/* VISITS:start */';
const END = '/* VISITS:end */';

function between(source, start, end, insert) {
  const a = source.indexOf(start);
  const b = source.indexOf(end);
  if (a < 0 || b < a) throw new Error('markers not found: ' + start + ' … ' + end);
  return source.slice(0, a + start.length) + insert + source.slice(b);
}

export function renderVisitsJs(source, visits) {
  const cards = sortVisits(visits).map((v, i) => toCard(v, i === 0));
  // "*\/" is the same string in JS, but cannot close the marker comment.
  const json = JSON.stringify(cards, null, 2).split('\n').join('\n  ').replace(/\*\//g, '*\\/');
  return between(source, START, END, json);
}

export function renderCover(v) {
  const c = v.cover || {};
  const href = 'visit-' + v.slug + '.html';
  const img = firstImageOf(v);
  const kicker = c.kicker || v.industry || '';
  const title = c.title || v.title;
  const who = escapeHtml(v.short || v.company) + (c.whoNote ? ' <span>' + escapeHtml(c.whoNote) + '</span>' : '');
  const sum = c.sum || truncate(plainText(leadOf(v)), 80);
  return `      <article class="visit-cover reveal">
        <a href="${href}" class="media"><img src="${img ? escapeHtml(encodePath(img.src)) : ''}" alt="${img ? escapeHtml(img.alt || img.caption || '') : ''}" /></a>
        <div>
          <span class="visit-kicker">${escapeHtml(kicker)}</span>
          <h2><a href="${href}">${nl2br(title)}</a></h2>
          <p class="who">${who}</p>
          <p class="sum">${escapeHtml(sum)}</p>
          <a href="${href}" class="learn">阅读全文</a>
        </div>
      </article>`;
}

export function renderVisitsHtml(source, visits) {
  const top = sortVisits(visits)[0];
  return between(source, '<!-- cover:start -->', '<!-- cover:end -->', top ? '\n' + renderCover(top) + '\n      ' : '\n      ');
}
