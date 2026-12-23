/* Kilnyard drawings: building elevations, the interactive yard and unit floor plans.
   One lit window means one bay you can rent. */
(function (global) {
  'use strict';
  const D = global.KILN_DATA;
  const BW = 46, FH = 78;
  const C = { ink: '#171c19', brick: '#a5523a', brickL: '#b0604a', brickD: '#6f3324', band: '#7d3c2a', frame: '#1d6a50', mint: '#9ad4b8', lamp: '#ffd27a', dark: '#3b241d' };
  const arch = (x, y, w, h) => `M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}Z`;

  /* mode 'pick': units are buttons. mode 'still': a picture with only `lit` units glowing. */
  function elevation(b, { mode = 'still', lit = null, label = '' } = {}) {
    const w = b.bays * BW + 20, h = b.rows.length * FH + 12;
    const top = { flat: 16, saw: 34, twin: 58, gable: 96 }[b.roof];
    const head = b.chimney ? 190 : top, H = head + h;
    let s = '';
    if (b.chimney) s += `<path d="M${w - 74} ${head}L${w - 66} 8h34l8 ${head - 8}Z" fill="#8d4330"/><path d="M${w - 70} 4h42v13h-42z" fill="${C.brickD}"/>`;
    if (b.roof === 'gable') s += `<path d="M0 ${head}L${w / 2} ${head - top}L${w} ${head}Z" fill="${C.brick}"/><path d="M-6 ${head}L${w / 2} ${head - top - 5}L${w + 6} ${head}" fill="none" stroke="${C.ink}" stroke-width="9"/><circle cx="${w / 2}" cy="${head - 36}" r="13" fill="${C.dark}"/>`;
    if (b.roof === 'twin') s += [0, 1].map((k) => `<path d="M${k * w / 2} ${head}L${(k + 0.5) * w / 2} ${head - top + 6}L${(k + 1) * w / 2} ${head}Z" fill="${C.brick}"/>`).join('') + `<path d="M-6 ${head}L${w / 4} 4L${w / 2} ${head - 4}L${w * 0.75} 4L${w + 6} ${head}" fill="none" stroke="${C.ink}" stroke-width="8"/>`;
    if (b.roof === 'saw') { const n = 5, t = w / n; s += Array.from({ length: n }, (_, k) => `<path d="M${k * t} ${head}V${head - top + 4}L${(k + 1) * t} ${head}Z" fill="${C.ink}"/><path d="M${k * t + 4} ${head - 4}v-${top - 16}h4v${top - 16}z" fill="${C.mint}"/>`).join(''); }
    if (b.roof === 'flat') s += `<path d="M-5 ${head - 14}h${w + 10}v14h-${w + 10}z" fill="${C.brickD}"/>`;
    s += `<path d="M0 ${head}h${w}v${h}h-${w}z" fill="${b.id === 'D' || b.id === 'P' ? C.brickL : C.brick}"/>`;
    let groups = '';
    b.rows.forEach((row, fi) => {
      let bay = 0;
      const y = head + 10 + fi * FH;
      if (fi) s += `<path d="M0 ${y - 7}h${w}v5h-${w}z" fill="${C.band}"/>`;
      const wh = FH - (fi === b.rows.length - 1 ? 22 : 30);
      row.forEach(([id, span]) => {
        const x = 10 + bay * BW;
        const on = Boolean(id) && (!lit || lit.includes(id));
        const wins = Array.from({ length: span }, (_, k) => `<path class="win" fill="${on ? C.lamp : C.dark}" d="${arch(x + k * BW + 9, y + 10, BW - 18, wh)}"/><path d="M${x + k * BW + BW / 2} ${y + 10}v${wh}M${x + k * BW + 9} ${y + 36}h${BW - 18}" stroke="${C.frame}" stroke-width="2.5"/>`).join('');
        const u = D.units.find((q) => q.id === id);
        if (mode === 'pick' && u) groups += `<g class="u" data-id="${id}" tabindex="0" role="button" aria-pressed="false" aria-label="${u.building} ${u.number}, ${u.floor.toLowerCase()}, ${u.areaSqm} square metres, up to ${u.desks} desks"><rect class="hit" x="${x}" y="${y}" width="${span * BW}" height="${FH - 8}"/>${wins}<rect class="frame" x="${x + 2}" y="${y + 1}" width="${span * BW - 4}" height="${FH - 11}"/></g>`;
        else groups += `<g class="u still">${wins}</g>`;
        bay += span;
      });
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 0 ${w + 16} ${H}" role="${mode === 'pick' ? 'group' : 'img'}" aria-label="${label || b.name}">${s}${groups}</svg>`;
  }

  /* The whole yard. Returns { select, show, light }. */
  function mount(root, { onPick, tabs } = {}) {
    const total = D.buildings.reduce((n, b) => n + b.bays * BW + 36, 0);
    root.innerHTML = D.buildings.map((b, i) => `<div class="bld${i ? '' : ' show'}" data-b="${b.id}" style="width:${((b.bays * BW + 36) / total * 100).toFixed(2)}%"><h2 class="bld-name">${b.name}</h2>${elevation(b, { mode: 'pick' })}</div>`).join('');
    const groups = [...root.querySelectorAll('.u[data-id]')];
    if (tabs) tabs.innerHTML = D.buildings.map((b, i) => `<button type="button" data-t="${b.id}" aria-pressed="${!i}">${b.name}</button>`).join('');
    const show = (id) => {
      root.querySelectorAll('.bld').forEach((e) => e.classList.toggle('show', e.dataset.b === id));
      tabs?.querySelectorAll('button').forEach((e) => e.setAttribute('aria-pressed', String(e.dataset.t === id)));
    };
    const select = (id) => groups.forEach((g) => { const on = g.dataset.id === id; g.classList.toggle('sel', on); g.setAttribute('aria-pressed', String(on)); });
    const light = (ids) => groups.forEach((g) => {
      const on = ids.includes(g.dataset.id);
      g.classList.toggle('off', !on);
      g.setAttribute('aria-disabled', String(!on));
      g.setAttribute('tabindex', on ? '0' : '-1');
      g.querySelectorAll('.win').forEach((p) => p.setAttribute('fill', on ? C.lamp : C.dark));
    });
    const pick = (event) => {
      const g = event.target.closest('.u[data-id]');
      if (!g || g.classList.contains('off')) return;
      event.preventDefault();
      onPick(g.dataset.id);
    };
    root.addEventListener('click', pick);
    root.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') pick(event); });
    tabs?.addEventListener('click', (event) => { const t = event.target.closest('[data-t]'); if (t) { show(t.dataset.t); root.dispatchEvent(new CustomEvent('yard:tab', { detail: t.dataset.t })); } });
    return { select, show, light };
  }

  /* Example layout: windows on both long walls, desks in the middle, one room per bay below. */
  function plan(u) {
    const B = 104, W = u.bays * B, H = 330, pad = 8, fs = Math.max(11, (W + 16) * 0.0385);
    const rooms = { 2: [['Meeting', 1], ['Kitchen', 1]], 3: [['Meeting', 1], ['Quiet', 1], ['Kitchen', 1]], 4: [['Meeting', 1], ['Meeting', 1], ['Quiet', 1], ['Kitchen', 1]], 5: [['Meeting', 2], ['Quiet', 1], ['Kitchen', 2]], 6: [['Meeting', 2], ['Quiet', 1], ['Calls', 1], ['Kitchen', 2]] }[u.bays];
    /* Desks sit in back-to-back pairs, three pairs deep, spread evenly over the bays. */
    let left = u.desks;
    const desks = Array.from({ length: u.bays }, (_, bay) => {
      const count = Math.ceil(left / (u.bays - bay));
      left -= count;
      const cols = Math.ceil(count / 6);
      const w = Math.min(30, Math.floor(80 / cols));
      return Array.from({ length: count }, (_, i) => {
        const col = Math.floor(i / 6), row = i % 6;
        return `<rect x="${bay * B + (B - cols * w) / 2 + col * w}" y="${28 + Math.floor(row / 2) * 66 + (row % 2) * 17}" width="${w - 1}" height="16"/>`;
      }).join('');
    }).join('');
    const bays = Array.from({ length: u.bays }, (_, i) => i);
    const windows = bays.map((i) => `<path d="M${i * B + 22} -5h60v10h-60zM${i * B + 22} ${H - 5}h60v10h-60z"/>`).join('');
    let at = 0;
    const placed = rooms.map(([name, span]) => { const r = { name, x: at * B, w: span * B }; at += span; return r; });
    const walls = placed.map((r) => `${r.x ? `M${r.x} 236V${H}` : ''}M${r.x} 236h${r.w / 2 - 17}M${r.x + r.w / 2 + 17} 236h${r.w / 2 - 17}`).join('');
    const posts = bays.slice(1).map((i) => `<path d="M${i * B - 6} 70h12v12h-12zM${i * B - 6} 136h12v12h-12z"/>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${W + pad * 2} ${H + pad * 2}" style="max-width:${Math.max(420, Math.round(W * 1.5))}px" role="img" aria-label="Floor plan of ${u.building} ${u.number}: ${u.desks} desks in an open room, with ${rooms.map(([r]) => r.toLowerCase()).join(', ')} along one side"><path d="M0 0h${W}v${H}H0z" fill="#fbfcfa" stroke="${C.ink}" stroke-width="9"/><path d="${walls}" fill="none" stroke="${C.ink}" stroke-width="4"/><g fill="${C.mint}">${windows}</g><g fill="${C.brick}">${posts}</g><g fill="#d9ded6" stroke="#4d5852" stroke-width="1.2">${desks}</g><g font-family="Archivo,Arial,sans-serif" font-size="${fs.toFixed(1)}" font-weight="600" fill="${C.ink}" text-anchor="middle">${placed.map((r) => `<text x="${r.x + r.w / 2}" y="${286 + fs / 3}">${r.name}</text>`).join('')}</g></svg>`;
  }

  function yardSvg() {
    let x = 0;
    const parts = D.buildings.map((b) => { const svg = elevation(b).replace(/^<svg[^>]*>|<\/svg>$/g, ''); const m = elevation(b).match(/viewBox="-8 0 (\d+) (\d+)"/); const out = { svg, x, w: Number(m[1]), h: Number(m[2]) }; x += out.w + 24; return out; });
    const H = Math.max(...parts.map((p) => p.h));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 ${x} ${H + 20}"><path fill="#e8ebe5" d="M-10-10h${x}v${H + 20}h-${x}z"/>${parts.map((p) => `<g transform="translate(${p.x + 8} ${H - p.h})">${p.svg}</g>`).join('')}</svg>`;
  }

  global.KilnYard = { elevation, mount, plan, yardSvg, building: (id) => D.buildings.find((b) => b.id === id) };
})(window);
