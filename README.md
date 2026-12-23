# Kilnyard

Website concept by Đỗ Anh Nghĩa for a fictional place: an old brickworks on the Bến Nghé canal in Ho Chi Minh City, let as offices and studios.

The idea: the drawing of the yard is the menu. Every lit window is a space you can rent. Choose a team size and the spaces that do not fit go dark. The same drawing runs through the list, each space, the shortlist and the buildings page.

Static HTML, CSS and JavaScript. No framework, no backend. Nothing a visitor types leaves the browser tab.

## Work on it

| What | Where |
|---|---|
| Spaces, rents, dates, buildings, documents | `assets/js/data.js` (dates are months from today) |
| Page content | `build/pages.cjs` |
| Header, footer, head | `build/layout.cjs` |
| Drawings and floor plans | `assets/js/yard.js` |
| Tokens and page styles | `assets/css/site.css` |
| Filters, forms, lists, messages | `assets/css/flows.css` |

```
node build/site.cjs            # write the 19 pages
node build/site.cjs --check    # fail if a page is out of date or a link is broken
python3 -m http.server 8904    # serve
node qa/e2e.cjs                # test every flow (needs Playwright)
```

Never edit the HTML files by hand; they are generated.

## Flows

Find a space, open it, save up to six, compare, book a tour of up to three, reschedule or cancel, send an enquiry, edit or withdraw it, download plans and lists. Each has loading, empty, error and undo states. Add `?demo=1` to a page to simulate a failed request or reset the data.

## What is invented

Everything: the place, units, rents, dates, travel times, opening hours and reuse figures. The email uses the reserved `.example` domain. Photos show other real places, see `docs/redesign/photo-credits.md`.
