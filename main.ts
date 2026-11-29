// Girder & Gale hands itself in. The grader runs `node /bot/main.ts` with the repository read-only
// at /bot and an empty /output: this program copies the playable game (game/) and its
// screenshots (screenshots/) next to it into the output directory as fresh files, then writes
// dossier.json with make.fun's vendored library. Nothing here reads the clock or a random source,
// so two runs write the same bytes. Outside the grader, MAKEFUN_OUTPUT_DIR names the output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DossierError, buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The gate's own limits, so a run here fails where the scorer would refuse. */
const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/**
 * Copy a directory tree file by file, in sorted order, writing each file anew: copies of /bot's
 * read-only files would otherwise keep mode 0444. Returns how many entries it wrote.
 */
function copyTree(from: string, to: string, skipHidden: boolean): number {
  mkdirSync(to, { recursive: true });
  let written = 0;
  for (const name of readdirSync(from).sort()) {
    if (skipHidden && name.startsWith('.')) continue;
    const source = join(from, name);
    const target = join(to, name);
    const info = lstatSync(source);
    if (info.isDirectory()) written += 1 + copyTree(source, target, skipHidden);
    else if (info.isFile()) {
      writeFileSync(target, readFileSync(source));
      written += 1;
    }
  }
  return written;
}

const gameEntries = copyTree(join(repoDir, 'game'), join(outputDir, 'game'), false);
const shotEntries = copyTree(join(repoDir, 'screenshots'), join(outputDir, 'screenshots'), true);

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, GATE_CAPS));
  console.log(`Girder & Gale: ${gameEntries} game entries and ${shotEntries} screenshots handed in with dossier.json`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
