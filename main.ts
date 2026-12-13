// TERRACE WATCH — flood beasts downhill: 7 maps, 6 wardens,
// 18 abilities, 5 beast kinds + boss, 6 terrains, 12 draft tools,
// enemy intents & hit forecasts shown. Hand-in program (Node 22).
// Copies game/ and screenshots/ to /output and writes dossier.json with
// buildDossier from vendor/makefun-game.ts, copied from the kit unchanged.
// Locally: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Screenshots (shots.json): the dawn-5 terrace battle with move and range
// overlays, damage preview and enemy intents, the dawn-7 Drowned Buffalo
// boss fight, the between-dawn tool draft, and the harvest debrief —
// game's own code in a browser.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
console.log(`dossier written (caps: ${DOSSIER_MAX_BYTES} bytes, ${DOSSIER_MAX_IMAGES} images, game path ${GAME_PATH_MAX_BYTES}, index ${INDEX_HTML_MAX_BYTES})`);
