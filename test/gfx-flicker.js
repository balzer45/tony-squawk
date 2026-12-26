// Looks for flicker by itself: plays races and story scenes frame by frame and compares the pictures. In the browser console, with ?debug in the address:
//   const F = await import('/test/gfx-flicker.js'); F.races(F.maps()); F.scenes(F.all());   then F.log, F.sheet(0)
// spike: a patch that jumps for one picture while the ones before and after stay calm (a flash, or something popping up). blink: a patch that changes and changes straight back.
// fight: two surfaces in the same place, which swap when the eye moves by a few millimeters. hidden: the flamingo cannot be seen. black: a black patch. blank: hardly anything in the picture.
import * as THREE from 'three';
import { SCENES } from '/src/story/script.js';
import { BIOMES, STYLES } from '/src/core/data.js';
import { AI_DATA } from '/src/core/data.js';
import { STEP } from '/src/sim/RaceSim.js';
import { AIDriver } from '/src/sim/AIDriver.js';
const g = () => window.__game, W = 320, H = 200, T = 10, TX = W / T, TY = H / T, wait = new MessageChannel(), queue = []; wait.port1.onmessage = () => queue.shift()?.(); const nap = () => new Promise((ok) => { queue.push(ok); wait.port2.postMessage(0); }), sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), cx = cv.getContext('2d', { willReadFrequently: true }); cx.imageSmoothingQuality = 'medium';
export const log = [], state = { doing: '', frames: 0, done: [], stop: false, errors: [] }; let clock = 0, last = null, still = false, frozen = null;
const grab = () => { cx.drawImage(g().renderer.domElement, 0, 0, W, H); return cx.getImageData(0, 0, W, H).data; };
const tick = (dt = 1 / 60) => { clock += dt; g().tick(dt, clock); state.frames++; };
/** Per patch: the share of points that changed by more than lim. */
function patches(a, b, lim) { const o = new Float32Array(TX * TY); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d > lim) o[Math.floor(y / T) * TX + Math.floor(x / T)] += 1 / (T * T); } return o; }
/** The first picture, dark, with what changed in white. */
const marks = (a, b, c) => { const o = new Uint8ClampedArray(a.length); for (let i = 0; i < a.length; i += 4) { let d = 0; for (let k = 0; k < 3; k++) d = Math.max(d, Math.abs(a[i + k] - b[i + k]), Math.abs(a[i + k] - c[i + k])); for (let k = 0; k < 3; k++) o[i + k] = d > 26 ? 255 : a[i + k] * 0.3; o[i + 3] = 255; } return o; };
const pic = (d) => { const c = Object.assign(document.createElement('canvas'), { width: W, height: H }); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d), W, H), 0, 0); return c; };
const note = (kind, n, where, at, pics) => { const same = log.find((e) => e.kind === kind && e.where === where && Math.abs(e.last - at.t) < 0.75); if (same) { same.last = at.t; same.count++; if (n <= same.n) return; Object.assign(same, { n, at, pics: pics.map(pic) }); return; } log.push({ kind, n, where, at, last: at.t, count: 1, pics: pics.map(pic) }); };
export function prepare() { if (still) return; still = true; navigator.getGamepads = () => []; window.requestAnimationFrame = (f) => (/setTimeout/.test(f) ? setTimeout(f, 0) : 0);   /* the game's own loop stands still, a loading screen may go on */ Object.defineProperty(document, 'hidden', { get: () => false, configurable: true }); const G = g(); G.audio.setEnabled(false); G.audio.ctx?.suspend?.(); G.settings.steady = false; const P = G.post, was = P.render; P.render = function (...a) { last = a; const c = a[1][0].camera; if (frozen === true) frozen = [c.position.clone(), c.quaternion.clone(), c.projectionMatrix.clone()]; if (frozen) { G.ses?.models?.forEach?.((m) => { m.root.visible = false; }); G.ses?.trails?.forEach?.((m) => { m.mesh.visible = false; }); c.position.copy(frozen[0]); c.quaternion.copy(frozen[1]); c.projectionMatrix.copy(frozen[2]); c.projectionMatrixInverse.copy(frozen[2]).invert(); c.updateMatrixWorld(); } return was.apply(P, a); }; Object.defineProperty(window, 'devicePixelRatio', { value: 0.6, configurable: true }); G.resize(); G.settings.hz = 0; }
/** Draws the picture again with the eye moved a hair. */
function again(dx = 0, dy = 0, dz = 0) { const [w, ps, keep] = last, c = ps[0].camera, p = c.position.clone(); c.translateX(dx); c.translateY(dy); c.translateZ(dz); c.updateMatrixWorld(); g().post.dt = 0; g().post.render(w, ps, keep); c.position.copy(p); c.updateMatrixWorld(); return grab(); }
/** The bare picture of one view, without the finish that comes over it: only this shows two surfaces in one place, and nothing of it depends on the picture before. */
let deep = null; const raw = new Uint8Array(W * H * 16);
function bare(k = 0, dx = 0, dy = 0, dz = 0) { const R = g().renderer, [w, ps] = last, q = ps[k], c = q.camera, p = c.position.clone(), auto = R.autoClear; deep ??= new THREE.WebGLRenderTarget(W * 2, H * 2, { samples: 4 }); c.translateX(dx); c.translateY(dy); c.translateZ(dz); c.updateMatrixWorld(); R.setRenderTarget(deep); R.autoClear = true; R.clear(); const S0 = q.scene ?? w, snow = S0.getObjectsByProperty('name', 'flurry').filter((o) => o.visible); snow.forEach((o) => { o.visible = false; }); R.render(S0, c); snow.forEach((o) => { o.visible = true; }); R.autoClear = auto; R.readRenderTargetPixels(deep, 0, 0, W * 2, H * 2, raw); R.setRenderTarget(null); c.position.copy(p); c.updateMatrixWorld();
  const o = new Uint8ClampedArray(W * H * 4), S = W * 8; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, j = (H * 2 - 2 - y * 2) * S + x * 8; for (let n = 0; n < 3; n++) o[i + n] = 255 * Math.sqrt((raw[j + n] + raw[j + 4 + n] + raw[j + S + n] + raw[j + S + 4 + n]) / 1020); o[i + 3] = 255; } return o; }
const nameOf = (o, world) => { const w = []; for (let q = o; q && q !== world; q = q.parent) w.push(q.name || q.type); o.geometry?.computeBoundingSphere?.(); const M = [o.material].flat()[0]; return `${w.join('<')} ${o.geometry?.type} r${o.geometry?.boundingSphere?.radius.toFixed(1)} n${o.count ?? 1} v${o.geometry?.attributes.position?.count} ${M?.type}${M?.transparent ? ' clear' : ''}${M?.map ? ' map' : ''} #${M?.color?.getHexString?.() ?? ''}`; };
/** Which things are drawn at one patch: the ones the picture misses there when they are gone. */
function blame(k, i, base) { const world = last[1][k].scene ?? last[0], L = [], out = []; world.traverseVisible((o) => { if (o.isMesh || o.isPoints || o.isLine) L.push(o); }); for (const o of L) { o.visible = false; const n = patches(base, bare(k), 14)[i]; o.visible = true; if (n > 0.05) out.push([n, nameOf(o, world)]); } return out.sort((a, b) => b[0] - a[0]).slice(0, 4).map(([n, s]) => `${n.toFixed(2)} ${s}`); }
/** Watches a run. step(): draws the next picture, false at the end. info(): where we are. bird(): the model that has to be in sight, if any. cut(): true when a jump of the picture is meant. */
async function watch(where, step, { info, bird, cut, every = 30, warm = 3, freeze = false, hair = 1 }) {
  let A = null, B = null, D = null, C = null, n = 0, quiet = warm;
  for (;;) {
    if (state.stop || step() === false) break; const now = grab(), at = info(); n++; if (cut?.()) quiet = warm;
    if (freeze) { const k = n % 90; if (k === 60) { frozen = true; quiet = 2; } else if (k === 0) { frozen = null; quiet = 2; } } const held = !!frozen;
    if (quiet > 0) { quiet--; A = B = D = null; C = now; if (quiet) continue; }
    // C is the picture before now, B before that, A before that
    const d3 = C && C !== now ? patches(C, now, 38) : null;
    if (A && D && d3) { const d1 = patches(A, B, 38), back = patches(B, now, 30); let spike = 0, blink = 0; for (let i = 0; i < d3.length; i++) { const m = D[i]; if (m < 0.45) continue; if (d3[i] > 0.45 && back[i] < 0.12) blink++; else if (d1[i] < 0.08 && d3[i] < 0.08) spike++; } if (held || !freeze) { if (blink > 2) note('still blink', blink, where, at, [B, C, now]); if (spike > 5) note('still jump', spike, where, at, [B, C, now]); } else { if (blink > 30) note('blink', blink, where, at, [B, C, now]); if (spike > 24) note('spike', spike, where, at, [B, C, now]); } }
    A = B; B = C; C = now; D = d3;
    if (n % every === 0) {
      let black = 0, min = 255, max = 0; const tiles = new Float32Array(TX * TY); for (let i = 0; i < now.length; i += 4) { const v = Math.max(now[i], now[i + 1], now[i + 2]); if (v < 3) { const p = i / 4; tiles[Math.floor(Math.floor(p / W) / T) * TX + Math.floor((p % W) / T)]++; } min = Math.min(min, v); max = Math.max(max, v); } for (const v of tiles) if (v > T * T * 0.9) black++; if (black > 12) note('black', black, where, at, [now]); if (max - min < 25) note('blank', max - min, where, at, [now]);
      for (let k = 0; k < last[1].length; k++) { const s0 = bare(k), s1 = bare(k, 0.004 * hair, 0.002 * hair, 0), s2 = bare(k, 0, 0, 0.012 * hair), f1 = patches(s0, s1, 26), f2 = patches(s0, s2, 26); let fight = 0; for (let i = 0; i < f1.length; i++) if (Math.max(f1[i], f2[i]) > 0.24) fight++; if (fight > 1) { let worst = 0; for (let i = 0; i < f1.length; i++) if (Math.max(f1[i], f2[i]) > Math.max(f1[worst], f2[worst])) worst = i; note(k ? 'fight in frame' : 'fight', fight, where, { ...at, spot: [(worst % TX) * T + 5, Math.floor(worst / TX) * T + 5], who: blame(k, worst, s0) }, [s0, s1, marks(s0, s1, s2)]); } }
      const m = bird?.(); if (m?.visible) { const s0 = bare(); m.visible = false; const e = bare(); m.visible = true; let seen = 0; for (let i = 0; i < e.length; i += 4) if (Math.abs(e[i] - s0[i]) + Math.abs(e[i + 1] - s0[i + 1]) + Math.abs(e[i + 2] - s0[i + 2]) > 30) seen++; if (seen < 40) note('hidden', 40 - seen, where, at, [s0, e]); }
      step.redo?.();
    }
    if (n % 4 === 0) await nap();
  }
}
export const maps = () => Object.keys(BIOMES).map((b, i) => ({ code: `${b}/FLICK-${i}/60S`, biome: b })), styles = () => { const b = Object.keys(BIOMES); return Object.keys(STYLES).map((s, i) => ({ code: `${b[(i * 5 + 3) % b.length]}/STYLE-${i}/60S`, biome: b[(i * 5 + 3) % b.length], style: s })); };
/** One lap of every road, with a stand-in at the pads. */
export async function races(list, { secs = 85, mode = 'circuit', laps = 1, from, to } = {}) {
  prepare(); await sleep(80); for (const o of list) { if (state.stop) break; const name = `${o.biome ?? ''} ${o.style ?? ''} ${o.mode ?? ''} ${o.code ?? o.seed ?? ''}`.replace(/ +/g, ' ').trim(); state.doing = name; try {
    const G = g(); Object.assign(G.quick, { bots: true, league: 1, laps, players: 1, mode: o.mode ?? mode, style: 'map' }); const old = G.sim; G.startQuick(o); for (let i = 0; i < 400 && (G.state === 'loading' || !G.sim || G.sim === old || !G.sim.humans?.().length); i++) { tick(); await sleep(20); }
    const sim = G.sim, r = sim.humans()[0], ai = new AIDriver(AI_DATA.archetypes.technical, AI_DATA.leagues[1], r.key), was = sim.step; let resets = 0; sim.step = (inp, dt = STEP) => { const k = ai.control(r, sim, dt); return was.call(sim, Object.assign([...inp], { 0: { ...inp[0], ...k, reset: false } }), dt); };
    let t = 0, leg = r.leg; await watch(name, () => { if (t > secs || t > (to ?? 1e9) || G.state !== 'race' || r.finished || r.out) return false; if (t < (from ?? 0)) { while (t < from) { tick(1 / 30); t += 1 / 30; } } tick(1 / 30); t += 1 / 30; }, { freeze: true, info: () => ({ t: +t.toFixed(2), s: Math.round(r.s), leg: r.leg, warp: r.warp > 0 }), bird: () => (r.out ? null : G.ses.models[sim.racers.indexOf(r)].root), cut: () => { const ev = G.ses.camOf(r).yaw === null || (r.warp > 0 ? (r.leg ?? 0) + 0.5 : r.leg) !== leg; leg = r.warp > 0 ? (r.leg ?? 0) + 0.5 : r.leg; return ev; } });
    state.done.push(`${name}: ${t.toFixed(0)}s, ${Math.round(r.dist ?? r.s)} of ${Math.round(G.track.length ?? 0)} m, ${sim.phase}`); } catch (e) { state.errors.push(`${name}: ${e.stack?.slice(0, 300)}`); } } state.doing = 'finished';
}
export const all = () => Object.keys(SCENES);
/** Story scenes, line by line, the way a player sees them. */
export async function scenes(list, { hold = 1.6 } = {}) {
  prepare(); await sleep(80); const G = g(); for (const id of list) { if (state.stop) break; state.doing = id; let over = false; try {
    G.story.play([id], () => { over = true; }, { replay: true }); let t = 0, n = 0, shot = null, el = 0, thing = null, slot = null; const press = () => document.querySelector('#panel [data-do=next],[data-do=next]')?.click(), stage = () => G.stage;
    await watch(id, () => { if (over || t > 240) return false; if (el > hold) { const pick = document.querySelector('[data-do=pick]'); el = 0; n++; if (pick) pick.click(); else { press(); if (!over && document.querySelector('.line i')?.textContent) press(); } if (over) return false; } tick(1 / 30); t += 1 / 30; el += 1 / 30; }, { every: 9, hair: 0.1, info: () => ({ t: +t.toFixed(2), press: n, line: document.querySelector('.line')?.getAttribute('aria-label')?.slice(0, 60) }), bird: () => { const S = stage(), a = S?.actors?.[S.shot.who]; return a && !a.gone ? a.b.m.root : null; }, cut: () => { const S = stage(), z = JSON.stringify(S?.slot), c = shot !== S?.shot || thing !== S?.showing || z !== slot; shot = S?.shot; thing = S?.showing; slot = z; return c; } });
    state.done.push(`${id}: ${n} presses, ${t.toFixed(0)}s`); } catch (e) { state.errors.push(`${id}: ${e.stack?.slice(0, 300)}`); } } state.doing = 'finished';
}
/** What is it? Hides one thing after another and tells which ones make a difference to the picture on screen now. at: only this patch counts, as shares of the window. */
export function suspects(at = null, least = 0.3, eye = null) {
  const world = last[1][0].scene ?? last[0], keepF = frozen; frozen = eye ?? null; for (let i = 0; i < 12; i++) again(); let base = again(); const calm = patches(base, again(), 12), out = [], L = []; world.traverseVisible((o) => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) L.push(o); });
  for (const o of L) { o.visible = false; const p = patches(base, again(), 12).map((v, i) => Math.max(0, v - calm[i])); o.visible = true; const n = at ? p[Math.floor(at[1] * TY) * TX + Math.floor(at[0] * TX)] : p.reduce((a, b) => a + (b > 0.5 ? 1 : 0), 0) / p.length; if (n > least) { const w = []; for (let q = o; q && q !== world; q = q.parent) w.push(q.name || q.type); o.geometry.computeBoundingSphere?.(); out.push(`${n.toFixed(2)} ${w.join('<')} ${o.geometry.type} r${o.geometry.boundingSphere?.radius.toFixed(1)} at ${o.position.toArray().map((v) => v.toFixed(0))} clear:${o.material.transparent} ${o.material.type} blend${o.material.blending} order${o.renderOrder}`); } }
  frozen = keepF; again(); return out;
}
export const show = () => { document.querySelector('#flick')?.remove(); };
/** Plays a road up to a moment and stops there. */
export async function goto(code, t, over = {}) { log.length = 0; await races([{ code, ...over }], { from: Math.max(0, t - 0.2), to: t }); }
export const list = (kinds) => log.map((e, i) => [i, e]).filter(([, e]) => !kinds || kinds.includes(e.kind)).map(([i, e]) => `${i} ${e.kind} ${e.n} x${e.count} ${e.where} ${JSON.stringify(e.at)}`);
/** The pictures of what was found, six entries at a time. Click it away. */
export function sheet(ids, big = 1) { document.querySelector('#flick')?.remove(); const rows = ids.map((i) => log[i]), c = Object.assign(document.createElement('canvas'), { width: W * 3 * big, height: rows.length * H * big, id: 'flick' }), x = c.getContext('2d'); rows.forEach((e, y) => { e.pics.forEach((p, k) => x.drawImage(p, k * W * big, y * H * big, W * big, H * big)); x.fillStyle = '#000'; x.fillRect(0, y * H * big, 300, 15); x.fillStyle = '#fff'; x.font = '11px sans-serif'; x.fillText(`${ids[y]} ${e.kind} ${e.n} ${e.where} ${e.at.t}`, 3, y * H * big + 11); }); c.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;max-width:100vw;max-height:100vh'; c.onclick = () => c.remove(); document.body.append(c); }
