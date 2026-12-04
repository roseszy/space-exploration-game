// EMBERFALL: The Last Light of Veyra — the entry program (Node 22,
// standard library only). It hands the game in: it copies this
// repository's game/ and screenshots/ beside this file into /output
// (MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json
// with buildDossier from the vendored make.fun library.
//
// The run is deterministic: files are copied in sorted order, no clock
// and no randomness anywhere in this program, so two runs write the
// same bytes. Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, lstatSync, readFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces: the dossier text cap, at most four
// screenshots of at most 256 KiB, and the game/ tree caps.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function listTree(dir: string, prefix: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) found.push(...listTree(join(dir, entry.name), rel));
    else if (entry.isFile()) found.push(rel);
    else found.push(`!${rel}`);
  }
  return found;
}

/** Every reason buildDossier would refuse, in plain words, before it stops at the first. */
function refusalLines(dir: string): string[] {
  const lines: string[] = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
    lines.push('game/ is missing (the playable game, index.html at its root)');
  } else {
    const files = listTree(gameDir, '');
    if (files.some((f) => f.startsWith('!'))) lines.push('game/ holds a symlink or special file (plain files only)');
    if (files.length > 993) lines.push(`game/ holds ${files.length} files and directories (max 993)`);
    const total = files.filter((f) => !f.startsWith('!')).reduce((sum, f) => sum + lstatSync(join(gameDir, f)).size, 0);
    if (total > 50331648) lines.push(`game/ is ${total} bytes (max 50331648)`);
    const tooLong = files.filter((f) => Buffer.byteLength(f) > 1000);
    if (tooLong.length > 0) lines.push(`paths over 1000 bytes: ${tooLong.slice(0, 3).join(', ')}`);
    if (!existsSync(join(gameDir, 'index.html'))) lines.push('game/index.html is missing');
  }
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
    lines.push('screenshots/ is missing (3 or 4 screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length < 3 || shots.length > 4) lines.push(`screenshots/ holds ${shots.length} images (need 3 or 4)`);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) lines.push(`screenshots/${name}: bad name (letters, digits and . _ -, not starting with . or -)`);
      if (lstatSync(path).size > 262144) lines.push(`screenshots/${name} is over 256 KiB`);
      const head = readFileSync(path).subarray(0, 3);
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) lines.push(`screenshots/${name} is neither PNG nor JPEG`);
    }
  }
  return lines;
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const lines = refusalLines(out);
  console.error('main.ts: no dossier.json written — buildDossier refuses this entry:');
  for (const line of lines.length > 0 ? lines : [`${err.message}`]) console.error(`  ${line}`);
  console.error(`(buildDossier stopped at the first it met: ${err.message})`);
  process.exit(1);
}

const dossierBytes = lstatSync(join(out, 'dossier.json')).size;
console.log(`main.ts: wrote ${join(out, 'dossier.json')} (${dossierBytes} bytes, max 1572864)`);
