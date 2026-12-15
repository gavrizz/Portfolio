# Gavriel Sharabi — Portfolio

*The Chronicles of a 21st Century Designer.* A one-page portfolio set in an Arthurian, Avalon-blue world: blackletter display type, illuminated initials, gouache and screenprint illustration, and live shaders.

- **PDF to send:** [`export/Gavriel-Sharabi-Portfolio.pdf`](export/Gavriel-Sharabi-Portfolio.pdf). 12 pages, one per section, 1440px wide.
- **Web version:** [`docs/index.html`](docs/index.html). Static HTML and CSS, no build step.
- **Design source:** the Paper file *Personal Portfolio*, artboard "Portfolio v4 — Gavriel Sharabi".

## Run it locally

```bash
npm install          # only needed for the PDF export
npm run serve        # http://localhost:4173
npm run pdf          # rebuilds export/Gavriel-Sharabi-Portfolio.pdf
```

`npm run pdf` uses Playwright's Chromium. If none is installed, run `npx playwright install chromium` once, or point `CHROME_PATH` at a Chrome or Chromium binary.

## How it's built

- `docs/index.html`, `docs/styles.css`: the page, composed on a 1440px canvas like the Paper design. `docs/js/fit.js` zooms it down on narrower screens.
- `docs/js/shaders.js`: the hero sunbeams (GodRays) and the Projects silk (Warp), mounted with Paper's shader library (`docs/vendor/paper-shaders`, Apache-2.0). Before printing, each shader is frozen into a still image, so the PDF shows a frame of it.
- `scripts/build-pdf.mjs`: serves `docs/`, renders it in headless Chromium, and gives every section its own page sized to the section.
- In print, soft shadows become hairline edges, because blurred shadows render as grey boxes in many PDF viewers.

## Hosting

Turn on GitHub Pages under *Settings → Pages → Deploy from branch → `main` / `docs`* and the site goes live at `https://gavrizz.github.io/Portfolio/`.

## Credits

Product screenshots and covers belong to their companies and are shown as portfolio work. The Sepana cover is set in Xilosa by Átila Milanio. Third-party logos in *Tools of the Trade* are their owners' marks. Illustrations were generated for this portfolio in Paper.
