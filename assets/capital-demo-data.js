/* Capital Place prototype seed data.
   The ONE data file the interactive prototype is seeded from.

   Everything in `units`, rents and ready dates is ILLUSTRATIVE DEMO DATA for the
   prototype. It is not a live vacancy list, not a quotation and not an offer.
   Building facts (address, towers, storeys, 1,847 sqm reference plate) are
   first-party; see assets/capital-data.js and docs/system-reality.md.

   User data (shortlist, tours, enquiries, settings) starts from `initialState`
   and is then kept in sessionStorage by assets/capital-store.js. */
(function (global) {
  'use strict';

  const units = [
    { id: 'T1-07-B', tower: 'Tower 01', floor: 7,  suite: 'Suite B', areaSqm: 286,  rentUsd: 24, ready: '2026-10-01', condition: 'Fitted', view: 'Lieu Giai street', zone: 'sw', divisible: false, workstations: 28 },
    { id: 'T1-12-A', tower: 'Tower 01', floor: 12, suite: 'Suite A', areaSqm: 512,  rentUsd: 26, ready: '2027-01-15', condition: 'Semi-fitted', view: 'Lotte Center', zone: 'north', divisible: true, workstations: 50 },
    { id: 'T1-16-C', tower: 'Tower 01', floor: 16, suite: 'Suite C', areaSqm: 398,  rentUsd: 27, ready: '2026-09-01', condition: 'Shell and core', view: 'Ngoc Khanh lake', zone: 'east', divisible: false, workstations: 38 },
    { id: 'T1-21-F', tower: 'Tower 01', floor: 21, suite: 'Full floor', areaSqm: 1847, rentUsd: 29, ready: '2027-04-01', condition: 'Shell and core', view: 'Panoramic', zone: 'full', divisible: true, workstations: 156 },
    { id: 'T1-24-A', tower: 'Tower 01', floor: 24, suite: 'Suite A', areaSqm: 920,  rentUsd: 30, ready: '2027-02-01', condition: 'Semi-fitted', view: 'West Lake', zone: 'west', divisible: true, workstations: 86 },
    { id: 'T1-30-B', tower: 'Tower 01', floor: 30, suite: 'Suite B', areaSqm: 640,  rentUsd: 33, ready: '2027-06-01', condition: 'Fitted', view: 'West Lake', zone: 'north', divisible: false, workstations: 62 },
    { id: 'T1-35-F', tower: 'Tower 01', floor: 35, suite: 'Full floor', areaSqm: 1847, rentUsd: 36, ready: '2027-09-01', condition: 'Shell and core', view: 'Panoramic', zone: 'full', divisible: true, workstations: 156 },
    { id: 'T2-06-A', tower: 'Tower 02', floor: 6,  suite: 'Suite A', areaSqm: 214,  rentUsd: 24, ready: '2026-08-15', condition: 'Fitted', view: 'Courtyard', zone: 'ne', divisible: false, workstations: 20 },
    { id: 'T2-11-D', tower: 'Tower 02', floor: 11, suite: 'Suite D', areaSqm: 455,  rentUsd: 25, ready: '2026-12-01', condition: 'Semi-fitted', view: 'Kim Ma avenue', zone: 'south', divisible: false, workstations: 44 },
    { id: 'T2-18-B', tower: 'Tower 02', floor: 18, suite: 'Suite B', areaSqm: 760,  rentUsd: 28, ready: '2027-03-01', condition: 'Shell and core', view: 'Lotte Center', zone: 'east', divisible: true, workstations: 72 },
    { id: 'T2-22-F', tower: 'Tower 02', floor: 22, suite: 'Full floor', areaSqm: 1847, rentUsd: 30, ready: '2027-01-01', condition: 'Shell and core', view: 'Panoramic', zone: 'full', divisible: true, workstations: 156 },
    { id: 'T2-27-C', tower: 'Tower 02', floor: 27, suite: 'Suite C', areaSqm: 1120, rentUsd: 32, ready: '2027-05-15', condition: 'Semi-fitted', view: 'Imperial Citadel', zone: 'west', divisible: true, workstations: 104 },
    { id: 'T2-31-A', tower: 'Tower 02', floor: 31, suite: 'Suite A', areaSqm: 330,  rentUsd: 34, ready: '2026-11-01', condition: 'Fitted', view: 'West Lake', zone: 'sw', divisible: false, workstations: 32 },
    { id: 'T2-36-B', tower: 'Tower 02', floor: 36, suite: 'Suite B', areaSqm: 870,  rentUsd: 35, ready: '2027-08-01', condition: 'Fitted', view: 'Panoramic', zone: 'north', divisible: false, workstations: 82 }
  ];

  global.CAPITAL_DEMO_SEED = Object.freeze({
    version: 3,
    storageKey: 'capital-prototype-state-v3',
    disclaimer: 'Prototype: units, rents and dates are illustrative demo data. Nothing you do here is sent to Capital Place.',
    currency: 'USD',
    serviceChargeUsd: 6.5,
    maxShortlist: 6,
    maxTourUnits: 3,
    latencyMs: 450,
    units,
    filters: {
      zones: [
        { value: 'low', label: 'Low zone (L5 to L14)', min: 5, max: 14 },
        { value: 'mid', label: 'Mid zone (L15 to L25)', min: 15, max: 25 },
        { value: 'high', label: 'High zone (L26 to L37)', min: 26, max: 37 }
      ],
      sizes: [
        { value: 's', label: 'Under 400 m²', min: 0, max: 399 },
        { value: 'm', label: '400 to 800 m²', min: 400, max: 800 },
        { value: 'l', label: '801 to 1,500 m²', min: 801, max: 1500 },
        { value: 'xl', label: 'Over 1,500 m²', min: 1501, max: 99999 }
      ],
      rents: [
        { value: '26', label: 'Up to US$26' },
        { value: '30', label: 'Up to US$30' },
        { value: '34', label: 'Up to US$34' }
      ],
      ready: [
        { value: 'now', label: 'Ready now' },
        { value: '2027-03-31', label: 'By end of March 2027' },
        { value: '2027-06-30', label: 'By end of June 2027' },
        { value: '2027-12-31', label: 'By end of 2027' }
      ],
      sorts: [
        { value: 'floor', label: 'Floor, low to high' },
        { value: 'size-asc', label: 'Size, smallest first' },
        { value: 'size-desc', label: 'Size, largest first' },
        { value: 'rent-asc', label: 'Rent, lowest first' },
        { value: 'rent-desc', label: 'Rent, highest first' },
        { value: 'ready', label: 'Earliest ready date' }
      ]
    },
    tour: {
      times: ['09:30', '11:00', '13:30', '15:00', '16:30'],
      daysAhead: 10,
      // Deterministic "already booked by others" pattern: two of the five
      // daily slots are taken, rotating by day of month.
      takenResidues: [0, 2]
    },
    resources: [
      { id: 'floor-plan', category: 'Planning', title: '1,847 m² reference floor plan', description: 'Published Capital Place planning plate, PNG image.', kind: 'file', href: 'assets/images/official/floor-standard.png', filename: 'capital-place-reference-floor-plan.png', format: 'PNG' },
      { id: 'fitout', category: 'Technical', title: 'Fit-out Guidelines', description: 'First-party Capital Place PDF, opens on capitalplace.com.vn.', kind: 'external', href: 'https://capitalplace.com.vn/wp-content/uploads/2021/05/20210518-CP_FitoutGuidelines_EN.FINAL_-1.pdf', format: 'PDF' },
      { id: 'schedule', category: 'Leasing', title: 'Demo unit schedule', description: 'Sample CSV generated in your browser from the prototype units.', kind: 'generated', generator: 'schedule', filename: 'capital-place-demo-unit-schedule.csv', format: 'CSV', sample: true },
      { id: 'shortlist', category: 'Leasing', title: 'Your shortlist export', description: 'Sample CSV of the units you saved in this tab.', kind: 'generated', generator: 'shortlist', filename: 'capital-place-my-shortlist.csv', format: 'CSV', sample: true },
      { id: 'facts', category: 'Building', title: 'Building fact sheet', description: 'Plain-text summary of published building facts.', kind: 'generated', generator: 'facts', filename: 'capital-place-fact-sheet.txt', format: 'TXT', sample: true },
      { id: 'office', category: 'Building', title: 'Office scale and specifications', description: 'Twin-tower anatomy and Grade A decision facts.', kind: 'page', href: 'office.html', format: 'Page' },
      { id: 'esg', category: 'ESG', title: 'Sustainability evidence', description: 'Dual LEED credentials and operating metrics.', kind: 'page', href: 'sustainability.html', format: 'Page' },
      { id: 'location', category: 'Location', title: 'Address and connectivity', description: 'Business, diplomatic and city context.', kind: 'page', href: 'location.html', format: 'Page' },
      { id: 'arrival', category: 'Visit', title: 'Arrival guide', description: 'What to prepare before reaching reception.', kind: 'page', href: 'visit.html', format: 'Page' },
      { id: 'faq', category: 'Support', title: 'Frequently asked questions', description: 'Building, leasing, visit, amenities and ESG.', kind: 'page', href: 'faq.html', format: 'Page' }
    ],
    facts: [
      'Capital Place, 29 Lieu Giai, Ngoc Ha, Hanoi, Vietnam',
      'Grade A office development, two 37-storey towers',
      'Approximately 93,000 sqm leasable area',
      'Published planning reference floor: 1,847 sqm, occupancy load 184',
      'Dual LEED-certified',
      'Leasing hotline 1800 9289, leasing@capitalplace.vn'
    ],
    initialState: {
      shortlist: [],
      tours: [],
      enquiries: [],
      settings: { failNext: false },
      lastSearch: ''
    }
  });
})(window);
