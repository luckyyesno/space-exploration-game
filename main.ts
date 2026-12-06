// Starward Survey — hand-in program (Node 22, standard library only).
//
// The game itself is the static site in game/ (open game/index.html in a desktop
// browser; it plays offline and loads nothing from the network). This program is
// only the courier: it copies game/ and screenshots/ from beside this file into
// the output directory and writes dossier.json there with buildDossier from the
// vendored make.fun library, exactly as the bounty requires. The grader runs it
// with /output as the destination; anywhere else, MAKEFUN_OUTPUT_DIR stands in:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// It reads nothing outside its own directory, writes only inside the output
// directory, and is deterministic: two runs over the same tree write the same
// dossier bytes.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's own caps, as the kit's RULES.txt states them: the dossier text is
// capped at 160 KiB, screenshots at 4 files of 256 KiB, game/ at 993 entries
// and 48 MiB with no path over 1,000 bytes.
const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoDir, 'screenshots'))) {
  cpSync(join(repoDir, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(outputDir, GATE_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier names the first cap the tree breaks; that is the fix to make.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
