/* Page content. Data for units comes from assets/js/data.js, never typed here twice. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const box = {}; box.window = box; vm.createContext(box);
for (const f of ['data.js', 'yard.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../assets/js', f), 'utf8'), box);
const D = box.KILN_DATA;
const Yard = box.KilnYard;

const PHOTO = {
  gable: 'photo-1559648617-0f39e80ca0f9', green: 'photo-1763287238989-bbfdfb49c082', columns: 'photo-1773069459487-3d2d7bb4532e',
  columnsDark: 'photo-1773069459477-e9fe9d6eeb60', roofs: 'photo-1760365533771-165b72d2f331', arches: 'photo-1680570682421-1da42f65eb1b',
  canteen: 'photo-1787933587626-6e434277b809', loft: 'photo-1783990349147-906f62b882c1'
};
const url = (id, w) => `https://images.unsplash.com/${PHOTO[id]}?w=${w}&amp;auto=format&amp;q=76`;
const img = (id, alt, { sizes = '100vw', eager = false, pos = '' } = {}) => `<img class="ph" src="${url(id, 1200)}" srcset="${[640, 1200, 2000].map((w) => `${url(id, w)} ${w}w`).join(', ')}" sizes="${sizes}" alt="${alt}" width="1500" height="1000"${pos ? ` style="object-position:${pos}"` : ''}${eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`;
const opts = (list) => list.map((o) => `<option value="${o.value}">${o.label}</option>`).join('');
const n = (x) => x.toLocaleString('en-US');
const of = (id) => D.units.filter((u) => u.buildingId === id);
const COUNT = D.units.length;
const AREA = D.units.reduce((a, u) => a + u.areaSqm, 0);
const MINRENT = Math.min(...D.units.map((u) => u.rentUsd));
const loading = (t) => `<div class="ky-state ky-state--loading"><span class="ky-spinner" aria-hidden="true"></span><p>${t}</p></div>`;
const head = (title, lead, extra = '', attrs = {}) => `<section class="top"><div class="wrap top-in"><h1${attrs.h1 || ''}>${title}</h1><div><p class="lead"${attrs.lead || ''}>${lead}</p>${extra}</div></div></section>`;
const routes = (list) => `<dl class="dl">${list.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
const tourBand = (title, href = 'tour.html', label = 'Book a tour') => `<section class="band"><div class="wrap"><h2>${title}</h2><a class="btn" href="${href}">${label}</a></div></section>`;
const yardBlock = '<div class="tabs" role="group" aria-label="Choose a building"></div><div class="yard" data-yard></div>';

/* ---------- Home ---------- */
const home = `<section class="b-top"><div class="wrap"><div class="b-head"><h1>${COUNT} spaces to let in an old brickworks.</h1><div class="find"><label for="team">How many people?</label><select id="team"><option value="0">Any team size</option>${opts(D.filters.teams)}</select><p data-count-line role="status"></p></div></div>${yardBlock}</div></section>
<section class="pick" aria-live="polite"><div class="wrap"><div><h2 data-name></h2><p data-floor></p></div><dl><div><dt>area</dt><dd class="num" data-m2></dd></div><div><dt>rent</dt><dd class="num" data-rent></dd></div><div><dt>a month, with service</dt><dd class="num" data-month></dd></div><div><dt>ready</dt><dd class="num" data-ready></dd></div></dl><a class="btn" data-open href="space.html?id=K-201">View this space</a></div></section>
<div class="lime"><div class="wrap key"><span><i></i>To let</span><span><i class="k2"></i>Already let, or not a fit</span></div></div>
<section class="b-photo">${img('gable', 'Brick gable with arched windows beside a tall kiln chimney')}<div class="t"><h2>Buildings</h2><p class="lead">Thick walls and tall windows were built to dry clay evenly. Today they make quiet, cool rooms with daylight deep into the floor.</p><p><a class="more" href="buildings.html">Compare the four buildings</a></p></div></section>
<section class="sec"><div class="wrap"><div class="hrow rise"><h2>Ready now</h2><a class="btn line" href="spaces.html">See all ${COUNT} spaces</a></div><div class="ledger rise" data-ledger></div></div></section>
<section class="sec lime"><div class="wrap"><div class="duo rise"><h2>The yard</h2><div><p class="lead">Everyone shares the courtyard, the canteen and the bookable rooms. They are open from 7:00 to 22:00.</p><p><a class="more" href="yard.html">See what you share</a></p></div></div><div class="mosaic"><figure class="rise"><div class="im">${img('arches', 'Chairs under a row of brick arches', { sizes: '(max-width:600px) 100vw, 60vw' })}</div><figcaption><b>Courtyard</b>Shade, seats and Wi-Fi under the old loading arches.</figcaption></figure><figure class="rise"><div class="im">${img('canteen', 'Wooden tables under a vaulted brick ceiling', { sizes: '(max-width:600px) 100vw, 40vw' })}</div><figcaption><b>Canteen</b>Breakfast and lunch under the clay store vaults.</figcaption></figure><figure class="rise"><div class="im">${img('columns', 'Bright room with brick columns and a sofa', { sizes: '(max-width:600px) 100vw, 40vw' })}</div><figcaption><b>Lounge</b>A calm place for visitors to wait.</figcaption></figure><figure class="rise"><div class="im">${img('loft', 'Loft with a mezzanine, long tables and tall windows', { sizes: '(max-width:600px) 100vw, 34vw' })}</div><figcaption><b>Loft rooms</b>Six rooms, booked by the hour.</figcaption></figure></div></div></section>
<section class="sec dark"><div class="wrap"><div class="duo rise"><h2>Reuse</h2><div><p class="lead">We kept the shell and replaced what wears out.</p><p><a class="more" href="reuse.html">See what was kept</a></p></div></div><dl class="was rise"><div><dt>of the original brick walls kept</dt><dd class="num">86%</dd></div><div><dt>roof tiles cleaned and laid again</dt><dd class="num">41,000</dd></div><div><dt>of yearly power from the sawtooth roof</dt><dd class="num">38%</dd></div></dl></div></section>
<section class="sec"><div class="wrap go"><div class="im rise">${img('roofs', 'Low sawtooth roofs with the chimney behind trees', { sizes: '(max-width:900px) 100vw, 50vw' })}</div><div class="t rise"><h2>Location</h2><p class="lead">On the south bank of the Bến Nghé canal, across one bridge from District 1.</p>${routes([['District 1 by motorbike', '8 min'], ['Nearest bus stop on foot', '3 min']])}<a class="btn" href="tour.html">Book a tour</a></div></div></section>`;

/* ---------- Spaces ---------- */
const field = (id, label, options) => `<div class="ky-field"><label for="f-${id}">${label}</label><select id="f-${id}" name="${id}">${options}</select></div>`;
const spaces = `<section class="b-top"><div class="wrap"><div class="b-head"><h1>Spaces</h1><p class="lead">Every lit window is free. Choose one to open it, or narrow the list with the filters below.</p></div>${yardBlock}</div></section>
<section class="list-sec" id="list"><div class="wrap"><h2 class="sr-only">Filters and results</h2><form class="ky-filters" id="unit-filters" aria-label="Filter the spaces">
${field('team', 'People', `<option value="">Any team size</option>${opts(D.filters.teams)}`)}
${field('building', 'Building', `<option value="">Any building</option>${D.buildings.map((b) => `<option value="${b.name}">${b.name}</option>`).join('')}`)}
${field('size', 'Size', `<option value="">Any size</option>${opts(D.filters.sizes)}`)}
${field('rent', 'Rent per m²', `<option value="">Any rent</option>${opts(D.filters.rents)}`)}
${field('ready', 'Ready', `<option value="">Any date</option>${opts(D.filters.ready)}`)}
${field('sort', 'Sort by', opts(D.filters.sorts))}
<div class="ky-filters-foot"><p class="ky-count-line num" id="unit-count" role="status">Loading spaces…</p><button class="ky-text-btn" type="button" data-reset-filters disabled>Reset filters</button></div></form>
<div id="unit-results">${loading('Loading spaces…')}</div>
<p class="ky-foot-note">Rents are per m² per month, before the US$${D.serviceChargeUsd} service charge and VAT.</p></div></section>
${tourBand('See up to three in one tour.')}`;

/* ---------- Buildings ---------- */
const B = {
  K: ['Offices with a view', 'The kilns stood here. The walls are the thickest on the site, so it is the quietest building.', [['Ceilings', '3.6 m'], ['Floors', '3, with a lift'], ['Best for', 'Teams of 20 to 72']]],
  D: ['Studios that need light', 'Bricks dried here for two weeks before firing. The sawtooth roof faces north and lights the whole upper floor.', [['Ceilings', '4.8 m'], ['Floors', '2, with a goods lift'], ['Best for', 'Studios, labs and light workshops']]],
  C: ['Small floors, one team each', 'A narrow store with one stair and one lift. Most floors go to a single team. The canteen is on the ground floor.', [['Ceilings', '3.2 m'], ['Floors', '4, with a lift'], ['Best for', 'Teams of 16 to 62']]],
  P: ['Big doors, heavy floors', 'Moulds were cut here. Vans can still drive up to the ground floor and unload level with it.', [['Ceilings', '4.1 m'], ['Floors', '2, with a ramp'], ['Best for', 'Making, showrooms and events']]]
};
const buildings = `${head('Buildings', 'Four buildings around one courtyard. Each did a different job in the brickworks, and each suits a different kind of team.')}
${D.buildings.map((b, i) => { const us = of(b.id).sort((x, y) => x.level - y.level || x.number.localeCompare(y.number)); const [t, p, facts] = B[b.id]; return `<section class="bldg${i % 2 ? ' lime' : ''}" id="${b.slug}"><div class="wrap"><div class="bldg-art rise" style="--bays:${b.bays}">${Yard.elevation(b, { lit: us.map((u) => u.id), label: `${b.name} from the courtyard. Lit windows are to let.` })}</div><div class="bldg-t"><h2>${b.name}</h2><p class="bldg-sub">${t}</p><p class="lead">${p}</p>${routes(facts)}<h3>To let here</h3><ul class="chips">${us.map((u) => `<li><a href="space.html?id=${u.id}"><b>${u.number}</b><span>${u.areaSqm} m², up to ${u.desks} desks</span></a></li>`).join('')}</ul></div></div></section>`; }).join('\n')}
<section class="split dark"><div class="m">${img('columnsDark', 'Sunlight crossing a floor between old brick columns', { sizes: '(max-width:900px) 100vw, 60vw' })}</div><div class="t"><h2>What every floor has</h2>${routes([['Windows', 'Open by hand'], ['Air', 'Fresh air and cooling'], ['Power', '80 VA per m²'], ['Backup', 'Lifts, lights, one socket circuit'], ['Internet', 'Two providers'], ['Access', '24 hours']])}<p><a class="more" href="documents.html">Download the fact sheet</a></p></div></section>
${tourBand('Walk through all four.')}`;

/* ---------- The yard ---------- */
const yard = `${head('The yard', 'What you share with everyone else here. It is included in the service charge, apart from food and the loft rooms.')}
<section class="split"><div class="m">${img('arches', 'Chairs under a row of brick arches', { eager: true, sizes: '(max-width:900px) 100vw, 60vw' })}</div><div class="t"><h2>Courtyard</h2><p class="lead">Trees, long benches and Wi-Fi. Clay carts were loaded under these arches; now they keep the sun and the rain off.</p>${routes([['Open', '7:00 to 22:00'], ['Seats', '140'], ['Events', 'Friday evenings, by request']])}</div></section>
<section class="split rev lime"><div class="m">${img('canteen', 'Wooden tables under a vaulted brick ceiling', { sizes: '(max-width:900px) 100vw, 60vw' })}</div><div class="t"><h2>Canteen</h2><p class="lead">Breakfast, a short lunch menu and coffee all day, on the ground floor of the Clay Store.</p>${routes([['Breakfast', '7:00 to 9:30'], ['Lunch', '11:30 to 13:30'], ['Coffee', 'Until 18:00']])}</div></section>
<section class="split"><div class="m">${img('loft', 'Loft with a mezzanine, long tables and tall windows', { sizes: '(max-width:900px) 100vw, 60vw' })}</div><div class="t"><h2>Loft rooms</h2><p class="lead">Six rooms above the Pattern Shop. Tenants book by the hour and pay with the monthly rent.</p>${routes([['2 rooms for 6', 'US$8 an hour'], ['3 rooms for 12', 'US$14 an hour'], ['1 room for 40', 'US$45 an hour']])}</div></section>
<section class="sec dark"><div class="wrap"><h2>Also here</h2><ul class="also">${[['Bike store', '180 spaces, with a pump and tools'], ['Showers', 'Eight, next to the bike store'], ['Parcel room', 'Open day and night with your pass'], ['Lounge', 'For visitors, beside the gatehouse'], ['Parking', '60 cars and 400 motorbikes'], ['Prayer and quiet room', 'Drying Hall, ground floor']].map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join('')}</ul></div></section>
${tourBand('Come for lunch and a look round.')}`;

/* ---------- Location ---------- */
const map = `<svg viewBox="0 0 760 520" role="img" aria-labelledby="map-t"><title id="map-t">Sketch map: Kilnyard is on the south bank of the canal, just east of the bridge to District 1. The bus stop is on the main road to the south.</title><path fill="#e8ebe5" d="M0 0h760v520H0z"/><path d="M-10 214C150 176 300 250 440 214S650 150 780 176" fill="none" stroke="#9ad4b8" stroke-width="62"/><g fill="none" stroke="#fbfcfa" stroke-width="20"><path d="M-10 92h780M270-10v540M560-10v112M-10 420h780M96 240v290M640 214v316"/></g><path d="M270 176v96" stroke="#4d5852" stroke-width="26"/><path d="M270 176v96" stroke="#fbfcfa" stroke-width="18"/><g fill="#a5523a"><path d="M330 292h64v84h-64zM410 340h112v36H410zM410 292h40v32h-40zM470 292h52v32h-52z"/><path d="M382 262h10v36h-10z" fill="#6f3324"/></g><circle cx="300" cy="420" r="11" fill="#1d6a50"/><g font-family="Archivo,Arial,sans-serif" font-size="25" font-weight="600" fill="#171c19"><text x="534" y="342" font-size="31">Kilnyard</text><text x="318" y="456">Bus stop</text><text x="296" y="150">Bridge</text><text x="40" y="52">To District 1</text><text x="552" y="184" fill="#12493a">Bến Nghé canal</text></g></svg>`;
const location = `${head('Location', 'On the south bank of the Bến Nghé canal, across one bridge from District 1.', '<p><a class="more" href="visit.html">How to arrive</a></p>')}
<section class="maprow"><div class="maprow-m">${map}</div><div class="maprow-t"><h2>Getting here</h2>${routes([['Bus stop, on foot', '3 min'], ['District 1, by motorbike', '8 min'], ['District 1, on foot', '20 min'], ['Metro, by motorbike', '10 min'], ['Tân Sơn Nhất airport, by car', '35 min']])}<p class="small">Times are outside rush hour.</p></div></section>
<section class="b-photo">${img('roofs', 'Low sawtooth roofs with the chimney behind trees')}<div class="t"><h2>Look for the chimney</h2><p class="lead">It is the tallest thing on this side of the canal. The gatehouse is right below it.</p></div></section>
<section class="sec"><div class="wrap"><div class="duo"><h2>Close by</h2><p class="lead">What people here use most, all within ten minutes on foot.</p></div><ul class="also light">${[['Lunch', 'Rice, noodle and seafood places along the canal road'], ['Banks', 'Two branches and three cash machines on the main road'], ['Gym and pool', 'A public sports centre one block south'], ['Hotels', 'Three across the bridge, for visiting clients'], ['Pharmacy', 'On the corner by the bus stop'], ['Park', 'A path along the water, lit until 22:00']].map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join('')}</ul></div></section>
${tourBand('See the way in for yourself.')}`;

/* ---------- Reuse ---------- */
const reuse = `${head('Reuse', 'We kept the shell and replaced what wears out. New parts are bolted on, so they can come off again.')}
<section class="dark figs"><div class="wrap"><h2 class="sr-only">In numbers</h2><dl class="was"><div><dt>of the original brick walls kept</dt><dd class="num">86%</dd></div><div><dt>roof tiles cleaned and laid again</dt><dd class="num">41,000</dd></div><div><dt>of yearly power from the sawtooth roof</dt><dd class="num">38%</dd></div></dl></div></section>
<section class="sec"><div class="wrap kept">${[['Kept', ['Brick walls and posts', 'Timber roof trusses', 'The chimney and two kilns', 'Cobbles in the courtyard']], ['Replaced', ['Windows, in the old pattern and green', 'Broken roof tiles, one in five', 'Drains, wiring and water pipes', 'Ground floors, now insulated']], ['Added', ['Lifts and stairs in steel, bolted on', 'Solar panels on the Drying Hall', 'A 120 m³ rain tank for toilets and trees', 'Shutters on the west side']]].map(([t, l]) => `<div class="rise"><h2>${t}</h2><ul>${l.map((x) => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div></section>
<section class="split lime"><div class="m">${img('green', 'Red brick wall with rows of green window frames', { sizes: '(max-width:900px) 100vw, 60vw' })}</div><div class="t"><h2>What it means for you</h2><p class="lead">Thick walls stay cool, so rooms need less air conditioning. You also get the meter readings for your floor every month.</p>${routes([['Your floor', 'Own power and water meter'], ['Cooling', 'Off when windows are open'], ['Waste', 'Sorted in the yard, six kinds'], ['Fit-out', 'Reuse what the last team left']])}<p><a class="more" href="enquire.html">Ask for the energy data</a></p></div></section>
${tourBand('Come and see the old walls.')}`;

/* ---------- Visit ---------- */
const visit = `${head('Visit', 'Everyone starts at the gatehouse, below the chimney. It is staffed from 7:00 to 20:00 on weekdays.', '<p><a class="more" href="location.html">See the map</a></p>')}
<section class="sec tight"><div class="wrap"><h2 class="sr-only">Arriving, step by step</h2><ol class="steps">${[['Cross the bridge', 'Turn left on the south bank and follow the water for 200 metres.'], ['Park', 'Motorbikes on the left, cars on the right. The first two hours are free.'], ['Check in', 'Give your name and the team you are visiting. Bring a photo ID.'], ['Follow the letters', 'K, D, C and P are painted on the cobbles, up to each door.']].map(([t, p]) => `<li><h3>${t}</h3><p>${p}</p></li>`).join('')}</ol></div></section>
<section class="split dark"><div class="m">${img('gable', 'Brick gable with arched windows beside a tall kiln chimney', { sizes: '(max-width:900px) 100vw, 60vw' })}</div><div class="t"><h2>Good to know</h2>${routes([['Step-free', 'All floors, by lift or ramp'], ['Taxi drop-off', 'At the gatehouse'], ['Deliveries', '6:00 to 10:00, east gate'], ['Dogs', 'In the courtyard only'], ['Weekends', 'Ring the gatehouse bell']])}</div></section>
${tourBand('Looking for a space?')}`;

/* ---------- The arches ---------- */
const archArt = `<svg viewBox="0 0 960 300" role="img" aria-label="Six brick arches. Arches 2 and 5 are lit, which means they are to let."><path fill="#a5523a" d="M0 20h960v280H0z"/><path fill="#6f3324" d="M-6 8h972v20H-6z"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${i * 160 + 22} 300V130a58 58 0 0 1 116 0v170z" fill="${i === 1 || i === 4 ? '#ffd27a' : '#3b241d'}"/><path d="M${i * 160 + 80} 72v228M${i * 160 + 22} 160h116" stroke="#1d6a50" stroke-width="5"/>`).join('')}<path fill="#171c19" d="M0 292h960v8H0z"/></svg>`;
const arches = `${head('The arches', 'Six small arches on the courtyard, made for a café, a repair shop or a studio people can walk into. Two are free.', '<p><a class="btn" href="enquire.html?intent=arch">Ask about an arch</a></p>')}
<section class="arch-art"><div class="wrap">${archArt}</div></section>
<section class="sec"><div class="wrap duo"><h2>To let now</h2><div class="arch-t">${[['Arch 2', '38 m²', 'US$950 a month', 'Water, drain and extractor. Was a coffee bar.'], ['Arch 5', '42 m²', 'US$880 a month', 'Power and water. Shutter door 2.6 m wide.']].map(([a, m, r, p]) => `<article><h3>${a}</h3><p>${p}</p><dl class="stat3"><div><dt>area</dt><dd class="num">${m}</dd></div><div><dt>rent</dt><dd class="num">${r}</dd></div></dl></article>`).join('')}<p class="lead">About 900 people pass the arches on a working day. The gate is open to everyone from 7:00 to 22:00.</p></div></div></section>`;

/* ---------- Tenants, documents, questions, privacy ---------- */
const tenants = `${head('For tenants', 'The things people already working here ask for most.')}
<section class="sec tight"><div class="wrap"><ul class="linklist">${[['yard.html', 'Opening hours', 'Courtyard, canteen and loft rooms'], ['visit.html', 'Send this to a visitor', 'How to arrive and check in'], ['documents.html', 'Documents', 'Fact sheet, plans and the list of spaces'], ['spaces.html', 'Need more room?', 'See what is free in the yard'], ['reuse.html', 'Meters and waste', 'What is measured and what goes where'], ['enquire.html', 'Something else', 'Write to the leasing team']].map(([h, t, p]) => `<li><a href="${h}"><b>${t}</b><span>${p}</span></a></li>`).join('')}</ul></div></section>`;
const documents = `${head('Documents', 'Plans and lists to share with your team.')}
<section class="sec tight"><div class="wrap"><form class="ky-library-tools" id="doc-form"><div class="ky-search"><label for="doc-search">Search documents</label><input id="doc-search" type="search" autocomplete="off"></div><div class="ky-filter-row" id="doc-categories" role="group" aria-label="Type of document"></div></form><p class="ky-count-line num" id="doc-count" role="status"></p><h2 class="sr-only">Results</h2><div id="doc-root"></div></div></section>`;
const QA = [
  ['What can I rent here?', `Offices and studios from 180 to 920 m², in four buildings. There are also six small arches for shops and cafés.`],
  ['What is included in the rent?', `The space itself. The service charge of US$${D.serviceChargeUsd} per m² per month covers cleaning of shared areas, security, the courtyard and repairs to the building.`],
  ['How long is a lease?', 'Three years for most spaces. Fitted spaces under 300 m² can be taken for one year.'],
  ['Can a floor be split?', 'Some can, in two. The page for each space says so. We build the wall before you move in.'],
  ['Can I change the space?', 'Yes, as long as new walls do not touch the brick or the timber. We check the drawings with you first.'],
  ['Is parking available?', 'Yes. There are 60 car spaces and 400 motorbike spaces. Each 100 m² comes with four motorbike spaces.'],
  ['Can my team come in at night?', 'Yes. Tenants have access 24 hours a day with a pass.'],
  ['Is it step-free?', 'Yes. Every floor can be reached by lift or ramp, and there are accessible toilets in all four buildings.'],
  ['How do I see a space?', 'Book a tour of up to three spaces. A tour takes 45 minutes and starts at the gatehouse.'],
  ['Can I change or cancel a tour?', 'Yes, from My tours. The link is at the bottom of every page.']
];
const faq = `${head('Questions', 'Rent, leases, parking and tours.')}
<section class="sec tight"><div class="wrap duo faq"><div><form class="ky-search" id="faq-form"><label for="faq-search">Search questions</label><input id="faq-search" type="search" autocomplete="off"></form><p class="small" id="faq-count" role="status"></p></div><div><h2 class="sr-only">All questions</h2><div class="ky-faq-list">${QA.map(([q, a], i) => `<details${i ? '' : ' open'}><summary>${q}</summary><p>${a}</p></details>`).join('')}</div><div class="ky-state" id="faq-empty" hidden><h2>No question matches.</h2><p>Try a shorter word, or ask us directly.</p><div class="ky-state-actions"><button class="btn ink" type="button" data-faq-clear>Clear search</button><a class="btn line" href="enquire.html">Ask us</a></div></div></div></div></section>`;
const privacy = `${head('Privacy', 'What this website keeps, and where.')}
<section class="sec tight"><div class="wrap prose"><h2>What is kept</h2><p>Your shortlist, tours and enquiries stay in this browser tab. They are never sent anywhere, and closing the tab deletes them.</p><h2>What is not kept</h2><p>There are no accounts, no payments and no tracking cookies.</p><h2>What comes from elsewhere</h2><p>Photos load from Unsplash, which can see your IP address as any website does. The email and phone links open your own apps.</p></div></section>`;

/* ---------- Flow pages ---------- */
const flow = (title, lead, rootId, titleId, wait, cls = '') => `${head(title, lead, '', { h1: ` id="${titleId}"` })}
<section class="sec tight"><div class="wrap ${cls}"><div id="${rootId}">${loading(wait)}</div></div></section>`;

module.exports = [
  { file: 'index.html', title: `Kilnyard | ${COUNT} spaces to let`, description: `Offices and studios to let in four restored brickworks buildings on the canal. ${n(AREA)} m², from US$${MINRENT} per m².`, body: home, scripts: ['home'], yard: true },
  { file: 'spaces.html', title: 'Spaces | Kilnyard', description: 'Find an office or studio by team size, building, rent and ready date.', body: spaces, scripts: ['flows/spaces'], yard: true },
  { file: 'space.html', title: 'Space | Kilnyard', description: 'Floor plan, rent and ready date for one space at Kilnyard.', body: `<section class="top"><div class="wrap"><p><a class="more" id="space-back" href="spaces.html#list">All spaces</a></p><div class="top-in"><h1 id="space-title">Space</h1><div><p class="lead" id="space-lead"></p></div></div></div></section>\n<section class="sec tight"><div class="wrap"><div id="space-detail">${loading('Loading the space…')}</div></div></section>`, scripts: ['flows/space'], yard: true },
  { file: 'shortlist.html', title: 'Shortlist | Kilnyard', description: 'Compare the spaces you saved.', body: flow('Shortlist', 'Compare the spaces you saved, then see them in one tour.', 'shortlist-root', 'shortlist-title', 'Loading your shortlist…'), scripts: ['flows/shortlist'], yard: true },
  { file: 'tour.html', title: 'Book a tour | Kilnyard', description: 'See up to three spaces in one 45-minute tour.', body: flow('Book a tour', 'See up to three spaces in 45 minutes.', 'tour-root', 'tour-title', 'Opening the booking form…', 'ky-flow'), scripts: ['flows/tour'] },
  { file: 'my-tours.html', title: 'My tours | Kilnyard', description: 'Your tour requests.', body: flow('My tours', 'Change or cancel a tour here.', 'tours-root', 'tours-title', 'Loading your tours…'), scripts: ['flows/my-tours'] },
  { file: 'enquire.html', title: 'Ask a question | Kilnyard', description: 'Ask the leasing team about a space.', body: flow('Ask a question', 'Tell us what you need. You can also call <a class="nb" href="tel:+842855500142">+84 28 5550 0142</a>.', 'enquiry-root', 'enquiry-title', 'Opening the form…', 'ky-flow'), scripts: ['flows/enquire'] },
  { file: 'my-enquiries.html', title: 'My enquiries | Kilnyard', description: 'Your questions to the leasing team.', body: flow('My enquiries', 'Read, edit or withdraw what you sent.', 'enquiries-root', 'enquiries-title', 'Loading your enquiries…'), scripts: ['flows/my-enquiries'] },
  { file: 'buildings.html', title: 'Buildings | Kilnyard', description: 'Kiln House, Drying Hall, Clay Store and Pattern Shop compared.', body: buildings },
  { file: 'yard.html', title: 'The yard | Kilnyard', description: 'Courtyard, canteen and loft rooms shared by everyone at Kilnyard.', body: yard },
  { file: 'location.html', title: 'Location | Kilnyard', description: 'On the south bank of the Bến Nghé canal, across one bridge from District 1.', body: location },
  { file: 'reuse.html', title: 'Reuse | Kilnyard', description: 'What was kept, replaced and added in the old brickworks.', body: reuse },
  { file: 'visit.html', title: 'Visit | Kilnyard', description: 'How to arrive at Kilnyard and where to check in.', body: visit },
  { file: 'arches.html', title: 'The arches | Kilnyard', description: 'Small arches on the courtyard for shops and cafés.', body: arches },
  { file: 'tenants.html', title: 'For tenants | Kilnyard', description: 'Links for teams already working at Kilnyard.', body: tenants },
  { file: 'documents.html', title: 'Documents | Kilnyard', description: 'Plans, fact sheet and the list of spaces.', body: documents, scripts: ['flows/documents'], yard: true },
  { file: 'faq.html', title: 'Questions | Kilnyard', description: 'Answers about rent, leases, parking and tours.', body: faq, scripts: ['flows/faq'] },
  { file: 'privacy.html', title: 'Privacy | Kilnyard', description: 'What this website keeps, and where.', body: privacy },
  { file: '404.html', title: 'Page not found | Kilnyard', description: 'This page does not exist.', body: `<section class="top lost"><div class="wrap top-in"><h1>No door here.</h1><div><p class="lead">This page does not exist. The address may be mistyped, or the page has moved.</p><p class="acts"><a class="btn" href="spaces.html">See the spaces</a><a class="btn line" href="index.html">Go to the start</a></p></div></div><div class="wrap lost-art">${Yard.elevation(D.buildings[1], { lit: [], label: 'The Drying Hall with every window dark' })}</div></section>` }
];
