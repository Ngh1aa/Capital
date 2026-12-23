/* My enquiries: list, detail (?ref=), edit link, withdraw with confirmation. */
(function () {
  'use strict';
  const { Store, esc, fmt, unitName, states, load, toast, confirmDialog } = window.KY;
  const root = document.getElementById('enquiries-root');
  if (!root) return;
  const heading = document.getElementById('enquiries-title');
  const ref = new URLSearchParams(location.search).get('ref');

  const chip = (e) => `<span class="ky-chip ${e.status === 'withdrawn' ? 'is-muted' : 'is-positive'}">${e.status === 'withdrawn' ? 'Withdrawn' : 'Submitted'}</span>`;
  const unitsOf = (e) => (e.units || []).map((id) => Store.unit(id)).filter(Boolean);
  const actions = (e) => (e.status === 'withdrawn' ? '<a class="btn line" href="enquire.html">Start a new enquiry</a>'
    : `<a class="btn ink" href="enquire.html?edit=${encodeURIComponent(e.ref)}">Edit<span class="sr-only"> enquiry ${esc(e.ref)}</span></a><button class="btn line" type="button" data-withdraw="${esc(e.ref)}">Withdraw<span class="sr-only"> enquiry ${esc(e.ref)}</span></button>`);

  function item(e) {
    const units = unitsOf(e);
    return `<li class="ky-record" data-ref="${esc(e.ref)}" data-status="${esc(e.status)}">
      <div class="ky-record-main"><div class="ky-unit-head"><span class="ky-record-ref">${esc(e.ref)}</span>${chip(e)}</div>
        <h3 class="ky-record-title"><a href="my-enquiries.html?ref=${encodeURIComponent(e.ref)}">${esc(e.topic)}</a></h3>
        <p class="ky-record-meta">${units.length ? units.map((u) => esc(unitName(u))).join('; ') : esc(`${e.area}, ${e.building}`)}. Updated ${esc(fmt.stamp(e.updatedAt))}.</p></div>
      <div class="ky-record-actions"><a class="btn line" href="my-enquiries.html?ref=${encodeURIComponent(e.ref)}">View details<span class="sr-only"> for ${esc(e.ref)}</span></a>${actions(e)}</div>
    </li>`;
  }

  function renderList() {
    const list = Store.enquiries();
    if (!list.length) {
      root.innerHTML = states.empty({ title: 'No enquiries yet.', body: 'Send us a question and it appears here. You can edit or withdraw it at any time.', actions: '<a class="btn ink" href="enquire.html">Ask a question</a><a class="btn line" href="shortlist.html">Open my shortlist</a>' });
      return;
    }
    const active = list.filter((e) => e.status !== 'withdrawn');
    const withdrawn = list.filter((e) => e.status === 'withdrawn');
    root.innerHTML = `<div data-state="ready">
      <div class="ky-list-head"><h2 class="ky-list-title">Active enquiries (${active.length})</h2><a class="btn ink" href="enquire.html">New enquiry</a></div>
      ${active.length ? `<ul class="ky-records">${active.map(item).join('')}</ul>` : '<p class="ky-hint">No active enquiries.</p>'}
      ${withdrawn.length ? `<h2 class="ky-list-title ky-list-title--sub">Withdrawn (${withdrawn.length})</h2><ul class="ky-records">${withdrawn.map(item).join('')}</ul>` : ''}
    </div>`;
  }

  function renderDetail() {
    const e = Store.enquiry(ref);
    if (!e) {
      heading.textContent = 'Enquiry not found.';
      root.innerHTML = states.empty({ title: `We could not find enquiry ${ref}.`, body: 'Check the reference and try again.', actions: '<a class="btn ink" href="my-enquiries.html">All my enquiries</a>' });
      root.firstElementChild.dataset.state = 'not-found';
      return;
    }
    heading.textContent = `Enquiry ${e.ref}.`;
    const units = unitsOf(e);
    root.innerHTML = `<div class="ky-record-detail" data-state="ready" data-ref="${esc(e.ref)}" data-status="${esc(e.status)}">
      <div class="ky-unit-head"><a class="ky-text-link" href="my-enquiries.html">All my enquiries</a>${chip(e)}</div>
      <h2 class="ky-record-title ky-record-title--lg">${esc(e.topic)}</h2>
      <dl class="ky-review-list">
        <div><dt>Spaces</dt><dd>${units.length ? units.map((u) => `<a href="space.html?id=${encodeURIComponent(u.id)}">${esc(unitName(u))}</a>`).join('<br/>') : 'None chosen'}</dd></div>
        <div><dt>What you need</dt><dd>${esc(e.area)}${e.team ? `, ${esc(e.team)} people` : ''}<br/>${esc(e.building)}, ${esc(String(e.timeline).toLowerCase())}</dd></div>
        ${e.message ? `<div><dt>Notes</dt><dd>${esc(e.message)}</dd></div>` : ''}
        <div><dt>Contact</dt><dd>${esc(e.name)}${e.company ? `, ${esc(e.company)}` : ''}<br/>${esc(e.email)}${e.phone ? `<br/>${esc(e.phone)}` : ''}</dd></div>
        <div><dt>History</dt><dd><ul class="ky-history">${(e.history || []).map((h) => `<li>${esc(h.action)}, ${esc(fmt.stamp(h.at))}</li>`).join('')}</ul></dd></div>
      </dl>
      <p class="ky-note">Quote this reference if you call ${Store.seed.contact.phone}.</p>
      <div class="ky-record-actions">${actions(e)}</div>
    </div>`;
  }

  const render = () => (ref ? renderDetail() : renderList());

  async function withdraw(enquiryRef) {
    const ok = await confirmDialog({ title: `Withdraw enquiry ${enquiryRef}?`, body: 'It stays in your history as withdrawn and can no longer be edited.', confirmLabel: 'Withdraw enquiry', cancelLabel: 'Keep enquiry' });
    if (!ok) return;
    const button = root.querySelector(`[data-withdraw="${enquiryRef}"]`);
    if (button) { button.disabled = true; button.firstChild.textContent = 'Withdrawing…'; }
    Store.withdrawEnquiry(enquiryRef).then(() => { render(); toast(`Enquiry ${enquiryRef} withdrawn.`); })
      .catch((error) => { render(); toast(error.message, { action: { label: 'Try again', onClick: () => withdraw(enquiryRef) } }); });
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-withdraw]');
    if (button) withdraw(button.dataset.withdraw);
  });

  load(root, { loading: states.loading('Loading your enquiries'), task: () => new Promise((resolve) => { window.setTimeout(resolve, 250); }), render, errorRetryLabel: 'Reload enquiries' });
})();
