/* Space detail: space.html?id=UNIT with loading, not-found and error states. */
(function () {
  'use strict';
  const { Store, esc, fmt, unitName, unitShort, readyLabel, states, load, saveButton } = window.CP;
  const root = document.getElementById('space-detail');
  if (!root) return;
  const title = document.getElementById('space-title');
  const kicker = document.getElementById('space-kicker');
  const back = document.getElementById('space-back');
  const id = (new URLSearchParams(location.search).get('id') || '').trim();

  const last = Store.lastSearch();
  if (back) back.href = `availability.html${last ? `?${last}` : ''}#units`;

  const ZONES = {
    full: [[18, 18, 364, 224]],
    north: [[18, 18, 364, 74]],
    south: [[18, 168, 364, 74]],
    east: [[258, 18, 124, 224]],
    west: [[18, 18, 124, 224]],
    ne: [[204, 18, 178, 74]],
    sw: [[18, 168, 178, 74]]
  };

  function planSvg(unit) {
    const rects = (ZONES[unit.zone] || ZONES.full)
      .map(([x, y, w, h]) => `<rect class="cpx-plan-zone" x="${x}" y="${y}" width="${w}" height="${h}"/>`).join('');
    const grid = [80, 140, 200, 260, 320].map((x) => `<line class="cpx-plan-grid" x1="${x}" y1="18" x2="${x}" y2="242"/>`).join('')
      + [80, 130, 180].map((y) => `<line class="cpx-plan-grid" x1="18" y1="${y}" x2="382" y2="${y}"/>`).join('');
    return `<svg class="cpx-plan-svg" viewBox="0 0 400 260" role="img" aria-labelledby="plan-title plan-desc">
      <title id="plan-title">Indicative plan for ${esc(unitName(unit))}</title>
      <desc id="plan-desc">Typical floor plate with the central core. The highlighted area marks the approximate ${esc(unit.zone === 'full' ? 'whole floor' : `${unit.zone} side`)} position of this ${esc(fmt.area(unit.areaSqm))} unit.</desc>
      <rect class="cpx-plan-plate" x="18" y="18" width="364" height="224"/>${grid}${rects}
      <rect class="cpx-plan-core" x="150" y="95" width="100" height="70"/>
      <text class="cpx-plan-label" x="200" y="134" text-anchor="middle">Core</text>
      <text class="cpx-plan-north" x="372" y="12" text-anchor="end">N ↑</text>
    </svg>`;
  }

  function renderUnit(unit) {
    title.textContent = `${unitShort(unit)}.`;
    kicker.textContent = `${unit.tower}, unit ${unit.id}`;
    document.title = `${unitName(unit)} | Capital Place Hanoi`;
    const ready = Store.isReadyNow(unit);
    root.innerHTML = `<div class="cpx-detail" data-state="ready" data-unit="${esc(unit.id)}">
      <figure class="cpx-plan">${planSvg(unit)}
        <figcaption>Indicative plan. The highlight shows the approximate position on a typical 1,847 m² plate. <a href="assets/images/official/floor-standard.png" target="_blank" rel="noopener">Open the published reference plan</a></figcaption>
      </figure>
      <div class="cpx-detail-side">
        <div class="cpx-detail-status"><span class="cpx-chip ${ready ? 'is-positive' : ''}">${esc(readyLabel(unit))}</span><span class="cpx-chip">${esc(unit.tower)}</span></div>
        <p class="cpx-price"><small>From</small> <strong>US$${unit.rentUsd}</strong> per m² per month</p>
        <p class="cpx-price-note">Indicative asking rent, confirmed by the leasing team. Excludes service charge and VAT.</p>
        <dl class="cpx-specs cpx-specs--detail">
          <div><dt>Area</dt><dd>${fmt.area(unit.areaSqm)}</dd></div>
          <div><dt>Indicative monthly cost</dt><dd>from ${fmt.money(Store.estMonthlyUsd(unit))}</dd></div>
          <div><dt>Ready date</dt><dd>${fmt.date(unit.ready)}</dd></div>
          <div><dt>Condition</dt><dd>${esc(unit.condition)}</dd></div>
          <div><dt>Outlook</dt><dd>${esc(unit.view)}</dd></div>
          <div><dt>Workstations</dt><dd>about ${unit.workstations}</dd></div>
          <div><dt>Divisible</dt><dd>${unit.divisible ? 'Yes, on request' : 'No'}</dd></div>
          <div><dt>Floor</dt><dd>Level ${unit.floor} of 37</dd></div>
        </dl>
        <div class="cpx-detail-actions">
          <a class="cp6-primary" href="tour.html?units=${encodeURIComponent(unit.id)}">Book a tour</a>
          <a class="cpx-btn" href="leasing.html?units=${encodeURIComponent(unit.id)}">Enquire</a>
          ${saveButton(unit)}
        </div>
        <p class="cpx-note">Figures are indicative and do not constitute an offer. The leasing team confirms current floors, terms and timing.</p>
      </div>
    </div>`;
  }

  if (!id) {
    title.textContent = 'Choose a unit.';
    root.innerHTML = states.empty({
      title: 'No unit selected.',
      body: 'Open a unit from Availability to see its plan, specification, indicative rent and next steps.',
      actions: '<a class="cpx-btn" href="availability.html#units">Browse units</a>'
    });
    return;
  }

  load(root, {
    loading: states.loading('Loading unit'),
    task: () => Store.loadUnit(id),
    errorRetryLabel: 'Reload unit',
    render: (unit) => {
      if (!unit) {
        title.textContent = 'Unit not found.';
        document.title = 'Unit not found | Capital Place Hanoi';
        root.innerHTML = states.empty({
          title: `We could not find unit “${id}”.`,
          body: 'The link may be mistyped, or the unit is no longer available.',
          actions: `<a class="cpx-btn" href="availability.html#units">Browse all units</a><a class="cpx-btn cpx-btn--ghost" href="leasing.html">Ask Leasing</a>`
        });
        root.firstElementChild.dataset.state = 'not-found';
        return;
      }
      renderUnit(unit);
    }
  });
})();
