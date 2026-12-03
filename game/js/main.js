// main.js — loop utama + state JATUH KATA.
// Layar: howto → play → end. Blitz 90 detik, sumur 7×10, ubin jatuh berkala.
// ?shot=howto|play|combo|end&seed=N membekukan satu state deterministik
// untuk screenshot (dipakai shots.js, bukan bagian dari permainan normal).

import { WORD_COUNT, isWord } from "./words.js";
import { COLS, ROWS, createWell, dropTile, clearTiles, settle, stackHeight, makeRng } from "./well.js";
import { sfx, setMuted, isMuted } from "./audio.js";
import { createInput } from "./input.js";
import { draw, VIEW } from "./render.js";

const ROUND_SECONDS = 90;
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");
const SEED = Number(params.get("seed") || 20261203);

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = VIEW.W;
canvas.height = VIEW.H;

const state = {
  canvas,
  screen: "howto",
  paused: false,
  frozen: Boolean(SHOT),
  well: createWell(),
  selection: [],
  score: 0,
  wordsFound: [],
  longestWord: "",
  lastWord: "",
  timeLeft: ROUND_SECONDS,
  message: null,
  particles: [],
  floats: [],
  stackHeight: 0,
  shakeUntil: 0,
  shakeMag: 0,
  endReason: null,
  dictSize: WORD_COUNT,
  rng: makeRng(SEED),
  dropIn: 1.4,
  falling: null,
  tileSize: VIEW.STEP,
  wellX: VIEW.WELL_X,
  wellY: VIEW.WELL_Y,
};

function now() { return Date.now(); }

function flashMessage(text, kind = "info", ms = 2000) {
  state.message = { text, kind, until: now() + ms };
}

function burstAt(r, c, color, n = 14) {
  const x = VIEW.WELL_X + c * VIEW.STEP + VIEW.TILE / 2;
  const y = VIEW.WELL_Y + r * VIEW.STEP + VIEW.TILE / 2;
  for (let i = 0; i < n; i++) {
    const a = state.rng() * Math.PI * 2;
    const sp = 60 + state.rng() * 160;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      life: 0.6 + state.rng() * 0.4, maxLife: 1,
      color, size: 3 + state.rng() * 4,
    });
  }
}

function addFloat(x, y, text, color) {
  state.floats.push({ x, y, text, color, life: 1.2, maxLife: 1.2 });
}

/** Kata yang sedang dirangkai dari pilihan. */
function currentWord() {
  return state.selection.map((p) => state.well[p.r][p.c]?.letter || "").join("");
}

/** Rantai ×2 aktif bila huruf pertama kata = huruf terakhir kata sebelumnya. */
function chainReady() {
  const w = currentWord();
  return state.lastWord.length > 0 && w.length > 0 && w[0] === state.lastWord.slice(-1);
}

function submitWord() {
  const word = currentWord();
  if (state.selection.length === 0) return;
  if (word.length < 3) {
    flashMessage("Kata minimal 3 huruf!", "bad");
    sfx.invalid();
    return;
  }
  if (!isWord(word)) {
    flashMessage("“" + word + "” bukan kata — coba kata lain", "bad");
    sfx.invalid();
    state.shakeUntil = now() + 250;
    state.shakeMag = 6;
    return;
  }
  const chain = chainReady();
  const usedGold = state.selection.some((p) => state.well[p.r][p.c]?.gold);
  let pts = word.length * word.length * 10;
  if (chain) pts *= 2;
  if (usedGold) pts += 50;
  state.score += pts;
  state.wordsFound.push({ word, pts, chain });
  if (word.length > state.longestWord.length) state.longestWord = word;
  // Ledakan partikel di tiap ubin kata.
  for (const p of state.selection) burstAt(p.r, p.c, chain ? "#ffd23c" : "#ffb84d");
  const mid = state.selection[Math.floor(state.selection.length / 2)];
  addFloat(
    VIEW.WELL_X + mid.c * VIEW.STEP + VIEW.TILE / 2,
    VIEW.WELL_Y + mid.r * VIEW.STEP - 10,
    "+" + pts + (chain ? "  RANTAI ×2!" : ""),
    chain ? "#ffd23c" : "#8dff9e",
  );
  clearTiles(state.well, state.selection);
  settle(state.well);
  state.selection = [];
  state.lastWord = word;
  if (usedGold) sfx.gold();
  if (chain) sfx.chain();
  sfx.valid(word.length);
  flashMessage("✓ " + word + "  +" + pts + (chain ? "  — RANTAI ×2!" : "") + (usedGold ? "  +emas" : ""), "good");
  state.stackHeight = stackHeight(state.well);
}

function endRound(reason) {
  if (state.screen !== "play") return;
  state.screen = "end";
  state.endReason = reason;
  state.selection = [];
  sfx.gameOver();
}

function startRound() {
  state.well = createWell();
  state.selection = [];
  state.score = 0;
  state.wordsFound = [];
  state.longestWord = "";
  state.lastWord = "";
  state.timeLeft = ROUND_SECONDS;
  state.message = null;
  state.particles = [];
  state.floats = [];
  state.stackHeight = 0;
  state.paused = false;
  state.dropIn = 1.2;
  state.falling = null;
  state.screen = "play";
  sfx.start();
  flashMessage("Ronde dimulai — rangkai kata pertamamu!", "good", 2500);
}

function dropOne() {
  const placed = dropTile(state.well, state.rng);
  if (!placed) { endRound("full"); return; }
  // Animasi jatuh singkat dari atas sumur ke posisinya.
  state.falling = {
    col: placed.col, row: placed.row,
    letter: placed.letter, gold: placed.gold,
    fromY: VIEW.WELL_Y - VIEW.STEP,
    toY: VIEW.WELL_Y + placed.row * VIEW.STEP,
    start: performance.now(), dur: 200,
  };
  // Ubin sudah ada di sumur; animasi hanya visual — sembunyikan sel sampai mendarat.
  state.well[placed.row][placed.col] = null;
  state._pendingTile = placed;
  sfx.drop();
  state.stackHeight = stackHeight(state.well);
  if (state.stackHeight >= 8) {
    state.shakeUntil = now() + 300;
    state.shakeMag = 4;
    sfx.danger();
  }
  // Makin cepat seiring skor naik: 1,4 dtk → 0,55 dtk.
  state.dropIn = Math.max(0.55, 1.4 - state.score * 0.00025);
}

const actions = {
  advance() {
    if (state.screen === "howto" || state.screen === "end") startRound();
  },
  restart() { startRound(); },
  addToSelection(pos) {
    if (state.selection.length >= 8) { flashMessage("Rantai maksimal 8 huruf!", "warn"); return; }
    state.selection.push(pos);
    sfx.select(state.selection.length);
  },
  trimSelection(n) {
    state.selection = state.selection.slice(0, n);
    sfx.deselect();
  },
  popSelection() {
    state.selection.pop();
    sfx.deselect();
  },
  clearSelection() {
    state.selection = [];
    sfx.deselect();
  },
  submitWord,
  flashMessage,
  togglePause() {
    state.paused = !state.paused;
    flashMessage(state.paused ? "Jeda — tekan P untuk lanjut" : "Lanjut!", "info", 1200);
  },
  toggleMute() {
    setMuted(!isMuted());
    flashMessage(isMuted() ? "Suara dimatikan (M untuk nyalakan)" : "Suara dinyalakan", "info", 1200);
  },
};

createInput(state, actions);

// ---- Preset deterministik untuk screenshot (?shot=...) ----
function presetWell(rows) {
  const well = createWell();
  rows.forEach((line, r) => {
    for (let c = 0; c < Math.min(line.length, COLS); c++) {
      const ch = line[c];
      if (ch === "." || ch === " ") continue;
      const gold = ch === ch.toLowerCase();
      well[r][c] = { letter: ch.toUpperCase(), gold, born: 0 };
    }
  });
  return well;
}

function applyShot() {
  if (!SHOT) return;
  if (SHOT === "howto") {
    state.screen = "howto";
  } else if (SHOT === "play") {
    state.screen = "play";
    state.well = presetWell([
      ".......",
      ".......",
      ".......",
      "..K....",
      ".A.T...",
      "SENJA..",
      "BAHAR..",
      ".PELAN.",
      "GIRU...",
      "SUMUR..",
    ]);
    state.selection = [
      { r: 5, c: 0 }, { r: 5, c: 1 }, { r: 5, c: 2 }, { r: 5, c: 3 }, { r: 5, c: 4 },
    ];
    state.score = 1240;
    state.timeLeft = 62;
    state.wordsFound = [
      { word: "PELANGI", pts: 490, chain: false },
      { word: "BAHARI", pts: 360, chain: true },
    ];
    state.longestWord = "PELANGI";
    state.lastWord = "BAHARI";
    state.stackHeight = stackHeight(state.well);
    flashMessage("✓ BAHARI  +360  — RANTAI ×2!", "good", 60000);
  } else if (SHOT === "combo") {
    state.screen = "play";
    state.well = presetWell([
      ".......",
      ".......",
      ".......",
      ".......",
      "..i....",
      "..K....",
      "..AN...",
      ".BAHAR.",
      "PELANGI",
      "SUMUR..",
    ]);
    state.selection = [
      { r: 4, c: 2 }, { r: 5, c: 2 }, { r: 6, c: 2 }, { r: 6, c: 3 },
    ];
    state.score = 2310;
    state.timeLeft = 47;
    state.wordsFound = [
      { word: "PELANGI", pts: 490, chain: false },
      { word: "SENJA", pts: 250, chain: false },
      { word: "JATUH", pts: 250, chain: false },
    ];
    state.longestWord = "PELANGI";
    state.lastWord = "PELANGI";
    state.stackHeight = stackHeight(state.well);
    flashMessage("⛓ RANTAI ×2! Huruf I melanjutkan PELANGI", "good", 60000);
    // Partikel emas di sekitar rantai.
    for (const p of state.selection) burstAt(p.r, p.c, "#ffd23c", 18);
    addFloat(VIEW.WELL_X + 2 * VIEW.STEP + 31, VIEW.WELL_Y + 4 * VIEW.STEP - 8, "+320  RANTAI ×2!", "#ffd23c");
  } else if (SHOT === "end") {
    state.screen = "end";
    state.endReason = "time";
    state.score = 3420;
    state.longestWord = "PELANGI";
    state.wordsFound = [
      { word: "PELANGI", pts: 490, chain: false },
      { word: "BAHARI", pts: 360, chain: true },
      { word: "SENJA", pts: 250, chain: false },
      { word: "JATUH", pts: 250, chain: false },
      { word: "IKAN", pts: 160, chain: true },
      { word: "GURU", pts: 160, chain: false },
      { word: "BOLA", pts: 160, chain: false },
      { word: "AIR", pts: 90, chain: false },
    ];
    state.timeLeft = 0;
  }
}

applyShot();
window.__game = state;

// ---- Loop ----
let last = performance.now();
function frame(t) {
  const dt = Math.min(0.1, (t - last) / 1000);
  last = t;

  // Animasi ubin jatuh.
  if (state.falling) {
    const f = state.falling;
    if (t - f.start >= f.dur) {
      state.well[state._pendingTile.row][state._pendingTile.col] = {
        letter: state._pendingTile.letter, gold: state._pendingTile.gold, born: now(),
      };
      state.falling = null;
      state._pendingTile = null;
    }
  }

  // Partikel + teks melayang selalu jalan.
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floats) { f.y -= 34 * dt; f.life -= dt; }
  state.floats = state.floats.filter((f) => f.life > 0);

  if (state.screen === "play" && !state.paused && !state.frozen) {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) { state.timeLeft = 0; endRound("time"); }
    state.dropIn -= dt;
    if (state.dropIn <= 0 && state.screen === "play") dropOne();
  }

  ctx.clearRect(0, 0, VIEW.W, VIEW.H);
  state.chainReady = chainReady();
  draw(ctx, state, now());
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
