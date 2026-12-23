/* The shell every page shares: head, header, footer and scripts. */
'use strict';
const V = '1';
const MARK = '<svg viewBox="0 0 30 36" fill="none" aria-hidden="true"><path d="M20 0h7v16h-7z" fill="#c9694d"/><path d="M0 17 11 7l11 10v19H0z" fill="#c9694d"/><path d="M6 36V25a5 5 0 0 1 10 0v11z" fill="#ffd27a"/></svg>';
const NAV = [['spaces.html', 'Spaces'], ['buildings.html', 'Buildings'], ['yard.html', 'The yard'], ['location.html', 'Location'], ['reuse.html', 'Reuse'], ['visit.html', 'Visit']];
const FOOT = [
  ['Find a space', [['spaces.html', 'Spaces'], ['shortlist.html', 'Shortlist'], ['tour.html', 'Book a tour'], ['enquire.html', 'Ask a question'], ['arches.html', 'The arches']]],
  ['The place', [['buildings.html', 'Buildings'], ['yard.html', 'The yard'], ['location.html', 'Location'], ['reuse.html', 'Reuse'], ['visit.html', 'Visit']]],
  ['Your requests', [['my-tours.html', 'My tours', 'tours'], ['my-enquiries.html', 'My enquiries', 'enquiries'], ['documents.html', 'Documents'], ['tenants.html', 'For tenants'], ['faq.html', 'Questions']]]
];

const cur = (page, href) => (page === href ? ' aria-current="page"' : '');

function layout({ file, title, description, body, scripts = [], yard = false }) {
  const nav = NAV.map(([h, t]) => `<a href="${h}"${cur(file, h)}>${t}</a>`).join('');
  const foot = FOOT.map(([head, links]) => `<div><h2>${head}</h2>${links.map(([h, t, count]) => `<a href="${h}">${t}${count ? ` (<span data-count="${count}">0</span>)` : ''}</a>`).join('')}</div>`).join('');
  const js = ['data', 'store', ...(yard ? ['yard'] : []), 'ui', ...scripts];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#171c19">
<link rel="icon" href="assets/brand/kilnyard-mark.svg" type="image/svg+xml">
<link rel="preload" href="assets/fonts/archivo-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/css/site.css?v=${V}">
<link rel="stylesheet" href="assets/css/flows.css?v=${V}">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="hd"><div class="hd-in">
<a class="logo" href="index.html" aria-label="Kilnyard home">${MARK}<span>Kilnyard</span></a>
<nav class="nav" id="nav" aria-label="Main">${nav}<a class="nav-saved" href="shortlist.html"${cur(file, 'shortlist.html')}>Shortlist <span class="count" data-count="shortlist">0</span></a></nav>
<a class="btn" href="tour.html"${cur(file, 'tour.html')}>Book a tour</a>
<button class="menu" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
</div></header>
<main id="main">
${body}
</main>
<footer class="ft"><div class="wrap">
<div class="cols"><div><a class="logo" href="index.html" aria-label="Kilnyard home">${MARK}<span>Kilnyard</span></a><p>Offices and studios in a restored brickworks on the Bến Nghé canal, Ho Chi Minh City.</p><a href="mailto:leasing@kilnyard.example">leasing@kilnyard.example</a><a href="tel:+842855500142">+84 28 5550 0142</a></div>${foot}</div>
<p class="fine"><span>Kilnyard is a fictional place. Design concept by Đỗ Anh Nghĩa.</span><a href="privacy.html">Privacy</a></p>
</div></footer>
${js.map((n) => `<script src="assets/js/${n}.js?v=${V}"></script>`).join('\n')}
</body>
</html>
`;
}
module.exports = { layout, MARK };
