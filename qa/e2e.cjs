/* End-to-end test of every Kilnyard flow. Serve the repo root, then: node qa/e2e.cjs
   Env: KILN_URL (default http://127.0.0.1:8904).
   Demo tools (reset, simulated failures) only exist with ?demo=1, which the
   flow tests switch on; the first block checks normal visitors never see them. */
'use strict';
const { chromium } = require('playwright');

const BASE = process.env.KILN_URL || 'http://127.0.0.1:8904';
const PAGES = ['index.html', 'spaces.html', 'space.html', 'space.html?id=K-201', 'shortlist.html', 'tour.html', 'my-tours.html', 'enquire.html', 'my-enquiries.html',
  'buildings.html', 'yard.html', 'location.html', 'reuse.html', 'visit.html', 'arches.html', 'tenants.html', 'documents.html', 'faq.html', 'privacy.html', '404.html'];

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
  await page.waitForSelector('dialog.ky-dialog[open]');
  await page.click('dialog.ky-dialog [data-confirm]');
  await page.waitForSelector('dialog.ky-dialog', { state: 'detached' });
}
async function openDemoTools(page) {
  await page.waitForSelector('.ky-demo-toggle');
  if ((await page.getAttribute('.ky-demo-toggle', 'aria-expanded')) !== 'true') await page.click('.ky-demo-toggle');
}
async function undoLatest(page) {
  const undo = page.locator('.ky-toast-action', { hasText: 'Undo' }).last();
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
      await page.waitForSelector('.ft .fine');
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
  const SIGNALS = /prototype|demo data|sandbox|simulat|state lab|portfolio review|capital place|hanoi|29 lieu giai|leed/i;
  for (const path of PAGES) {
    await step(`${path} shows no prototype wording or demo tools`, async () => {
      await go(path);
      await page.waitForLoadState('load');
      await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'));
      const visible = await page.evaluate(() => document.body.innerText + '\n' + document.title);
      const hit = visible.split('\n').find((line) => SIGNALS.test(line));
      expect(!hit, `visible prototype wording: "${hit}"`);
      expect(await page.locator('.ky-demo-tools, [data-reset-demo], [data-fail-toggle]').count() === 0, 'demo tools present without ?demo=1');
      expect(/Kilnyard is a fictional place\. Design concept by Đỗ Anh Nghĩa\./.test(visible), 'footer credit line missing');
    });
  }
  await step('?simulate=fail is ignored outside demo mode', async () => {
    await go('spaces.html?simulate=fail');
    await page.waitForSelector('.ky-unit');
    expect(await page.locator('#unit-results [data-state="error"]').count() === 0, 'simulated failure fired without demo mode');
  });

  console.log('Demo tools (?demo=1)');
  await step('?demo=1 shows the demo tools panel and it stays on for the tab', async () => {
    await go('index.html?demo=1');
    await page.waitForSelector('.ky-demo-tools .ky-demo-toggle');
    expect(await page.isHidden('[data-reset-demo]'), 'panel should start collapsed');
    await page.click('.ky-demo-toggle');
    await page.waitForSelector('[data-reset-demo]', { state: 'visible' });
    await go('faq.html');
    await page.waitForSelector('.ky-demo-tools');
    await go('faq.html?demo=0');
    await page.waitForLoadState('load');
    expect(await page.locator('.ky-demo-tools').count() === 0, '?demo=0 did not turn tools off');
    await go('faq.html?demo=1');
    await page.waitForSelector('.ky-demo-tools');
  });

  console.log('Reset baseline');
  await step('reset demo data from demo tools clears state', async () => {
    await go('spaces.html');
    await page.waitForSelector('.ky-unit');
    await openDemoTools(page);
    await page.click('[data-reset-demo]');
    await confirmDialog(page);
    await page.waitForSelector('.ky-toast', { hasText: 'Demo data reset' });
    await page.waitForSelector('.ky-unit');
    expect((await text(page, '.nav-saved .count')) === '0', 'shortlist count not 0');
  });

  console.log('Availability');
  await step('lists all demo units with a count', async () => {
    await go('spaces.html');
    await page.waitForSelector('.ky-unit');
    expect(await page.locator('.ky-unit').count() === 12, 'expected 12');
    expect((await text(page, '#unit-count')).startsWith('12 spaces'), 'count text');
  });
  await step('filters by building, team, size and rent, syncs URL and the drawing', async () => {
    await page.selectOption('#f-building', 'Clay Store');
    await page.waitForFunction(() => document.querySelectorAll('.ky-unit').length === 3);
    expect(await page.locator('.u[data-id]:not(.off)').count() === 3, 'drawing not in step with the list');
    await page.selectOption('#f-team', '50');
    await page.waitForFunction(() => document.querySelectorAll('.ky-unit').length === 2);
    expect(/building=Clay\+Store/.test(page.url()) && /team=50/.test(page.url()), `URL not synced: ${page.url()}`);
    await page.selectOption('#f-size', 'm');
    await page.waitForFunction(() => document.querySelectorAll('.ky-unit').length === 1);
    await page.selectOption('#f-rent', '19');
    await page.waitForSelector('[data-state="empty"]');
    expect((await text(page, '#unit-count')).startsWith('0 of 12'), 'zero count');
  });
  await step('filters survive reload, empty state resets', async () => {
    await page.reload();
    await page.waitForSelector('[data-state="empty"]');
    expect(await page.inputValue('#f-rent') === '19', 'rent filter lost on reload');
    await page.click('[data-reset-filters-empty]');
    await page.waitForFunction(() => document.querySelectorAll('.ky-unit').length === 12);
    expect(!/building=/.test(page.url()), 'URL not cleared');
  });
  await step('ready date filter and sort by size', async () => {
    await page.selectOption('#f-ready', 'now');
    await page.waitForFunction(() => document.querySelectorAll('.ky-unit').length > 0 && document.querySelectorAll('.ky-unit').length < 12);
    expect(await page.locator('.ky-unit').count() === await page.locator('.ky-unit .is-now').count(), 'spaces that are not ready are shown');
    await page.click('[data-reset-filters]');
    await page.selectOption('#f-sort', 'size-desc');
    await page.waitForFunction(() => /sort=size-desc/.test(location.search));
    const first = await page.locator('.ky-unit').first().getAttribute('data-unit');
    expect(first === 'D-G01', `largest first expected, got ${first}`);
    await page.click('[data-reset-filters]');
  });

  console.log('Home');
  await step('team size lights matching spaces; choosing one updates the panel and link', async () => {
    await go('index.html');
    await page.waitForSelector('.u.sel[data-id="K-201"]');
    await page.selectOption('#team', '15');
    await page.waitForFunction(() => document.querySelectorAll('.u[data-id]:not(.off)').length === 3);
    await page.locator('.u[data-id="P-102"]').focus();
    await page.keyboard.press('Enter');
    expect((await text(page, '[data-name]')) === 'Pattern Shop 102', await text(page, '[data-name]'));
    expect(await page.getAttribute('[data-open]', 'href') === 'space.html?id=P-102', 'link');
    expect(await page.locator('[data-ledger] a').count() === 5, 'ready now list');
  });
  await step('a lit window on Spaces opens that space', async () => {
    await go('spaces.html');
    await page.waitForSelector('.ky-unit');
    await page.click('.u[data-id="C-301"]');
    await page.waitForSelector('.ky-detail[data-unit="C-301"]');
  });

  console.log('Space detail');
  await step('unit page shows plan, specs, price and actions', async () => {
    await go('space.html?id=K-201');
    await page.waitForSelector('.ky-detail[data-unit="K-201"]');
    expect(await page.locator('.ky-plan svg').count() === 1, 'plan missing');
    expect((await text(page, '.ky-price')).includes('US$24'), 'price missing');
    expect((await text(page, '#space-title')).includes('Kiln House 201'), 'title');
    expect(await page.getAttribute('.ky-detail-actions a[href^="tour.html"]', 'href') === 'tour.html?units=K-201', 'tour link');
    expect(await page.getAttribute('.ky-detail-actions a[href^="enquire.html"]', 'href') === 'enquire.html?units=K-201', 'enquire link');
  });
  await step('save to shortlist toggles and updates nav count', async () => {
    await page.click('.ky-detail [data-save]');
    await page.waitForSelector('.ky-detail [data-save][aria-pressed="true"]');
    expect((await text(page, '.nav-saved .count')) === '1', 'nav count');
  });
  await step('unknown id shows not-found state', async () => {
    await go('space.html?id=NOPE-99');
    await page.waitForSelector('[data-state="not-found"]');
    expect((await text(page, '#space-title')).includes('not found'), 'title');
  });

  console.log('Shortlist');
  await step('save more units from availability', async () => {
    await go('spaces.html');
    await page.waitForSelector('.ky-unit');
    for (const id of ['D-103', 'C-202']) {
      await page.click(`.ky-unit[data-unit="${id}"] [data-save]`);
      await page.waitForSelector(`.ky-unit[data-unit="${id}"] [data-save][aria-pressed="true"]`);
    }
    expect((await text(page, '.nav-saved .count')) === '3', 'count 3');
  });
  await step('compare shows saved units after reload', async () => {
    await go('shortlist.html');
    await page.reload();
    await page.waitForSelector('.ky-compare-card');
    expect(await page.locator('.ky-compare-card').count() === 3, '3 cards');
  });
  await step('remove with undo', async () => {
    await page.click('[data-remove="D-103"]');
    await page.waitForFunction(() => document.querySelectorAll('.ky-compare-card').length === 2);
    await undoLatest(page);
    await page.waitForFunction(() => document.querySelectorAll('.ky-compare-card').length === 3);
    const order = await page.locator('.ky-compare-card').evaluateAll((els) => els.map((e) => e.dataset.unit));
    expect(order.join() === 'K-201,D-103,C-202', `order after undo ${order}`);
  });
  await step('clear with confirm, then undo', async () => {
    await page.click('[data-clear]');
    await confirmDialog(page);
    await page.waitForSelector('[data-state="empty"]');
    await undoLatest(page);
    await page.waitForSelector('.ky-compare-card');
    expect(await page.locator('.ky-compare-card').count() === 3, 'restored');
  });
  await step('carries units into enquiry', async () => {
    await page.click('.ky-compare-actions a[href^="enquire.html"]');
    await page.waitForSelector('.ky-unit-chip');
    expect(await page.locator('input[name="topic"]:checked').count() === 1, 'topic preselected');
    expect(await page.locator('.ky-unit-chip').count() === 3, 'three unit chips in enquiry');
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
    await page.click('.ky-demo-toggle');
    await page.click('[data-next]');
    await page.waitForSelector('#submit-error [data-state="error"]');
    expect((await text(page, '#submit-error')).includes('Nothing was lost'), 'error text');
    await page.click('#submit-error [data-retry]');
    await page.waitForSelector('[data-state="confirmed"]');
  });
  let enquiryRef = '';
  await step('success shows reference and next steps', async () => {
    enquiryRef = await page.getAttribute('.ky-ref', 'data-ref');
    expect(/^KYE-[A-Z0-9]{6}$/.test(enquiryRef), `ref ${enquiryRef}`);
    expect((await text(page, '.ky-honest')).includes('quote your reference'), 'next-steps note');
  });
  await step('view, edit and withdraw enquiry', async () => {
    await page.click('a[href^="my-enquiries.html?ref="]');
    await page.waitForSelector(`.ky-record-detail[data-ref="${enquiryRef}"]`);
    await page.click(`a[href="enquire.html?edit=${enquiryRef}"]`);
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
    await page.waitForSelector('.ky-record-detail');
    expect((await text(page, '.ky-record-detail')).includes('80 desks'), 'edit persisted');
    expect((await text(page, '.ky-history')).includes('Edited'), 'history');
    await page.click(`[data-withdraw="${enquiryRef}"]`);
    await confirmDialog(page);
    await page.waitForSelector('.ky-record-detail[data-status="withdrawn"]');
    await go(`enquire.html?edit=${enquiryRef}`);
    await page.waitForSelector('[data-state="empty"]');
  });

  console.log('Book a tour');
  let tourRef = '';
  await step('multi-step booking with taken slots and validation', async () => {
    await go('tour.html');
    await page.waitForSelector('#tour-form[data-step="0"]');
    const checked = await page.locator('input[name="units"]:checked').count();
    expect(checked === 3, `shortlist preselected (${checked})`);
    await page.uncheck('input[name="units"][value="C-202"]');
    await page.click('[data-next]');
    await page.waitForSelector('#tour-form[data-step="1"]');
    expect(await page.locator('.ky-tiles--slots input[disabled]').count() >= 2, 'taken slots disabled');
    await page.click('[data-next]');
    await page.waitForSelector('#slot-error:not([hidden])');
    await page.locator('.ky-tiles--dates input').nth(1).check();
    await page.waitForSelector('.ky-tiles--slots');
    await page.locator('.ky-tiles--slots input:not([disabled])').first().check();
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
    expect((await text(page, '.ky-review-list')).includes('Minh Pham'), 'review shows name');
    await page.click('[data-next]');
    await page.waitForSelector('[data-state="confirmed"]');
    tourRef = await page.getAttribute('.ky-ref', 'data-ref');
    expect(/^KYT-[A-Z0-9]{6}$/.test(tourRef), `ref ${tourRef}`);
    expect((await text(page, '.ky-honest')).includes('quote your reference'), 'next steps');
  });
  await step('calendar file downloads', async () => {
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-ics]')]);
    expect(download.suggestedFilename() === `kilnyard-tour-${tourRef}.ics`, download.suggestedFilename());
  });
  await step('my tours lists it after reload; reschedule', async () => {
    await go('my-tours.html');
    await page.reload();
    await page.waitForSelector(`.ky-record[data-ref="${tourRef}"]`);
    const before = await text(page, `.ky-record[data-ref="${tourRef}"] .ky-record-title`);
    await page.click(`a[href="tour.html?reschedule=${tourRef}"]`);
    await page.waitForSelector('#tour-form[data-step="1"]');
    await page.locator('.ky-tiles--dates input').nth(3).check();
    await page.waitForSelector('.ky-tiles--slots');
    await page.locator('.ky-tiles--slots input:not([disabled])').last().check();
    await page.click('[data-next]');
    await page.waitForSelector('#tour-form[data-step="2"]');
    await page.click('[data-next]');
    await page.waitForSelector('#tour-form[data-step="3"]');
    await page.click('[data-next]');
    await page.waitForSelector('[data-state="confirmed"]');
    expect((await page.getAttribute('.ky-ref', 'data-ref')) === tourRef, 'same ref after reschedule');
    await go(`my-tours.html?ref=${tourRef}`);
    await page.waitForSelector('.ky-record-detail');
    const after = await text(page, '.ky-record-detail .ky-record-title');
    expect(after !== before, `time unchanged (${before})`);
    expect((await text(page, '.ky-history')).includes('Rescheduled'), 'history');
  });
  await step('cancel tour with simulated failure then retry', async () => {
    await openDemoTools(page);
    await page.click('[data-fail-toggle]');
    await page.waitForSelector('[data-fail-toggle][aria-checked="true"]');
    await page.click('.ky-demo-toggle');
    await page.click(`[data-cancel="${tourRef}"]`);
    await confirmDialog(page);
    const retry = page.locator('.ky-toast-action', { hasText: 'Try again' }).last();
    await retry.waitFor();
    await retry.click();
    await confirmDialog(page);
    await page.waitForSelector('.ky-record-detail[data-status="cancelled"]');
    await go(`my-tours.html?ref=NOPE`);
    await page.waitForSelector('[data-state="not-found"]');
  });

  console.log('Availability error state');
  await step('failed unit load shows recoverable error', async () => {
    await go('spaces.html?demo=1&simulate=fail');
    await page.waitForSelector('#unit-results [data-state="error"]');
    expect((await text(page, '#unit-count')).includes('could not be loaded'), 'count error text');
    await page.click('#unit-results [data-retry]');
    await page.waitForSelector('.ky-unit');
  });

  console.log('Documents');
  await step('search filters with count and empty state', async () => {
    await go('documents.html');
    await page.waitForSelector('.ky-doc-grid');
    const total = await page.locator('.ky-doc-grid li').count();
    await page.fill('#doc-search', 'csv');
    await page.waitForFunction((t) => document.querySelectorAll('.ky-doc-grid li').length < t, total);
    expect((await text(page, '#doc-count')).startsWith('2 of'), await text(page, '#doc-count'));
    await page.fill('#doc-search', 'zzzz');
    await page.waitForSelector('[data-state="empty"]');
    await page.click('[data-clear-docs]');
    await page.waitForSelector('.ky-doc-grid');
    await page.click('[data-cat="Buildings"]');
    await page.waitForFunction(() => document.querySelectorAll('.ky-doc-grid li').length === 3);
    await page.click('[data-cat="All"]');
  });
  await step('downloads: CSV, plan and fact sheet', async () => {
    const fs = require('fs');
    for (const [name, file, must] of [['schedule', 'kilnyard-spaces.csv', 'Kiln House 201'], ['plan', 'kilnyard-kiln-house-201.svg', '<svg'], ['yard', 'kilnyard-yard.svg', '<svg'], ['facts', 'kilnyard-facts.txt', 'Floor loading']]) {
      const [d] = await Promise.all([page.waitForEvent('download'), page.click(`[data-generate="${name}"]`)]);
      expect(d.suggestedFilename() === file, d.suggestedFilename());
      expect(fs.readFileSync(await d.path(), 'utf8').includes(must), `${file} content`);
    }
  });

  console.log('FAQ');
  await step('search with count and empty state', async () => {
    await go('faq.html');
    await page.waitForSelector('#faq-count');
    await page.fill('#faq-search', 'parking');
    await page.waitForFunction(() => document.querySelectorAll('.ky-faq-list details:not([hidden])').length === 1);
    expect((await text(page, '#faq-count')).startsWith('1 of'), 'count');
    await page.fill('#faq-search', 'helicopter');
    await page.waitForSelector('#faq-empty:not([hidden])');
    await page.click('#faq-empty [data-faq-clear]');
    await page.waitForSelector('#faq-empty', { state: 'hidden' });
  });

  console.log('Reset');
  await step('reset demo data clears shortlist, tours and enquiries', async () => {
    await go('my-tours.html');
    await page.waitForSelector('.ky-record');
    await openDemoTools(page);
    await page.click('[data-reset-demo]');
    await confirmDialog(page);
    await page.waitForSelector('.ky-toast', { hasText: 'Demo data reset' });
    await page.waitForSelector('#tours-root [data-state="empty"]');
    expect((await text(page, '.nav-saved .count')) === '0', 'shortlist count');
    await go('my-enquiries.html');
    await page.waitForSelector('#enquiries-root [data-state="empty"]');
  });

  console.log('Phone');
  await step('menu opens, closes with Escape, and no page scrolls sideways at 320 px', async () => {
    await page.setViewportSize({ width: 320, height: 720 });
    for (const path of PAGES) { await go(path); await page.waitForLoadState('load'); const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); expect(over <= 0, `${path} overflows by ${over}px`); }
    await go('index.html');
    await page.click('.menu');
    await page.waitForSelector('.nav.open a', { state: 'visible' });
    await page.keyboard.press('Escape');
    await page.waitForSelector('.nav.open', { state: 'detached' });
    await page.click('.tabs [data-t="C"]');
    expect((await text(page, '[data-name]')).startsWith('Clay Store'), 'building tab');
  });

  await step('no console errors across the run', async () => {
    expect(consoleErrors.length === 0, consoleErrors.slice(0, 5).join(' | '));
  });

  await browser.close();
  console.log(`\n${failures.length ? 'FAIL' : 'PASS'}: ${passed} passed, ${failures.length} failed`);
  if (failures.length) { failures.forEach((f) => console.log(` - ${f}`)); process.exit(1); }
})().catch((error) => { console.error(error); process.exit(1); });
