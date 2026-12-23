/* Leasing enquiry: requirement -> contact -> review -> success. Edit mode: enquire.html?edit=REF. */
(function () {
  'use strict';
  const { Store, esc, unitName, states, toast, validators, setFieldError } = window.KY;
  const root = document.getElementById('enquiry-root');
  if (!root) return;
  const heading = document.getElementById('enquiry-title');
  const params = new URLSearchParams(location.search);
  const editRef = params.get('edit');
  const STEPS = ['What you need', 'Contact details', 'Review'];
  const TOPICS = ['Rent and terms', 'Floor plans and fit-out', 'A tour', 'An arch for a shop or café', 'Something else'];
  const AREAS = ['Not sure yet', 'Under 300 m²', '300 to 600 m²', 'Over 600 m²'];
  const BUILDINGS = ['Any building', ...Store.seed.buildings.map((b) => b.name)];
  const TIMELINES = ['Not decided', 'Within 3 months', '3 to 6 months', 'Later than 6 months'];

  let step = 0;
  let submitting = false;
  let data = { units: [], topic: '', area: AREAS[0], team: '', building: BUILDINGS[0], timeline: TIMELINES[0], message: '', name: '', company: '', email: '', phone: '', contactBy: 'Email', consent: false };

  const persist = () => { if (!editRef) Store.setDraft('enquiry', data); };
  const pick = (list, value) => (list.includes(value) ? value : null);

  function init() {
    if (editRef) {
      const e = Store.enquiry(editRef);
      if (!e) {
        heading.textContent = 'Enquiry not found.';
        root.innerHTML = states.empty({ title: `We could not find enquiry ${editRef}.`, body: 'Check the reference in My enquiries, or start a new enquiry.', actions: '<a class="btn ink" href="my-enquiries.html">My enquiries</a><a class="btn line" href="enquire.html">Start a new enquiry</a>' });
        return;
      }
      if (e.status === 'withdrawn') {
        heading.textContent = 'This enquiry was withdrawn.';
        root.innerHTML = states.empty({ title: `Enquiry ${e.ref} is withdrawn.`, body: 'Withdrawn enquiries cannot be edited. Start a new one instead.', actions: '<a class="btn ink" href="enquire.html">Start a new enquiry</a><a class="btn line" href="my-enquiries.html">My enquiries</a>' });
        return;
      }
      data = Object.assign(data, JSON.parse(JSON.stringify(e)), { consent: true });
      heading.textContent = `Edit enquiry ${e.ref}.`;
    } else {
      const draft = Store.draft('enquiry');
      if (draft) data = Object.assign(data, draft);
      const fromQuery = (params.get('units') || '').split(',').map((s) => s.trim()).filter((id) => Store.unit(id));
      if (fromQuery.length) data.units = [...new Set(fromQuery)];
      if (params.get('area')) data.area = pick(AREAS, params.get('area')) || data.area;
      if (params.get('building')) data.building = pick(BUILDINGS, params.get('building')) || data.building;
      if (params.get('timeline')) data.timeline = pick(TIMELINES, params.get('timeline')) || data.timeline;
      if (params.get('team')) data.team = params.get('team').replace(/[^\d]/g, '');
      const intent = params.get('intent');
      if (intent === 'tour') data.topic = TOPICS[2];
      if (intent === 'arch') data.topic = TOPICS[3];
      if (intent === 'plans') data.topic = TOPICS[1];
      if (data.units.length && !data.topic) data.topic = TOPICS[0];
    }
    render();
  }

  const stepper = () => `<ol class="ky-steps" aria-label="Enquiry progress">${STEPS.map((label, i) => `<li class="${i < step ? 'is-done' : ''}" ${i === step ? 'aria-current="step"' : ''}><span>${i + 1}</span>${esc(label)}</li>`).join('')}</ol>`;
  const select = (id, label, list) => `<div class="ky-field"><label for="${id}">${label}</label><select id="${id}" name="${id}">${list.map((v) => `<option ${v === data[id] ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></div>`;
  const input = (id, label, attrs = '', hint = '') => `<div class="ky-field"><label for="${id}">${label}</label><input id="${id}" name="${id}" value="${esc(data[id])}" ${attrs}/>${hint ? `<p class="ky-hint">${hint}</p>` : ''}</div>`;

  function requirementStep() {
    const shortlist = Store.shortlist().filter((id) => !data.units.includes(id));
    const chips = data.units.map((id) => Store.unit(id)).filter(Boolean);
    return `<fieldset class="ky-fieldset"><legend>Spaces in this enquiry</legend>
        ${chips.length ? `<ul class="ky-chip-list">${chips.map((u) => `<li class="ky-unit-chip"><a href="space.html?id=${encodeURIComponent(u.id)}">${esc(unitName(u))}</a><button class="ky-text-btn" type="button" data-drop-unit="${esc(u.id)}">Remove<span class="sr-only"> ${esc(unitName(u))}</span></button></li>`).join('')}</ul>` : '<p class="ky-hint">None chosen. That is fine, tell us what you need and we can suggest some.</p>'}
        ${shortlist.length ? `<button class="btn line" type="button" data-add-shortlist>Add ${shortlist.length} from my shortlist</button>` : ''}
      </fieldset>
      <fieldset class="ky-fieldset" id="topic-fieldset"><legend>What is it about? (required)</legend>
        <div class="ky-tiles ky-tiles--topics">${TOPICS.map((t) => `<label class="ky-tile"><input type="radio" name="topic" value="${esc(t)}" ${t === data.topic ? 'checked' : ''}/><span>${esc(t)}</span></label>`).join('')}</div>
        <p class="ky-field-error" id="topic-error" hidden></p>
      </fieldset>
      <fieldset class="ky-fieldset"><legend>Your team</legend><div class="ky-form-grid">
        ${select('area', 'Area', AREAS)}
        ${input('team', 'Team size', 'type="number" min="1" max="5000" inputmode="numeric" placeholder="e.g. 40"', 'Optional.')}
        ${select('building', 'Building', BUILDINGS)}
        ${select('timeline', 'Move in', TIMELINES)}
        <div class="ky-field full"><label for="message">Anything else?</label><textarea id="message" name="message" rows="4" maxlength="1200">${esc(data.message)}</textarea></div>
      </div></fieldset>`;
  }

  function contactStep() {
    return `<fieldset class="ky-fieldset"><legend>How can we reach you?</legend><div class="ky-form-grid">
      ${input('name', 'Full name (required)', 'autocomplete="name" required')}
      ${input('company', 'Company', 'autocomplete="organization"')}
      ${input('email', 'Work email (required)', 'type="email" autocomplete="email" required')}
      ${input('phone', 'Phone', 'type="tel" autocomplete="tel"', 'Optional. At least 8 digits.')}
      ${select('contactBy', 'Preferred contact', ['Email', 'Phone'])}
      <div class="ky-field full"><label class="ky-check ky-check--plain"><input type="checkbox" id="consent" name="consent" ${data.consent ? 'checked' : ''}/><span>I agree that the leasing team may use these details to respond to my enquiry, as described in the <a href="privacy.html">privacy notice</a>. (required)</span></label></div>
    </div></fieldset>`;
  }

  function mailto() {
    const units = data.units.map((id) => Store.unit(id)).filter(Boolean).map(unitName);
    const lines = [`Topic: ${data.topic}`, `Spaces: ${units.join('; ') || 'None selected'}`, `Area: ${data.area}`, `Team size: ${data.team || 'n/a'}`, `Building: ${data.building}`, `Move in: ${data.timeline}`, `Name: ${data.name}`, `Company: ${data.company}`, `Email: ${data.email}`, `Phone: ${data.phone}`, `Notes: ${data.message}`];
    return `mailto:${Store.seed.contact.email}?subject=${encodeURIComponent(`Kilnyard enquiry: ${data.company || data.name || 'Website'}`)}&body=${encodeURIComponent(lines.join('\n'))}`;
  }

  function reviewStep() {
    const units = data.units.map((id) => Store.unit(id)).filter(Boolean);
    const row = (label, value, target) => `<div><dt>${label}</dt><dd>${value}</dd><dd class="ky-review-edit"><button class="ky-text-btn" type="button" data-goto="${target}">Change<span class="sr-only"> ${label.toLowerCase()}</span></button></dd></div>`;
    return `<div class="ky-review"><h3 class="ky-review-title">Check your enquiry</h3><dl class="ky-review-list">
      ${row('Topic', esc(data.topic), 0)}
      ${row('Spaces', units.length ? units.map((u) => esc(unitName(u))).join('<br/>') : 'None chosen', 0)}
      ${row('What you need', `${esc(data.area)}${data.team ? `, ${esc(data.team)} people` : ''}<br/>${esc(data.building)}, ${esc(data.timeline.toLowerCase())}`, 0)}
      ${data.message ? row('Notes', esc(data.message), 0) : ''}
      ${row('Contact', `${esc(data.name)}${data.company ? `, ${esc(data.company)}` : ''}<br/>${esc(data.email)}${data.phone ? `<br/>${esc(data.phone)}` : ''}<br/>Prefers ${esc(data.contactBy.toLowerCase())}`, 1)}
    </dl>
    <p class="ky-note">You can edit or withdraw this enquiry afterwards from My enquiries.</p>
    <div id="submit-error"></div></div>`;
  }

  function render() {
    const isLast = step === STEPS.length - 1;
    root.innerHTML = `${stepper()}<form class="ky-wizard" id="enquiry-form" novalidate data-step="${step}">
      <h2 class="ky-step-title" tabindex="-1">Step ${step + 1} of ${STEPS.length}: ${esc(STEPS[step])}</h2>
      ${[requirementStep, contactStep, reviewStep][step]()}
      <div class="ky-wizard-nav">
        ${step > 0 ? '<button class="btn line" type="button" data-back>Back</button>' : (editRef ? '<a class="btn line" href="my-enquiries.html">Cancel editing</a>' : '<button class="btn line" type="button" data-discard>Clear form</button>')}
        <button class="btn" type="submit" data-next>${isLast ? (editRef ? 'Save changes' : 'Submit enquiry') : 'Continue'}</button>
      </div></form>`;
    bind();
  }

  function collect() {
    const form = root.querySelector('#enquiry-form');
    if (step === 0) {
      data.topic = form.querySelector('input[name="topic"]:checked')?.value || '';
      ['area', 'team', 'building', 'timeline', 'message'].forEach((k) => { data[k] = form.elements[k].value.trim(); });
    }
    if (step === 1) {
      ['name', 'company', 'email', 'phone', 'contactBy'].forEach((k) => { data[k] = form.elements[k].value.trim(); });
      data.consent = form.elements.consent.checked;
    }
    persist();
  }

  function validate() {
    const form = root.querySelector('#enquiry-form');
    if (step === 0) {
      const errorEl = form.querySelector('#topic-error');
      const teamOk = !data.team || (Number(data.team) >= 1 && Number(data.team) <= 5000);
      setFieldError(form.elements.team, teamOk ? '' : 'Enter a team size between 1 and 5,000, or leave it blank.');
      errorEl.hidden = Boolean(data.topic);
      errorEl.textContent = data.topic ? '' : 'Choose what your enquiry is about.';
      if (!data.topic) { errorEl.setAttribute('role', 'alert'); form.querySelector('input[name="topic"]').focus(); return false; }
      if (!teamOk) { form.elements.team.focus(); return false; }
      return true;
    }
    if (step === 1) {
      let first = null;
      [['name', validators.name], ['email', validators.email], ['phone', validators.phone]].forEach(([id, fn]) => { const el = form.elements[id]; if (!setFieldError(el, fn(el.value)) && !first) first = el; });
      if (!setFieldError(form.elements.consent, data.consent ? '' : 'Tick this box to continue.') && !first) first = form.elements.consent;
      if (first) first.focus();
      return !first;
    }
    return true;
  }

  function bind() {
    const form = root.querySelector('#enquiry-form');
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
    form.querySelectorAll('[data-drop-unit]').forEach((b) => b.addEventListener('click', () => {
      collect();
      const id = b.dataset.dropUnit;
      const index = data.units.indexOf(id);
      data.units.splice(index, 1);
      persist(); render();
      toast(`Removed ${unitName(Store.unit(id))} from this enquiry.`, { action: { label: 'Undo', onClick: () => { data.units.splice(index, 0, id); persist(); render(); } } });
    }));
    ['name', 'email', 'phone', 'team'].forEach((id) => form.elements[id]?.addEventListener('input', () => {
      const el = form.elements[id];
      const ok = id === 'team' ? (!el.value || (Number(el.value) >= 1 && Number(el.value) <= 5000)) : !validators[id](el.value);
      if (el.getAttribute('aria-invalid') === 'true' && ok) setFieldError(el, '');
    }));
    form.elements.consent?.addEventListener('change', (e) => { if (e.target.checked) setFieldError(e.target, ''); });
    form.querySelector('[data-add-shortlist]')?.addEventListener('click', () => { collect(); data.units = [...new Set([...data.units, ...Store.shortlist()])]; persist(); render(); toast('Your shortlist was added to this enquiry.'); });
    form.querySelector('[data-discard]')?.addEventListener('click', () => {
      const previous = JSON.parse(JSON.stringify(data));
      data = { units: [], topic: '', area: AREAS[0], team: '', building: BUILDINGS[0], timeline: TIMELINES[0], message: '', name: '', company: '', email: '', phone: '', contactBy: 'Email', consent: false };
      Store.clearDraft('enquiry'); render();
      toast('Form cleared.', { action: { label: 'Undo', onClick: () => { data = previous; persist(); render(); } } });
    });
  }

  const focusTitle = () => root.querySelector('.ky-step-title')?.focus();

  function submit() {
    const button = root.querySelector('[data-next]');
    const errorBox = root.querySelector('#submit-error');
    submitting = true;
    button.disabled = true;
    button.textContent = editRef ? 'Saving…' : 'Submitting…';
    errorBox.innerHTML = '';
    const payload = Object.assign({}, data);
    delete payload.consent;
    ['ref', 'status', 'createdAt', 'updatedAt', 'history'].forEach((k) => delete payload[k]);
    Store.submitEnquiry(payload, editRef).then((enquiry) => {
      submitting = false;
      if (!editRef) Store.clearDraft('enquiry');
      success(enquiry);
    }).catch((error) => {
      submitting = false;
      button.disabled = false;
      button.textContent = editRef ? 'Save changes' : 'Submit enquiry';
      errorBox.innerHTML = states.error(`${error.message} Your answers are still here.`, 'Try again');
      errorBox.querySelector('[data-retry]').addEventListener('click', submit);
      errorBox.querySelector('[data-retry]').focus();
    });
  }

  function success(e) {
    heading.textContent = editRef ? 'Enquiry updated.' : 'Enquiry received.';
    const units = (e.units || []).join(',');
    root.innerHTML = `<div class="ky-confirm" data-state="confirmed" tabindex="-1">
      <p class="ky-confirm-label">Reference</p>
      <p class="ky-ref" data-ref="${esc(e.ref)}">${esc(e.ref)}</p>
      <h2 class="ky-confirm-title">${editRef ? 'Thank you, your changes are saved.' : 'Thank you, we have your enquiry.'}</h2>
      <div class="ky-honest" role="note"><strong>What happens next</strong><p>Your enquiry is saved under My enquiries. To talk to the leasing team, call <a href="tel:${Store.seed.contact.phoneHref}">${Store.seed.contact.phone}</a> or email <a href="mailto:${Store.seed.contact.email}">${Store.seed.contact.email}</a> and quote your reference.</p></div>
      <div class="ky-confirm-actions"><a class="btn" href="my-enquiries.html?ref=${encodeURIComponent(e.ref)}">View my enquiries</a><a class="btn ink" href="enquire.html?edit=${encodeURIComponent(e.ref)}">Edit enquiry</a><a class="btn line" href="${esc(mailto())}">Send it by email too</a>${units ? `<a class="btn line" href="tour.html?units=${encodeURIComponent(e.units.slice(0, Store.seed.maxTourUnits).join(','))}">Book a tour of these</a>` : ''}</div>
    </div>`;
    root.querySelector('.ky-confirm').focus();
  }

  init();
})();
