/* Spaces: the yard drawing and the list share one set of filters, kept in the address bar. */
(function () {
  'use strict';
  const { Store, SEED, esc, unitRow, states, load, toast } = window.KY;
  const form = document.getElementById('unit-filters');
  const results = document.getElementById('unit-results');
  const count = document.getElementById('unit-count');
  if (!form || !results) return;

  const FIELDS = ['team', 'building', 'size', 'rent', 'ready', 'sort'];
  const F = SEED.filters;
  const ORDER = SEED.buildings.map((b) => b.name);
  let units = [];
  let loaded = false;

  const yard = KilnYard.mount(document.querySelector('[data-yard]'), {
    tabs: document.querySelector('.tabs'),
    onPick: (id) => { location.href = `space.html?id=${encodeURIComponent(id)}`; }
  });

  function readParams() {
    const params = new URLSearchParams(location.search);
    FIELDS.forEach((name) => {
      const value = params.get(name) || '';
      const select = form.elements[name];
      select.value = [...select.options].some((o) => o.value === value) ? value : (name === 'sort' ? 'building' : '');
    });
  }
  const current = () => Object.fromEntries(FIELDS.map((name) => [name, form.elements[name].value]));

  function writeParams() {
    const params = new URLSearchParams(location.search);
    const values = current();
    FIELDS.forEach((name) => {
      if (values[name] && !(name === 'sort' && values[name] === 'building')) params.set(name, values[name]);
      else params.delete(name);
    });
    params.delete('simulate');
    params.delete('demo');
    const query = params.toString();
    history.replaceState(null, '', `${location.pathname}${query ? `?${query}` : ''}${location.hash}`);
    Store.setLastSearch(query);
  }

  function apply(list, f) {
    const size = F.sizes.find((s) => s.value === f.size);
    const ready = F.ready.find((r) => r.value === f.ready);
    const out = list.filter((u) => {
      if (!SEED.fits(Number(f.team), u.desks)) return false;
      if (f.building && u.building !== f.building) return false;
      if (size && (u.areaSqm < size.min || u.areaSqm > size.max)) return false;
      if (f.rent && u.rentUsd > Number(f.rent)) return false;
      if (ready && (ready.until ? u.ready > ready.until : !Store.isReadyNow(u))) return false;
      return true;
    });
    const sorters = {
      building: (a, b) => ORDER.indexOf(a.building) - ORDER.indexOf(b.building) || a.level - b.level || a.number.localeCompare(b.number),
      'size-asc': (a, b) => a.areaSqm - b.areaSqm,
      'size-desc': (a, b) => b.areaSqm - a.areaSqm,
      'rent-asc': (a, b) => a.rentUsd - b.rentUsd || a.areaSqm - b.areaSqm,
      ready: (a, b) => a.ready.localeCompare(b.ready) || a.areaSqm - b.areaSqm
    };
    return out.sort(sorters[f.sort] || sorters.building);
  }

  function render() {
    if (!loaded) return;
    const f = current();
    const list = apply(units, f);
    const filtered = FIELDS.slice(0, 5).some((k) => f[k]);
    count.textContent = filtered ? `${list.length} of ${units.length} spaces fit` : `${units.length} spaces to let`;
    form.querySelector('[data-reset-filters]').disabled = !filtered && f.sort === 'building';
    yard.light(list.map((u) => u.id));
    const shown = document.querySelector('.bld.show')?.dataset.b;
    if (list.length && !list.some((u) => u.buildingId === shown)) yard.show(list[0].buildingId);
    if (!list.length) {
      results.innerHTML = states.empty({
        title: 'No space fits all of that.',
        body: 'Try a wider size, a higher rent or a later date. You can also tell us what you need.',
        actions: '<button class="btn ink" type="button" data-reset-filters-empty>Reset filters</button><a class="btn line" href="enquire.html">Tell us what you need</a>'
      });
      results.querySelector('[data-reset-filters-empty]').addEventListener('click', reset);
      return;
    }
    results.innerHTML = `<ul class="ky-units">${list.map(unitRow).join('')}</ul>`;
  }

  function reset() {
    FIELDS.forEach((name) => { form.elements[name].value = name === 'sort' ? 'building' : ''; });
    writeParams();
    render();
    toast('Filters reset. Every space is lit again.');
    form.elements.team.focus();
  }

  form.addEventListener('change', () => { writeParams(); render(); });
  form.addEventListener('submit', (event) => event.preventDefault());
  form.querySelector('[data-reset-filters]').addEventListener('click', reset);

  readParams();
  Store.setLastSearch(new URLSearchParams(location.search).toString());
  load(results, {
    loading: states.loading('Loading spaces'),
    task: () => Store.loadUnits(),
    errorRetryLabel: 'Load the spaces again',
    onStart: () => { count.textContent = 'Loading spaces…'; },
    onError: () => { count.textContent = 'The spaces could not be loaded.'; },
    render: (list) => { units = list; loaded = true; render(); }
  });
})();
