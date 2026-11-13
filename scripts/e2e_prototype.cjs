/* End-to-end test for the Capital Place interactive prototype flows.
   Run against a local static server:
     py -3 -m http.server 8904 --bind 127.0.0.1
     NODE_PATH=<dir containing playwright> node scripts/e2e_prototype.cjs
   Env: CAPITAL_QA_URL (default http://127.0.0.1:8904).
   Demo tools (reset, simulated failures) only exist with ?demo=1, which the
   flow tests switch on; the first block checks normal visitors never see them. */
'use strict';
const { chromium } = require('playwright');

const BASE = process.env.CAPITAL_QA_URL || 'http://127.0.0.1:8904';
const PAGES = ['index.html', 'location.html', 'office.html', 'sustainability.html', 'amenities.html', 'availability.html', 'space.html', 'space.html?id=T1-12-A',
  'shortlist.html', 'tour.html', 'my-tours.html', 'my-enquiries.html', 'leasing.html', 'visit.html', 'resources.html', 'faq.html', 'occupiers.html', 'retail.html', 'privacy.html', '404.html'];

let passed = 0;
const failures = [];
const consoleErrors = [];
async function step(name, fn) {
  try { await fn(); passed += 1; console.log(`  ok   ${name}`); }
  catch (error) { failures.push(`${name}: ${error.message.split('\n')[0]}`); console.log(`  FAIL ${name}\n       ${error.message.split('\n')[0]}`); }
}
function expect(cond, message) { if (!cond) throw new Error(message); }
const text = (page, sel) => page.locator(sel).first().innerText();

async function confirmDialog(page) {
  await page.waitForSelector('dialog.cpx-dialog[open]');
  await page.click('dialog.cpx-dialog [data-confirm]');
  await page.waitForSelector('dialog.cpx-dialog', { state: 'detached' });
}
async function openDemoTools(page) {
  await page.waitForSelector('.cpx-demo-toggle');
  if ((await page.getAttribute('.cpx-demo-toggle', 'aria-expanded')) !== 'true') await page.click('.cpx-demo-toggle');
}
async function undoLatest(page) {
  const undo = page.locator('.cpx-toast-action', { hasText: 'Undo' }).last();
  await undo.waitFor();
  await undo.click();
}

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`${page.url()}: ${m.text()}`); });
  page.on('pageerror', (e) => consoleErrors.push(`${page.url()}: ${e.message}`));
  const go = (path) => page.goto(`${BASE}/${path}`, { waitUntil: 'domcontentloaded' });

  console.log('Pages');
  for (const path of PAGES) {
    await step(`${path} loads without dead links`, async () => {
      const res = await go(path);
      expect(res && res.status() < 400, `HTTP ${res && res.status()}`);
      await page.waitForLoadState('load');
      if (path !== '404.html') await page.waitForSelector('.cpx-session');
      await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'));
      const dead = await page.evaluate(() => [...document.querySelectorAll('a')].filter((a) => {
        const href = a.getAttribute('href');
        return href === null || href.trim() === '' || href.trim() === '#' || /^javascript:/i.test(href);
      }).map((a) => a.outerHTML.slice(0, 80)));
      expect(dead.length === 0, `dead anchors: ${dead.join(' | ')}`);
      const unnamed = await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => !(b.innerText.trim() || b.getAttribute('aria-label'))).length);
      expect(unnamed === 0, `${unnamed} buttons without a name`);
    });
  }

  console.log('No prototype signals for normal visitors');
  const SIGNALS = /prototype|demo data|sandbox|simulat|fictional|state lab|portfolio review/i;
  for (const path of PAGES) {
    await step(`${path} shows no prototype wording or demo tools`, async () => {
      await go(path);
      await page.waitForLoadState('load');
      await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'));
      const visible = await page.evaluate(() => document.body.innerText + '\n' + document.title);
      const hit = visible.split('\n').find((line) => SIGNALS.test(line));
      expect(!hit, `visible prototype wording: "${hit}"`);
      expect(await page.locator('.cpx-demo-tools, [data-reset-demo], [data-fail-toggle]').count() === 0, 'demo tools present without ?demo=1');
      if (path !== '404.html') expect(/Unofficial redesign concept by Đỗ Anh Nghĩa\. Not affiliated with Capital Place\./.test(visible), 'footer credit line missing');
    });
  }
  await step('?simulate=fail is ignored outside demo mode', async () => {
    await go('availability.html?simulate=fail');
    await page.waitForSelector('.cpx-unit');
    expect(await page.locator('#unit-results [data-state="error"]').count() === 0, 'simulated failure fired without demo mode');
  });

  console.log('Demo tools (?demo=1)');
  await step('?demo=1 shows the demo tools panel and it stays on for the tab', async () => {
    await go('index.html?demo=1');
    await page.waitForSelector('.cpx-demo-tools .cpx-demo-toggle');
    expect(await page.isHidden('[data-reset-demo]'), 'panel should start collapsed');
    await page.click('.cpx-demo-toggle');
    await page.waitForSelector('[data-reset-demo]', { state: 'visible' });
    await go('faq.html');
    await page.waitForSelector('.cpx-demo-tools');
    await go('faq.html?demo=0');
    await page.waitForLoadState('load');
    expect(await page.locator('.cpx-demo-tools').count() === 0, '?demo=0 did not turn tools off');
    await go('faq.html?demo=1');
    await page.waitForSelector('.cpx-demo-tools');
  });

  console.log('Reset baseline');
  await step('reset demo data from demo tools clears state', async () => {
    await go('availability.html');
    await page.waitForSelector('.cpx-unit');
    await openDemoTools(page);
    await page.click('[data-reset-demo]');
    await confirmDialog(page);
    await page.waitForSelector('.cpx-toast', { hasText: 'Demo data reset' });
    await page.waitForSelector('.cpx-unit');
    expect((await text(page, '.cpx-nav-saved .cpx-count')) === '0', 'shortlist count not 0');
  });

  console.log('Availability');
  await step('lists all demo units with a count', async () => {
    await go('availability.html');
    await page.waitForSelector('.cpx-unit');
    expect(await page.locator('.cpx-unit').count() === 14, 'expected 14 units');
    expect((await text(page, '#unit-count')).startsWith('14 of 14'), 'count text');
  });
  await step('filters by tower, floor, size, rent and ready date and syncs URL', async () => {
    await page.selectOption('#f-tower', 'Tower 02');
    await page.waitForFunction(() => document.querySelectorAll('.cpx-unit').length === 7);
    await page.selectOption('#f-zone', 'high');
    await page.waitForFunction(() => document.querySelectorAll('.cpx-unit').length === 3);
    expect(/tower=Tower\+02/.test(page.url()) && /zone=high/.test(page.url()), `URL not synced: ${page.url()}`);
    await page.selectOption('#f-size', 's');
    await page.waitForFunction(() => document.querySelectorAll('.cpx-unit').length === 1);
    await page.selectOption('#f-rent', '30');
    await page.waitForSelector('[data-state="empty"]');
    expect((await text(page, '#unit-count')).startsWith('0 of 14'), 'zero count');
  });
  await step('filters survive reload, empty state resets', async () => {
    await page.reload();
    await page.waitForSelector('[data-state="empty"]');
    expect(await page.inputValue('#f-rent') === '30', 'rent filter lost on reload');
    await page.click('[data-reset-filters-empty]');
    await page.waitForFunction(() => document.querySelectorAll('.cpx-unit').length === 14);
    expect(!/tower=/.test(page.url()), 'URL not cleared');
  });
  await step('ready date filter and sort by rent', async () => {
    await page.selectOption('#f-ready', 'now');
    await page.waitForFunction(() => document.querySelectorAll('.cpx-unit').length > 0 && document.querySelectorAll('.cpx-unit').length < 14);
    const chips = await page.locator('.cpx-unit .cpx-chip').allInnerTexts();
    expect(chips.every((c) => c === 'Ready now'), `non-ready units shown: ${chips}`);
    await page.click('[data-reset-filters]');
    await page.selectOption('#f-sort', 'rent-desc');
    await page.waitForFunction(() => /sort=rent-desc/.test(location.search));
    const first = await page.locator('.cpx-unit').first().getAttribute('data-unit');
    expect(first === 'T1-35-F', `highest rent first expected, got ${first}`);
    await page.click('[data-reset-filters]');
  });

  console.log('Space detail');
  await step('unit page shows plan, specs, price and actions', async () => {
    await go('space.html?id=T1-12-A');
    await page.waitForSelector('.cpx-detail[data-unit="T1-12-A"]');
    expect(await page.locator('.cpx-plan-svg').count() === 1, 'plan missing');
    expect((await text(page, '.cpx-price')).includes('US$26'), 'price missing');
    expect((await text(page, '#space-title')).includes('Level 12'), 'title');
    expect(await page.getAttribute('a.cp6-primary[href^="tour.html"]', 'href') === 'tour.html?units=T1-12-A', 'tour link');
    expect(await page.getAttribute('.cpx-detail-actions a[href^="leasing.html"]', 'href') === 'leasing.html?units=T1-12-A', 'enquire link');
  });
  await step('save to shortlist toggles and updates nav count', async () => {
    await page.click('.cpx-detail [data-save]');
    await page.waitForSelector('.cpx-detail [data-save][aria-pressed="true"]');
    expect((await text(page, '.cpx-nav-saved .cpx-count')) === '1', 'nav count');
  });
  await step('unknown id shows not-found state', async () => {
    await go('space.html?id=NOPE-99');
    await page.waitForSelector('[data-state="not-found"]');
    expect((await text(page, '#space-title')).includes('not found'), 'title');
  });

  console.log('Shortlist');
  await step('save more units from availability', async () => {
    await go('availability.html');
    await page.waitForSelector('.cpx-unit');
    for (const id of ['T2-18-B', 'T1-24-A']) {
      await page.click(`.cpx-unit[data-unit="${id}"] [data-save]`);
      await page.waitForSelector(`.cpx-unit[data-unit="${id}"] [data-save][aria-pressed="true"]`);
    }
    expect((await text(page, '.cpx-nav-saved .cpx-count')) === '3', 'count 3');
  });
  await step('compare shows saved units after reload', async () => {
    await go('shortlist.html');
    await page.reload();
    await page.waitForSelector('.cpx-compare-card');
    expect(await page.locator('.cpx-compare-card').count() === 3, '3 cards');
  });
  await step('remove with undo', async () => {
    await page.click('[data-remove="T2-18-B"]');
    await page.waitForFunction(() => document.querySelectorAll('.cpx-compare-card').length === 2);
    await undoLatest(page);
    await page.waitForFunction(() => document.querySelectorAll('.cpx-compare-card').length === 3);
    const order = await page.locator('.cpx-compare-card').evaluateAll((els) => els.map((e) => e.dataset.unit));
    expect(order.join() === 'T1-12-A,T2-18-B,T1-24-A', `order after undo ${order}`);
  });
  await step('clear with confirm, then undo', async () => {
    await page.click('[data-clear]');
    await confirmDialog(page);
    await page.waitForSelector('[data-state="empty"]');
    await undoLatest(page);
    await page.waitForSelector('.cpx-compare-card');
    expect(await page.locator('.cpx-compare-card').count() === 3, 'restored');
  });
  await step('carries units into enquiry', async () => {
    await page.click('.cpx-compare-actions a[href^="leasing.html"]');
    await page.waitForSelector('.cpx-unit-chip');
    expect(await page.locator('.cpx-unit-chip').count() === 3, 'three unit chips in enquiry');
  });

  console.log('Leasing enquiry');
  await step('validation blocks empty contact step', async () => {
    await page.click('[data-next]');
    await page.waitForSelector('#enquiry-form[data-step="1"]');
    await page.click('[data-next]');
    await page.waitForSelector('#name[aria-invalid="true"]');
    expect(await page.locator('#email[aria-invalid="true"]').count() === 1, 'email error');
    expect(await page.locator('#consent[aria-invalid="true"]').count() === 1, 'consent error');
    await page.fill('#name', 'Linh Tran');
    await page.fill('#email', 'not-an-email');
    await page.check('#consent');
    await page.click('[data-next]');
    await page.waitForSelector('#email-error');
    expect((await text(page, '#email-error')).includes('name@company.com'), 'email message');
  });
  await step('simulated failure on submit is recoverable', async () => {
    await page.fill('#email', 'linh@example.com');
    await page.fill('#company', 'Example Co');
    await page.click('[data-next]');
    await page.waitForSelector('#enquiry-form[data-step="2"]');
    await openDemoTools(page);
    await page.click('[data-fail-toggle]');
    await page.waitForSelector('[data-fail-toggle][aria-checked="true"]');
    await page.click('.cpx-demo-toggle');
    await page.click('[data-next]');
    await page.waitForSelector('#submit-error [data-state="error"]');
    expect((await text(page, '#submit-error')).includes('Nothing was lost'), 'error text');
    await page.click('#submit-error [data-retry]');
    await page.waitForSelector('[data-state="confirmed"]');
  });
  let enquiryRef = '';
  await step('success shows reference and next steps', async () => {
    enquiryRef = await page.getAttribute('.cpx-ref', 'data-ref');
    expect(/^CPE-[A-Z0-9]{6}$/.test(enquiryRef), `ref ${enquiryRef}`);
    expect((await text(page, '.cpx-honest')).includes('within one business day'), 'next-steps note');
  });
  await step('view, edit and withdraw enquiry', async () => {
    await page.click('a[href^="my-enquiries.html?ref="]');
    await page.waitForSelector(`.cpx-record-detail[data-ref="${enquiryRef}"]`);
    await page.click(`a[href="leasing.html?edit=${enquiryRef}"]`);
    await page.waitForSelector('#enquiry-form[data-step="0"]');
    await page.fill('#message', 'Need 80 desks and two meeting rooms.');
    await page.click('[data-next]');
    await page.waitForSelector('#enquiry-form[data-step="1"]');
    expect(await page.inputValue('#name') === 'Linh Tran', 'prefilled name');
    await page.click('[data-next]');
    await page.waitForSelector('#enquiry-form[data-step="2"]');
    await page.click('[data-next]');
    await page.waitForSelector('[data-state="confirmed"]');
    expect((await text(page, '#enquiry-title')).includes('updated'), 'updated title');
    await go(`my-enquiries.html?ref=${enquiryRef}`);
    await page.waitForSelector('.cpx-record-detail');
    expect((await text(page, '.cpx-record-detail')).includes('80 desks'), 'edit persisted');
    expect((await text(page, '.cpx-history')).includes('Edited'), 'history');
    await page.click(`[data-withdraw="${enquiryRef}"]`);
    await confirmDialog(page);
    await page.waitForSelector('.cpx-record-detail[data-status="withdrawn"]');
    await go(`leasing.html?edit=${enquiryRef}`);
    await page.waitForSelector('[data-state="empty"]');
  });

  console.log('Book a tour');
  let tourRef = '';
  await step('multi-step booking with taken slots and validation', async () => {
    await go('tour.html');
    await page.waitForSelector('#tour-form[data-step="0"]');
    const checked = await page.locator('input[name="units"]:checked').count();
    expect(checked === 3, `shortlist preselected (${checked})`);
    await page.uncheck('input[name="units"][value="T1-24-A"]');
    await page.click('[data-next]');
    await page.waitForSelector('#tour-form[data-step="1"]');
    expect(await page.locator('.cpx-tiles--slots input[disabled]').count() >= 2, 'taken slots disabled');
    await page.click('[data-next]');
    await page.waitForSelector('#slot-error:not([hidden])');
    await page.locator('.cpx-tiles--dates input').nth(1).check();
    await page.waitForSelector('.cpx-tiles--slots');
    await page.locator('.cpx-tiles--slots input:not([disabled])').first().check();
    await page.click('[data-next]');
    await page.waitForSelector('#tour-form[data-step="2"]');
    await page.fill('#name', 'Minh Pham');
    await page.fill('#email', 'minh@');
    await page.fill('#phone', '12');
    await page.click('[data-next]');
    await page.waitForSelector('#email[aria-invalid="true"]');
    expect(await page.locator('#phone[aria-invalid="true"]').count() === 1, 'phone validated');
    await page.fill('#email', 'minh@example.com');
    await page.fill('#phone', '+84 24 1234 5678');
    await page.click('[data-next]');
    await page.waitForSelector('#tour-form[data-step="3"]');
    expect((await text(page, '.cpx-review-list')).includes('Minh Pham'), 'review shows name');
    await page.click('[data-next]');
    await page.waitForSelector('[data-state="confirmed"]');
    tourRef = await page.getAttribute('.cpx-ref', 'data-ref');
    expect(/^CPT-[A-Z0-9]{6}$/.test(tourRef), `ref ${tourRef}`);
    expect((await text(page, '.cpx-honest')).includes('within one business day'), 'next steps');
  });
  await step('calendar file downloads', async () => {
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-ics]')]);
    expect(download.suggestedFilename() === `capital-place-tour-${tourRef}.ics`, download.suggestedFilename());
  });
  await step('my tours lists it after reload; reschedule', async () => {
    await go('my-tours.html');
    await page.reload();
    await page.waitForSelector(`.cpx-record[data-ref="${tourRef}"]`);
    const before = await text(page, `.cpx-record[data-ref="${tourRef}"] .cpx-record-title`);
    await page.click(`a[href="tour.html?reschedule=${tourRef}"]`);
    await page.waitForSelector('#tour-form[data-step="1"]');
    await page.locator('.cpx-tiles--dates input').nth(3).check();
    await page.waitForSelector('.cpx-tiles--slots');
    await page.locator('.cpx-tiles--slots input:not([disabled])').last().check();
    await page.click('[data-next]');
    await page.waitForSelector('#tour-form[data-step="2"]');
    await page.click('[data-next]');
    await page.waitForSelector('#tour-form[data-step="3"]');
    await page.click('[data-next]');
    await page.waitForSelector('[data-state="confirmed"]');
    expect((await page.getAttribute('.cpx-ref', 'data-ref')) === tourRef, 'same ref after reschedule');
    await go(`my-tours.html?ref=${tourRef}`);
    await page.waitForSelector('.cpx-record-detail');
    const after = await text(page, '.cpx-record-detail .cpx-record-title');
    expect(after !== before, `time unchanged (${before})`);
    expect((await text(page, '.cpx-history')).includes('Rescheduled'), 'history');
  });
  await step('cancel tour with simulated failure then retry', async () => {
    await openDemoTools(page);
    await page.click('[data-fail-toggle]');
    await page.waitForSelector('[data-fail-toggle][aria-checked="true"]');
    await page.click('.cpx-demo-toggle');
    await page.click(`[data-cancel="${tourRef}"]`);
    await confirmDialog(page);
    const retry = page.locator('.cpx-toast-action', { hasText: 'Try again' }).last();
    await retry.waitFor();
    await retry.click();
    await confirmDialog(page);
    await page.waitForSelector('.cpx-record-detail[data-status="cancelled"]');
    await go(`my-tours.html?ref=NOPE`);
    await page.waitForSelector('[data-state="not-found"]');
  });

  console.log('Availability error state');
  await step('failed unit load shows recoverable error', async () => {
    await go('availability.html?demo=1&simulate=fail');
    await page.waitForSelector('#unit-results [data-state="error"]');
    expect((await text(page, '#unit-count')).includes('could not be loaded'), 'count error text');
    await page.click('#unit-results [data-retry]');
    await page.waitForSelector('.cpx-unit');
  });

  console.log('Resources');
  await step('search filters with count and empty state', async () => {
    await go('resources.html');
    await page.waitForSelector('.cpx-resource-grid');
    const total = await page.locator('.cpx-resource-grid li').count();
    await page.fill('#resource-search', 'csv');
    await page.waitForFunction((t) => document.querySelectorAll('.cpx-resource-grid li').length < t, total);
    expect((await text(page, '#resource-count')).startsWith('2 of'), await text(page, '#resource-count'));
    await page.fill('#resource-search', 'zzzz');
    await page.waitForSelector('[data-state="empty"]');
    await page.click('[data-clear-resources]');
    await page.waitForSelector('.cpx-resource-grid');
    await page.click('[data-cat="Building"]');
    await page.waitForFunction(() => document.querySelectorAll('.cpx-resource-grid li').length === 2);
    await page.click('[data-cat="All"]');
  });
  await step('downloads: generated CSV and real floor plan', async () => {
    const [csv] = await Promise.all([page.waitForEvent('download'), page.click('[data-generate="schedule"]')]);
    expect(csv.suggestedFilename() === 'capital-place-unit-schedule.csv', csv.suggestedFilename());
    const fs = require('fs');
    const content = fs.readFileSync(await csv.path(), 'utf8');
    expect(/indicative/i.test(content) && /not an official/i.test(content) && !/sample|prototype/i.test(content) && content.includes('T1-12-A'), 'csv content');
    const [png] = await Promise.all([page.waitForEvent('download'), page.click('a[download="capital-place-reference-floor-plan.png"]')]);
    expect(png.suggestedFilename() === 'capital-place-reference-floor-plan.png', png.suggestedFilename());
    const [txt] = await Promise.all([page.waitForEvent('download'), page.click('[data-generate="facts"]')]);
    expect(txt.suggestedFilename().endsWith('.txt'), 'txt');
  });

  console.log('FAQ');
  await step('search with count and empty state', async () => {
    await go('faq.html');
    await page.waitForSelector('#faq-count');
    await page.fill('#faq-search', 'parking');
    await page.waitForFunction(() => document.querySelectorAll('.cp6-faq-list details:not([hidden])').length === 1);
    expect((await text(page, '#faq-count')).startsWith('1 of'), 'count');
    await page.fill('#faq-search', 'helicopter');
    await page.waitForSelector('#faq-empty:not([hidden])');
    await page.click('#faq-empty [data-faq-clear]');
    await page.waitForSelector('#faq-empty', { state: 'hidden' });
  });

  console.log('Reset');
  await step('reset demo data clears shortlist, tours and enquiries', async () => {
    await go('my-tours.html');
    await page.waitForSelector('.cpx-record');
    await openDemoTools(page);
    await page.click('[data-reset-demo]');
    await confirmDialog(page);
    await page.waitForSelector('.cpx-toast', { hasText: 'Demo data reset' });
    await page.waitForSelector('#tours-root [data-state="empty"]');
    expect((await text(page, '.cpx-nav-saved .cpx-count')) === '0', 'shortlist count');
    await go('my-enquiries.html');
    await page.waitForSelector('#enquiries-root [data-state="empty"]');
  });

  await step('no console errors across the run', async () => {
    expect(consoleErrors.length === 0, consoleErrors.slice(0, 5).join(' | '));
  });

  await browser.close();
  console.log(`\n${failures.length ? 'FAIL' : 'PASS'}: ${passed} passed, ${failures.length} failed`);
  if (failures.length) { failures.forEach((f) => console.log(` - ${f}`)); process.exit(1); }
})().catch((error) => { console.error(error); process.exit(1); });
