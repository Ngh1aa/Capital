/* Builds every page.  node build/site.cjs          write the HTML files
                       node build/site.cjs --check  fail if a file on disk differs or a link is broken */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { layout } = require('./layout.cjs');
const pages = require('./pages.cjs');
const ROOT = path.resolve(__dirname, '..');
const check = process.argv.includes('--check');
const errors = [];
const out = new Map(pages.map((p) => [p.file, layout(p)]));
for (const [file, html] of out) {
  const target = path.join(ROOT, file);
  if (check) { if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== html) errors.push(`${file} is out of date, run node build/site.cjs`); }
  else fs.writeFileSync(target, html);
  for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|tel:)/.test(href)) continue;
    const [name, hash] = href.split('#');
    const target2 = (name.split('?')[0] || file);
    const doc = out.get(target2);
    if (!doc && !fs.existsSync(path.join(ROOT, target2))) errors.push(`${file}: broken link ${href}`);
    if (doc && hash && !doc.includes(`id="${hash}"`)) errors.push(`${file}: missing anchor ${href}`);
  }
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`${check ? 'Checked' : 'Built'} ${out.size} pages`);
