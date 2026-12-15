// Renders docs/index.html to a PDF with one page per section.
// Each page is exactly as tall as its section, at the 1440px design width.
//
//   npm run pdf            -> export/Gavriel-Sharabi-Portfolio.pdf
//   CHROME_PATH=/path npm run pdf   (optional: use a specific Chromium)

import { createServer } from 'node:http';
import { readFile, mkdir, stat } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const siteDir = join(root, 'docs');
const outDir = join(root, 'export');
const outFile = join(outDir, 'Gavriel-Sharabi-Portfolio.pdf');

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.svg': 'image/svg+xml',
};

function serve() {
  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      let file = normalize(join(siteDir, path));
      if (!file.startsWith(siteDir)) throw new Error('outside root');
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
      res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
      res.end(await readFile(file));
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const cache = join(homedir(), 'Library/Caches/ms-playwright');
  if (existsSync(cache)) {
    const dirs = readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse();
    for (const d of dirs) {
      for (const p of [
        'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
        'chrome-mac/Chromium.app/Contents/MacOS/Chromium',
        'chrome-linux/chrome',
      ]) {
        const full = join(cache, d, p);
        if (existsSync(full)) return full;
      }
    }
  }
  for (const p of ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']) if (existsSync(p)) return p;
  return undefined; // let Playwright use its own default
}

const server = await serve();
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({
  executablePath: findChrome(),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 });
  page.on('console', (m) => m.type() === 'warning' && console.warn('[page]', m.text()));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((img) => img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; })));
  });
  await page.waitForFunction(() => window.__portfolio?.ready === true);
  await page.waitForTimeout(1500); // let the shaders draw a few frames
  await page.evaluate(() => window.__portfolio.freeze());

  // One PDF page per section, sized to the section.
  const sizes = await page.evaluate(() =>
    [...document.querySelectorAll('[data-page]')].map((el) => ({
      name: el.dataset.page,
      height: Math.ceil(el.getBoundingClientRect().height),
    })),
  );
  const css = sizes.map(({ name, height }) =>
    `@page ${name} { size: 1440px ${height}px; margin: 0; } [data-page="${name}"] { page: ${name}; }`,
  ).join('\n');
  await page.addStyleTag({ content: `${css}\nhtml, body { margin: 0 !important; }` });

  await mkdir(outDir, { recursive: true });
  await page.pdf({ path: outFile, printBackground: true, preferCSSPageSize: true });
  const { size } = await stat(outFile);
  console.log(`PDF: ${outFile} (${sizes.length} pages, ${(size / 1024 / 1024).toFixed(1)} MB)`);
  for (const s of sizes) console.log(`  ${s.name.padEnd(10)} 1440 × ${s.height}`);
} finally {
  await browser.close();
  server.close();
}
