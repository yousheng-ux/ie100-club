// Everything a visit change touches, as { path: content }.
// Used by tools/rebuild-visits.mjs (Node) and later by the admin before publishing.

import { isValidSlug } from './text.js';
import { renderVisit } from './render-visit.js';
import { renderVisitsJs, renderVisitsHtml } from './render-list.js';

export function buildVisitFiles({ shell, visitsJs, visitsHtml, visits }) {
  const files = {};
  for (const v of visits) {
    if (!isValidSlug(v.slug)) throw new Error('invalid slug: ' + v.slug);
    if (!v.hidden) files['visit-' + v.slug + '.html'] = renderVisit(v, shell);
  }
  files['visits.js'] = renderVisitsJs(visitsJs, visits);
  files['visits.html'] = renderVisitsHtml(visitsHtml, visits);
  return files;
}
