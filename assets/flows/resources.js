/* Resources library: search, category filter, real and client-generated downloads. */
(function () {
  'use strict';
  const { Store, SEED, esc, states, toast, download, unitsCsv } = window.CP;
  const root = document.getElementById('resource-root');
  const search = document.getElementById('resource-search');
  const cats = document.getElementById('resource-categories');
  const count = document.getElementById('resource-count');
  if (!root || !search || !cats) return;

  const items = SEED.resources;
  const categories = ['All', ...new Set(items.map((r) => r.category))];
  const params = new URLSearchParams(location.search);
  let category = categories.includes(params.get('cat')) ? params.get('cat') : 'All';
  search.value = params.get('q') || '';

  cats.innerHTML = categories.map((c) => `<button class="cpx-filter-chip" type="button" data-cat="${esc(c)}" aria-pressed="${c === category}">${esc(c)}</button>`).join('');

  const actionLabel = { file: 'Download', external: 'Open PDF', generated: 'Generate', page: 'Open page' };
  function card(r) {
    const badge = `<span class="cpx-format">${esc(r.format)}</span>`;
    const body = `<span class="cpx-resource-top"><small>${esc(r.category)}</small><span class="cpx-tags">${badge}</span></span><h3>${esc(r.title)}</h3><p>${esc(r.description)}</p><span class="cpx-resource-action">${actionLabel[r.kind]}${r.kind === 'generated' || r.kind === 'file' ? ` ${esc(r.format)}` : ''}</span>`;
    if (r.kind === 'generated') return `<li><button class="cpx-resource" type="button" data-generate="${esc(r.generator)}" data-filename="${esc(r.filename)}">${body}</button></li>`;
    if (r.kind === 'file') return `<li><a class="cpx-resource" href="${esc(r.href)}" download="${esc(r.filename)}">${body}</a></li>`;
    if (r.kind === 'external') return `<li><a class="cpx-resource" href="${esc(r.href)}" target="_blank" rel="noopener">${body}<span class="sr-only"> (opens in a new tab)</span></a></li>`;
    return `<li><a class="cpx-resource" href="${esc(r.href)}">${body}</a></li>`;
  }

  function render() {
    const q = search.value.trim().toLowerCase();
    const list = items.filter((r) => (category === 'All' || r.category === category) && (!q || `${r.title} ${r.description} ${r.category} ${r.format}`.toLowerCase().includes(q)));
    count.textContent = `${list.length} of ${items.length} resources`;
    const p = new URLSearchParams(location.search);
    if (q) p.set('q', search.value.trim()); else p.delete('q');
    if (category !== 'All') p.set('cat', category); else p.delete('cat');
    history.replaceState(null, '', `${location.pathname}${p.toString() ? `?${p}` : ''}`);
    if (!list.length) {
      root.innerHTML = states.empty({ title: 'No resources match.', body: `Nothing matches “${search.value.trim() || category}”. Try another word, or ask Leasing for the document you need.`, actions: '<button class="cpx-btn" type="button" data-clear-resources>Clear search</button><a class="cpx-btn cpx-btn--ghost" href="leasing.html?intent=technical-package">Ask Leasing</a>' });
      root.querySelector('[data-clear-resources]').addEventListener('click', () => { search.value = ''; setCategory('All'); search.focus(); });
      return;
    }
    root.innerHTML = `<ul class="cpx-resource-grid">${list.map(card).join('')}</ul>`;
  }

  function setCategory(c) {
    category = c;
    cats.querySelectorAll('[data-cat]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === c)));
    render();
  }

  const generators = {
    schedule: () => unitsCsv(Store.units()),
    shortlist: () => {
      const units = Store.shortlist().map((id) => Store.unit(id));
      return units.length ? unitsCsv(units) : null;
    },
    facts: () => ['CAPITAL PLACE HANOI: BUILDING FACT SHEET', 'Indicative summary of published building facts, prepared by this website. Not an official Capital Place document; confirm current details with the leasing team.', '', ...SEED.facts.map((f) => `- ${f}`), '', `Generated ${new Date().toISOString().slice(0, 10)}`].join('\r\n')
  };

  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-generate]');
    if (!button) return;
    const content = generators[button.dataset.generate]();
    if (content == null) {
      toast('Your shortlist is empty, so there is nothing to export yet.', { action: { label: 'Browse units', onClick: () => { location.href = 'availability.html#units'; } } });
      return;
    }
    const mime = button.dataset.filename.endsWith('.csv') ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8';
    download(button.dataset.filename, `﻿${content}`, mime);
    toast(`Downloaded ${button.dataset.filename}.`);
  });

  cats.addEventListener('click', (event) => { const b = event.target.closest('[data-cat]'); if (b) setCategory(b.dataset.cat); });
  search.addEventListener('input', render);
  document.getElementById('resource-form')?.addEventListener('submit', (e) => e.preventDefault());
  render();
})();
