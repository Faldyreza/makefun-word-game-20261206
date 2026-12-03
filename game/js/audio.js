// audio.js — semua bunyi prosedural via WebAudio, tanpa file suara.
// "tok" saat ubin jatuh, denting saat memilih, arpeggio saat kata valid,
// dengung rendah saat kata tidak dikenal, kilau saat rantai x2.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch { ctx = null; }
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  /** Ubin mendarat: ketukan kayu lembut. */
  drop() { tone(180, 0.09, "triangle", 0.10, 0, 120); },
  /** Ubin dipilih: denting pendek, makin tinggi seiring rantai. */
  select(n) { tone(520 + n * 45, 0.08, "sine", 0.12); },
  /** Pilihan dibatalkan. */
  deselect() { tone(320, 0.07, "sine", 0.07, 0, 240); },
  /** Kata valid: arpeggio naik. */
  valid(len) {
    const base = [523, 659, 784, 1047, 1319];
    for (let i = 0; i < Math.min(len, 5); i++) tone(base[i], 0.14, "sine", 0.14, i * 0.06);
  },
  /** Kata tidak dikenal: dengung rendah. */
  invalid() { tone(140, 0.22, "sawtooth", 0.06, 0, 90); tone(110, 0.22, "square", 0.04, 0, 70); },
  /** Rantai x2: kilau emas. */
  chain() {
    tone(1568, 0.18, "sine", 0.10);
    tone(2093, 0.22, "sine", 0.08, 0.07);
    tone(2637, 0.28, "sine", 0.06, 0.14);
  },
  /** Ubin emas dipakai: gemerincing. */
  gold() { tone(1760, 0.12, "triangle", 0.10); tone(2217, 0.16, "triangle", 0.08, 0.05); },
  /** Peringatan sumur hampir penuh. */
  danger() { tone(220, 0.12, "square", 0.05, 0, 180); },
  /** Game over: nada turun. */
  gameOver() {
    tone(392, 0.25, "triangle", 0.12);
    tone(311, 0.25, "triangle", 0.12, 0.22);
    tone(233, 0.5, "triangle", 0.12, 0.44);
  },
  /** Mulai ronde. */
  start() { tone(523, 0.12, "sine", 0.12); tone(784, 0.2, "sine", 0.12, 0.1); },
};
