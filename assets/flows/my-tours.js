/* My tours: list, detail (?ref=), reschedule link, cancel with confirmation. */
(function () {
  'use strict';
  const { Store, esc, fmt, unitName, states, load, toast, confirmDialog } = window.CP;
  const root = document.getElementById('tours-root');
  if (!root) return;
  const heading = document.getElementById('tours-title');
  const ref = new URLSearchParams(location.search).get('ref');

  const statusChip = (t) => `<span class="cpx-chip ${t.status === 'booked' ? 'is-positive' : 'is-muted'}">${t.status === 'booked' ? 'Requested' : 'Cancelled'}</span>`;
  const unitsOf = (t) => t.units.map((id) => Store.unit(id)).filter(Boolean);
  const actions = (t) => (t.status === 'booked'
    ? `<a class="cpx-btn" href="tour.html?reschedule=${encodeURIComponent(t.ref)}">Reschedule<span class="sr-only"> tour ${esc(t.ref)}</span></a><button class="cpx-btn cpx-btn--ghost" type="button" data-cancel="${esc(t.ref)}">Cancel tour<span class="sr-only"> ${esc(t.ref)}</span></button>`
    : `<a class="cpx-btn cpx-btn--ghost" href="tour.html?units=${encodeURIComponent(t.units.join(','))}">Book again<span class="sr-only"> for tour ${esc(t.ref)}</span></a>`);

  function item(t) {
    return `<li class="cpx-record" data-ref="${esc(t.ref)}" data-status="${esc(t.status)}">
      <div class="cpx-record-main"><div class="cpx-unit-head"><span class="cpx-record-ref">${esc(t.ref)}</span>${statusChip(t)}</div>
        <h3 class="cpx-record-title"><a href="my-tours.html?ref=${encodeURIComponent(t.ref)}">${esc(fmt.day(t.date))}, ${esc(t.time)}</a></h3>
        <p class="cpx-record-meta">${unitsOf(t).map((u) => esc(unitName(u))).join('; ')}</p></div>
      <div class="cpx-record-actions"><a class="cpx-btn cpx-btn--ghost" href="my-tours.html?ref=${encodeURIComponent(t.ref)}">View details<span class="sr-only"> for ${esc(t.ref)}</span></a>${actions(t)}</div>
    </li>`;
  }

  function renderList() {
    const tours = Store.tours();
    if (!tours.length) {
      root.innerHTML = states.empty({ title: 'No tours yet.', body: 'Book a viewing of one to three units. Your requests appear here, where you can reschedule or cancel them.', actions: '<a class="cpx-btn" href="tour.html">Book a tour</a><a class="cpx-btn cpx-btn--ghost" href="availability.html#units">Browse units</a>' });
      return;
    }
    const upcoming = tours.filter((t) => t.status === 'booked');
    const cancelled = tours.filter((t) => t.status !== 'booked');
    root.innerHTML = `<div data-state="ready">
      <div class="cpx-list-head"><h2 class="cpx-list-title">Requested tours (${upcoming.length})</h2><a class="cpx-btn" href="tour.html">Book another tour</a></div>
      ${upcoming.length ? `<ul class="cpx-records">${upcoming.map(item).join('')}</ul>` : '<p class="cpx-hint">No active tour requests.</p>'}
      ${cancelled.length ? `<h2 class="cpx-list-title cpx-list-title--sub">Cancelled (${cancelled.length})</h2><ul class="cpx-records">${cancelled.map(item).join('')}</ul>` : ''}
    </div>`;
  }

  function renderDetail() {
    const t = Store.tour(ref);
    if (!t) {
      heading.textContent = 'Tour not found.';
      root.innerHTML = states.empty({ title: `We could not find tour ${ref}.`, body: 'Check the reference, or it may have been cleared when the demo data was reset.', actions: '<a class="cpx-btn" href="my-tours.html">All my tours</a>' });
      root.firstElementChild.dataset.state = 'not-found';
      return;
    }
    heading.textContent = `Tour ${t.ref}.`;
    root.innerHTML = `<div class="cpx-record-detail" data-state="ready" data-ref="${esc(t.ref)}" data-status="${esc(t.status)}">
      <div class="cpx-unit-head"><a class="cpx-text-link" href="my-tours.html">All my tours</a>${statusChip(t)}</div>
      <h2 class="cpx-record-title cpx-record-title--lg">${esc(fmt.day(t.date))}, ${esc(t.time)}</h2>
      <dl class="cpx-review-list">
        <div><dt>Units</dt><dd>${unitsOf(t).map((u) => `<a href="space.html?id=${encodeURIComponent(u.id)}">${esc(unitName(u))}</a>`).join('<br/>')}</dd></div>
        <div><dt>Visitor</dt><dd>${esc(t.name)}<br/>${esc(t.email)}${t.phone ? `<br/>${esc(t.phone)}` : ''}${t.company ? `<br/>${esc(t.company)}` : ''}</dd></div>
        <div><dt>Party size</dt><dd>${esc(t.attendees)}</dd></div>
        ${t.notes ? `<div><dt>Notes</dt><dd>${esc(t.notes)}</dd></div>` : ''}
        <div><dt>History</dt><dd><ul class="cpx-history">${(t.history || []).map((h) => `<li>${esc(h.action)}, ${esc(fmt.stamp(h.at))}</li>`).join('')}</ul></dd></div>
      </dl>
      <p class="cpx-note">Prototype record kept in this browser tab. Nothing was sent to Capital Place.</p>
      <div class="cpx-record-actions">${actions(t)}</div>
    </div>`;
  }

  const render = () => (ref ? renderDetail() : renderList());

  async function cancel(tourRef) {
    const t = Store.tour(tourRef);
    const ok = await confirmDialog({ title: `Cancel tour ${tourRef}?`, body: `${fmt.day(t.date)} at ${t.time} will be released. This cannot be undone, but you can book again.`, confirmLabel: 'Cancel tour', cancelLabel: 'Keep tour' });
    if (!ok) return;
    const button = root.querySelector(`[data-cancel="${tourRef}"]`);
    if (button) { button.disabled = true; button.firstChild.textContent = 'Cancelling…'; }
    Store.cancelTour(tourRef).then(() => {
      render();
      toast(`Tour ${tourRef} cancelled.`);
    }).catch((error) => {
      render();
      toast(error.message, { action: { label: 'Try again', onClick: () => cancel(tourRef) } });
    });
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-cancel]');
    if (button) cancel(button.dataset.cancel);
  });

  load(root, { loading: states.loading('Loading your tours'), task: () => new Promise((resolve) => { window.setTimeout(resolve, 250); }), render, errorRetryLabel: 'Reload tours' });
})();
