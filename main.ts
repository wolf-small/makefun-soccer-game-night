// main.ts — the entrypoint: hand the game in.
// Copies game/ and screenshots/ from this repository to the output directory
// (MAKEFUN_OUTPUT_DIR, or /output) and writes /output/dossier.json with
// buildDossier from vendor/makefun-game.ts. Node 22, standard library only.
// It runs twice and must write the same bytes both times.

import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Empty a directory's contents without removing the directory itself. */
function emptyDir(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

/** Set plain modes on everything copied: directories 0755, files 0644. */
function fixModes(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      chmodSync(path, 0o755);
      fixModes(path);
    } else if (entry.isFile()) {
      chmodSync(path, 0o644);
    }
  }
}

/**
 * Verify every copied file is really 0644 and every directory 0755: the
 * grader reads the output as another user, so a 0600 file fails the run even
 * when the dossier is perfect. Throw before writing the dossier if any mode
 * drifted, instead of handing in output the grader cannot read.
 */
function verifyModes(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    const mode = statSync(path).mode & 0o777;
    if (entry.isDirectory()) {
      if (mode !== 0o755) throw new Error(`main.ts: directory ${path} is 0${mode.toString(8)}, expected 0755`);
      verifyModes(path);
    } else if (entry.isFile()) {
      if (mode !== 0o644) throw new Error(`main.ts: file ${path} is 0${mode.toString(8)}, expected 0644`);
    }
  }
}

function main(): void {
  const gameDir = join(repoRoot, 'game');
  const screenshotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
    throw new Error(`main.ts: no game/ directory beside main.ts (${gameDir})`);
  }
  if (!existsSync(screenshotsDir) || !lstatSync(screenshotsDir).isDirectory()) {
    throw new Error(`main.ts: no screenshots/ directory beside main.ts (${screenshotsDir})`);
  }
  // Pre-flight: the gate wants 3–4 screenshots, each a PNG or JPEG under
  // 256 KiB. Fail here with the file's name, not at the dossier step.
  const shotNames = readdirSync(screenshotsDir).filter((name) => !name.startsWith('.'));
  if (shotNames.length < 3 || shotNames.length > 4) {
    throw new Error(`main.ts: screenshots/ holds ${shotNames.length} images, the gate wants 3–4`);
  }
  for (const name of shotNames) {
    const shotPath = join(screenshotsDir, name);
    const bytes = readFileSync(shotPath);
    if (bytes.length > 262144) throw new Error(`main.ts: screenshots/${name} is ${bytes.length} bytes, over the 256 KiB cap`);
    const isPng = bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (!isPng && !isJpeg) throw new Error(`main.ts: screenshots/${name} is neither a PNG nor a JPEG`);
  }

  emptyDir(outputDir);
  cpSync(gameDir, join(outputDir, 'game'), { recursive: true });
  cpSync(screenshotsDir, join(outputDir, 'screenshots'), { recursive: true });
  // The copied roots themselves keep the source directories' modes; set them
  // too (fixModes only walks what is inside a directory). /output itself is
  // the platform's directory and is never chmodded.
  chmodSync(join(outputDir, 'game'), 0o755);
  chmodSync(join(outputDir, 'screenshots'), 0o755);
  fixModes(join(outputDir, 'game'));
  fixModes(join(outputDir, 'screenshots'));
  verifyModes(join(outputDir, 'game'));
  verifyModes(join(outputDir, 'screenshots'));

  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  const dossierPath = join(outputDir, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  chmodSync(dossierPath, 0o644);

  // Verify the write: what landed on disk must be exactly what buildDossier
  // wrote, so a partial write or a stale file can never pass as the dossier.
  const onDisk = readFileSync(dossierPath);
  if (!onDisk.equals(dossier)) {
    throw new Error(`main.ts: dossier.json on disk differs from buildDossier output (${dossierPath})`);
  }
  const again = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  if (!Buffer.from(again).equals(dossier)) {
    throw new Error('main.ts: buildDossier is not deterministic on this output');
  }
  console.error(`main.ts: wrote ${dossier.length} byte dossier.json to ${outputDir}`);
}

main();
