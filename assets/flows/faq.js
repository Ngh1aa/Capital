/* FAQ search with result count and empty state. */
(function () {
  'use strict';
  const input = document.getElementById('faq-search');
  const list = document.querySelector('.cp6-faq-list');
  const count = document.getElementById('faq-count');
  const empty = document.getElementById('faq-empty');
  if (!input || !list) return;
  const items = [...list.querySelectorAll('details')];
  const initialOpen = items.map((d) => d.open);

  function render() {
    const q = input.value.trim().toLowerCase();
    let shown = 0;
    items.forEach((d, i) => {
      const match = !q || d.textContent.toLowerCase().includes(q);
      d.hidden = !match;
      if (match) shown += 1;
      d.open = q ? match && shown <= 3 : initialOpen[i];
    });
    count.textContent = q ? `${shown} of ${items.length} questions match “${input.value.trim()}”` : `${items.length} questions`;
    empty.hidden = shown > 0;
    const p = new URLSearchParams(location.search);
    if (q) p.set('q', input.value.trim()); else p.delete('q');
    history.replaceState(null, '', `${location.pathname}${p.toString() ? `?${p}` : ''}`);
  }

  input.value = new URLSearchParams(location.search).get('q') || '';
  input.addEventListener('input', render);
  document.getElementById('faq-form')?.addEventListener('submit', (e) => e.preventDefault());
  document.querySelectorAll('[data-faq-clear]').forEach((b) => b.addEventListener('click', () => { input.value = ''; render(); input.focus(); }));
  render();
})();
