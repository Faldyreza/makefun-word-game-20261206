// RANTAI KATA — entrypoint: salin game/ + screenshots/ ke /output,
// lalu tulis /output/dossier.json dengan buildDossier dari vendor/makefun-game.ts.
// Berjalan di Node 22+ tanpa build step. Di luar grader, MAKEFUN_OUTPUT_DIR
// menggantikan /output. Tidak pernah menghapus /output itu sendiri,
// hanya isinya.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

// Kosongkan ISI /output saja — foldernya tetap ada.
for (const entry of readdirSync(outDir)) {
  rmSync(join(outDir, entry), { recursive: true, force: true });
}

cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`dossier written: ${dossier.length} bytes -> ${join(outDir, 'dossier.json')}`);
