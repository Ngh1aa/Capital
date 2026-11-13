/* Capital Place leasing UI layer: shared components for the leasing flows.
   Depends on capital-demo-data.js and capital-store.js. */
(function (global) {
  'use strict';

  const Store = global.CapitalStore;
  const SEED = Store.seed;
  const doc = global.document;
  const FLASH_KEY = 'capital-prototype-flash';

  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (value) => Number(value).toLocaleString('en-US');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const parseISO = (iso) => { const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const fmt = {
    area: (sqm) => `${num(sqm)} m²`,
    rent: (usd) => `US$${usd} per m² per month`,
    rentShort: (usd) => `US$${usd}/m²`,
    money: (usd) => `US$${num(usd)}`,
    date: (iso) => { const d = parseISO(iso); return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`; },
    day: (iso) => { const d = parseISO(iso); return `${days[d.getDay()]} ${d.getDate()} ${months[d.getMonth()]}`; },
    stamp: (iso) => { const d = new Date(iso); return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
  };
  const unitName = (unit) => `${unit.tower}, Level ${String(unit.floor).padStart(2, '0')}, ${unit.suite}`;
  const unitShort = (unit) => `Level ${String(unit.floor).padStart(2, '0')}, ${unit.suite.replace(' ', ' ')}`;
  const readyLabel = (unit) => (Store.isReadyNow(unit) ? 'Ready now' : `Ready ${fmt.date(unit.ready)}`);

  /* ---------- Toast ---------- */
  let toastRegion;
  function toast(message, options = {}) {
    if (!toastRegion) {
      toastRegion = doc.createElement('div');
      toastRegion.className = 'cpx-toasts';
      toastRegion.setAttribute('role', 'status');
      toastRegion.setAttribute('aria-live', 'polite');
      doc.body.appendChild(toastRegion);
    }
    const item = doc.createElement('div');
    item.className = 'cpx-toast';
    item.innerHTML = `<p>${esc(message)}</p>`;
    let timer;
    const close = () => { global.clearTimeout(timer); item.remove(); };
    if (options.action) {
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'cpx-toast-action';
      button.textContent = options.action.label;
      button.addEventListener('click', () => { close(); options.action.onClick(); });
      item.appendChild(button);
    }
    const dismiss = doc.createElement('button');
    dismiss.type = 'button';
    dismiss.className = 'cpx-toast-close';
    dismiss.setAttribute('aria-label', 'Dismiss message');
    dismiss.textContent = '×';
    dismiss.addEventListener('click', close);
    item.appendChild(dismiss);
    toastRegion.appendChild(item);
    timer = global.setTimeout(close, options.timeout || (options.action ? 8000 : 5000));
    return close;
  }

  function flash(message) { try { global.sessionStorage.setItem(FLASH_KEY, message); } catch (_) {} }
  function consumeFlash() {
    try {
      const message = global.sessionStorage.getItem(FLASH_KEY);
      if (message) { global.sessionStorage.removeItem(FLASH_KEY); toast(message); }
    } catch (_) {}
  }

  /* ---------- Confirm dialog ---------- */
  function confirmDialog({ title, body, confirmLabel = 'Confirm', cancelLabel = 'Keep it' }) {
    return new Promise((resolve) => {
      const dialog = doc.createElement('dialog');
      dialog.className = 'cpx-dialog';
      dialog.setAttribute('aria-labelledby', 'cpx-dialog-title');
      dialog.innerHTML = `<form method="dialog"><h2 id="cpx-dialog-title">${esc(title)}</h2><p>${esc(body)}</p><div class="cpx-dialog-actions"><button class="cpx-btn cpx-btn--ghost" value="cancel" type="submit">${esc(cancelLabel)}</button><button class="cpx-btn cpx-btn--danger" value="confirm" type="submit" data-confirm>${esc(confirmLabel)}</button></div></form>`;
      doc.body.appendChild(dialog);
      dialog.addEventListener('close', () => { const ok = dialog.returnValue === 'confirm'; dialog.remove(); resolve(ok); }, { once: true });
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else resolve(global.confirm(`${title}\n\n${body}`));
      dialog.querySelector('[value="cancel"]').focus();
    });
  }

  /* ---------- State blocks ---------- */
  const states = {
    loading(label = 'Loading') {
      return `<div class="cpx-state cpx-state--loading" data-state="loading" aria-busy="true"><span class="cpx-spinner" aria-hidden="true"></span><p>${esc(label)}…</p></div>`;
    },
    skeleton(count = 3) {
      return `<div class="cpx-skeleton-grid" data-state="loading" aria-busy="true"><p class="sr-only">Loading units…</p>${'<div class="cpx-skeleton"><i></i><i></i><i></i></div>'.repeat(count)}</div>`;
    },
    error(message, retryLabel = 'Try again') {
      return `<div class="cpx-state cpx-state--error" data-state="error" role="alert"><h3>Something went wrong.</h3><p>${esc(message)}</p><button class="cpx-btn" type="button" data-retry>${esc(retryLabel)}</button></div>`;
    },
    empty({ title, body, actions = '' }) {
      return `<div class="cpx-state cpx-state--empty" data-state="empty"><h3>${esc(title)}</h3><p>${esc(body)}</p>${actions ? `<div class="cpx-state-actions">${actions}</div>` : ''}</div>`;
    }
  };

  /* Run an async loader into a container with loading, error+retry and success rendering. */
  function load(container, { loading, task, render, errorRetryLabel, onStart, onError }) {
    const run = () => {
      container.innerHTML = loading || states.loading();
      container.setAttribute('aria-busy', 'true');
      if (onStart) onStart();
      return task().then((result) => {
        container.removeAttribute('aria-busy');
        render(result);
      }).catch((error) => {
        container.removeAttribute('aria-busy');
        if (onError) onError(error);
        container.innerHTML = states.error(error.message || 'The request failed.', errorRetryLabel);
        container.querySelector('[data-retry]').addEventListener('click', run);
      });
    };
    return run();
  }

  /* ---------- Unit card ---------- */
  function saveButton(unit, extraClass = '') {
    const saved = Store.isSaved(unit.id);
    return `<button class="cpx-btn cpx-btn--ghost cpx-save ${extraClass}" type="button" data-save="${esc(unit.id)}" aria-pressed="${saved}"><span data-save-label>${saved ? 'Saved' : 'Save to shortlist'}</span><span class="sr-only"> ${esc(unitName(unit))}</span></button>`;
  }
  function unitCard(unit) {
    const ready = Store.isReadyNow(unit);
    return `<article class="cpx-unit" data-unit="${esc(unit.id)}">
      <div class="cpx-unit-head"><span class="cpx-unit-tower">${esc(unit.tower)}</span><span class="cpx-chip ${ready ? 'is-positive' : ''}">${esc(readyLabel(unit))}</span></div>
      <h3 class="cpx-unit-title"><a href="space.html?id=${encodeURIComponent(unit.id)}">${esc(unitShort(unit))}</a></h3>
      <dl class="cpx-specs">
        <div><dt>Area</dt><dd>${fmt.area(unit.areaSqm)}</dd></div>
        <div><dt>Asking rent</dt><dd><small>from</small> ${fmt.rentShort(unit.rentUsd)}</dd></div>
        <div><dt>Condition</dt><dd>${esc(unit.condition)}</dd></div>
        <div><dt>Workstations</dt><dd>about ${unit.workstations}</dd></div>
      </dl>
      <div class="cpx-unit-actions"><a class="cpx-btn" href="space.html?id=${encodeURIComponent(unit.id)}">View unit<span class="sr-only"> ${esc(unitName(unit))}</span></a>${saveButton(unit)}</div>
    </article>`;
  }

  function syncSaveButtons() {
    doc.querySelectorAll('[data-save]').forEach((button) => {
      const saved = Store.isSaved(button.dataset.save);
      button.setAttribute('aria-pressed', String(saved));
      const label = button.querySelector('[data-save-label]');
      if (label) label.textContent = saved ? 'Saved' : 'Save to shortlist';
    });
  }

  doc.addEventListener('click', (event) => {
    const button = event.target.closest('[data-save]');
    if (!button) return;
    const id = button.dataset.save;
    const unit = Store.unit(id);
    if (!unit) return;
    if (Store.isSaved(id)) {
      const index = Store.unsave(id);
      toast(`Removed ${unitShort(unit)} from your shortlist.`, { action: { label: 'Undo', onClick: () => { Store.insertShortlist(id, index); toast('Restored to your shortlist.'); } } });
    } else {
      const result = Store.save(id);
      if (!result.ok && result.reason === 'full') toast(`Your shortlist holds up to ${SEED.maxShortlist} units. Remove one first.`);
      else toast(`Saved ${unitShort(unit)} to your shortlist.`, { action: { label: 'View shortlist', onClick: () => { global.location.href = 'shortlist.html'; } } });
    }
  });

  /* ---------- Downloads (client-generated files) ---------- */
  function download(filename, content, mime = 'text/plain;charset=utf-8') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = doc.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    doc.body.appendChild(a);
    a.click();
    a.remove();
    global.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  const csvCell = (value) => `"${String(value == null ? '' : value).replace(/"/g, '""')}"`;
  function unitsCsv(units) {
    const head = ['Unit ID', 'Tower', 'Level', 'Suite', 'Area (m2)', 'Indicative asking rent from (USD/m2/month)', 'Ready date', 'Condition', 'View', 'Divisible'];
    const rows = units.map((u) => [u.id, u.tower, u.floor, u.suite, u.areaSqm, u.rentUsd, u.ready, u.condition, u.view, u.divisible ? 'Yes' : 'No']);
    return ['# Indicative unit schedule prepared by this website. Not an official Capital Place document, quotation or offer; availability and terms are confirmed by the leasing team.', head, ...rows]
      .map((row) => (Array.isArray(row) ? row.map(csvCell).join(',') : row)).join('\r\n');
  }

  /* ---------- Calendar file for a tour ---------- */
  function tourIcs(tour) {
    const [h, m] = tour.time.split(':').map(Number);
    const date = tour.date.replace(/-/g, '');
    const start = `${date}T${String(h).padStart(2, '0')}${String(m).padStart(2, '0')}00`;
    const endMinutes = h * 60 + m + 45;
    const end = `${date}T${String(Math.floor(endMinutes / 60)).padStart(2, '0')}${String(endMinutes % 60).padStart(2, '0')}00`;
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Capital Place leasing website//EN', 'BEGIN:VEVENT', `UID:${tour.ref}@leasing-viewings.invalid`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART;TZID=Asia/Ho_Chi_Minh:${start}`, `DTEND;TZID=Asia/Ho_Chi_Minh:${end}`,
      `SUMMARY:Capital Place viewing request ${tour.ref} (awaiting confirmation)`, 'LOCATION:Capital Place, 29 Lieu Giai, Ngoc Ha, Hanoi',
      'DESCRIPTION:Viewing request. The leasing team confirms the time before your visit.', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }

  /* ---------- Field validation helpers ---------- */
  const validators = {
    required: (v) => (String(v || '').trim() ? '' : 'This field is required.'),
    name: (v) => (String(v || '').trim().length >= 2 ? '' : 'Enter your full name.'),
    email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim()) ? '' : 'Enter an email address like name@company.com.'),
    phone: (v) => (!String(v || '').trim() || /^\+?[\d\s().-]{8,20}$/.test(String(v).trim()) ? '' : 'Enter a phone number with at least 8 digits, or leave it blank.')
  };
  function setFieldError(field, message) {
    const wrap = field.closest('.cpx-field') || field.parentElement;
    let error = wrap.querySelector('.cpx-field-error');
    if (message) {
      if (!error) {
        error = doc.createElement('p');
        error.className = 'cpx-field-error';
        error.id = `${field.id}-error`;
        wrap.appendChild(error);
      }
      error.textContent = message;
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', error.id);
    } else {
      if (error) error.remove();
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
    }
    return !message;
  }

  /* ---------- Nav shortlist link + footer session panel ---------- */
  function enhanceChrome() {
    const nav = doc.querySelector('.cp6-nav-links');
    if (nav && !nav.querySelector('.cpx-nav-saved')) {
      const link = doc.createElement('a');
      link.className = 'cpx-nav-saved';
      link.href = 'shortlist.html';
      link.innerHTML = 'Shortlist <span class="cpx-count" data-count="shortlist">0</span><span class="sr-only"> saved units</span>';
      const anchor = nav.querySelector('.cp6-lang') || nav.querySelector('.cp6-nav-cta');
      nav.insertBefore(link, anchor);
    }

    const footer = doc.querySelector('.cp6-footer');
    if (footer && !footer.querySelector('.cpx-session')) {
      const panel = doc.createElement('section');
      panel.className = 'cpx-session';
      panel.setAttribute('aria-labelledby', 'cpx-session-title');
      panel.innerHTML = `<div class="cpx-session-copy"><h2 id="cpx-session-title">Your space search</h2><p>Saved units, viewing requests and leasing enquiries in one place.</p></div>
        <nav class="cpx-session-links" aria-label="Your activity"><a href="shortlist.html">Shortlist (<span data-count="shortlist">0</span>)</a><a href="my-tours.html">My tours (<span data-count="tours">0</span>)</a><a href="my-enquiries.html">My enquiries (<span data-count="enquiries">0</span>)</a></nav>`;
      footer.insertBefore(panel, footer.querySelector('.cp6-footer-bottom'));
    }
    if (Store.demoMode()) mountDemoTools();
    syncCounts();
  }

  /* ---------- Demo tools (only with ?demo=1; ?demo=0 turns them off) ---------- */
  function mountDemoTools() {
    if (doc.querySelector('.cpx-demo-tools')) return;
    const tools = doc.createElement('div');
    tools.className = 'cpx-demo-tools';
    tools.innerHTML = `<button class="cpx-demo-toggle" type="button" aria-expanded="false" aria-controls="cpx-demo-panel">Demo tools</button>
      <div class="cpx-demo-panel" id="cpx-demo-panel" role="group" aria-label="Demo tools" hidden>
        <button class="cpx-switch" type="button" role="switch" aria-checked="false" data-fail-toggle><span class="cpx-switch-box" aria-hidden="true"></span><span>Simulate a failed request</span></button>
        <button class="cpx-btn cpx-btn--ghost" type="button" data-reset-demo>Reset demo data</button>
        <button class="cpx-text-btn cpx-demo-exit" type="button" data-demo-exit>Hide demo tools</button>
      </div>`;
    doc.body.appendChild(tools);
    const toggle = tools.querySelector('.cpx-demo-toggle');
    const panel = tools.querySelector('.cpx-demo-panel');
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
    });
    tools.querySelector('[data-fail-toggle]').addEventListener('click', (event) => {
      const on = event.currentTarget.getAttribute('aria-checked') !== 'true';
      Store.setFailNext(on);
      toast(on ? 'The next request will fail once, so you can see the error state.' : 'Failed-request simulation is off.');
    });
    tools.querySelector('[data-demo-exit]').addEventListener('click', () => {
      Store.setDemoMode(false);
      const url = new URL(global.location.href);
      url.searchParams.delete('demo');
      url.searchParams.delete('simulate');
      global.location.href = url.toString();
    });
    tools.querySelector('[data-reset-demo]').addEventListener('click', async () => {
      const ok = await confirmDialog({ title: 'Reset demo data?', body: 'This clears your shortlist, tours, enquiries and drafts in this tab and restores the starting state.', confirmLabel: 'Reset demo data', cancelLabel: 'Cancel' });
      if (!ok) return;
      Store.reset();
      flash('Demo data reset. Your shortlist, tours and enquiries are empty again.');
      global.location.reload();
    });
  }

  function syncCounts() {
    const state = Store.snapshot();
    const counts = {
      shortlist: Store.shortlist().length,
      tours: state.tours.filter((t) => t.status === 'booked').length,
      enquiries: state.enquiries.filter((e) => e.status !== 'withdrawn').length
    };
    doc.querySelectorAll('[data-count]').forEach((el) => { el.textContent = counts[el.dataset.count]; });
    doc.querySelectorAll('.cpx-nav-saved').forEach((el) => el.classList.toggle('has-items', counts.shortlist > 0));
    const toggle = doc.querySelector('[data-fail-toggle]');
    if (toggle) toggle.setAttribute('aria-checked', String(Boolean(state.settings.failNext)));
  }

  Store.subscribe(() => { syncCounts(); syncSaveButtons(); });

  const query = new URLSearchParams(global.location.search);
  if (query.get('simulate') === 'fail' && Store.demoMode()) Store.setFailNext(true);

  function init() { enhanceChrome(); consumeFlash(); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();

  global.CP = { Store, SEED, esc, num, fmt, unitName, unitShort, readyLabel, toast, flash, confirmDialog, states, load, unitCard, saveButton, syncSaveButtons, download, unitsCsv, tourIcs, validators, setFieldError };
})(window);
