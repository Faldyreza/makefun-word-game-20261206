# makefun-word-game-20261206

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Faldyreza/makefun-word-game-20261206/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Faldyreza/makefun-word-game-20261206/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**JATUH KATA** — game kata Blitz 90 detik: huruf jatuh seperti hujan ke sumur 7 kolom, pemain merangkai kata Indonesia dari ubin yang bersebelahan sebelum sumur penuh. Kata valid membersihkan ubin dan memberi skor (panjang² × 10), bonus rantai ×2 bila huruf pertama kata baru sama dengan huruf terakhir kata sebelumnya, dan ubin emas memberi +50.

## Run it

```sh
node serve.ts
# buka http://localhost:8080
```

Tidak ada build step, tidak ada network — file statis di `game/`, semua seni dan suara prosedural (canvas 2D + WebAudio). Main dengan mouse dan keyboard: klik ubin atau ketik huruf, ENTER kirim kata, Backspace batalkan, Esc kosongkan, P jeda, R ulang, M bisu.

---

<sub>Entered on [make.fun](https://make.fun/?ref=fldyrza&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
