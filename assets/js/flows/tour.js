/* Book a tour: units -> date and slot -> contact details -> review -> confirmation.
   Reschedule mode: tour.html?reschedule=REF. */
(function () {
  'use strict';
  const { Store, SEED, esc, fmt, unitName, states, toast, download, tourIcs, validators, setFieldError } = window.KY;
  const root = document.getElementById('tour-root');
  if (!root) return;
  const heading = document.getElementById('tour-title');
  const params = new URLSearchParams(location.search);
  const rescheduleRef = params.get('reschedule');
  const STEPS = ['Spaces', 'Date and time', 'Your details', 'Review'];

  let step = 0;
  let submitting = false;
  let data = { units: [], date: '', time: '', name: '', email: '', phone: '', company: '', attendees: '2', notes: '' };

  function persist() { if (!rescheduleRef) Store.setDraft('tour', data); }

  function init() {
    if (rescheduleRef) {
      const tour = Store.tour(rescheduleRef);
      if (!tour) {
        heading.textContent = 'Tour not found.';
        root.innerHTML = states.empty({ title: `We could not find tour ${rescheduleRef}.`, body: 'Check the reference in My tours, or book a new tour.', actions: '<a class="btn ink" href="my-tours.html">My tours</a><a class="btn line" href="tour.html">Book a new tour</a>' });
        return;
      }
      if (tour.status === 'cancelled') {
        heading.textContent = 'This tour was cancelled.';
        root.innerHTML = states.empty({ title: `Tour ${tour.ref} is cancelled.`, body: 'Cancelled tours cannot be rescheduled. Book a new tour instead.', actions: `<a class="btn ink" href="tour.html?units=${encodeURIComponent(tour.units.join(','))}">Book a new tour</a><a class="btn line" href="my-tours.html">My tours</a>` });
        return;
      }
      data = Object.assign(data, JSON.parse(JSON.stringify(tour)));
      heading.textContent = `Reschedule tour ${tour.ref}.`;
      step = 1;
    } else {
      const draft = Store.draft('tour');
      if (draft) data = Object.assign(data, draft);
      const fromQuery = (params.get('units') || '').split(',').map((s) => s.trim()).filter((id) => Store.unit(id));
      if (fromQuery.length) data.units = [...new Set(fromQuery)].slice(0, SEED.maxTourUnits);
      if (!data.units.length) data.units = Store.shortlist().slice(0, SEED.maxTourUnits);
    }
    render();
  }

  function stepper() {
    return `<ol class="ky-steps" aria-label="Booking progress">${STEPS.map((label, i) => `<li class="${i < step ? 'is-done' : ''}" ${i === step ? 'aria-current="step"' : ''}><span>${i + 1}</span>${esc(label)}</li>`).join('')}</ol>`;
  }

  function unitsStep() {
    const pool = [...new Set([...data.units, ...Store.shortlist()])].map((id) => Store.unit(id)).filter(Boolean);
    const others = Store.units().filter((u) => !pool.includes(u));
    return `<fieldset class="ky-fieldset" id="units-fieldset"><legend>Which spaces would you like to see?</legend>
      <p class="ky-hint">Choose up to ${SEED.maxTourUnits}. The spaces on your shortlist are already here.</p>
      ${pool.length ? `<div class="ky-check-list">${pool.map((u) => `<label class="ky-check"><input type="checkbox" name="units" value="${esc(u.id)}" ${data.units.includes(u.id) ? 'checked' : ''}/><span><strong>${esc(unitName(u))}</strong><small>${fmt.area(u.areaSqm)}, ${esc(u.condition.toLowerCase())}</small></span></label>`).join('')}</div>` : '<p class="ky-hint">Nothing chosen yet. Add a space below.</p>'}
      <div class="ky-add-unit ky-field"><label for="add-unit">Add another space</label><div class="ky-inline"><select id="add-unit"><option value="">Choose a space</option>${others.map((u) => `<option value="${esc(u.id)}">${esc(unitName(u))}, ${fmt.area(u.areaSqm)}</option>`).join('')}</select><button class="btn line" type="button" data-add-unit>Add</button></div></div>
      <p class="ky-field-error" id="units-error" hidden></p>
    </fieldset>`;
  }

  function dateStep() {
    const dates = Store.tourDates();
    if (!data.date || !dates.includes(data.date)) data.date = dates[0];
    const slots = Store.slotsFor(data.date, rescheduleRef);
    if (data.time && !slots.find((s) => s.time === data.time && s.available)) data.time = '';
    return `<fieldset class="ky-fieldset"><legend>Choose a day</legend>
        <div class="ky-tiles ky-tiles--dates">${dates.map((d) => `<label class="ky-tile"><input type="radio" name="date" value="${d}" ${d === data.date ? 'checked' : ''}/><span>${esc(fmt.day(d))}</span></label>`).join('')}</div>
      </fieldset>
      <fieldset class="ky-fieldset" id="slot-fieldset"><legend>Choose a time on ${esc(fmt.day(data.date))}</legend>
        <p class="ky-hint">Tours take 45 minutes. Crossed-out times are taken.</p>
        <div class="ky-tiles ky-tiles--slots">${slots.map((s) => `<label class="ky-tile ${s.available ? '' : 'is-taken'}"><input type="radio" name="time" value="${s.time}" ${s.time === data.time ? 'checked' : ''} ${s.available ? '' : 'disabled'}/><span>${s.time}${s.available ? '' : `<small>${esc(s.reason)}</small>`}</span></label>`).join('')}</div>
        <p class="ky-field-error" id="slot-error" hidden></p>
      </fieldset>`;
  }

  const field = (id, label, attrs = '', full = false, hint = '') => `<div class="ky-field ${full ? 'full' : ''}"><label for="${id}">${label}</label><input id="${id}" name="${id}" value="${esc(data[id])}" ${attrs}/>${hint ? `<p class="ky-hint">${hint}</p>` : ''}</div>`;
  function detailsStep() {
    return `<fieldset class="ky-fieldset"><legend>Who is visiting?</legend><div class="ky-form-grid">
      ${field('name', 'Full name (required)', 'autocomplete="name" required')}
      ${field('email', 'Work email (required)', 'type="email" autocomplete="email" required')}
      ${field('phone', 'Phone', 'type="tel" autocomplete="tel"', false, 'Optional. At least 8 digits.')}
      ${field('company', 'Company', 'autocomplete="organization"')}
      <div class="ky-field"><label for="attendees">Number of visitors</label><select id="attendees" name="attendees">${[1, 2, 3, 4, 5, 6].map((n) => `<option ${String(n) === String(data.attendees) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="ky-field full"><label for="notes">Anything we should prepare?</label><textarea id="notes" name="notes" rows="3">${esc(data.notes)}</textarea></div>
    </div></fieldset>`;
  }

  function reviewStep() {
    const units = data.units.map((id) => Store.unit(id)).filter(Boolean);
    const row = (label, value, target) => `<div><dt>${label}</dt><dd>${value}</dd><dd class="ky-review-edit"><button class="ky-text-btn" type="button" data-goto="${target}">Change<span class="sr-only"> ${label.toLowerCase()}</span></button></dd></div>`;
    return `<div class="ky-review"><h3 class="ky-review-title">Check your tour request</h3><dl class="ky-review-list">
      ${row('Spaces', units.map((u) => esc(unitName(u))).join('<br/>'), 0)}
      ${row('Date and time', `${esc(fmt.day(data.date))}, ${esc(data.time)}`, 1)}
      ${row('Visitor', `${esc(data.name)}<br/>${esc(data.email)}${data.phone ? `<br/>${esc(data.phone)}` : ''}${data.company ? `<br/>${esc(data.company)}` : ''}`, 2)}
      ${row('Party size', `${esc(data.attendees)} ${Number(data.attendees) > 1 ? 'people' : 'person'}`, 2)}
      ${data.notes ? row('Notes', esc(data.notes), 2) : ''}
    </dl>
    <p class="ky-note">The leasing team will confirm the time. You can reschedule or cancel from My tours.</p>
    <div id="submit-error"></div></div>`;
  }

  function render() {
    const body = [unitsStep, dateStep, detailsStep, reviewStep][step]();
    const isLast = step === STEPS.length - 1;
    root.innerHTML = `${stepper()}<form class="ky-wizard" id="tour-form" novalidate data-step="${step}">
      <h2 class="ky-step-title" tabindex="-1">Step ${step + 1} of ${STEPS.length}: ${esc(STEPS[step])}</h2>
      ${body}
      <div class="ky-wizard-nav">
        ${step > (rescheduleRef ? 1 : 0) ? '<button class="btn line" type="button" data-back>Back</button>' : `<a class="btn line" href="${rescheduleRef ? 'my-tours.html' : 'spaces.html#list'}">Cancel</a>`}
        <button class="btn" type="submit" data-next>${isLast ? (rescheduleRef ? 'Confirm new time' : 'Confirm tour request') : 'Continue'}</button>
      </div></form>`;
    bind();
  }

  function collect() {
    const form = root.querySelector('#tour-form');
    if (step === 0) data.units = [...form.querySelectorAll('input[name="units"]:checked')].map((i) => i.value);
    if (step === 1) {
      data.date = form.querySelector('input[name="date"]:checked')?.value || data.date;
      data.time = form.querySelector('input[name="time"]:checked')?.value || '';
    }
    if (step === 2) ['name', 'email', 'phone', 'company', 'attendees', 'notes'].forEach((k) => { data[k] = form.elements[k].value.trim(); });
    persist();
  }

  function showGroupError(id, message) {
    const el = root.querySelector(`#${id}`);
    el.hidden = !message;
    el.textContent = message || '';
    if (message) el.setAttribute('role', 'alert');
  }

  function validate() {
    const form = root.querySelector('#tour-form');
    if (step === 0) {
      const msg = !data.units.length ? 'Choose at least one space.' : (data.units.length > SEED.maxTourUnits ? `Choose up to ${SEED.maxTourUnits} spaces for one tour.` : '');
      showGroupError('units-error', msg);
      if (msg) form.querySelector('input[name="units"], #add-unit').focus();
      return !msg;
    }
    if (step === 1) {
      const slot = Store.slotsFor(data.date, rescheduleRef).find((s) => s.time === data.time);
      const msg = !data.time ? 'Choose an available time.' : (!slot || !slot.available ? 'That slot was just taken. Choose another time.' : '');
      showGroupError('slot-error', msg);
      if (msg) (form.querySelector('input[name="time"]:not([disabled])') || form).focus();
      return !msg;
    }
    if (step === 2) {
      const checks = [['name', validators.name], ['email', validators.email], ['phone', validators.phone]];
      let first = null;
      checks.forEach(([id, fn]) => { const input = form.elements[id]; if (!setFieldError(input, fn(input.value)) && !first) first = input; });
      if (first) first.focus();
      return !first;
    }
    return true;
  }

  function bind() {
    const form = root.querySelector('#tour-form');
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (submitting) return;
      collect();
      if (!validate()) return;
      if (step < STEPS.length - 1) { step += 1; render(); focusTitle(); return; }
      submit();
    });
    form.querySelector('[data-back]')?.addEventListener('click', () => { collect(); step -= 1; render(); focusTitle(); });
    form.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => { step = Number(b.dataset.goto); render(); focusTitle(); }));
    form.querySelectorAll('input[name="date"]').forEach((r) => r.addEventListener('change', () => { data.date = r.value; data.time = ''; persist(); render(); root.querySelector(`input[name="date"][value="${r.value}"]`).focus(); }));
    form.querySelector('[data-add-unit]')?.addEventListener('click', () => {
      const select = form.querySelector('#add-unit');
      if (!select.value) { select.focus(); toast('Choose a space to add first.'); return; }
      collect();
      if (data.units.length >= SEED.maxTourUnits) { toast(`One tour covers up to ${SEED.maxTourUnits} spaces. Untick one first.`); return; }
      data.units.push(select.value);
      persist();
      render();
    });
    // Re-check an invalid field while the user types so the error clears without a layout jump at click time.
    if (step === 2) ['name', 'email', 'phone'].forEach((id) => form.elements[id].addEventListener('input', () => { const el = form.elements[id]; if (el.getAttribute('aria-invalid') === 'true' && !validators[id](el.value)) setFieldError(el, ''); }));
  }

  function focusTitle() { root.querySelector('.ky-step-title')?.focus(); }

  function submit() {
    const button = root.querySelector('[data-next]');
    const errorBox = root.querySelector('#submit-error');
    submitting = true;
    button.disabled = true;
    button.textContent = rescheduleRef ? 'Saving new time…' : 'Confirming…';
    errorBox.innerHTML = '';
    const payload = { units: data.units, date: data.date, time: data.time, name: data.name, email: data.email, phone: data.phone, company: data.company, attendees: data.attendees, notes: data.notes };
    Store.submitTour(payload, rescheduleRef).then((tour) => {
      submitting = false;
      if (!rescheduleRef) Store.clearDraft('tour');
      confirmation(tour);
    }).catch((error) => {
      submitting = false;
      button.disabled = false;
      button.textContent = rescheduleRef ? 'Confirm new time' : 'Confirm tour request';
      errorBox.innerHTML = states.error(`${error.message} Your answers are still here.`, 'Try again');
      errorBox.querySelector('[data-retry]').addEventListener('click', submit);
      errorBox.querySelector('[data-retry]').focus();
    });
  }

  function confirmation(tour) {
    const units = tour.units.map((id) => Store.unit(id)).filter(Boolean);
    heading.textContent = rescheduleRef ? 'Tour rescheduled.' : 'Tour requested.';
    root.innerHTML = `<div class="ky-confirm" data-state="confirmed" tabindex="-1">
      <p class="ky-confirm-label">Reference</p>
      <p class="ky-ref" data-ref="${esc(tour.ref)}">${esc(tour.ref)}</p>
      <h2 class="ky-confirm-title">${rescheduleRef ? 'New time requested' : 'Tour requested'} for ${esc(fmt.day(tour.date))} at ${esc(tour.time)}.</h2>
      <ul class="ky-confirm-units">${units.map((u) => `<li>${esc(unitName(u))}</li>`).join('')}</ul>
      <div class="ky-honest" role="note"><strong>What happens next</strong><p>Your request is saved under My tours. To confirm the time, call <a href="tel:${SEED.contact.phoneHref}">${SEED.contact.phone}</a> or email <a href="mailto:${SEED.contact.email}">${SEED.contact.email}</a> and quote your reference. On the day, meet us at the gatehouse.</p></div>
      <div class="ky-confirm-actions"><a class="btn" href="my-tours.html?ref=${encodeURIComponent(tour.ref)}">View my tours</a><button class="btn ink" type="button" data-ics>Download calendar file</button><a class="btn line" href="tour.html">Book another tour</a></div>
    </div>`;
    root.querySelector('[data-ics]').addEventListener('click', () => { download(`kilnyard-tour-${tour.ref}.ics`, tourIcs(tour), 'text/calendar;charset=utf-8'); toast('Calendar file downloaded.'); });
    root.querySelector('.ky-confirm').focus();
  }

  init();
})();
