/**
 * Sanity check: every internal href/src in the built pages resolves to an
 * existing file (and anchor, when present), and the custom CSS classes exist
 * in the compiled stylesheet.
 *
 * Run with: node scripts/check-links.js
 */
const fs = require('fs');
const path = require('path');

const SKIP_DIRS = new Set(['node_modules', 'design', '.git']);

function findPages(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith('.') || SKIP_DIRS.has(entry.name)) return [];
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return findPages(full);
    return entry.name.endsWith('.html') ? [full] : [];
  });
}

const pages = findPages('.');
const broken = [];
const targets = new Set();

for (const page of pages) {
  const html = fs.readFileSync(page, 'utf8');
  const pageDir = path.dirname(page);

  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const url = match[1];
    if (/^(https?:|data:|mailto:)/.test(url)) continue;

    if (url.startsWith('#')) {
      if (!html.includes(`id="${url.slice(1)}"`)) broken.push(`${page} -> ${url} (missing anchor)`);
      continue;
    }

    const [file, anchor] = url.split('#');
    const resolved = path.join(pageDir, file);
    targets.add(resolved);

    if (!fs.existsSync(resolved)) {
      broken.push(`${page} -> ${url} (missing file)`);
      continue;
    }

    if (anchor && file.endsWith('.html')) {
      const targetHtml = fs.readFileSync(resolved, 'utf8');
      if (!targetHtml.includes(`id="${anchor}"`)) broken.push(`${page} -> ${url} (missing anchor)`);
    }
  }
}

console.log(`Checked ${pages.length} pages · ${[...targets].length} unique internal targets.`);
console.log(broken.length ? `BROKEN:\n${broken.join('\n')}` : 'All internal links and anchors resolve.');

const css = fs.readFileSync('assets/css/site.css', 'utf8');
for (const cls of ['max-sm:hidden', 'mobile-nav-link', 'skip-link', 'page-enter', 'material-symbols-outlined', 'lesson-prose', 'lesson-side-link']) {
  const escaped = cls.replace(/[:]/g, '\\:');
  console.log(`${cls}: ${css.includes(escaped) ? 'in CSS' : 'MISSING'}`);
}
