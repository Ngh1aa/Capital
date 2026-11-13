/* Leasing enquiry: requirement -> contact -> review -> success. Edit mode: leasing.html?edit=REF. */
(function () {
  'use strict';
  const { Store, esc, unitName, unitShort, states, toast, validators, setFieldError } = window.CP;
  const root = document.getElementById('enquiry-root');
  if (!root) return;
  const heading = document.getElementById('enquiry-title');
  const params = new URLSearchParams(location.search);
  const editRef = params.get('edit');
  const STEPS = ['Requirement', 'Contact details', 'Review'];
  const TOPICS = ['Availability and terms', 'Floor plans and technical pack', 'Arrange a viewing', 'Something else'];
  const AREAS = ['Not sure yet', 'Under 500 m²', '500–1,000 m²', '1,000–2,000 m²', '2,000+ m²'];
  const TOWERS = ['Either tower', 'Tower 01', 'Tower 02'];
  const TIMELINES = ['Planning ahead', '0–3 months', '3–6 months', '6–12 months'];

  let step = 0;
  let submitting = false;
  let data = { units: [], topic: '', area: AREAS[0], team: '', tower: TOWERS[0], timeline: TIMELINES[0], message: '', name: '', company: '', email: '', phone: '', contactBy: 'Email', consent: false };

  const persist = () => { if (!editRef) Store.setDraft('enquiry', data); };
  const pick = (list, value) => (list.includes(value) ? value : null);

  function init() {
    if (editRef) {
      const e = Store.enquiry(editRef);
      if (!e) {
        heading.textContent = 'Enquiry not found.';
        root.innerHTML = states.empty({ title: `We could not find enquiry ${editRef}.`, body: 'Check the reference in My enquiries, or start a new enquiry.', actions: '<a class="cpx-btn" href="my-enquiries.html">My enquiries</a><a class="cpx-btn cpx-btn--ghost" href="leasing.html">Start a new enquiry</a>' });
        return;
      }
      if (e.status === 'withdrawn') {
        heading.textContent = 'This enquiry was withdrawn.';
        root.innerHTML = states.empty({ title: `Enquiry ${e.ref} is withdrawn.`, body: 'Withdrawn enquiries cannot be edited. Start a new one instead.', actions: '<a class="cpx-btn" href="leasing.html">Start a new enquiry</a><a class="cpx-btn cpx-btn--ghost" href="my-enquiries.html">My enquiries</a>' });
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
      if (params.get('tower')) data.tower = pick(TOWERS, params.get('tower')) || data.tower;
      if (params.get('timeline')) data.timeline = pick(TIMELINES, params.get('timeline')) || data.timeline;
      if (params.get('team')) data.team = params.get('team').replace(/[^\d]/g, '');
      const intent = params.get('intent');
      if (intent === 'viewing') data.topic = TOPICS[2];
      if (intent === 'technical-package') data.topic = TOPICS[1];
      if (data.units.length && !data.topic) data.topic = TOPICS[0];
    }
    render();
  }

  const stepper = () => `<ol class="cpx-steps" aria-label="Enquiry progress">${STEPS.map((label, i) => `<li class="${i < step ? 'is-done' : ''}" ${i === step ? 'aria-current="step"' : ''}><span>${i + 1}</span>${esc(label)}</li>`).join('')}</ol>`;
  const select = (id, label, list) => `<div class="cpx-field"><label for="${id}">${label}</label><select id="${id}" name="${id}">${list.map((v) => `<option ${v === data[id] ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></div>`;
  const input = (id, label, attrs = '', hint = '') => `<div class="cpx-field"><label for="${id}">${label}</label><input id="${id}" name="${id}" value="${esc(data[id])}" ${attrs}/>${hint ? `<p class="cpx-hint">${hint}</p>` : ''}</div>`;

  function requirementStep() {
    const shortlist = Store.shortlist().filter((id) => !data.units.includes(id));
    const chips = data.units.map((id) => Store.unit(id)).filter(Boolean);
    return `<fieldset class="cpx-fieldset"><legend>Units in this enquiry</legend>
        ${chips.length ? `<ul class="cpx-chip-list">${chips.map((u) => `<li class="cpx-unit-chip"><a href="space.html?id=${encodeURIComponent(u.id)}">${esc(unitName(u))}</a><button class="cpx-text-btn" type="button" data-drop-unit="${esc(u.id)}">Remove<span class="sr-only"> ${esc(unitShort(u))}</span></button></li>`).join('')}</ul>` : '<p class="cpx-hint">No specific units. That is fine: Leasing can suggest options from your requirement.</p>'}
        ${shortlist.length ? `<button class="cpx-btn cpx-btn--ghost" type="button" data-add-shortlist>Add ${shortlist.length} unit${shortlist.length > 1 ? 's' : ''} from my shortlist</button>` : ''}
      </fieldset>
      <fieldset class="cpx-fieldset" id="topic-fieldset"><legend>What should Leasing help with? (required)</legend>
        <div class="cpx-tiles cpx-tiles--topics">${TOPICS.map((t) => `<label class="cpx-tile"><input type="radio" name="topic" value="${esc(t)}" ${t === data.topic ? 'checked' : ''}/><span>${esc(t)}</span></label>`).join('')}</div>
        <p class="cpx-field-error" id="topic-error" hidden></p>
      </fieldset>
      <fieldset class="cpx-fieldset"><legend>Your requirement</legend><div class="cpx-form-grid">
        ${select('area', 'Required area', AREAS)}
        ${input('team', 'Team size', 'type="number" min="1" max="5000" inputmode="numeric" placeholder="e.g. 120"', 'Optional.')}
        ${select('tower', 'Preferred tower', TOWERS)}
        ${select('timeline', 'Target timing', TIMELINES)}
        <div class="cpx-field full"><label for="message">Anything else Leasing should know?</label><textarea id="message" name="message" rows="4" maxlength="1200">${esc(data.message)}</textarea></div>
      </div></fieldset>`;
  }

  function contactStep() {
    return `<fieldset class="cpx-fieldset"><legend>How can Leasing reach you?</legend><div class="cpx-form-grid">
      ${input('name', 'Full name (required)', 'autocomplete="name" required')}
      ${input('company', 'Company', 'autocomplete="organization"')}
      ${input('email', 'Work email (required)', 'type="email" autocomplete="email" required')}
      ${input('phone', 'Phone', 'type="tel" autocomplete="tel"', 'Optional. At least 8 digits.')}
      ${select('contactBy', 'Preferred contact', ['Email', 'Phone'])}
      <div class="cpx-field full"><label class="cpx-check cpx-check--plain"><input type="checkbox" id="consent" name="consent" ${data.consent ? 'checked' : ''}/><span>I agree that the leasing team may use these details to respond to my enquiry, as described in the <a href="privacy.html">privacy notice</a>. (required)</span></label></div>
    </div></fieldset>`;
  }

  function mailto() {
    const units = data.units.map((id) => Store.unit(id)).filter(Boolean).map(unitName);
    const lines = [`Topic: ${data.topic}`, `Units: ${units.join('; ') || 'None selected'}`, `Area: ${data.area}`, `Team size: ${data.team || 'n/a'}`, `Tower: ${data.tower}`, `Timing: ${data.timeline}`, `Name: ${data.name}`, `Company: ${data.company}`, `Email: ${data.email}`, `Phone: ${data.phone}`, `Notes: ${data.message}`];
    return `mailto:leasing@capitalplace.vn?subject=${encodeURIComponent(`Capital Place leasing enquiry: ${data.company || data.name || 'Website'}`)}&body=${encodeURIComponent(lines.join('\n'))}`;
  }

  function reviewStep() {
    const units = data.units.map((id) => Store.unit(id)).filter(Boolean);
    const row = (label, value, target) => `<div><dt>${label}</dt><dd>${value}</dd><dd class="cpx-review-edit"><button class="cpx-text-btn" type="button" data-goto="${target}">Change<span class="sr-only"> ${label.toLowerCase()}</span></button></dd></div>`;
    return `<div class="cpx-review"><h3 class="cpx-review-title">Check your enquiry</h3><dl class="cpx-review-list">
      ${row('Topic', esc(data.topic), 0)}
      ${row('Units', units.length ? units.map((u) => esc(unitName(u))).join('<br/>') : 'No specific units', 0)}
      ${row('Requirement', `${esc(data.area)}${data.team ? `, ${esc(data.team)} people` : ''}<br/>${esc(data.tower)}, ${esc(data.timeline.toLowerCase())}`, 0)}
      ${data.message ? row('Notes', esc(data.message), 0) : ''}
      ${row('Contact', `${esc(data.name)}${data.company ? `, ${esc(data.company)}` : ''}<br/>${esc(data.email)}${data.phone ? `<br/>${esc(data.phone)}` : ''}<br/>Prefers ${esc(data.contactBy.toLowerCase())}`, 1)}
    </dl>
    <p class="cpx-note">The leasing team replies within one business day. You can edit or withdraw this enquiry afterwards from My enquiries.</p>
    <div id="submit-error"></div></div>`;
  }

  function render() {
    const isLast = step === STEPS.length - 1;
    root.innerHTML = `${stepper()}<form class="cpx-wizard" id="enquiry-form" novalidate data-step="${step}">
      <h3 class="cpx-step-title" tabindex="-1">Step ${step + 1} of ${STEPS.length}: ${esc(STEPS[step])}</h3>
      ${[requirementStep, contactStep, reviewStep][step]()}
      <div class="cpx-wizard-nav">
        ${step > 0 ? '<button class="cpx-btn cpx-btn--ghost" type="button" data-back>Back</button>' : (editRef ? '<a class="cpx-btn cpx-btn--ghost" href="my-enquiries.html">Cancel editing</a>' : '<button class="cpx-btn cpx-btn--ghost" type="button" data-discard>Clear form</button>')}
        <button class="cp6-primary" type="submit" data-next>${isLast ? (editRef ? 'Save changes' : 'Submit enquiry') : 'Continue'}</button>
      </div></form>`;
    bind();
  }

  function collect() {
    const form = root.querySelector('#enquiry-form');
    if (step === 0) {
      data.topic = form.querySelector('input[name="topic"]:checked')?.value || '';
      ['area', 'team', 'tower', 'timeline', 'message'].forEach((k) => { data[k] = form.elements[k].value.trim(); });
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
      errorEl.textContent = data.topic ? '' : 'Choose what Leasing should help with.';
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
      toast(`Removed ${unitShort(Store.unit(id))} from this enquiry.`, { action: { label: 'Undo', onClick: () => { data.units.splice(index, 0, id); persist(); render(); } } });
    }));
    ['name', 'email', 'phone', 'team'].forEach((id) => form.elements[id]?.addEventListener('input', () => {
      const el = form.elements[id];
      const ok = id === 'team' ? (!el.value || (Number(el.value) >= 1 && Number(el.value) <= 5000)) : !validators[id](el.value);
      if (el.getAttribute('aria-invalid') === 'true' && ok) setFieldError(el, '');
    }));
    form.elements.consent?.addEventListener('change', (e) => { if (e.target.checked) setFieldError(e.target, ''); });
    form.querySelector('[data-add-shortlist]')?.addEventListener('click', () => { collect(); data.units = [...new Set([...data.units, ...Store.shortlist()])]; persist(); render(); toast('Shortlisted units added to this enquiry.'); });
    form.querySelector('[data-discard]')?.addEventListener('click', () => {
      const previous = JSON.parse(JSON.stringify(data));
      data = { units: [], topic: '', area: AREAS[0], team: '', tower: TOWERS[0], timeline: TIMELINES[0], message: '', name: '', company: '', email: '', phone: '', contactBy: 'Email', consent: false };
      Store.clearDraft('enquiry'); render();
      toast('Form cleared.', { action: { label: 'Undo', onClick: () => { data = previous; persist(); render(); } } });
    });
  }

  const focusTitle = () => root.querySelector('.cpx-step-title')?.focus();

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
    root.innerHTML = `<div class="cpx-confirm" data-state="confirmed" tabindex="-1">
      <p class="cpx-confirm-label">Reference</p>
      <p class="cpx-ref" data-ref="${esc(e.ref)}">${esc(e.ref)}</p>
      <h3 class="cpx-confirm-title">${editRef ? 'Thank you, your changes are saved.' : 'Thank you, we have your enquiry.'}</h3>
      <div class="cpx-honest" role="note"><strong>What happens next</strong><p>Your enquiry is saved under My enquiries. To speak with the leasing team, call <a href="tel:18009289">1800 9289</a> or email <a href="mailto:leasing@capitalplace.vn">leasing@capitalplace.vn</a> and quote your reference.</p></div>
      <div class="cpx-confirm-actions"><a class="cp6-primary" href="my-enquiries.html?ref=${encodeURIComponent(e.ref)}">View my enquiries</a><a class="cpx-btn" href="leasing.html?edit=${encodeURIComponent(e.ref)}">Edit enquiry</a><a class="cpx-btn cpx-btn--ghost" href="${esc(mailto())}">Prepare Leasing Email</a>${units ? `<a class="cpx-btn cpx-btn--ghost" href="tour.html?units=${encodeURIComponent(e.units.slice(0, Store.seed.maxTourUnits).join(','))}">Book a tour of these units</a>` : ''}</div>
    </div>`;
    root.querySelector('.cpx-confirm').focus();
  }

  init();
})();
