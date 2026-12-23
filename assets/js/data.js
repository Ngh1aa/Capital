/* Kilnyard: the one data file. Every unit, rent, date and figure is invented for this concept.
   `ready` is months from today (0 = now), so the site never goes stale. */
(function (global) {
  'use strict';
  const readyDate = (months) => {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth() + months, 1, 12);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  };
  const endOfMonth = (months) => {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth() + months + 1, 0, 12);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  /* Floors run top to bottom. A row lists [unit id or '', number of window bays]. */
  const buildings = [
    { id: 'K', slug: 'kiln-house', name: 'Kiln House', bays: 6, roof: 'gable', chimney: true, rows: [[['K-201', 6]], [['K-101', 2], ['', 2], ['K-103', 2]], [['K-G01', 3], ['', 3]]] },
    { id: 'D', slug: 'drying-hall', name: 'Drying Hall', bays: 9, roof: 'saw', rows: [[['D-101', 3], ['', 3], ['D-103', 3]], [['D-G01', 5], ['', 4]]] },
    { id: 'C', slug: 'clay-store', name: 'Clay Store', bays: 4, roof: 'flat', rows: [[['C-301', 4]], [['', 2], ['C-202', 2]], [['C-101', 4]], [['', 4]]] },
    { id: 'P', slug: 'pattern-shop', name: 'Pattern Shop', bays: 4, roof: 'twin', rows: [[['', 2], ['P-102', 2]], [['P-G01', 4]]] }
  ];

  const units = [
    { id: 'K-G01', areaSqm: 286, desks: 28, rentUsd: 19, months: 0, condition: 'Fitted', outlook: 'Courtyard', divisible: false },
    { id: 'K-101', areaSqm: 214, desks: 20, rentUsd: 21, months: 0, condition: 'Fitted', outlook: 'Courtyard', divisible: false },
    { id: 'K-103', areaSqm: 330, desks: 32, rentUsd: 22, months: 0, condition: 'Fitted', outlook: 'Canal', divisible: false },
    { id: 'K-201', areaSqm: 760, desks: 72, rentUsd: 24, months: 3, condition: 'Open floor', outlook: 'Canal and courtyard', divisible: true },
    { id: 'D-G01', areaSqm: 920, desks: 86, rentUsd: 18, months: 4, condition: 'Open floor', outlook: 'Courtyard', divisible: true },
    { id: 'D-101', areaSqm: 398, desks: 38, rentUsd: 20, months: 1, condition: 'Open floor', outlook: 'Roof lights', divisible: false },
    { id: 'D-103', areaSqm: 455, desks: 44, rentUsd: 20, months: 2, condition: 'Part fitted', outlook: 'Roof lights', divisible: false },
    { id: 'C-101', areaSqm: 512, desks: 50, rentUsd: 21, months: 3, condition: 'Part fitted', outlook: 'Courtyard', divisible: true },
    { id: 'C-202', areaSqm: 180, desks: 16, rentUsd: 22, months: 0, condition: 'Fitted', outlook: 'Canal', divisible: false },
    { id: 'C-301', areaSqm: 640, desks: 62, rentUsd: 24, months: 5, condition: 'Fitted', outlook: 'Canal', divisible: false },
    { id: 'P-G01', areaSqm: 870, desks: 82, rentUsd: 18, months: 6, condition: 'Open floor', outlook: 'Courtyard', divisible: true },
    { id: 'P-102', areaSqm: 240, desks: 22, rentUsd: 21, months: 0, condition: 'Fitted', outlook: 'Courtyard', divisible: false }
  ].map((u) => {
    const b = buildings.find((x) => x.id === u.id[0]);
    const code = u.id.split('-')[1];
    const level = code[0] === 'G' ? 0 : Number(code[0]);
    const span = b.rows.flat().find(([id]) => id === u.id)[1];
    return Object.assign(u, { building: b.name, buildingId: b.id, number: code, level, floor: ['Ground floor', 'First floor', 'Second floor', 'Third floor'][level], bays: span, wholeFloor: span === b.bays, ready: u.months ? readyDate(u.months) : '2020-01-01' });
  });

  global.KILN_DATA = Object.freeze({
    storageKey: 'kilnyard-state-v1',
    serviceChargeUsd: 4,
    maxShortlist: 6,
    maxTourUnits: 3,
    latencyMs: 450,
    contact: { email: 'leasing@kilnyard.example', phone: '+84 28 5550 0142', phoneHref: '+842855500142', address: 'Kilnyard, Bến Nghé canal, Ho Chi Minh City' },
    buildings,
    units,
    fits: (team, desks) => !team || (desks >= team && desks <= team * 1.8),
    filters: {
      teams: [
        { value: '15', label: 'About 15' },
        { value: '30', label: 'About 30' },
        { value: '50', label: 'About 50' },
        { value: '80', label: 'About 80' }
      ],
      sizes: [
        { value: 's', label: 'Under 300 m²', min: 0, max: 299 },
        { value: 'm', label: '300 to 600 m²', min: 300, max: 600 },
        { value: 'l', label: 'Over 600 m²', min: 601, max: 99999 }
      ],
      rents: [
        { value: '19', label: 'Up to US$19' },
        { value: '21', label: 'Up to US$21' },
        { value: '22', label: 'Up to US$22' }
      ],
      ready: [
        { value: 'now', label: 'Ready now' },
        { value: '3', label: 'Within 3 months', until: endOfMonth(3) },
        { value: '6', label: 'Within 6 months', until: endOfMonth(6) }
      ],
      sorts: [
        { value: 'building', label: 'Building' },
        { value: 'size-asc', label: 'Smallest first' },
        { value: 'size-desc', label: 'Largest first' },
        { value: 'rent-asc', label: 'Lowest rent first' },
        { value: 'ready', label: 'Ready soonest' }
      ]
    },
    tour: { times: ['09:30', '11:00', '13:30', '15:00', '16:30'], daysAhead: 10, takenResidues: [0, 2] },
    documents: [
      { id: 'schedule', category: 'Leasing', title: 'All spaces to let', description: 'Every space with its size, rent and ready date.', kind: 'generated', generator: 'schedule', filename: 'kilnyard-spaces.csv', format: 'CSV' },
      { id: 'shortlist', category: 'Leasing', title: 'Your shortlist', description: 'The spaces you saved, ready to share with your team.', kind: 'generated', generator: 'shortlist', filename: 'kilnyard-shortlist.csv', format: 'CSV' },
      { id: 'plan', category: 'Plans', title: 'Floor plan, Kiln House 201', description: 'The whole second floor with an example layout for 72 desks.', kind: 'generated', generator: 'plan', filename: 'kilnyard-kiln-house-201.svg', format: 'SVG' },
      { id: 'yard', category: 'Plans', title: 'Drawing of the yard', description: 'All four buildings from the courtyard, with the free spaces lit.', kind: 'generated', generator: 'yard', filename: 'kilnyard-yard.svg', format: 'SVG' },
      { id: 'facts', category: 'Buildings', title: 'Fact sheet', description: 'Floors, ceilings, loading and power on one page.', kind: 'generated', generator: 'facts', filename: 'kilnyard-facts.txt', format: 'TXT' },
      { id: 'buildings', category: 'Buildings', title: 'Buildings', description: 'What each of the four buildings is good for.', kind: 'page', href: 'buildings.html', format: 'Page' },
      { id: 'reuse', category: 'Buildings', title: 'Reuse', description: 'What was kept, what was replaced and what was added.', kind: 'page', href: 'reuse.html', format: 'Page' },
      { id: 'visit', category: 'Visiting', title: 'Visit', description: 'How to arrive and where to check in.', kind: 'page', href: 'visit.html', format: 'Page' }
    ],
    facts: [
      'Four restored brickworks buildings around one courtyard',
      '12 spaces to let from 180 to 920 m², 5,805 m² in total',
      'Clear ceiling height: Kiln House 3.6 m, Drying Hall 4.8 m, Clay Store 3.2 m, Pattern Shop 4.1 m',
      'Floor loading: 4 kN/m² on upper floors, 10 kN/m² on ground floors',
      'Power: 80 VA/m² with backup for lifts, lighting and one socket circuit',
      'Building access for tenants: 24 hours, every day',
      'Service charge: US$4 per m² per month'
    ],
    initialState: { shortlist: [], tours: [], enquiries: [], settings: { failNext: false }, lastSearch: '' }
  });
})(window);
