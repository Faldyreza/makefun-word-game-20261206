// shots.mjs — ambil screenshot deterministik game/ dengan Playwright
// (chromium yang sudah terpasang di ~/.cache/ms-playwright).
//   node serve.ts --port 8901 &  node shots.mjs
// Membaca shots.json, memotret tiap query ke screenshots/<name> (1280x800,
// JPEG q80, harus <=256 KiB). Bukan bagian dari game yang diserahkan.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));
const base = process.argv[2] || 'http://localhost:8901';

const browser = await chromium.launch({
  executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',
  args: ['--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('pageerror', (e) => console.error('PAGE ERROR:', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.error('CONSOLE ERROR:', m.text()); });

for (const s of shots) {
  const url = base + '/' + s.query;
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  const path = join(here, 'screenshots', s.name);
  await page.screenshot({ path, type: 'jpeg', quality: 80 });
  const g = await page.evaluate(() => window.__game ? ({
    screen: window.__game.screen,
    score: window.__game.score,
    words: window.__game.wordsFound.map((w) => w.word),
    selection: window.__game.selection.length,
  }) : null);
  console.log(s.name, '->', JSON.stringify(g));
}
await browser.close();
console.log('done');
