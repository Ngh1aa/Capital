/* Documents: search, filter by type, download files made from the live data. */
(function () {
  'use strict';
  const { Store, SEED, esc, states, toast, download, unitsCsv } = window.KY;
  const root = document.getElementById('doc-root');
  const search = document.getElementById('doc-search');
  const cats = document.getElementById('doc-categories');
  const count = document.getElementById('doc-count');
  if (!root || !search || !cats) return;

  const items = SEED.documents;
  const categories = ['All', ...new Set(items.map((r) => r.category))];
  const params = new URLSearchParams(location.search);
  let category = categories.includes(params.get('cat')) ? params.get('cat') : 'All';
  search.value = params.get('q') || '';

  cats.innerHTML = categories.map((c) => `<button class="ky-filter-chip" type="button" data-cat="${esc(c)}" aria-pressed="${c === category}">${esc(c)}</button>`).join('');

  const actionLabel = { generated: 'Download', page: 'Open page' };
  function card(r) {
    const body = `<span class="ky-doc-text"><b>${esc(r.title)}</b><span>${esc(r.description)}</span></span><span class="ky-doc-action">${actionLabel[r.kind]}${r.kind === 'generated' ? ` ${esc(r.format)}` : ''}</span>`;
    if (r.kind === 'generated') return `<li><button class="ky-doc" type="button" data-generate="${esc(r.generator)}" data-filename="${esc(r.filename)}">${body}</button></li>`;
    return `<li><a class="ky-doc" href="${esc(r.href)}">${body}</a></li>`;
  }

  function render() {
    const q = search.value.trim().toLowerCase();
    const list = items.filter((r) => (category === 'All' || r.category === category) && (!q || `${r.title} ${r.description} ${r.category} ${r.format}`.toLowerCase().includes(q)));
    count.textContent = `${list.length} of ${items.length} documents`;
    const p = new URLSearchParams(location.search);
    if (q) p.set('q', search.value.trim()); else p.delete('q');
    if (category !== 'All') p.set('cat', category); else p.delete('cat');
    history.replaceState(null, '', `${location.pathname}${p.toString() ? `?${p}` : ''}`);
    if (!list.length) {
      root.innerHTML = states.empty({ title: 'No documents match.', body: `Nothing matches “${search.value.trim() || category}”. Try another word, or ask us for the document you need.`, actions: '<button class="btn ink" type="button" data-clear-docs>Clear search</button><a class="btn line" href="enquire.html?intent=plans">Ask us</a>' });
      root.querySelector('[data-clear-docs]').addEventListener('click', () => { search.value = ''; setCategory('All'); search.focus(); });
      return;
    }
    root.innerHTML = `<ul class="ky-doc-grid">${list.map(card).join('')}</ul>`;
  }

  function setCategory(c) {
    category = c;
    cats.querySelectorAll('[data-cat]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === c)));
    render();
  }

  const generators = {
    schedule: () => `\uFEFF${unitsCsv(Store.units())}`,
    shortlist: () => { const units = Store.shortlist().map((id) => Store.unit(id)); return units.length ? `\uFEFF${unitsCsv(units)}` : null; },
    plan: () => KilnYard.plan(Store.unit('K-201')),
    yard: () => KilnYard.yardSvg(),
    facts: () => ['KILNYARD', ...SEED.facts.map((f) => `- ${f}`), '', `${SEED.contact.email}, ${SEED.contact.phone}`].join('\r\n')
  };
  const MIME = { csv: 'text/csv', svg: 'image/svg+xml', txt: 'text/plain' };

  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-generate]');
    if (!button) return;
    const content = generators[button.dataset.generate]();
    if (content == null) {
      toast('Your shortlist is empty, so there is nothing to export yet.', { action: { label: 'Find a space', onClick: () => { location.href = 'spaces.html#list'; } } });
      return;
    }
    download(button.dataset.filename, content, `${MIME[button.dataset.filename.split('.').pop()]};charset=utf-8`);
    toast(`Downloaded ${button.dataset.filename}.`);
  });

  cats.addEventListener('click', (event) => { const b = event.target.closest('[data-cat]'); if (b) setCategory(b.dataset.cat); });
  search.addEventListener('input', render);
  document.getElementById('doc-form')?.addEventListener('submit', (e) => e.preventDefault());
  render();
})();
