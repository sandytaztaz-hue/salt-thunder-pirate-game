// main.ts — the entry program: copies game/ and screenshots/ to /output and
// writes /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Node 22 standard library only. Deterministic: both runs write identical bytes.

import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = path.dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });
await cp(path.join(repoRoot, 'game'), path.join(outDir, 'game'), { recursive: true });
await cp(path.join(repoRoot, 'screenshots'), path.join(outDir, 'screenshots'), { recursive: true });
const dossier = buildDossier(outDir, caps);
await writeFile(path.join(outDir, 'dossier.json'), dossier);
