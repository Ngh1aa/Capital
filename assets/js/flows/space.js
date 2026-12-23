/* One space: space.html?id=K-201, with loading, not-found and error states. */
(function () {
  'use strict';
  const { Store, SEED, esc, fmt, unitName, readyLabel, states, load, saveButton } = window.KY;
  const root = document.getElementById('space-detail');
  if (!root) return;
  const title = document.getElementById('space-title');
  const lead = document.getElementById('space-lead');
  const back = document.getElementById('space-back');
  const id = (new URLSearchParams(location.search).get('id') || '').trim();
  const last = Store.lastSearch();
  if (back) back.href = `spaces.html${last ? `?${last}` : ''}#list`;

  function similar(unit) {
    return Store.units().filter((u) => u.id !== unit.id).sort((a, b) => Math.abs(a.desks - unit.desks) - Math.abs(b.desks - unit.desks)).slice(0, 3);
  }

  function renderUnit(unit) {
    const b = KilnYard.building(unit.buildingId);
    title.textContent = unitName(unit);
    lead.textContent = `${unit.wholeFloor ? 'The whole' : 'Part of the'} ${unit.floor.toLowerCase()} of ${unit.building}, for up to ${unit.desks} desks.`;
    document.title = `${unitName(unit)} | Kilnyard`;
    root.innerHTML = `<div class="ky-detail" data-state="ready" data-unit="${esc(unit.id)}">
      <div class="ky-detail-main">
        <figure class="ky-shot ky-shot--big">${SEED.photo(unit.photo, { sizes: '(max-width:900px) 100vw, 62vw', eager: true, crop: unit.crop })}</figure>
        <figure class="ky-plan">${KilnYard.plan(unit)}<figcaption>Example layout with ${unit.desks} desks. Green lines are windows, red squares are the brick posts.</figcaption></figure>
      </div>
      <div class="ky-detail-side">
        <p class="ky-price"><strong class="num">US$${unit.rentUsd}</strong> per m² per month</p>
        <p class="ky-price-note">${fmt.money(Store.estMonthlyUsd(unit))} per month with the US$${SEED.serviceChargeUsd} service charge. VAT is extra.</p>
        <dl class="ky-specs">
          <div><dt>Area</dt><dd>${fmt.area(unit.areaSqm)}</dd></div>
          <div><dt>Desks</dt><dd>up to ${unit.desks}</dd></div>
          <div><dt>Ready</dt><dd>${esc(Store.isReadyNow(unit) ? 'Now' : fmt.date(unit.ready))}</dd></div>
          <div><dt>Condition</dt><dd>${esc(unit.condition)}</dd></div>
          <div><dt>Outlook</dt><dd>${esc(unit.outlook)}</dd></div>
          <div><dt>Can be split</dt><dd>${unit.divisible ? 'Yes, in two' : 'No'}</dd></div>
        </dl>
        <div class="ky-detail-actions"><a class="btn" href="tour.html?units=${encodeURIComponent(unit.id)}">Book a tour</a><a class="btn line" href="enquire.html?units=${encodeURIComponent(unit.id)}">Ask about it</a>${saveButton(unit)}</div>
      </div>
      <div class="ky-where"><div class="ky-shot">${SEED.photo(b.photo, { sizes: '(max-width:900px) 100vw, 62vw' })}</div>
        <div><div class="ky-where-key">${KilnYard.elevation(b, { lit: [unit.id], label: `${b.name} with ${unit.number} lit` })}</div><h2>Where it is</h2><p class="lead">In the drawing, the lit windows are yours. ${esc(unit.outlook === 'Roof lights' ? 'Daylight also comes through the sawtooth roof.' : `They look out over the ${unit.outlook.toLowerCase()}.`)}</p><p><a class="more" href="buildings.html#${b.slug}">More about ${esc(b.name)}</a></p></div></div>
      <div class="ky-similar"><h2>Similar spaces</h2><ul>${similar(unit).map((u) => `<li><a href="space.html?id=${encodeURIComponent(u.id)}"><b>${esc(unitName(u))}</b><span>up to ${u.desks} desks</span><span>${fmt.area(u.areaSqm)}</span><span>${esc(readyLabel(u))}</span></a></li>`).join('')}</ul></div>
    </div>`;
  }

  if (!id) {
    title.textContent = 'Choose a space';
    lead.textContent = '';
    root.innerHTML = states.empty({ title: 'No space chosen.', body: 'Pick a space from the drawing of the yard to see its plan, rent and ready date.', actions: '<a class="btn ink" href="spaces.html">Find a space</a>' });
    return;
  }

  load(root, {
    loading: states.loading('Loading the space'),
    task: () => Store.loadUnit(id),
    errorRetryLabel: 'Load it again',
    render: (unit) => {
      if (unit) { renderUnit(unit); return; }
      title.textContent = 'Space not found';
      lead.textContent = '';
      document.title = 'Space not found | Kilnyard';
      root.innerHTML = states.empty({ title: `We could not find “${id}”.`, body: 'The link may be mistyped, or the space may be let.', actions: '<a class="btn ink" href="spaces.html">See all spaces</a><a class="btn line" href="enquire.html">Ask us</a>' });
      root.firstElementChild.dataset.state = 'not-found';
    }
  });
})();
