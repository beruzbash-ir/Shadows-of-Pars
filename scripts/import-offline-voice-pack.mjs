#!/usr/bin/env node
/**
 * Import a shp-voice-pack-v1 JSON file into the game's bundled offline audio.
 *
 * Usage:
 *   node scripts/import-offline-voice-pack.mjs ./voice-pack.json
 *   node scripts/import-offline-voice-pack.mjs ./voice-pack.json --force
 *
 * Requires ffmpeg. Existing clips are preserved; new clips are merged into
 * public/assets/audio/narration and the manifest is updated. Use --force to replace
 * audio for keys that already exist.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const inputPath = process.argv.slice(2).find((arg) => !arg.startsWith('--'));
const force = process.argv.includes('--force');

if (!inputPath) {
  console.error('Usage: node scripts/import-offline-voice-pack.mjs <voice-pack.json> [--force]');
  process.exit(1);
}

const pack = JSON.parse(fs.readFileSync(path.resolve(inputPath), 'utf8'));
if (pack?.format !== 'shp-voice-pack-v1' || !Array.isArray(pack.clips)) {
  throw new Error('Invalid voice pack. Expected format shp-voice-pack-v1.');
}

const outputDir = path.resolve('public/assets/audio/narration');
const manifestPath = path.join(outputDir, 'manifest.json');
fs.mkdirSync(outputDir, { recursive: true });

let manifest = { version: 2, entries: {} };
if (fs.existsSync(manifestPath)) {
  try {
    manifest = { ...manifest, ...JSON.parse(fs.readFileSync(manifestPath, 'utf8')) };
    manifest.entries ||= {};
  } catch {
    // Rebuild a fresh manifest if the existing one is malformed.
  }
}

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shp-voice-'));
let added = 0;
let skipped = 0;

try {
  for (const [index, clip] of pack.clips.entries()) {
    if (!clip?.key || !clip?.base64) {
      skipped++;
      continue;
    }

    const hash = createHash('sha256').update(clip.key, 'utf8').digest('hex').slice(0, 20);
    const fileName = `voice-${hash}.mp3`;
    const outputPath = path.join(outputDir, fileName);
    if (!force && manifest.entries[clip.key] && fs.existsSync(outputPath)) {
      skipped++;
      continue;
    }

    const wavPath = path.join(tempDir, `clip-${index}.wav`);
    const mp3Path = path.join(tempDir, `clip-${index}.mp3`);
    fs.writeFileSync(wavPath, Buffer.from(clip.base64, 'base64'));
    execFileSync('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-i', wavPath, '-vn', '-ac', '1', '-ar', '24000',
      '-c:a', 'libmp3lame', '-b:a', '48k', mp3Path,
    ], { stdio: 'inherit' });
    fs.copyFileSync(mp3Path, outputPath);
    manifest.entries[clip.key] = fileName;
    added++;
  }
} finally {
  fs.rmSync(tempDir, { recursive: true, force: true });
}

manifest.version = 2;
manifest.includedClips = Object.keys(manifest.entries).length;
manifest.complete = pack.complete === true;
manifest.codec = 'mp3';
manifest.bitrate = '48k';
manifest.updatedAt = new Date().toISOString();
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

console.log(`Voice import complete: ${added} added, ${skipped} skipped.`);
console.log(`Bundled voice clips in manifest: ${manifest.includedClips}.`);
