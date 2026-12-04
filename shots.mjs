// RANTAI KATA — playtest + screenshot (fresh v2).
// Server statis untuk game/, lalu Playwright (headless shell) memainkan game
// sungguhan: kata valid lewat suggest() yang sama dengan tombol Hint,
// lalu screenshot 4 momen: how-to, main, combo, game over.
// Jalan: node shots.mjs (dari repo root). Keluar 1 bila ada langkah gagal.
import { createServer } from 'node:http';
import { readFileSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '/home/hatch/workspace/makefun-word-game-20261206/tools/node_modules/playwright-core/index.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const GAME_DIR = join(ROOT, 'game');
const SHOTS_DIR = join(ROOT, 'screenshots');
const CHROME = '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';

const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' };

const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const path = join(GAME_DIR, url === '/' ? 'index.html' : url);
  if (!path.startsWith(GAME_DIR) || !existsSync(path) || !statSync(path).isFile()) {
    res.writeHead(404);
    res.end('not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': MIME[extname(path)] ?? 'application/octet-stream' });
  res.end(readFileSync(path));
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (msg) => {
  console.error(`FAIL: ${msg}`);
  process.exitCode = 1;
  throw new Error(msg);
};

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
console.log(`server: http://127.0.0.1:${port}/`);

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text()}`);
});
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

const state = () => page.evaluate(() => {
  const s = window.__rantai.state;
  return {
    score: s.score, chain: s.chain, level: s.level, wordsFound: s.wordsFound,
    requiredLetter: s.requiredLetter, timeLeft: Math.round(s.timeLeft * 10) / 10,
    status: s.status, hintsLeft: s.hintsLeft, message: s.message,
    selected: s.selected.length,
  };
});

try {
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__rantai !== undefined, null, { timeout: 5000 });
  await sleep(400);
  mkdirSync(SHOTS_DIR, { recursive: true });

  // 1 — layar how-to.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: join(SHOTS_DIR, '1-howto.jpg'), type: 'jpeg', quality: 85 });
  console.log('shot 1-howto.jpg: how-to terlihat');

  // Mulai main.
  await page.click('#btn-start');
  await sleep(300);

  // Main sungguhan: tiap ronde minta saran kata (pencari kata game yang sama
  // dengan tombol Hint), klik ubinnya, kirim.
  let goldWord = false;
  let played = 0;
  for (let round = 0; round < 10; round++) {
    const sug = await page.evaluate(() => window.__rantai.suggest());
    if (!sug) fail(`ronde ${round + 1}: suggest() tidak menemukan kata`);
    for (const pos of sug.path) {
      await page.click(`.tile[data-pos="${pos}"]`);
      await sleep(60);
    }
    // 2 — ronde berjalan: kata ronde ke-2 sedang dipilih (belum dikirim),
    // supaya screenshot menunjukkan pilihan pemain + kata berjalan + skor.
    if (round === 1) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: join(SHOTS_DIR, '2-play.jpg'), type: 'jpeg', quality: 85 });
      console.log(`shot 2-play.jpg: kata "${sug.word}" sedang dipilih`);
    }
    const before = await state();
    await page.click('#btn-submit');
    await sleep(250);
    const after = await state();
    if (after.score <= before.score) fail(`ronde ${round + 1}: skor tidak naik setelah kirim "${sug.word}"`);
    if (after.wordsFound !== before.wordsFound + 1) fail(`ronde ${round + 1}: wordsFound tidak naik`);
    if (after.message.includes('EMAS')) goldWord = true;
    played = round + 1;
    console.log(`ronde ${played}: "${sug.word}" +${after.score - before.score} skor=${after.score} rantai=x${after.chain} level=${after.level} wajib=${after.requiredLetter}`);
    if (after.chain >= 3 && played >= 3) break;
  }
  if (played < 3) fail('kurang dari 3 kata berhasil dimainkan');

  // 3 — momen combo (rantai x3+).
  const st3 = await state();
  if (st3.chain < 3) fail(`rantai hanya x${st3.chain}, combo tidak tercapai`);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: join(SHOTS_DIR, '3-combo.jpg'), type: 'jpeg', quality: 85 });
  console.log(`shot 3-combo.jpg: rantai x${st3.chain} (kata emas: ${goldWord ? 'ya' : 'tidak'})`);

  // Uji hint: harus menyorot ubin.
  const hintsBefore = (await state()).hintsLeft;
  await page.click('#btn-hint');
  await sleep(200);
  const hintTiles = await page.locator('.tile.hint').count();
  const hintsAfter = (await state()).hintsLeft;
  if (hintTiles === 0) fail('hint tidak menyorot ubin');
  if (hintsAfter !== hintsBefore - 1) fail('hint tidak mengurangi jatah');
  console.log(`hint OK: ${hintTiles} ubin disorot, sisa ${hintsAfter}`);
  await sleep(3100); // sorotan hilang sendiri

  // Uji kata tidak valid: pilih 3 ubin lalu kirim kata yang tidak diawali huruf wajib.
  // Cari jalur 3 ubin yang hurufnya bukan kata valid / tidak diawali huruf wajib.
  const invalid = await page.evaluate(() => {
    const s = window.__rantai.state;
    const tiles = s.tiles;
    const req = s.requiredLetter;
    for (let a = 0; a < 25; a++) {
      for (const b of [a - 6, a - 5, a - 4, a - 1, a + 1, a + 4, a + 5, a + 6]) {
        if (b < 0 || b >= 25 || b === a) continue;
        const w2 = tiles[a].text + tiles[b].text;
        for (const c of [b - 6, b - 5, b - 4, b - 1, b + 1, b + 4, b + 5, b + 6]) {
          if (c < 0 || c >= 25 || c === a || c === b) continue;
          const w3 = w2 + tiles[c].text;
          if (w3[0] !== req) return { path: [a, b, c], word: w3 };
        }
      }
    }
    return null;
  });
  if (!invalid) fail('tidak menemukan jalur kata-tidak-valid untuk diuji');
  const chainBefore = (await state()).chain;
  for (const pos of invalid.path) {
    await page.click(`.tile[data-pos="${pos}"]`);
    await sleep(60);
  }
  await page.click('#btn-submit');
  await sleep(250);
  const afterInvalid = await state();
  if (afterInvalid.chain !== 1) fail(`kata tidak valid "${invalid.word}" tidak mereset rantai (rantai x${afterInvalid.chain})`);
  console.log(`kata tidak valid OK: "${invalid.word}" ditolak, rantai reset x${chainBefore} -> x1`);

  // Uji keyboard: Enter kirim kata valid berikutnya.
  const sug2 = await page.evaluate(() => window.__rantai.suggest());
  if (!sug2) fail('suggest() kosong sebelum uji keyboard');
  for (const pos of sug2.path) {
    await page.click(`.tile[data-pos="${pos}"]`);
    await sleep(60);
  }
  await page.keyboard.press('Enter');
  await sleep(250);
  const afterEnter = await state();
  if (afterEnter.wordsFound < 1) fail('Enter tidak mengirim kata');
  console.log(`keyboard OK: Enter mengirim "${sug2.word}"`);

  // 4 — game over: paksa timer 1,5 detik lalu tunggu habis.
  await page.evaluate(() => window.__rantai.setTimeLeft(1.5));
  await sleep(2200);
  const over = await state();
  if (over.status !== 'over') fail('timer habis tapi status bukan over');
  const overVisible = await page.locator('#gameover:not(.hidden)').count();
  if (overVisible !== 1) fail('layar game over tidak tampil');
  await sleep(300);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: join(SHOTS_DIR, '4-end.jpg'), type: 'jpeg', quality: 85 });
  console.log(`shot 4-end.jpg: game over skor=${over.score} kata=${over.wordsFound} level=${over.level}`);

  // Restart.
  await page.click('#btn-again');
  await sleep(300);
  const restarted = await state();
  if (restarted.status !== 'playing' || restarted.score !== 0 || restarted.wordsFound !== 0) {
    fail('restart tidak mereset permainan');
  }
  console.log('restart OK: skor 0, status playing');

  if (errors.length > 0) fail(`error console/page: ${errors.join(' | ')}`);
  console.log(`PLAYTEST LULUS: ${played} kata dimainkan, skor akhir ${over.score}`);
} finally {
  await browser.close();
  server.close();
}
