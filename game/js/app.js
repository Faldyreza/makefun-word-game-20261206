// RANTAI KATA — bootstrap: layar how-to, loop timer, restart, hook uji.
import { createGame, tick, findWord, timeForLevel } from './engine.js';
import { mountUI } from './ui.js';

const $ = (id) => document.getElementById(id);

const els = {
  grid: $('grid'),
  score: $('score'),
  level: $('level'),
  chain: $('chain'),
  words: $('words'),
  reqLetter: $('req-letter'),
  timerFill: $('timer-fill'),
  timerText: $('timer-text'),
  currentWord: $('current-word'),
  message: $('message'),
  submitBtn: $('btn-submit'),
  clearBtn: $('btn-clear'),
  hintBtn: $('btn-hint'),
  howto: $('howto'),
  gameover: $('gameover'),
  overScore: $('over-score'),
  overWords: $('over-words'),
  overChain: $('over-chain'),
  overLevel: $('over-level'),
};

let state = createGame();
let ui = mountUI(state, els);
let timerId = null;

function startLoop() {
  if (timerId) clearInterval(timerId);
  timerId = setInterval(() => {
    tick(state, 0.1);
    ui.renderTimer();
    if (state.status === 'over') {
      clearInterval(timerId);
      timerId = null;
      ui.render();
    }
  }, 100);
}

function startGame() {
  state = createGame();
  ui = mountUI(state, els);
  ui.hideOverlays();
  ui.render();
  ui.renderTimer();
  startLoop();
}

$('btn-start').addEventListener('click', startGame);
$('btn-again').addEventListener('click', startGame);

// Layar awal: how-to terlihat, grid di belakangnya sudah terisi.
ui.render();
ui.renderTimer();

// Hook untuk playtest otomatis (dipakai skrip screenshot, bukan jalan pintas skor:
// suggest() memakai pencari kata yang sama dengan tombol Hint di dalam game).
window.__rantai = {
  get state() {
    return state;
  },
  suggest: () => findWord(state.tiles, state.requiredLetter),
  setTimeLeft: (s) => {
    state.timeLeft = s;
  },
  timeForLevel,
  newGame: startGame,
};
