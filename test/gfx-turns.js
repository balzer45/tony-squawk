// Is the new picture dearer than the old one? Runs take turns, picture by picture, because a laptop slows down as it warms. In the browser console, with ?debug in the address:
//   const T = await import('/test/gfx-turns.js'); await T.versus('race')
import * as THREE from 'three';
import { PLAIN, PRESETS, setQuality } from '/src/render/quality.js';
import { cost } from '/test/gfx-bench.js';
import { go } from '/test/gfx-look.js';
/** What the presets were before 0.47.0, with everything that came later switched off. */
const BARE = { upscale: 0, sharpen: 0, polish: 0, contact: 0, shine: 0, bloom: 0, shafts: 0, fine: 0, aniso: 4, film: 0, frame: 0 };
export const OLD = { high: { res: 1, smooth: 4, shadow: 1, ...BARE }, medium: { res: 0.85, smooth: 2, shadow: 0.5, ...BARE }, low: { res: 0.7, smooth: 0, shadow: 0.5, ...BARE } };
const wide = (g) => { const ts = [g.post.scene, g.post.a, g.post.b], was = [ts[0].texture.type, ts[0].texture.format], put = (a, b) => ts.forEach((t) => { t.texture.type = a; t.texture.format = b; t.dispose(); }); put(THREE.HalfFloatType, THREE.RGBAFormat); return () => put(...was); };
/** Middle ms per 1080p picture for each run, { name: () => undo }. */
export async function turns(runs, rounds = 9, n = 14, g = window.__game) {
  const got = {}; for (let i = 0; i < rounds; i++) for (const [k, f] of i % 2 ? Object.entries(runs).reverse() : Object.entries(runs)) { setQuality({ ...PRESETS.high, ...PLAIN }); const undo = f(); (got[k] ??= []).push((await cost(g, n))[0]); undo?.(); await new Promise((ok) => setTimeout(ok)); }
  setQuality({ ...PRESETS.high, ...PLAIN }); g.resize(); return Object.fromEntries(Object.entries(got).map(([k, v]) => [k, +v.sort((a, b) => a - b)[rounds >> 1].toFixed(2)]));
}
export async function versus(name, only = Object.keys(PRESETS), g = window.__game) { if (name) await go(name); const some = (o) => Object.entries(o).filter(([k]) => only.includes(k)); return turns({ ...Object.fromEntries(some(OLD).map(([k, q]) => [`${k} before`, () => { setQuality(q); return wide(g); }])), ...Object.fromEntries(some(PRESETS).map(([k, q]) => [k, () => { setQuality(q); }])) }); }
