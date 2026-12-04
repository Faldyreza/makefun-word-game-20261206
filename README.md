# makefun-word-game-20261206

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Faldyreza/makefun-word-game-20261206/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Faldyreza/makefun-word-game-20261206/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**RANTAI KATA** — game kata berantai tanpa akhir: di papan 5x5, pemain merangkai kata Indonesia dari ubin yang bersebelahan. Twist-nya: setiap kata baru WAJIB diawali huruf terakhir kata sebelumnya (HURUF WAJIB tampil besar di layar). Ubin digraf NG / NY / SY / KH bernilai bonus, ubin emas menggandakan skor kata, kata valid beruntun menaikkan pengali rantai sampai x5, dan mode Endless mengetatkan timer tiap naik level (25 detik, minimal 10 detik). Hint 3x menyorot satu kata valid; papan selalu punya jalan, tidak ada jalan buntu.

## Run it

```sh
# layani folder game/ sebagai file statis, lalu buka di browser:
python3 -m http.server 8080 --directory game
# buka http://localhost:8080
```

Tidak ada build step, tidak ada network — file statis di `game/`. Main dengan mouse dan keyboard: klik ubin bersebelahan, Enter kirim kata, Backspace hapus pilihan, H hint.

---

<sub>Entered on [make.fun](https://make.fun/?ref=fldyrza&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
