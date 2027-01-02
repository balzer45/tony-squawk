#!/usr/bin/env node
// Builds cloudflare-pwa/ from the main repo for Cloudflare Pages deployment:
// - Copies runtime web assets (index.html, phone.html, icons, src/, data/, Three.js build files)
// - Packs active data/voice/*.mp3 into <=20 MiB binary packs + packs.json (keeps file count < 20,000)
// - Fetches the programs that run the language model and the voices in a browser (tools/web-ai.mjs)
// - Skips non-runtime files and any asset exceeding Cloudflare Pages' 25 MiB per-file limit
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildWebAI } from './web-ai.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'cloudflare-pwa');
const MAX_PACK_BYTES = 20 * 1024 * 1024; // 20 MiB per voice pack (safely under 25 MiB limit)
const MAX_FILE_BYTES = 25 * 1024 * 1024; // Cloudflare Pages hard per-file limit
const MAX_FILES = 20000;                 // Cloudflare Pages hard file count limit

const ROOT_FILES = ['index.html', 'phone.html', 'icon.png', 'icon-large.png'];
const THREE_FILES = [
  'three.module.js',
  'three.core.js',
  'three.nodes.js',
  'three.webgpu.js',
  'three.tsl.js',
];

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyDirFiltered(srcDir, dstDir, skipFn) {
  ensureDir(dstDir);
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (entry.name === '.DS_Store') continue;
    const srcPath = path.join(srcDir, entry.name);
    const dstPath = path.join(dstDir, entry.name);
    const rel = path.relative(ROOT, srcPath).split(path.sep).join('/');
    if (skipFn(rel, entry)) continue;
    if (entry.isDirectory()) {
      copyDirFiltered(srcPath, dstPath, skipFn);
    } else if (entry.isFile()) {
      const size = fs.statSync(srcPath).size;
      if (size > MAX_FILE_BYTES) {
        console.log(`[skip >25MiB] ${rel} (${(size / (1024 * 1024)).toFixed(1)} MiB)`);
        continue;
      }
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

function packVoices() {
  const voiceSrc = path.join(ROOT, 'data', 'voice');
  const voiceDst = path.join(OUT, 'data', 'voice');
  ensureDir(voiceDst);

  const listPath = path.join(voiceSrc, 'list.json');
  if (!fs.existsSync(listPath)) {
    console.log('[voice] No data/voice/list.json found; skipping voice packing.');
    return;
  }
  const ids = JSON.parse(fs.readFileSync(listPath, 'utf8'));
  const entries = {};
  const packs = [];
  let packIdx = 0;
  let chunks = [];
  let offset = 0;
  let packedCount = 0;

  const flushPack = () => {
    if (!chunks.length) return;
    const name = `pack-${String(packIdx).padStart(2, '0')}.bin`;
    fs.writeFileSync(path.join(voiceDst, name), Buffer.concat(chunks));
    packs.push(name);
    packIdx++;
    chunks = [];
    offset = 0;
  };

  for (const id of ids) {
    const mp3Path = path.join(voiceSrc, `${id}.mp3`);
    if (!fs.existsSync(mp3Path)) continue;
    const buf = fs.readFileSync(mp3Path);
    if (offset > 0 && offset + buf.length > MAX_PACK_BYTES) flushPack();
    entries[id] = [packIdx, offset, buf.length];
    chunks.push(buf);
    offset += buf.length;
    packedCount++;
  }
  flushPack();

  fs.writeFileSync(
    path.join(voiceDst, 'packs.json'),
    JSON.stringify({ packs, entries }),
  );
  console.log(`[voice] Packed ${packedCount} MP3s into ${packs.length} pack files.`);
}

function auditOutput(dir) {
  let count = 0;
  let totalBytes = 0;
  let maxBytes = 0;
  let maxFile = '';
  const walk = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.isFile()) {
        count++;
        const sz = fs.statSync(p).size;
        totalBytes += sz;
        if (sz > maxBytes) {
          maxBytes = sz;
          maxFile = path.relative(OUT, p);
        }
      }
    }
  };
  walk(dir);
  return { count, totalBytes, maxBytes, maxFile };
}

console.log(`[build-cloudflare-pwa] Building ${OUT} from ${ROOT}...`);
fs.rmSync(OUT, { recursive: true, force: true });
ensureDir(OUT);

for (const file of ROOT_FILES) {
  const src = path.join(ROOT, file);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(OUT, file));
}

copyDirFiltered(path.join(ROOT, 'src'), path.join(OUT, 'src'), () => false);

copyDirFiltered(path.join(ROOT, 'data'), path.join(OUT, 'data'), (rel) => {
  if (rel === 'data/files.txt') return true;
  if (rel === 'data/voice' || rel.startsWith('data/voice/')) return true;
  return false;
});

packVoices();

const threeDst = path.join(OUT, 'vendor', 'three');
ensureDir(threeDst);
for (const file of THREE_FILES) {
  const src = path.join(ROOT, 'node_modules', 'three', 'build', file);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required Three.js build file: ${src}`);
  }
  fs.copyFileSync(src, path.join(threeDst, file));
}

// Cloudflare Pages skips node_modules/ during upload, so rewrite the importmap to /vendor/three/
const outIndexPath = path.join(OUT, 'index.html');
if (fs.existsSync(outIndexPath)) {
  const html = fs.readFileSync(outIndexPath, 'utf8');
  const rewritten = html.replaceAll('/node_modules/three/build/', '/vendor/three/');
  if (rewritten === html) {
    throw new Error('Expected /node_modules/three/build/ in index.html importmap');
  }
  fs.writeFileSync(outIndexPath, rewritten);
}

// What a browser needs to run the language model and the voices by itself (src/ai)
console.log(`[ai] ${await buildWebAI(path.join(OUT, 'vendor', 'ai'))} files for models in the browser.`);

// A page that is kept apart from all others may use several processor cores at once, which makes the models two to three times as fast.
// "require-corp" and not the milder "credentialless", because Safari only knows this one. The page itself loads everything from its own address; what it asks of other addresses (models, online games) says by itself that it may be used.
fs.writeFileSync(path.join(OUT, '_headers'), `/*
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Embedder-Policy: require-corp
/vendor/ai/*
  Cache-Control: public, max-age=86400
`);

const { count, totalBytes, maxBytes, maxFile } = auditOutput(OUT);
console.log(
  `[build-cloudflare-pwa] Done: ${count} files, ${(totalBytes / (1024 * 1024)).toFixed(1)} MiB total, largest: ${maxFile} (${(maxBytes / (1024 * 1024)).toFixed(2)} MiB).`,
);
if (count >= MAX_FILES) {
  throw new Error(`File count ${count} exceeds Cloudflare Pages limit (${MAX_FILES}).`);
}
if (maxBytes > MAX_FILE_BYTES) {
  throw new Error(`File ${maxFile} exceeds Cloudflare Pages 25 MiB limit.`);
}
