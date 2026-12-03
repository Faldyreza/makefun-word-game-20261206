// render.js — semua yang terlihat di JATUH KATA digambar di canvas 2D:
// langit senja, sumur kayu, ubin huruf, rantai emas, partikel, HUD,
// layar cara main dan layar akhir. Tanpa aset eksternal.

const W = 1280, H = 800;
const TILE = 62, GAP = 4, STEP = TILE + GAP;
const WELL_X = 64, WELL_Y = 92;
const PANEL_X = 580, PANEL_W = 636;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#2b1a4e");
  g.addColorStop(0.45, "#7a2d5e");
  g.addColorStop(0.75, "#e2603f");
  g.addColorStop(1, "#f7a44a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Matahari senja.
  const sx = 1050, sy = 150;
  const sg = ctx.createRadialGradient(sx, sy, 10, sx, sy, 130);
  sg.addColorStop(0, "rgba(255,214,130,0.95)");
  sg.addColorStop(0.5, "rgba(255,160,80,0.45)");
  sg.addColorStop(1, "rgba(255,160,80,0)");
  ctx.fillStyle = sg;
  ctx.fillRect(sx - 140, sy - 140, 280, 280);
  ctx.fillStyle = "#ffd682";
  ctx.beginPath(); ctx.arc(sx, sy, 46, 0, Math.PI * 2); ctx.fill();
  // Bintang-bintang kecil di langit atas.
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  for (let i = 0; i < 40; i++) {
    const bx = (i * 317) % W, by = (i * 173) % 200;
    ctx.fillRect(bx, by, 2, 2);
  }
  // Siluet bukit.
  ctx.fillStyle = "rgba(43,20,60,0.55)";
  ctx.beginPath();
  ctx.moveTo(0, 700);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 700 - Math.sin(x * 0.006 + 1.2) * 36 - 20);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  void t;
}

function drawWellFrame(ctx, state) {
  const shake = state.shakeUntil > Date.now() ? state.shakeMag : 0;
  const dx = shake ? (Math.random() - 0.5) * shake : 0;
  const dy = shake ? (Math.random() - 0.5) * shake : 0;
  ctx.save();
  ctx.translate(dx, dy);
  // Bingkai kayu sumur.
  ctx.fillStyle = "rgba(30,16,8,0.55)";
  rr(ctx, WELL_X - 14, WELL_Y - 14, 7 * STEP + 14, 10 * STEP + 14, 16);
  ctx.fill();
  ctx.strokeStyle = "#8a5a2b";
  ctx.lineWidth = 4;
  rr(ctx, WELL_X - 14, WELL_Y - 14, 7 * STEP + 14, 10 * STEP + 14, 16);
  ctx.stroke();
  // Garis bahaya: 3 baris teratas.
  ctx.fillStyle = "rgba(255,70,60,0.10)";
  ctx.fillRect(WELL_X, WELL_Y, 7 * STEP - GAP, 3 * STEP - GAP);
  ctx.strokeStyle = "rgba(255,90,70,0.45)";
  ctx.setLineDash([6, 6]);
  ctx.strokeRect(WELL_X, WELL_Y + 3 * STEP - GAP, 7 * STEP - GAP, 0);
  ctx.setLineDash([]);
  return { dx, dy };
}

function tilePos(r, c) {
  return { x: WELL_X + c * STEP, y: WELL_Y + r * STEP };
}

function drawTile(ctx, r, c, tile, selected, inChain, now, yOverride) {
  const { x, y: baseY } = tilePos(r, c);
  const y = yOverride !== undefined ? yOverride : baseY;
  const pulse = tile.gold ? 0.12 + 0.08 * Math.sin(now / 180 + r + c) : 0;
  // Bayangan.
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  rr(ctx, x + 2, y + 4, TILE, TILE, 12); ctx.fill();
  // Badan ubin kayu.
  const g = ctx.createLinearGradient(x, y, x, y + TILE);
  if (tile.gold) {
    g.addColorStop(0, "#ffe27a"); g.addColorStop(1, "#e8a91c");
  } else if (selected) {
    g.addColorStop(0, "#ffe9a8"); g.addColorStop(1, "#f2b13c");
  } else {
    g.addColorStop(0, "#e8c48f"); g.addColorStop(1, "#b98a4e");
  }
  ctx.fillStyle = g;
  rr(ctx, x, y, TILE, TILE, 12); ctx.fill();
  ctx.strokeStyle = tile.gold ? "#fff3b0" : (selected ? "#fff0b8" : "#7a4d22");
  ctx.lineWidth = selected || tile.gold ? 3.5 : 2;
  rr(ctx, x, y, TILE, TILE, 12); ctx.stroke();
  // Kilau emas.
  if (tile.gold) {
    ctx.fillStyle = `rgba(255,255,220,${0.35 + pulse})`;
    ctx.beginPath(); ctx.arc(x + TILE / 2, y + TILE / 2, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#7a5200";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("+50", x + TILE / 2, y + 15);
  }
  // Huruf.
  ctx.fillStyle = "#3a2210";
  ctx.font = "bold 34px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(tile.letter, x + TILE / 2, y + TILE / 2 + 2);
  if (inChain) {
    ctx.fillStyle = "rgba(255,210,60,0.25)";
    rr(ctx, x, y, TILE, TILE, 12); ctx.fill();
  }
  void now;
}

function drawChainLine(ctx, state) {
  const sel = state.selection;
  if (sel.length < 2) return;
  ctx.strokeStyle = "#ffd23c";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = "rgba(255,190,40,0.9)";
  ctx.shadowBlur = 12;
  ctx.beginPath();
  sel.forEach((p, i) => {
    const { x, y } = tilePos(p.r, p.c);
    const cx = x + TILE / 2, cy = y + TILE / 2;
    if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
  });
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function drawParticles(ctx, state, dt) {
  for (const p of state.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size * a + 1, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  void dt;
}

function drawFloats(ctx, state) {
  ctx.textAlign = "center";
  for (const f of state.floats) {
    const a = Math.max(0, f.life / f.maxLife);
    ctx.globalAlpha = a;
    ctx.font = "bold 26px sans-serif";
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.globalAlpha = 1;
  }
}

function drawHUD(ctx, state, now) {
  const x = PANEL_X;
  // Panel kanan.
  ctx.fillStyle = "rgba(20,10,30,0.55)";
  rr(ctx, x, 84, PANEL_W, 668, 18); ctx.fill();
  ctx.strokeStyle = "rgba(255,210,120,0.35)";
  ctx.lineWidth = 2;
  rr(ctx, x, 84, PANEL_W, 668, 18); ctx.stroke();

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  // Skor.
  ctx.fillStyle = "#ffe9a8";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("SKOR", x + 28, 128);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 54px sans-serif";
  ctx.fillText(String(state.score), x + 28, 182);
  // Timer.
  const tl = Math.max(0, Math.ceil(state.timeLeft));
  const urgent = tl <= 10 && state.screen === "play";
  ctx.fillStyle = urgent ? "#ff6b5e" : "#ffe9a8";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("WAKTU", x + 330, 128);
  ctx.fillStyle = urgent ? "#ff6b5e" : "#ffffff";
  ctx.font = "bold 54px sans-serif";
  ctx.fillText("0:" + String(tl).padStart(2, "0"), x + 330, 182);
  // Bar waktu.
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  rr(ctx, x + 28, 198, PANEL_W - 56, 10, 5); ctx.fill();
  ctx.fillStyle = urgent ? "#ff6b5e" : "#ffd23c";
  rr(ctx, x + 28, 198, (PANEL_W - 56) * (state.timeLeft / 90), 10, 5); ctx.fill();

  // Kata yang sedang dirangkai.
  const word = state.selection.map((p) => state.well[p.r][p.c]?.letter || "").join("");
  ctx.fillStyle = "#ffe9a8";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("KATA — tekan ENTER untuk kirim", x + 28, 246);
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  rr(ctx, x + 28, 258, PANEL_W - 56, 64, 12); ctx.fill();
  ctx.fillStyle = word ? "#ffd23c" : "rgba(255,255,255,0.45)";
  ctx.font = "bold 40px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(word || "—", x + PANEL_W / 2, 304);
  ctx.textAlign = "left";
  // Nilai kata bila valid.
  if (word.length >= 3) {
    ctx.font = "16px sans-serif";
    ctx.fillStyle = "#cfe8b0";
    ctx.fillText("nilai: " + (word.length * word.length * 10) + " poin" + (state.chainReady ? "  ×2 RANTAI!" : ""), x + 28, 344);
  }

  // Pesan umpan balik.
  if (state.message && state.message.until > now) {
    const m = state.message;
    ctx.font = "bold 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = m.kind === "good" ? "#8dff9e" : m.kind === "warn" ? "#ffb84d" : "#ff8d7e";
    ctx.fillText(m.text, x + PANEL_W / 2, 384);
    ctx.textAlign = "left";
  }

  // Bonus rantai.
  if (state.lastWord) {
    ctx.fillStyle = "#ffe9a8";
    ctx.font = "16px sans-serif";
    ctx.fillText("Kata terakhir: " + state.lastWord + "  →  mulai kata baru dengan huruf “" + state.lastWord.slice(-1) + "” untuk ×2!", x + 28, 420);
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = "16px sans-serif";
    ctx.fillText("Rangkai kata dari ubin yang bersebelahan (8 arah).", x + 28, 420);
  }

  // Daftar kata ditemukan.
  ctx.fillStyle = "#ffe9a8";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("KATA DITEMUKAN (" + state.wordsFound.length + ")", x + 28, 456);
  ctx.font = "18px sans-serif";
  ctx.fillStyle = "#ffffff";
  const found = state.wordsFound.slice(-8);
  found.forEach((w, i) => {
    ctx.fillText("✓ " + w.word + "  +" + w.pts + (w.chain ? "  ×2" : ""), x + 28, 484 + i * 26);
  });
  if (state.wordsFound.length === 0) {
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fillText("Belum ada — rangkai kata pertamamu!", x + 28, 484);
  }

  // Kontrol.
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.font = "15px sans-serif";
  ctx.fillText("Klik / ketik huruf • Enter kirim • Backspace batal • Esc kosongkan", x + 28, 712);
  ctx.fillText("P jeda • R ulang • M bisu", x + 28, 734);
  void now;
}

function drawTopBar(ctx, state) {
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 40px sans-serif";
  ctx.fillText("JATUH KATA", 64, 56);
  ctx.fillStyle = "#ffd23c";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("★ BLITZ 90 DETIK — huruf jatuh, rangkai kata sebelum sumur penuh!", 300, 50);
  // Indikator bahaya.
  if (state.screen === "play") {
    const h = state.stackHeight;
    if (h >= 7) {
      const blink = Math.floor(Date.now() / 300) % 2 === 0;
      ctx.fillStyle = blink ? "#ff6b5e" : "#ffb84d";
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("⚠ SUMUR HAMPIR PENUH — BERSIHKAN UBIN!", 1216, 54);
      ctx.textAlign = "left";
    }
  }
}

function wrapText(ctx, text, maxW) {
  const words = text.split(" ");
  const lines = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
    else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawHowTo(ctx, state) {
  ctx.fillStyle = "rgba(15,8,28,0.72)";
  ctx.fillRect(0, 0, W, H);
  const bx = 190, by = 90, bw = 900, bh = 620;
  ctx.fillStyle = "#241536";
  rr(ctx, bx, by, bw, bh, 22); ctx.fill();
  ctx.strokeStyle = "#ffd23c";
  ctx.lineWidth = 3;
  rr(ctx, bx, by, bw, bh, 22); ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd23c";
  ctx.font = "bold 56px sans-serif";
  ctx.fillText("JATUH KATA", W / 2, by + 78);
  ctx.fillStyle = "#ffffff";
  ctx.font = "22px sans-serif";
  ctx.fillText("Huruf jatuh seperti hujan. Rangkai kata sebelum sumur penuh!", W / 2, by + 116);

  const rows = [
    ["🌧  TWIST — HURUF JATUH", "Tiap detik ubin huruf baru jatuh ke sumur 7 kolom. Sumur penuh = game over."],
    ["🔤  RANGKAI KATA", "Klik ubin yang bersebelahan (8 arah) atau ketik hurufnya, lalu tekan ENTER."],
    ["✨  SKOR", "Kata valid = (panjang kata)² × 10. Kata 3 huruf = 90, kata 6 huruf = 360!"],
    ["⛓  BONUS RANTAI ×2", "Kata baru yang huruf pertamanya = huruf terakhir kata sebelumnya = skor ×2."],
    ["🪙  UBIN EMAS +50", "Kata yang memakai ubin emas dapat bonus 50 poin."],
    ["⏱  BLITZ 90 DETIK", "Satu ronde 90 detik. Game over saat waktu habis ATAU sumur penuh."],
  ];
  let y = by + 168;
  ctx.textAlign = "left";
  for (const [title, desc] of rows) {
    ctx.fillStyle = "#ffe9a8";
    ctx.font = "bold 21px sans-serif";
    ctx.fillText(title, bx + 48, y);
    ctx.fillStyle = "#e8dcff";
    ctx.font = "19px sans-serif";
    const lines = wrapText(ctx, desc, bw - 96);
    lines.forEach((ln, i) => ctx.fillText(ln, bx + 48, y + 28 + i * 24));
    y += 28 + lines.length * 24 + 12;
  }
  ctx.textAlign = "center";
  const blink = Math.floor(Date.now() / 500) % 2 === 0;
  ctx.fillStyle = blink ? "#ffd23c" : "#ffffff";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText("Klik di mana saja atau tekan ENTER untuk mulai", W / 2, by + bh - 36);
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.font = "16px sans-serif";
  ctx.fillText("Kontrol: klik / ketik huruf • Enter kirim • Backspace batal • Esc kosongkan • P jeda • R ulang • M bisu", W / 2, by + bh - 10);
  void state;
}

function drawEnd(ctx, state) {
  ctx.fillStyle = "rgba(15,8,28,0.72)";
  ctx.fillRect(0, 0, W, H);
  const bx = 290, by = 110, bw = 700, bh = 580;
  ctx.fillStyle = "#241536";
  rr(ctx, bx, by, bw, bh, 22); ctx.fill();
  ctx.strokeStyle = "#ffd23c";
  ctx.lineWidth = 3;
  rr(ctx, bx, by, bw, bh, 22); ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd23c";
  ctx.font = "bold 46px sans-serif";
  ctx.fillText(state.endReason === "time" ? "WAKTU HABIS!" : "SUMUR PENUH!", W / 2, by + 76);
  ctx.fillStyle = "#ffffff";
  ctx.font = "20px sans-serif";
  ctx.fillText(state.endReason === "time" ? "Ronde Blitz 90 detik selesai." : "Tidak ada lagi ruang untuk huruf baru.", W / 2, by + 110);

  ctx.fillStyle = "#ffe9a8";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("SKOR AKHIR", W / 2, by + 160);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 72px sans-serif";
  ctx.fillText(String(state.score), W / 2, by + 232);

  ctx.font = "20px sans-serif";
  ctx.fillStyle = "#e8dcff";
  const longest = state.longestWord || "—";
  ctx.fillText("Kata terpanjang: " + longest + "   •   Kata ditemukan: " + state.wordsFound.length, W / 2, by + 276);
  ctx.fillText("Kamus: " + state.dictSize + " kata Indonesia", W / 2, by + 306);

  // Daftar kata.
  ctx.fillStyle = "#ffe9a8";
  ctx.font = "bold 17px sans-serif";
  ctx.fillText("KATA-KATAMU", W / 2, by + 348);
  ctx.font = "18px sans-serif";
  ctx.fillStyle = "#ffffff";
  const list = state.wordsFound.slice(0, 10);
  list.forEach((w, i) => {
    const col = i % 2 === 0 ? W / 2 - 190 : W / 2 + 30;
    ctx.textAlign = "left";
    ctx.fillText("✓ " + w.word + "  +" + w.pts + (w.chain ? " ×2" : ""), col, by + 380 + Math.floor(i / 2) * 26);
  });
  if (list.length === 0) {
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.fillText("Tidak ada kata yang terkirim — coba lagi!", W / 2, by + 390);
  }
  ctx.textAlign = "center";
  const blink = Math.floor(Date.now() / 500) % 2 === 0;
  ctx.fillStyle = blink ? "#ffd23c" : "#ffffff";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText("Tekan R atau klik untuk main lagi", W / 2, by + bh - 36);
}

function drawPaused(ctx) {
  ctx.fillStyle = "rgba(15,8,28,0.66)";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 52px sans-serif";
  ctx.fillText("JEDA", W / 2, H / 2 - 10);
  ctx.font = "22px sans-serif";
  ctx.fillText("Tekan P untuk lanjut • R untuk mulai ulang", W / 2, H / 2 + 34);
}

export function draw(ctx, state, now) {
  drawSky(ctx, now);
  drawTopBar(ctx, state);
  if (state.screen === "howto") {
    drawHowTo(ctx, state);
    return;
  }
  const off = drawWellFrame(ctx, state);
  ctx.save();
  ctx.translate(off.dx, off.dy);
  const selSet = new Set(state.selection.map((p) => p.r + "," + p.c));
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 7; c++) {
      const t = state.well[r][c];
      if (!t) continue;
      const key = r + "," + c;
      drawTile(ctx, r, c, t, selSet.has(key), selSet.has(key), now);
    }
  }
  // Ubin yang sedang jatuh (animasi 200 ms dari atas sumur).
  if (state.falling) {
    const f = state.falling;
    const p = Math.min(1, (performance.now() - f.start) / f.dur);
    const ease = 1 - (1 - p) * (1 - p);
    const y = f.fromY + (f.toY - f.fromY) * ease;
    drawTile(ctx, f.row, f.col, { letter: f.letter, gold: f.gold }, false, false, now, y);
  }
  drawChainLine(ctx, state);
  ctx.restore();
  drawParticles(ctx, state);
  drawFloats(ctx, state);
  drawHUD(ctx, state, now);
  if (state.screen === "end") drawEnd(ctx, state);
  if (state.paused && state.screen === "play") drawPaused(ctx);
}

export const VIEW = { W, H, WELL_X, WELL_Y, TILE, STEP, PANEL_X };
