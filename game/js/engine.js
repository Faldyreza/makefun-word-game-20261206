// RANTAI KATA — mesin permainan (grid, pencari kata, skor, timer, level).
// Tanpa DOM: state murni + fungsi. UI di ui.js, bootstrap di app.js.
import { WORDS, LETTER_VALUES, DIGRAPHS, DIGRAPH_VALUE, LETTER_POOL } from './words.js';

export const GRID = 5; // grid 5x5
export const MIN_WORD = 3; // kata minimal 3 huruf
export const MAX_CHAIN = 5; // pengali rantai maksimal x5
export const HINTS_PER_GAME = 3;
export const BASE_TIME = 25; // detik per kata di level 1
export const TIME_STEP = 2; // pengurangan per level
export const MIN_TIME = 10; // detik per kata paling cepat
export const WORDS_PER_LEVEL = 4; // tiap 4 kata valid naik 1 level
export const DIGRAPH_CHANCE = 0.08; // peluang ubin baru berupa digraf
export const GOLD_CHANCE = 0.08; // peluang ubin baru berwarna emas

const pick = (s) => s[Math.floor(Math.random() * s.length)];

// Satu ubin: { text: 'A' | 'NG', gold: boolean }
export function randomTile() {
  if (Math.random() < DIGRAPH_CHANCE) {
    return { text: DIGRAPHS[Math.floor(Math.random() * DIGRAPHS.length)], gold: Math.random() < GOLD_CHANCE };
  }
  return { text: pick(LETTER_POOL), gold: Math.random() < GOLD_CHANCE };
}

export function newGrid() {
  const tiles = [];
  for (let i = 0; i < GRID * GRID; i++) tiles.push(randomTile());
  return tiles;
}

const idx = (r, c) => r * GRID + c;
const inGrid = (r, c) => r >= 0 && r < GRID && c >= 0 && c < GRID;

// Semua tetangga (8 arah) sebuah posisi grid.
export function neighbors(pos) {
  const r = Math.floor(pos / GRID);
  const c = pos % GRID;
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      if (inGrid(r + dr, c + dc)) out.push(idx(r + dr, c + dc));
    }
  }
  return out;
}

// Cari satu kata valid di grid lewat DFS jalur bersebelahan (tanpa pakai ulang ubin).
// requiredLetter: huruf awal yang wajib (null = bebas). maxLen: panjang huruf maksimal.
// Mengembalikan { word, path } atau null. Kata terpanjang lebih diutamakan.
export function findWord(tiles, requiredLetter, maxLen = 7) {
  let best = null;
  const used = new Array(tiles.length).fill(false);
  const walk = (pos, letters, path) => {
    used[pos] = true;
    const next = letters + tiles[pos].text;
    path.push(pos);
    if (next.length >= MIN_WORD && next.length <= maxLen) {
      if ((!requiredLetter || next[0] === requiredLetter) && WORDS.has(next)) {
        if (!best || next.length > best.word.length) best = { word: next, path: [...path] };
      }
    }
    if (next.length < maxLen) {
      for (const n of neighbors(pos)) {
        if (!used[n]) walk(n, next, path);
      }
    }
    path.pop();
    used[pos] = false;
  };
  for (let start = 0; start < tiles.length; start++) {
    if (requiredLetter && tiles[start].text[0] !== requiredLetter) continue;
    walk(start, '', []);
  }
  return best;
}

// Acak ulang seluruh grid sampai ada kata valid diawali huruf wajib (maks 50x).
// Fallback: bila tetap tidak ada, pakai huruf awal dari kata apa pun yang ada.
export function ensurePlayable(tiles, requiredLetter) {
  for (let tries = 0; tries < 50; tries++) {
    if (findWord(tiles, requiredLetter)) return requiredLetter;
    for (let i = 0; i < tiles.length; i++) tiles[i] = randomTile();
  }
  const any = findWord(tiles, null);
  return any ? any.word[0] : requiredLetter;
}

export function timeForLevel(level) {
  return Math.max(MIN_TIME, BASE_TIME - TIME_STEP * (level - 1));
}

export function createGame() {
  const tiles = newGrid();
  const state = {
    tiles,
    selected: [],
    requiredLetter: ensurePlayable(tiles, null),
    score: 0,
    chain: 1,
    bestChain: 1,
    level: 1,
    wordsFound: 0,
    hintsLeft: HINTS_PER_GAME,
    timeLeft: timeForLevel(1),
    status: 'playing', // 'playing' | 'over'
    message: '',
    lastWord: null, // { word, points, gold }
    hintPath: null,
  };
  return state;
}

// Kata dari ubin yang dipilih (gabungan teks ubin, digraf = 2 huruf).
export function selectedWord(state) {
  return state.selected.map((i) => state.tiles[i].text).join('');
}

// Klik ubin: pilih bila bersebelahan dengan pilihan terakhir (atau pilihan pertama);
// klik ubin yang sudah dipilih = batalkan sampai ubin itu.
export function toggleTile(state, pos) {
  if (state.status !== 'playing') return false;
  const at = state.selected.indexOf(pos);
  if (at >= 0) {
    state.selected = state.selected.slice(0, at);
    return true;
  }
  if (state.selected.length === 0) {
    state.selected = [pos];
    return true;
  }
  const last = state.selected[state.selected.length - 1];
  if (neighbors(last).includes(pos)) {
    state.selected.push(pos);
    return true;
  }
  return false;
}

export function clearSelection(state) {
  state.selected = [];
}

// Nilai dasar kata: jumlah nilai huruf (digraf = 4) + bonus panjang.
function basePoints(state, word, usedGold) {
  let sum = 0;
  for (const pos of state.selected) {
    const t = state.tiles[pos];
    sum += t.text.length === 2 ? DIGRAPH_VALUE : (LETTER_VALUES[t.text] ?? 2);
  }
  if (word.length >= 6) sum += 20;
  else if (word.length >= 5) sum += 10;
  return sum;
}

// Kirim kata yang dipilih. Mengembalikan { ok, word, points, reason }.
export function submitWord(state) {
  const word = selectedWord(state);
  const fail = (reason) => {
    state.chain = 1;
    state.message = reason;
    state.selected = [];
    return { ok: false, word, points: 0, reason };
  };
  if (word.length < MIN_WORD) return fail(`Kata minimal ${MIN_WORD} huruf.`);
  if (state.requiredLetter && word[0] !== state.requiredLetter) {
    return fail(`Kata harus diawali huruf ${state.requiredLetter}.`);
  }
  if (!WORDS.has(word)) return fail(`"${word}" tidak ada di kamus.`);
  const usedGold = state.selected.some((i) => state.tiles[i].gold);
  const points = basePoints(state, word, usedGold) * state.chain * (usedGold ? 2 : 1);
  state.score += points;
  state.wordsFound += 1;
  state.chain = Math.min(MAX_CHAIN, state.chain + 1);
  state.bestChain = Math.max(state.bestChain, state.chain);
  state.level = Math.floor(state.wordsFound / WORDS_PER_LEVEL) + 1;
  state.lastWord = { word, points, gold: usedGold };
  state.message = `+${points} — "${word}"${usedGold ? ' (EMAS x2!)' : ''}`;
  // Isi ulang ubin yang terpakai dengan huruf baru, lalu jamin ada langkah.
  const cleared = [...state.selected];
  state.selected = [];
  for (const i of cleared) state.tiles[i] = randomTile();
  state.requiredLetter = word[word.length - 1];
  state.requiredLetter = ensurePlayable(state.tiles, state.requiredLetter);
  state.timeLeft = timeForLevel(state.level);
  state.hintPath = null;
  return { ok: true, word, points, reason: '' };
}

// Pakai satu hint: sorot satu kata valid diawali huruf wajib. Null bila hint habis.
export function useHint(state) {
  if (state.hintsLeft <= 0) return null;
  const found = findWord(state.tiles, state.requiredLetter);
  if (!found) return null;
  state.hintsLeft -= 1;
  state.hintPath = found.path;
  state.message = `Hint: ada kata "${found.word}" — coba ikuti sorotan emas.`;
  return found;
}

// Detik berjalan; habis = game over.
export function tick(state, dt) {
  if (state.status !== 'playing') return;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.status = 'over';
    state.message = 'Waktu habis!';
  }
}
