/* Availability: filter, sort, count, empty/loading/error states, URL-synced filters. */
(function () {
  'use strict';
  const { Store, SEED, esc, unitCard, states, load, toast } = window.CP;
  const form = document.getElementById('unit-filters');
  const results = document.getElementById('unit-results');
  const count = document.getElementById('unit-count');
  if (!form || !results) return;

  const FIELDS = ['tower', 'zone', 'size', 'rent', 'ready', 'sort'];
  const F = SEED.filters;
  const fill = (name, options) => {
    const select = form.elements[name];
    options.forEach((o) => select.insertAdjacentHTML('beforeend', `<option value="${esc(o.value)}">${esc(o.label)}</option>`));
  };
  fill('zone', F.zones); fill('size', F.sizes); fill('rent', F.rents); fill('ready', F.ready); fill('sort', F.sorts);

  let units = [];
  let loaded = false;

  function readParams() {
    const params = new URLSearchParams(location.search);
    FIELDS.forEach((name) => {
      const value = params.get(name) || '';
      const select = form.elements[name];
      select.value = [...select.options].some((o) => o.value === value) ? value : (name === 'sort' ? 'floor' : '');
    });
  }

  function current() {
    const out = {};
    FIELDS.forEach((name) => { out[name] = form.elements[name].value; });
    return out;
  }

  function writeParams() {
    const params = new URLSearchParams(location.search);
    const values = current();
    FIELDS.forEach((name) => {
      if (values[name] && !(name === 'sort' && values[name] === 'floor')) params.set(name, values[name]);
      else params.delete(name);
    });
    params.delete('simulate');
    params.delete('demo');
    const query = params.toString();
    history.replaceState(null, '', `${location.pathname}${query ? `?${query}` : ''}${location.hash}`);
    Store.setLastSearch(query);
  }

  function apply(list, f) {
    const zone = F.zones.find((z) => z.value === f.zone);
    const size = F.sizes.find((s) => s.value === f.size);
    const today = Store.todayISO();
    const out = list.filter((u) => {
      if (f.tower && u.tower !== f.tower) return false;
      if (zone && (u.floor < zone.min || u.floor > zone.max)) return false;
      if (size && (u.areaSqm < size.min || u.areaSqm > size.max)) return false;
      if (f.rent && u.rentUsd > Number(f.rent)) return false;
      if (f.ready === 'now' && u.ready > today) return false;
      if (f.ready && f.ready !== 'now' && u.ready > f.ready) return false;
      return true;
    });
    const sorters = {
      floor: (a, b) => a.floor - b.floor || a.tower.localeCompare(b.tower),
      'size-asc': (a, b) => a.areaSqm - b.areaSqm,
      'size-desc': (a, b) => b.areaSqm - a.areaSqm,
      'rent-asc': (a, b) => a.rentUsd - b.rentUsd || a.areaSqm - b.areaSqm,
      'rent-desc': (a, b) => b.rentUsd - a.rentUsd || a.areaSqm - b.areaSqm,
      ready: (a, b) => a.ready.localeCompare(b.ready)
    };
    return out.sort(sorters[f.sort] || sorters.floor);
  }

  function activeCount(f) { return ['tower', 'zone', 'size', 'rent', 'ready'].filter((k) => f[k]).length; }

  function render() {
    if (!loaded) return;
    const f = current();
    const list = apply(units, f);
    const active = activeCount(f);
    count.textContent = `${list.length} of ${units.length} units${active ? `, ${active} filter${active > 1 ? 's' : ''} applied` : ''}`;
    form.querySelector('[data-reset-filters]').disabled = active === 0 && f.sort === 'floor';
    if (!list.length) {
      results.innerHTML = states.empty({
        title: 'No units match these filters.',
        body: 'Widen the size, rent or ready date, or reset the filters. The leasing team can also check options that are not listed here.',
        actions: '<button class="cpx-btn" type="button" data-reset-filters-empty>Reset filters</button><a class="cpx-btn cpx-btn--ghost" href="#requirement">Describe your requirement</a>'
      });
      results.querySelector('[data-reset-filters-empty]').addEventListener('click', reset);
      return;
    }
    results.innerHTML = `<div class="cpx-unit-grid">${list.map(unitCard).join('')}</div>`;
  }

  function reset() {
    FIELDS.forEach((name) => { form.elements[name].value = name === 'sort' ? 'floor' : ''; });
    writeParams();
    render();
    toast('Filters reset. Showing all units.');
    form.elements.tower.focus();
  }

  form.addEventListener('change', () => { writeParams(); render(); });
  form.addEventListener('submit', (event) => event.preventDefault());
  form.querySelector('[data-reset-filters]').addEventListener('click', reset);

  readParams();
  Store.setLastSearch(new URLSearchParams(location.search).toString());
  load(results, {
    loading: states.skeleton(3),
    task: () => Store.loadUnits(),
    errorRetryLabel: 'Reload units',
    onStart: () => { count.textContent = 'Loading units…'; },
    onError: () => { count.textContent = 'Units could not be loaded.'; },
    render: (list) => { units = list; loaded = true; render(); }
  });
})();
