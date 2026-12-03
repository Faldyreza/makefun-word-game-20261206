// well.js — sumur 7 kolom tempat ubin huruf jatuh dan menumpuk.
// Satu-satunya yang tahu isi sumur: menaruh ubin, mengosongkan kata, gravitasi.

export const COLS = 7;
export const ROWS = 10;

// Frekuensi huruf Bahasa Indonesia (bobot): vokal + konsonan umum lebih sering.
const BAG = [
  ["A", 9], ["N", 8], ["I", 8], ["E", 7], ["R", 7], ["T", 6], ["S", 6], ["K", 6], ["U", 6],
  ["M", 5], ["G", 5], ["L", 5], ["B", 5], ["D", 5], ["O", 5], ["P", 4], ["H", 4], ["Y", 4],
  ["C", 3], ["J", 3], ["W", 3], ["F", 2], ["V", 2], ["Z", 1], ["Q", 1], ["X", 1],
];
const BAG_TOTAL = BAG.reduce((s, [, w]) => s + w, 0);

/** RNG deterministik (mulberry32) supaya screenshot bisa diulang. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomLetter(rng) {
  let r = rng() * BAG_TOTAL;
  for (const [ch, w] of BAG) { r -= w; if (r <= 0) return ch; }
  return "A";
}

/** Buat sumur kosong: grid[baris][kolom], baris 0 = paling atas. */
export function createWell() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

export function countTiles(well) {
  let n = 0;
  for (const row of well) for (const c of row) if (c) n++;
  return n;
}

/** Tinggi tumpukan tertinggi (jumlah baris terisi dari bawah). */
export function stackHeight(well) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) if (well[r][c]) return ROWS - r;
  }
  return 0;
}

/** Kolom-kolom yang masih punya ruang (baris atas kosong). */
export function openColumns(well) {
  const open = [];
  for (let c = 0; c < COLS; c++) if (!well[0][c]) open.push(c);
  return open;
}

/**
 * Jatuhkan satu ubin ke kolom acak yang masih terbuka.
 * Mengembalikan {col,row,letter,gold} atau null bila sumur sudah penuh.
 */
export function dropTile(well, rng) {
  const open = openColumns(well);
  if (open.length === 0) return null;
  const col = open[Math.floor(rng() * open.length)];
  // Baris kosong terendah di kolom itu.
  let row = ROWS - 1;
  while (row >= 0 && well[row][col] !== null) row--;
  if (row < 0) return null;
  const gold = rng() < 0.08;
  const tile = { letter: randomLetter(rng), gold, born: Date.now() };
  well[row][col] = tile;
  return { col, row, ...tile };
}

/** Hapus ubin-ubin pada posisi-posisi yang diberikan. */
export function clearTiles(well, positions) {
  for (const { r, c } of positions) well[r][c] = null;
}

/** Runtuhkan tiap kolom: ubin jatuh ke bawah mengisi celah. */
export function settle(well) {
  for (let c = 0; c < COLS; c++) {
    let write = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (well[r][c]) {
        if (write !== r) { well[write][c] = well[r][c]; well[r][c] = null; }
        write--;
      }
    }
  }
}

/** Berdekatan 8 arah? (termasuk diagonal). */
export function isAdjacent(a, b) {
  return Math.abs(a.r - b.r) <= 1 && Math.abs(a.c - b.c) <= 1 && !(a.r === b.r && a.c === b.c);
}

/** Cari ubin berhuruf `letter` yang bersebelahan dengan `from` (atau di mana saja bila from null). */
export function findLetterTile(well, letter, from) {
  const hits = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const t = well[r][c];
      if (!t || t.letter !== letter) continue;
      if (!from || isAdjacent(from, { r, c })) hits.push({ r, c });
    }
  }
  return hits;
}
