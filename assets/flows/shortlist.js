/* Shortlist and compare: remove with undo, clear with undo, carry units into tour or enquiry. */
(function () {
  'use strict';
  const { Store, SEED, esc, fmt, unitShort, unitName, readyLabel, states, toast, confirmDialog } = window.CP;
  const root = document.getElementById('shortlist-root');
  if (!root) return;

  function render() {
    const ids = Store.shortlist();
    const units = ids.map((id) => Store.unit(id)).filter(Boolean);
    if (!units.length) {
      root.innerHTML = states.empty({
        title: 'Your shortlist is empty.',
        body: 'Save units from Availability or a unit page to compare them side by side, then book one tour or send one enquiry for all of them.',
        actions: '<a class="cpx-btn" href="availability.html#units">Browse units</a>'
      });
      return;
    }
    const totalArea = units.reduce((sum, u) => sum + u.areaSqm, 0);
    const totalCost = units.reduce((sum, u) => sum + Store.estMonthlyUsd(u), 0);
    const minRent = Math.min(...units.map((u) => u.rentUsd));
    const maxArea = Math.max(...units.map((u) => u.areaSqm));
    const list = ids.join(',');
    const tourList = ids.slice(0, SEED.maxTourUnits).join(',');

    root.innerHTML = `<div class="cpx-compare-bar" data-state="ready">
        <p class="cpx-compare-summary"><strong>${units.length} of ${SEED.maxShortlist}</strong> units saved, ${fmt.area(totalArea)} in total, about ${fmt.money(totalCost)} per month combined (illustrative).</p>
        <div class="cpx-compare-actions">
          <a class="cp6-primary" href="leasing.html?units=${encodeURIComponent(list)}">Enquire about ${units.length > 1 ? 'these units' : 'this unit'}</a>
          <a class="cpx-btn" href="tour.html?units=${encodeURIComponent(tourList)}">Book a tour</a>
          <button class="cpx-btn cpx-btn--ghost" type="button" data-clear>Clear shortlist</button>
        </div>
        ${units.length > SEED.maxTourUnits ? `<p class="cpx-note">One tour covers up to ${SEED.maxTourUnits} units, so the first ${SEED.maxTourUnits} are carried into the booking. You can change them there.</p>` : ''}
      </div>
      <ul class="cpx-compare" aria-label="Saved units">${units.map((u) => `<li class="cpx-compare-card" data-unit="${esc(u.id)}">
          <div class="cpx-unit-head"><span class="cpx-unit-tower">${esc(u.tower)}</span><span class="cpx-tags">${u.rentUsd === minRent && units.length > 1 ? '<span class="cpx-chip is-positive">Lowest rent</span>' : ''}${u.areaSqm === maxArea && units.length > 1 ? '<span class="cpx-chip">Largest</span>' : ''}</span></div>
          <h3 class="cpx-unit-title"><a href="space.html?id=${encodeURIComponent(u.id)}">${esc(unitShort(u))}</a></h3>
          <dl class="cpx-specs cpx-specs--stack">
            <div><dt>Area</dt><dd>${fmt.area(u.areaSqm)}</dd></div>
            <div><dt>Asking rent</dt><dd>${fmt.rentShort(u.rentUsd)}<small>illustrative</small></dd></div>
            <div><dt>Est. monthly</dt><dd>${fmt.money(Store.estMonthlyUsd(u))}</dd></div>
            <div><dt>Availability</dt><dd>${esc(readyLabel(u))}</dd></div>
            <div><dt>Condition</dt><dd>${esc(u.condition)}</dd></div>
            <div><dt>Outlook</dt><dd>${esc(u.view)}</dd></div>
            <div><dt>Workstations</dt><dd>about ${u.workstations}</dd></div>
          </dl>
          <button class="cpx-btn cpx-btn--ghost cpx-remove" type="button" data-remove="${esc(u.id)}">Remove<span class="sr-only"> ${esc(unitName(u))}</span></button>
        </li>`).join('')}</ul>`;
  }

  root.addEventListener('click', async (event) => {
    const remove = event.target.closest('[data-remove]');
    if (remove) {
      const id = remove.dataset.remove;
      const unit = Store.unit(id);
      const index = Store.unsave(id);
      toast(`Removed ${unitShort(unit)}.`, { action: { label: 'Undo', onClick: () => { Store.insertShortlist(id, index); toast('Restored to your shortlist.'); } } });
      root.querySelector('h1, .cpx-compare-card .cpx-unit-title a, [data-state] a')?.focus?.();
      return;
    }
    if (event.target.closest('[data-clear]')) {
      const ok = await confirmDialog({ title: 'Clear your shortlist?', body: 'All saved units will be removed from this tab. You can undo straight afterwards.', confirmLabel: 'Clear shortlist', cancelLabel: 'Keep units' });
      if (!ok) return;
      const previous = Store.clearShortlist();
      toast(`Cleared ${previous.length} unit${previous.length > 1 ? 's' : ''}.`, { action: { label: 'Undo', onClick: () => { Store.restoreShortlist(previous); toast('Shortlist restored.'); } } });
    }
  });

  Store.subscribe(render);
  render();
})();
