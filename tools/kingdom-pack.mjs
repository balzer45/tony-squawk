// Builds and pre-voices custom Mingo Kingdom trivia packs from a CSV file using VoxForge Studio (Kokoro) or a local Qwen3-TTS server.
// Usage:
//   node tools/kingdom-pack.mjs --template [out.csv]
//   node tools/kingdom-pack.mjs <file.csv> [--name="Pack Name"] [--voice=voxforge|qwen|none] [--url=http://127.0.0.1:7860] [--qwen-desc="..."] [--plan]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PACK_PICK_COUNT, TEMPLATE_CSV, buildPack, categoryDecksOf, clipKey } from '../src/party/customPack.js';
import { createStudio } from '../voxforge.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PACKS_DIR = path.join(ROOT, 'data', 'custom-packs');
const HOST_VOICE = { blend: { bm_george: 0.65, am_michael: 0.35 }, speed: 1.02, pitch: 0, low: true, british: false };
const tail = (t) => (/[.!?…]$/.test(t) ? t : `${t}.`);

/** Collects every unique spoken line (questions + correct answers) across all categories in a built pack. */
export function packLines(pack) {
  const seen = new Map();
  const sources = pack.byCategory ? Object.values(pack.byCategory) : pack.decks;
  for (const deck of sources) {
    for (const { row: [q, a] } of deck) {
      for (const raw of [tail(q), tail(a)]) {
        const k = clipKey(raw);
        if (!seen.has(k)) seen.set(k, raw);
      }
    }
  }
  return [...seen.entries()]; // [[clipKey, text]]
}

/** Synthesizes one line with a local Qwen3-TTS HTTP server (supports /v1/audio/speech and /api/tts). */
async function speakQwen(url, text, desc) {
  const base = url.replace(/\/$/, '');
  for (const [ep, body] of [
    ['/v1/audio/speech', { model: 'qwen3-tts', input: text, voice: desc, instruct: desc, response_format: 'wav' }],
    ['/api/tts', { text, instruct: desc, description: desc, format: 'wav' }],
  ]) {
    try {
      const r = await fetch(`${base}${ep}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(45000) });
      if (r.ok && /^audio\/|application\/octet-stream/.test(r.headers.get('content-type') ?? '')) {
        const b = Buffer.from(await r.arrayBuffer());
        if (b.length > 44) return b;
      }
    } catch { /* try next endpoint */ }
  }
  return null;
}

/** Writes pack.json and updates data/custom-packs/index.json so Mingo Kingdom auto-discovers it. */
export function writePackFiles(pack, outRoot = PACKS_DIR) {
  const slug = pack.id.replace(/^custom:/, '');
  const dir = path.join(outRoot, slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'pack.json'), `${JSON.stringify(pack, null, 2)}\n`);
  const indexFile = path.join(outRoot, 'index.json');
  let ids = [];
  try { ids = JSON.parse(fs.readFileSync(indexFile, 'utf8')); } catch { ids = []; }
  if (!Array.isArray(ids)) ids = [];
  if (!ids.includes(slug)) ids.push(slug);
  fs.writeFileSync(indexFile, `${JSON.stringify(ids.sort(), null, 2)}\n`);
  return { dir, slug };
}

function parseArgs(argv) {
  const opts = { voice: 'voxforge', url: process.env.VOXFORGE_URL || 'http://127.0.0.1:7860', qwenDesc: 'Warm charismatic game show host, clear studio microphone', plan: false, template: false, file: '', name: '' };
  for (const a of argv) {
    if (a === '--template') opts.template = true;
    else if (a === '--plan' || a === '--dry-run') opts.plan = true;
    else if (a.startsWith('--name=')) opts.name = a.slice(7);
    else if (a.startsWith('--voice=')) opts.voice = a.slice(8).toLowerCase();
    else if (a.startsWith('--url=')) opts.url = a.slice(6);
    else if (a.startsWith('--qwen-desc=')) opts.qwenDesc = a.slice(12);
    else if (!a.startsWith('--') && !opts.file) opts.file = a;
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.template) {
    const out = path.resolve(opts.file || 'mingo-kingdom-template.csv');
    fs.writeFileSync(out, TEMPLATE_CSV, 'utf8');
    console.log(`Wrote template CSV to ${out}\nEdit it in Excel, Numbers, or Google Sheets, then drag it onto Mingo Kingdom's rules card (or run: node tools/kingdom-pack.mjs "${out}").`);
    return;
  }
  if (!opts.file) {
    console.log('Usage:\n  node tools/kingdom-pack.mjs --template [out.csv]\n  node tools/kingdom-pack.mjs <file.csv> [--name="Pack Name"] [--voice=voxforge|qwen|none] [--url=http://127.0.0.1:7860] [--plan]');
    process.exit(1);
  }
  const csvPath = path.resolve(opts.file);
  const text = fs.readFileSync(csvPath, 'utf8');
  const title = opts.name || path.basename(csvPath, path.extname(csvPath));
  const { pack, bad } = buildPack(title, text, { voice: opts.voice });
  if (bad.length) console.log(`Skipped ${bad.length} invalid row(s):\n${bad.slice(0, 8).map(([l, why]) => `  line ${l}: ${why}`).join('\n')}`);
  if (!pack) { console.log('No valid questions found. Nothing written.'); process.exit(1); }

  const lines = packLines(pack);
  const byCat = categoryDecksOf(pack);
  console.log(`\nPack: ${pack.name} (${pack.id})`);
  console.log(`Questions: ${pack.count} across ${pack.categories.length} categories (${lines.length} spoken lines)`);
  console.log(pack.categories.length > PACK_PICK_COUNT ? `Categories (players pick ${PACK_PICK_COUNT} per game):` : 'Categories:');
  pack.categories.forEach((c, i) => console.log(`  ${i + 1}. ${c} — ${byCat[c]?.length ?? 0} questions`));
  if (opts.plan) return;

  const slug = pack.id.replace(/^custom:/, '');
  const dir = path.join(PACKS_DIR, slug);
  fs.mkdirSync(dir, { recursive: true });
  pack.voiceDir = `/data/custom-packs/${slug}/`;
  pack.clips = {};

  if (opts.voice === 'voxforge') {
    const studio = createStudio(ROOT, { url: opts.url });
    try {
      let st = await studio.state();
      for (let i = 0; i < 25 && st === 'waking'; i++) {
        await new Promise((r) => setTimeout(r, 1000));
        st = await studio.state();
      }
      if (st !== 'on') {
        console.log(`\nVoxForge Studio was not found at ${opts.url}. Saving pack without pre-baked audio (the game will voice it live whenever VoxForge Studio is running).`);
      } else {
        console.log(`\nVoicing ${lines.length} lines with VoxForge Studio...`);
        let done = 0, failed = 0;
        for (const [key, line] of lines) {
          const fname = `${key}.wav`, fpath = path.join(dir, fname);
          if (fs.existsSync(fpath) && fs.statSync(fpath).size > 44) { pack.clips[key] = fname; done++; continue; }
          const buf = await studio.speak({ voice: HOST_VOICE, text: line, emotion: 'excited' });
          if (buf) { fs.writeFileSync(fpath, buf); pack.clips[key] = fname; done++; }
          else failed++;
          process.stdout.write(`\r  ${done}/${lines.length} voiced${failed ? ` (${failed} failed)` : ''}`);
        }
        console.log('');
      }
    } finally { studio.stop(); }
  } else if (opts.voice === 'qwen') {
    console.log(`\nVoicing ${lines.length} lines with Qwen3-TTS at ${opts.url}...`);
    let done = 0, failed = 0;
    for (const [key, line] of lines) {
      const fname = `${key}.wav`, fpath = path.join(dir, fname);
      if (fs.existsSync(fpath) && fs.statSync(fpath).size > 44) { pack.clips[key] = fname; done++; continue; }
      const buf = await speakQwen(opts.url, line, opts.qwenDesc);
      if (buf) { fs.writeFileSync(fpath, buf); pack.clips[key] = fname; done++; }
      else failed++;
      process.stdout.write(`\r  ${done}/${lines.length} voiced${failed ? ` (${failed} failed)` : ''}`);
    }
    console.log('');
  }

  writePackFiles(pack, PACKS_DIR);
  console.log(`\nSaved pack to ${dir}\nOpen Mingo Kingdom -> Subjects -> "${pack.name}" to play!`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => { console.error(`Error: ${e.message}`); process.exit(1); });
}
