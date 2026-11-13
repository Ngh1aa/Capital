/* Capital Place client store.
   All user data lives in sessionStorage (this browser tab only), seeded from
   assets/capital-demo-data.js. Nothing is transmitted anywhere.
   Demo tools (reset, simulated failures) are only active in demo mode:
   ?demo=1 turns it on for the tab, ?demo=0 turns it off. */
(function (global) {
  'use strict';

  const SEED = global.CAPITAL_DEMO_SEED;
  if (!SEED) throw new Error('Capital prototype seed missing: load assets/capital-demo-data.js first.');

  const KEY = SEED.storageKey;
  const DEMO_KEY = 'capital-demo-mode';
  let demoMemory = false;
  function readDemo() { try { return global.sessionStorage.getItem(DEMO_KEY) === '1'; } catch (_) { return demoMemory; } }
  function writeDemo(on) {
    demoMemory = Boolean(on);
    try { if (on) global.sessionStorage.setItem(DEMO_KEY, '1'); else global.sessionStorage.removeItem(DEMO_KEY); } catch (_) {}
  }
  (function syncDemoFromUrl() {
    const flag = new URLSearchParams(global.location.search).get('demo');
    if (flag === '1') writeDemo(true);
    else if (flag === '0') writeDemo(false);
  })();
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const listeners = new Set();
  let memory = null; // fallback when sessionStorage is blocked

  function read() {
    let raw = null;
    try { raw = global.sessionStorage.getItem(KEY); } catch (_) { raw = memory; }
    if (!raw) return clone(SEED.initialState);
    try {
      const parsed = JSON.parse(raw);
      return Object.assign(clone(SEED.initialState), parsed, {
        settings: Object.assign({}, SEED.initialState.settings, parsed.settings || {})
      });
    } catch (_) {
      return clone(SEED.initialState);
    }
  }

  function write(state) {
    const raw = JSON.stringify(state);
    try { global.sessionStorage.setItem(KEY, raw); } catch (_) { memory = raw; }
    listeners.forEach((fn) => { try { fn(state); } catch (error) { console.warn(error); } });
    return state;
  }

  function update(mutator) {
    const state = read();
    const result = mutator(state);
    write(state);
    return result;
  }

  const unitsById = new Map(SEED.units.map((unit) => [unit.id, unit]));
  const todayISO = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  function makeRef(prefix) {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    const bytes = new Uint8Array(6);
    (global.crypto || {}).getRandomValues ? global.crypto.getRandomValues(bytes) : bytes.forEach((_, i) => { bytes[i] = Math.floor(Math.random() * 256); });
    bytes.forEach((b) => { out += alphabet[b % alphabet.length]; });
    return `${prefix}-${out}`;
  }

  /* Simulated network round-trip: shows loading states, and (in demo mode only)
     fails once when the failed-request switch is on, so error/retry paths can be tested. */
  function simulate(label, ms) {
    const wait = typeof ms === 'number' ? ms : SEED.latencyMs;
    return new Promise((resolve, reject) => {
      global.setTimeout(() => {
        const state = read();
        if (state.settings.failNext && readDemo()) {
          state.settings.failNext = false;
          write(state);
          const error = new Error(`We could not finish ${label}. Nothing was lost, please try again.`);
          error.simulated = true;
          reject(error);
          return;
        }
        resolve();
      }, wait);
    });
  }

  const Store = {
    seed: SEED,
    todayISO,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    snapshot: read,

    /* Units (read-only demo inventory) */
    units() { return SEED.units.slice(); },
    unit(id) { return unitsById.get(id) || null; },
    isReadyNow(unit) { return unit.ready <= todayISO(); },
    estMonthlyUsd(unit) { return Math.round(unit.areaSqm * (unit.rentUsd + SEED.serviceChargeUsd)); },
    loadUnits() { return simulate('loading units').then(() => Store.units()); },
    loadUnit(id) { return simulate('loading this unit').then(() => Store.unit(id)); },

    /* Shortlist */
    shortlist() { return read().shortlist.filter((id) => unitsById.has(id)); },
    isSaved(id) { return read().shortlist.includes(id); },
    save(id) {
      if (!unitsById.has(id)) return { ok: false, reason: 'unknown' };
      return update((state) => {
        if (state.shortlist.includes(id)) return { ok: true, already: true };
        if (state.shortlist.length >= SEED.maxShortlist) return { ok: false, reason: 'full' };
        state.shortlist.push(id);
        return { ok: true };
      });
    },
    unsave(id) {
      return update((state) => {
        const index = state.shortlist.indexOf(id);
        if (index > -1) state.shortlist.splice(index, 1);
        return index;
      });
    },
    restoreShortlist(ids) { return update((state) => { state.shortlist = ids.filter((id) => unitsById.has(id)).slice(0, SEED.maxShortlist); }); },
    insertShortlist(id, index) {
      return update((state) => {
        if (state.shortlist.includes(id) || !unitsById.has(id)) return;
        state.shortlist.splice(Math.max(0, Math.min(index, state.shortlist.length)), 0, id);
      });
    },
    clearShortlist() { return update((state) => { const previous = state.shortlist.slice(); state.shortlist = []; return previous; }); },

    /* Tours */
    tours() { return read().tours.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)); },
    tour(ref) { return read().tours.find((t) => t.ref === ref) || null; },
    tourDates() {
      const out = [];
      const d = new Date();
      d.setHours(12, 0, 0, 0);
      while (out.length < SEED.tour.daysAhead) {
        d.setDate(d.getDate() + 1);
        const day = d.getDay();
        if (day === 0 || day === 6) continue;
        out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
      }
      return out;
    },
    slotsFor(date, ignoreRef) {
      const dayOfMonth = Number(date.slice(8, 10));
      const own = read().tours.filter((t) => t.status === 'booked' && t.date === date && t.ref !== ignoreRef).map((t) => t.time);
      return SEED.tour.times.map((time, i) => {
        const residue = (dayOfMonth + i * 3) % SEED.tour.times.length;
        const takenByOthers = SEED.tour.takenResidues.includes(residue);
        const takenByYou = own.includes(time);
        return { time, available: !takenByOthers && !takenByYou, reason: takenByYou ? 'Your other tour' : (takenByOthers ? 'Taken' : '') };
      });
    },
    submitTour(data, ref) {
      return simulate(ref ? 'rescheduling your tour' : 'booking your tour', 700).then(() => update((state) => {
        const now = new Date().toISOString();
        if (ref) {
          const tour = state.tours.find((t) => t.ref === ref);
          if (!tour) throw new Error('This tour no longer exists in this tab.');
          Object.assign(tour, data, { status: 'booked', updatedAt: now, history: (tour.history || []).concat([{ at: now, action: 'Rescheduled' }]) });
          return clone(tour);
        }
        const tour = Object.assign({ ref: makeRef('CPT'), status: 'booked', createdAt: now, updatedAt: now, history: [{ at: now, action: 'Requested' }] }, data);
        state.tours.push(tour);
        return clone(tour);
      }));
    },
    cancelTour(ref) {
      return simulate('cancelling your tour').then(() => update((state) => {
        const tour = state.tours.find((t) => t.ref === ref);
        if (!tour) throw new Error('Tour not found.');
        const now = new Date().toISOString();
        tour.status = 'cancelled';
        tour.updatedAt = now;
        tour.history = (tour.history || []).concat([{ at: now, action: 'Cancelled' }]);
        return clone(tour);
      }));
    },

    /* Enquiries */
    enquiries() { return read().enquiries.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)); },
    enquiry(ref) { return read().enquiries.find((e) => e.ref === ref) || null; },
    submitEnquiry(data, ref) {
      return simulate(ref ? 'updating your enquiry' : 'submitting your enquiry', 700).then(() => update((state) => {
        const now = new Date().toISOString();
        if (ref) {
          const enquiry = state.enquiries.find((e) => e.ref === ref);
          if (!enquiry) throw new Error('This enquiry no longer exists in this tab.');
          if (enquiry.status === 'withdrawn') throw new Error('A withdrawn enquiry cannot be edited.');
          Object.assign(enquiry, data, { status: 'submitted', updatedAt: now, history: (enquiry.history || []).concat([{ at: now, action: 'Edited' }]) });
          return clone(enquiry);
        }
        const enquiry = Object.assign({ ref: makeRef('CPE'), status: 'submitted', createdAt: now, updatedAt: now, history: [{ at: now, action: 'Submitted' }] }, data);
        state.enquiries.push(enquiry);
        return clone(enquiry);
      }));
    },
    withdrawEnquiry(ref) {
      return simulate('withdrawing your enquiry').then(() => update((state) => {
        const enquiry = state.enquiries.find((e) => e.ref === ref);
        if (!enquiry) throw new Error('Enquiry not found.');
        const now = new Date().toISOString();
        enquiry.status = 'withdrawn';
        enquiry.updatedAt = now;
        enquiry.history = (enquiry.history || []).concat([{ at: now, action: 'Withdrawn' }]);
        return clone(enquiry);
      }));
    },

    /* Settings, drafts and reset */
    demoMode: readDemo,
    setDemoMode: writeDemo,
    failNext() { return Boolean(read().settings.failNext); },
    setFailNext(on) { return update((state) => { state.settings.failNext = Boolean(on); }); },
    lastSearch() { return read().lastSearch || ''; },
    setLastSearch(query) { return update((state) => { state.lastSearch = query; }); },
    draft(name) { try { return JSON.parse(global.sessionStorage.getItem(`${KEY}:draft:${name}`) || 'null'); } catch (_) { return null; } },
    setDraft(name, value) { try { global.sessionStorage.setItem(`${KEY}:draft:${name}`, JSON.stringify(value)); } catch (_) {} },
    clearDraft(name) { try { global.sessionStorage.removeItem(`${KEY}:draft:${name}`); } catch (_) {} },
    reset() {
      try {
        Object.keys(global.sessionStorage).filter((key) => key.startsWith(KEY)).forEach((key) => global.sessionStorage.removeItem(key));
      } catch (_) { memory = null; }
      return write(clone(SEED.initialState));
    }
  };

  global.CapitalStore = Store;
})(window);
