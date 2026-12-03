// input.js — klik mouse + keyboard untuk JATUH KATA.
// Klik ubin: tambah ke rantai bila bersebelahan (8 arah), klik ulang: batalkan
// sampai ubin itu. Ketik huruf: pilih ubin berhuruf itu yang bersebelahan.
// Enter submit, Backspace batalkan terakhir, Esc kosongkan, P jeda, R ulang, M bisu.

import { isAdjacent, findLetterTile } from "./well.js";

export function createInput(state, actions) {
  const canvas = state.canvas;

  function tileAt(x, y) {
    const rect = canvas.getBoundingClientRect();
    const px = (x - rect.left) * (canvas.width / rect.width);
    const py = (y - rect.top) * (canvas.height / rect.height);
    const c = Math.floor((px - state.wellX) / state.tileSize);
    const r = Math.floor((py - state.wellY) / state.tileSize);
    if (c < 0 || c >= 7 || r < 0 || r >= 10) return null;
    return { r, c };
  }

  function onPointerDown(e) {
    if (state.screen !== "play") { actions.advance(); return; }
    if (state.paused) return;
    const pos = tileAt(e.clientX, e.clientY);
    if (!pos) return;
    const tile = state.well[pos.r][pos.c];
    if (!tile) return;
    const sel = state.selection;
    const idx = sel.findIndex((p) => p.r === pos.r && p.c === pos.c);
    if (idx >= 0) {
      // Klik ubin yang sudah dipilih: pangkas rantai sampai ubin itu.
      actions.trimSelection(idx + 1);
      return;
    }
    const last = sel[sel.length - 1];
    if (!last || isAdjacent(last, pos)) actions.addToSelection(pos);
    else actions.flashMessage("Ubin harus bersebelahan!");
  }

  function onKeyDown(e) {
    const k = e.key;
    if (k === "m" || k === "M") { actions.toggleMute(); return; }
    if (state.screen === "howto" || state.screen === "end") {
      if (k === "Enter" || k === " " || k === "r" || k === "R") actions.advance();
      return;
    }
    if (state.screen !== "play") return;
    if (k === "p" || k === "P") { actions.togglePause(); return; }
    if (state.paused) return;
    if (k === "r" || k === "R") { actions.restart(); return; }
    if (k === "Enter") { actions.submitWord(); return; }
    if (k === "Backspace") { actions.popSelection(); e.preventDefault(); return; }
    if (k === "Escape") { actions.clearSelection(); return; }
    if (/^[a-zA-Z]$/.test(k)) {
      const letter = k.toUpperCase();
      const last = state.selection[state.selection.length - 1] || null;
      const hits = findLetterTile(state.well, letter, last);
      if (hits.length > 0) {
        // Bila beberapa, pilih yang paling dekat dengan ubin terakhir.
        let best = hits[0];
        if (last) {
          let bd = Infinity;
          for (const h of hits) {
            const d = Math.abs(h.r - last.r) + Math.abs(h.c - last.c);
            if (d < bd) { bd = d; best = h; }
          }
        }
        actions.addToSelection(best);
      } else {
        actions.flashMessage("Tidak ada huruf " + letter + " di dekat rantai!");
      }
    }
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("keydown", onKeyDown);

  return {
    destroy() {
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    },
  };
}
