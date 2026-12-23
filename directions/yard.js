/* Kilnyard yard data and the interactive elevation used in direction B. */
(() => {
  document.documentElement.classList.remove('no-js');
  const BUILDINGS = [
    { id: 'K', name: 'Kiln House', bays: 6, roof: 'gable', chimney: true, floors: [
      [['K-201', 6, 760, 72, 24, '1 Mar 2027']],
      [['K-101', 2, 214, 20, 21, 'Now'], ['', 2], ['K-103', 2, 330, 32, 22, 'Now']],
      [['K-G01', 3, 286, 28, 19, 'Now'], ['', 3]] ] },
    { id: 'D', name: 'Drying Hall', bays: 9, roof: 'saw', floors: [
      [['D-101', 3, 398, 38, 20, '15 Jan 2027'], ['', 3], ['D-103', 3, 455, 44, 20, '1 Feb 2027']],
      [['D-G01', 5, 920, 86, 18, '1 Apr 2027'], ['', 4]] ] },
    { id: 'C', name: 'Clay Store', bays: 4, roof: 'flat', floors: [
      [['C-301', 4, 640, 62, 24, '1 May 2027']],
      [['', 2], ['C-202', 2, 180, 16, 22, 'Now']],
      [['C-101', 4, 512, 50, 21, '1 Mar 2027']],
      [['', 4]] ] },
    { id: 'P', name: 'Pattern Shop', bays: 4, roof: 'twin', floors: [
      [['', 2], ['P-102', 2, 240, 22, 21, 'Now']],
      [['P-G01', 4, 870, 82, 18, '1 Jun 2027']] ] }
  ];
  const BW = 46, FH = 78, NS = 'http://www.w3.org/2000/svg';
  const floorName = (code) => ({ G: 'Ground floor', 1: 'First floor', 2: 'Second floor', 3: 'Third floor' }[code[2]]);
  const units = [];
  BUILDINGS.forEach((b) => b.floors.forEach((f) => f.forEach(([id, , m2, desks, rent, ready]) => { if (id) units.push({ id, m2, desks, rent, ready, b: b.name, bid: b.id, floor: floorName(id) }); })));
  const arch = (x, y, w, h) => `M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}Z`;

  function draw(b) {
    const w = b.bays * BW + 20, h = b.floors.length * FH + 12, top = b.roof === 'flat' ? 16 : b.roof === 'saw' ? 34 : b.roof === 'twin' ? 58 : 96;
    const head = b.chimney ? 190 : top, H = head + h;
    let s = '';
    if (b.chimney) s += `<path d="M${w - 74} ${head}L${w - 66} 8h34l8 ${head - 8}Z" fill="#8d4330"/><path d="M${w - 70} 4h42v13h-42z" fill="#6f3324"/>`;
    if (b.roof === 'gable') s += `<path d="M0 ${head}L${w / 2} ${head - top}L${w} ${head}Z" fill="#a5523a"/><path d="M-6 ${head}L${w / 2} ${head - top - 5}L${w + 6} ${head}" fill="none" stroke="#171c19" stroke-width="9"/><circle cx="${w / 2}" cy="${head - 36}" r="13" fill="#3b241d"/>`;
    if (b.roof === 'twin') s += [0, 1].map((k) => `<path d="M${k * w / 2} ${head}L${(k + .5) * w / 2} ${head - top + 6}L${(k + 1) * w / 2} ${head}Z" fill="#a5523a"/>`).join('') + `<path d="M-6 ${head}L${w / 4} 4L${w / 2} ${head - 4}L${w * .75} 4L${w + 6} ${head}" fill="none" stroke="#171c19" stroke-width="8"/>`;
    if (b.roof === 'saw') { const n = 5, t = w / n; s += Array.from({ length: n }, (_, k) => `<path d="M${k * t} ${head}V${head - top + 4}L${(k + 1) * t} ${head}Z" fill="#171c19"/><path d="M${k * t + 4} ${head - 4}v-${top - 16}h4v${top - 16}z" fill="#9ad4b8"/>`).join(''); }
    if (b.roof === 'flat') s += `<path d="M-5 ${head - 14}h${w + 10}v14h-${w + 10}z" fill="#6f3324"/>`;
    s += `<path d="M0 ${head}h${w}v${h}h-${w}z" fill="${b.id === 'D' || b.id === 'P' ? '#b0604a' : '#a5523a'}"/>`;
    let groups = '';
    b.floors.forEach((f, fi) => {
      let bay = 0; const y = head + 10 + fi * FH;
      if (fi) s += `<path d="M0 ${y - 7}h${w}v5h-${w}z" fill="#7d3c2a"/>`;
      f.forEach(([id, span]) => {
        const x = 10 + bay * BW; const ground = fi === b.floors.length - 1;
        const wins = Array.from({ length: span }, (_, k) => `<path class="win" d="${arch(x + k * BW + 9, y + 10, BW - 18, FH - (ground ? 22 : 30))}"/><path d="M${x + k * BW + BW / 2} ${y + 10}v${FH - (ground ? 22 : 30)}M${x + k * BW + 9} ${y + 36}h${BW - 18}" stroke="#1d6a50" stroke-width="2.5"/>`).join('');
        const u = units.find((q) => q.id === id);
        groups += id ? `<g class="u" data-id="${id}" tabindex="0" role="button" aria-pressed="false" aria-label="${u.b}, ${u.floor}, ${u.m2} square metres, about ${u.desks} desks"><rect class="hit" x="${x}" y="${y}" width="${span * BW}" height="${FH - 8}"/>${wins}<rect class="frame" x="${x + 2}" y="${y + 1}" width="${span * BW - 4}" height="${FH - 11}"/></g>` : `<g class="u let" aria-hidden="true">${wins}</g>`;
        bay += span;
      });
    });
    return `<svg viewBox="-8 0 ${w + 16} ${H}" role="group" aria-label="${b.name}">${s}${groups}</svg>`;
  }

  const yard = document.querySelector('[data-yard]');
  if (yard) {
    const total = BUILDINGS.reduce((n, b) => n + b.bays * BW + 36, 0);
    yard.innerHTML = BUILDINGS.map((b, i) => `<div class="bld${i ? '' : ' show'}" data-b="${b.id}" style="width:${((b.bays * BW + 36) / total * 100).toFixed(2)}%"><h3>${b.name}</h3>${draw(b)}</div>`).join('');
    const tabs = document.querySelector('.tabs');
    tabs.innerHTML = BUILDINGS.map((b, i) => `<button type="button" data-t="${b.id}" aria-pressed="${!i}">${b.name}</button>`).join('');
    const showB = (id) => { yard.querySelectorAll('.bld').forEach((e) => e.classList.toggle('show', e.dataset.b === id)); tabs.querySelectorAll('button').forEach((e) => e.setAttribute('aria-pressed', e.dataset.t === id)); };
    const select = (id) => {
      const u = units.find((q) => q.id === id); if (!u) return;
      yard.querySelectorAll('.u[data-id]').forEach((g) => { const on = g.dataset.id === id; g.classList.toggle('sel', on); g.setAttribute('aria-pressed', on); });
      document.querySelector('[data-name]').textContent = `${u.b} ${u.id.split('-')[1]}`;
      document.querySelector('[data-floor]').textContent = `${u.floor}, up to ${u.desks} desks`;
      [['m2', `${u.m2} m²`], ['rent', `US$${u.rent}/m²`], ['month', `US$${(u.m2 * u.rent).toLocaleString('en-US')}`], ['ready', u.ready]].forEach(([k, v]) => { document.querySelector(`[data-${k}]`).textContent = v; });
    };
    const fits = (n, u) => !n || (u.desks >= n && u.desks <= n * 1.8);
    const team = document.querySelector('#team');
    const apply = () => {
      const n = Number(team.value), ok = units.filter((u) => fits(n, u));
      yard.querySelectorAll('.u[data-id]').forEach((g) => { const on = ok.some((u) => u.id === g.dataset.id); g.classList.toggle('off', !on); g.setAttribute('aria-disabled', !on); g.setAttribute('tabindex', on ? 0 : -1); });
      document.querySelector('[data-count]').textContent = n ? `${ok.length} of ${units.length} spaces fit. They stay lit below.` : 'All 12 spaces to let are lit below.';
      if (ok.length) { select(ok[0].id); showB(ok[0].bid); }
    };
    yard.addEventListener('click', (e) => { const g = e.target.closest('.u[data-id]'); if (g && !g.classList.contains('off')) select(g.dataset.id); });
    yard.addEventListener('keydown', (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; const g = e.target.closest('.u[data-id]'); if (g) { e.preventDefault(); select(g.dataset.id); } });
    tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (!b) return; showB(b.dataset.t); const u = units.find((q) => q.bid === b.dataset.t && fits(Number(team.value), q)); if (u) select(u.id); });
    team.addEventListener('change', apply); apply(); select('K-201'); showB('K');
  }
  const led = document.querySelector('[data-ledger]');
  if (led) led.innerHTML = units.filter((u) => u.ready === 'Now').map((u) => `<a href="../availability.html"><b>${u.b} ${u.id.split('-')[1]}</b><span>${u.floor}</span><span>${u.desks} desks</span><span>${u.m2} m²</span><span>US$${u.rent}/m²</span><svg width="20" height="14" fill="none" stroke-width="2.5" aria-hidden="true"><path d="M0 7h18M12 1l6 6-6 6"/></svg></a>`).join('');

  const menu = document.querySelector('.menu'), nav = document.querySelector('.nav');
  menu?.addEventListener('click', () => { const o = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', o); menu.textContent = o ? 'Close' : 'Menu'; });
  const rise = document.querySelectorAll('.rise');
  if (matchMedia('(prefers-reduced-motion:reduce)').matches || !('IntersectionObserver' in window)) rise.forEach((e) => e.classList.add('on'));
  else { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }); rise.forEach((e) => io.observe(e)); }
})();
