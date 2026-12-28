// Moza's SDK runs here, in its own process, so a slow download or a stubborn DLL can never freeze the game window.
import { createRequire } from 'node:module';
import path from 'node:path';
import { ensureMoza } from '../tools/moza.mjs';

const require = createRequire(import.meta.url), root = path.resolve(import.meta.dirname, '..');
let wheel = null, hwnd = null, begun = false;
const tell = (m) => process.parentPort?.postMessage(m);

process.parentPort?.on('message', (e) => {
  const m = e.data ?? {};
  if (m.hwnd) { hwnd = Buffer.from(m.hwnd); start(); return; }
  if (m.force !== undefined) { wheel?.level(m.force, m.now); return; }
  if (m.pause) { wheel?.pause(); return; }
  if (m.stop) { wheel?.stop(); wheel = null; begun = false; }
});

async function start() {
  if (begun) return; begun = true;
  let dir;
  try { dir = await ensureMoza(root, { say: (m) => tell({ note: m }), progress: (p) => tell({ progress: p }) }); }
  catch (e) { tell({ error: e.message || String(e), links: false }); begun = false; return; }
  let koffi, openMoza;
  try { koffi = require(path.join(dir, 'node_modules', 'koffi')); ({ openMoza } = require('./moza.cjs')); }
  catch (e) { tell({ error: e.message || String(e), links: true }); begun = false; return; }   // koffi's native module did not load
  try { wheel = await openMoza(koffi, dir, hwnd); tell({ ready: true }); }
  catch (e) { const m = e.message || String(e); tell({ error: m, links: !/did not make a force effect|MOZA Pit House/.test(m) }); begun = false; }   // a missing DLL or entry point needs the redistributable or Pit House
}
