# Capital Place — Building & Leasing Experience

Static editorial website for Capital Place Hanoi, evolved from a building brochure into a leasing decision-support prototype. The experience uses first-party Capital Place facts and imagery, a white / graphite / cream system, restrained orange conversion accents, architectural composition and floor-plan information.

Live site (entry URL for the portfolio): https://capital-weld.vercel.app/ (deployed by Vercel from `main`).

This is an unofficial redesign concept by Đỗ Anh Nghĩa and is not affiliated with Capital Place; every page footer says so in one line.

## Project mode

`INTERACTIVE_PROTOTYPE`

The site is deployed as static GitHub Pages HTML/CSS/JS. It is intentionally truthful about the limits of the prototype:

- no verified live commercial inventory feed;
- no public pricing or commercial terms;
- leasing enquiries and tour requests are validated and stored in the browser tab only (sessionStorage); they are never submitted to a CRM/server, and a mailto handoff remains available;
- listed units, rents and ready dates are illustrative demo data, not live inventory;
- English is the only implemented locale;
- analytics event collection outside the browser is not verified in this repository.

See `.uiux-profile.json` and `docs/system-reality.md` before making product, content, visual or integration changes.

## Experience scope

- Image-led homepage narrative establishing twin-tower scale and architectural identity.
- Location, workplace, amenities and sustainability decision pages.
- Central building/contact data with first-party evidence metadata.
- Published 1,847 m² planning reference plus clearly labelled representative prototype planning scenarios.
- Space Finder by area/headcount/timing/tower for early orientation.
- Stacking/floor exploration with leasing-confirmation states rather than fake live vacancy.
- Dynamic space detail with illustrative plan and contextual CTAs.
- Office, viewing, proposal, technical-package and future-interest enquiry routes.
- Retail/F&B, visitor, resources, FAQ and occupier-support routes.
- Keyboard/reduced-motion/mobile interaction support built into shared layers.

Current floors, divisibility, pricing, timing and terms must be confirmed by Capital Place Leasing.

## Interactive prototype flows (no backend)

The leasing journey works end to end in the browser, with no server:

| Flow | Pages | Create / view / edit / cancel |
|---|---|---|
| Availability | `availability.html#units` | Filter by tower, floor zone, size, rent and ready date; sort; result count; empty state; reset. Filters live in the URL. |
| Unit detail | `space.html?id=T1-12-A` | Illustrative SVG plan, specs, illustrative rent, availability; save, book a tour, enquire. Unknown id shows a not-found state. |
| Shortlist / compare | `shortlist.html` | Save (max 6), compare, remove with undo, clear with undo, carry units into a tour or an enquiry. |
| Book a tour | `tour.html`, `my-tours.html` | Units, then date and slot (some taken), then details with validation, then review and a confirmation reference plus an `.ics` file. My tours: view detail, reschedule (`tour.html?reschedule=REF`), cancel. |
| Leasing enquiry | `leasing.html`, `my-enquiries.html` | Requirement, then contact (validated, consent), then review and a reference. View, edit (`leasing.html?edit=REF`) and withdraw. A mailto handoff is still offered. |
| Resources | `resources.html` | Search plus category filter, empty state; real PNG download, first-party PDF link, browser-generated CSV/TXT files whose content states they are indicative and not official Capital Place documents. |
| FAQ | `faq.html` | Search with count and empty state. |

**Data rule.** Everything is seeded from one file, `assets/capital-demo-data.js` (units, rents, ready dates, tour slots, resources, initial state). User data (shortlist, tours, enquiries, drafts) lives in `sessionStorage` via `assets/capital-store.js`, so it survives navigation and reload in the same tab and nothing leaves the browser. Units, rents and dates are invented, not live inventory or quotes. On screen they are phrased the way a real leasing site would ("from US$26/m²", "indicative asking rent", "confirmed by the leasing team") so no invented figure is presented as an official fact of the real building.

**Every page footer** has a *Your space search* block linking to the shortlist, tours and enquiries with counts, and one credit line: "Unofficial redesign concept by Đỗ Anh Nghĩa. Not affiliated with Capital Place." Confirmations read like a leasing team's ("Our leasing team will contact you within one business day") and keep the real phone/email visible.

**Demo tools (hidden).** Open any page with `?demo=1` to show a small floating *Demo tools* menu (bottom left) with *Simulate a failed request* and *Reset demo data*. The flag is kept in `sessionStorage` for that tab; `?demo=0` or *Hide demo tools* turns it off. `?simulate=fail` (fail the next request once) only works in demo mode, e.g. `availability.html?demo=1&simulate=fail`. Simulated failures show a recoverable error with *Try again*.

Code: `assets/capital-prototype.js` (toast with undo, confirm dialog, state blocks, unit card, downloads) and `assets/capital-prototype.css` (`cpx-*` components on the V6 tokens), plus one script per flow in `assets/flows/`.

## Brand and content basis

Core project palette:

- `#231F20` graphite/black
- `#252525` charcoal
- `#F0EFE9` cream
- `#FFFFFF` white
- `#D9D9D9` line/neutral
- `#F15F22` primary conversion accent token

Public facts and photography are based on Capital Place first-party sources. The current evidence review date is stored in `assets/capital-data.js`.

## V3.1 design direction

The shared v3 layer uses an **architectural editorial + building-directory + floor-plan precision** grammar:

- planar controls rather than generic rounded SaaS chrome;
- safe DOM section rules rather than pseudo-element overrides that can collide with cinematic overlays;
- wide-screen-only building directory navigation;
- route-aware navigation and truthful utility-page contrast;
- full-screen mobile navigation with focus/state synchronization;
- safe-area-aware mobile leasing actions;
- unavailable VI state until Vietnamese content is actually implemented;
- a clear bridge from the local prototype privacy explanation to Twin-Peaks' first-party privacy notice.

## Source ownership

The deployable source is the root HTML plus shared files under `assets/`.

`scripts/build_pages.py` is intentionally disabled. Its former generated templates contained stale visual/content assumptions and must not overwrite the current brand-aligned pages.

## Local preview

```bash
python3 -m http.server 4173      # Windows: py -3 -m http.server 8904 --bind 127.0.0.1
```

## Quality checks

```bash
node --check assets/main.js
node --check assets/capital-data.js
node --check assets/capital-upgrade.js
node --check assets/capital-vision.js
node --check assets/capital-uiux-v2.js
node scripts/qa_v6.mjs
node scripts/qa_mobile_v6.mjs
CAPITAL_QA_URL=http://127.0.0.1:4173 node scripts/qa_mobile_render.mjs   # needs Playwright
CAPITAL_QA_URL=http://127.0.0.1:4173 node scripts/e2e_prototype.cjs      # prototype flows, needs Playwright
```

`scripts/e2e_prototype.cjs` checks that normal visitors see no prototype wording or demo tools on any page (and that `?demo=1` shows them), then covers every flow above plus reset, the simulated failure path (via `?demo=1`), downloads, no console errors and no dead (`href="#"`) links on any page. `scripts/qa_capital.mjs` is a legacy V2 check and is not part of CI.

GitHub Actions also runs these static/source checks on pushes to `main` and on pull requests via `.github/workflows/qa-capital.yml`.

A static QA pass is not a browser, screen-reader, WCAG-conformance or field-performance proof. See `docs/verification-matrix-v3.md` for verified and unverified gates.

## Key documentation

- `docs/CAPITAL-PRE-DESIGN-RESEARCH-V3.md`
- `docs/visual-signature.md`
- `docs/system-reality.md`
- `docs/verification-matrix-v3.md`
- `docs/capital-building-ux-upgrade-implementation.md`
