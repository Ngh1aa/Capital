/* Home: the yard is the menu. Choose a team size, then a lit space. */
(function () {
  'use strict';
  const { Store, SEED, esc, fmt, unitName } = window.KY;
  const root = document.querySelector('[data-yard]');
  const team = document.getElementById('team');
  const $ = (s) => document.querySelector(s);
  const ready = (u) => (Store.isReadyNow(u) ? 'Now' : fmt.date(u.ready));

  function choose(id) {
    const u = Store.unit(id);
    yard.select(id);
    $('[data-name]').textContent = unitName(u);
    $('[data-floor]').textContent = `${u.floor}, up to ${u.desks} desks`;
    $('[data-m2]').textContent = fmt.area(u.areaSqm);
    $('[data-rent]').textContent = fmt.rentShort(u.rentUsd);
    $('[data-month]').textContent = fmt.money(Store.estMonthlyUsd(u));
    $('[data-ready]').textContent = ready(u);
    $('[data-open]').href = `space.html?id=${encodeURIComponent(id)}`;
  }
  const yard = KilnYard.mount(root, { tabs: $('.tabs'), onPick: choose });
  const fitting = () => Store.units().filter((u) => SEED.fits(Number(team.value), u.desks));

  function apply(first) {
    const ok = fitting();
    yard.light(ok.map((u) => u.id));
    $('[data-count-line]').textContent = Number(team.value) ? `${ok.length} of ${Store.units().length} spaces fit. They stay lit below.` : `All ${Store.units().length} spaces to let are lit below.`;
    const best = first ? Store.unit('K-201') : ok[0];
    choose(best.id);
    yard.show(best.buildingId);
  }
  team.addEventListener('change', () => apply(false));
  root.addEventListener('yard:tab', (event) => { const u = fitting().find((x) => x.buildingId === event.detail); if (u) choose(u.id); });
  apply(true);

  $('[data-ledger]').innerHTML = Store.units().filter(Store.isReadyNow).map((u) => `<a href="space.html?id=${u.id}"><b>${esc(unitName(u))}</b><span>${u.floor}</span><span>${u.desks} desks</span><span>${fmt.area(u.areaSqm)}</span><span>${fmt.rentShort(u.rentUsd)}</span><svg width="20" height="14" fill="none" stroke-width="2.5" aria-hidden="true"><path d="M0 7h18M12 1l6 6-6 6"/></svg></a>`).join('');
})();
