/* Shortlist: compare, remove with undo, clear with undo, carry spaces into a tour or enquiry. */
(function () {
  'use strict';
  const { Store, SEED, esc, fmt, unitName, states, toast, confirmDialog } = window.KY;
  const root = document.getElementById('shortlist-root');
  if (!root) return;

  function render() {
    const ids = Store.shortlist();
    const units = ids.map((id) => Store.unit(id)).filter(Boolean);
    if (!units.length) {
      root.innerHTML = states.empty({
        title: 'Your shortlist is empty.',
        body: 'Save a few spaces to compare them side by side. Then book one tour or send one enquiry for all of them.',
        actions: '<a class="btn ink" href="spaces.html#list">Find a space</a>'
      });
      return;
    }
    const totalArea = units.reduce((sum, u) => sum + u.areaSqm, 0);
    const totalCost = units.reduce((sum, u) => sum + Store.estMonthlyUsd(u), 0);
    const minRent = Math.min(...units.map((u) => u.rentUsd));
    const maxArea = Math.max(...units.map((u) => u.areaSqm));
    const list = ids.join(',');
    const tourList = ids.slice(0, SEED.maxTourUnits).join(',');

    root.innerHTML = `<div class="ky-compare-bar" data-state="ready">
        <p class="ky-compare-summary"><strong>${units.length} of ${SEED.maxShortlist}</strong> spaces saved. Together: ${fmt.area(totalArea)}, ${fmt.money(totalCost)} per month with service charge.</p>
        <div class="ky-compare-actions">
          <a class="btn" href="enquire.html?units=${encodeURIComponent(list)}">Ask about ${units.length > 1 ? 'these spaces' : 'this space'}</a>
          <a class="btn ink" href="tour.html?units=${encodeURIComponent(tourList)}">Book a tour</a>
          <button class="btn line" type="button" data-clear>Clear shortlist</button>
        </div>
        ${units.length > SEED.maxTourUnits ? `<p class="ky-note">One tour covers up to ${SEED.maxTourUnits} spaces, so we start with your first ${SEED.maxTourUnits}. You can change them there.</p>` : ''}
      </div>
      <ul class="ky-compare" aria-label="Saved spaces">${units.map((u) => `<li class="ky-compare-card" data-unit="${esc(u.id)}">
          <div class="ky-mini">${KilnYard.elevation(KilnYard.building(u.buildingId), { lit: [u.id], label: `${u.building} with ${u.number} lit` })}</div>
          <div class="ky-tags">${u.rentUsd === minRent && units.length > 1 ? '<span class="ky-chip is-positive">Lowest rent</span>' : ''}${u.areaSqm === maxArea && units.length > 1 ? '<span class="ky-chip">Largest</span>' : ''}</div>
          <h2 class="ky-unit-title"><a href="space.html?id=${encodeURIComponent(u.id)}">${esc(unitName(u))}</a></h2>
          <dl class="ky-specs">
            <div><dt>Area</dt><dd>${fmt.area(u.areaSqm)}</dd></div>
            <div><dt>Floor</dt><dd>${esc(u.floor)}</dd></div>
            <div><dt>Rent</dt><dd>${fmt.rentShort(u.rentUsd)}</dd></div>
            <div><dt>Per month</dt><dd>${fmt.money(Store.estMonthlyUsd(u))}</dd></div>
            <div><dt>Ready</dt><dd>${Store.isReadyNow(u) ? 'Now' : fmt.date(u.ready)}</dd></div>
            <div><dt>Condition</dt><dd>${esc(u.condition)}</dd></div>
            <div><dt>Outlook</dt><dd>${esc(u.outlook)}</dd></div>
            <div><dt>Desks</dt><dd>up to ${u.desks}</dd></div>
          </dl>
          <button class="btn line ky-remove" type="button" data-remove="${esc(u.id)}">Remove<span class="sr-only"> ${esc(unitName(u))}</span></button>
        </li>`).join('')}</ul>`;
  }

  root.addEventListener('click', async (event) => {
    const remove = event.target.closest('[data-remove]');
    if (remove) {
      const id = remove.dataset.remove;
      const unit = Store.unit(id);
      const index = Store.unsave(id);
      toast(`Removed ${unitName(unit)}.`, { action: { label: 'Undo', onClick: () => { Store.insertShortlist(id, index); toast('Restored to your shortlist.'); } } });
      root.querySelector('h1, .ky-compare-card .ky-unit-title a, [data-state] a')?.focus?.();
      return;
    }
    if (event.target.closest('[data-clear]')) {
      const ok = await confirmDialog({ title: 'Clear your shortlist?', body: 'All saved spaces will be removed. You can undo straight afterwards.', confirmLabel: 'Clear shortlist', cancelLabel: 'Keep spaces' });
      if (!ok) return;
      const previous = Store.clearShortlist();
      toast(`Cleared ${previous.length} space${previous.length > 1 ? 's' : ''}.`, { action: { label: 'Undo', onClick: () => { Store.restoreShortlist(previous); toast('Shortlist restored.'); } } });
    }
  });

  Store.subscribe(render);
  render();
})();
