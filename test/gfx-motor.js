// Look at the car games without driving. In the browser console, with ?debug in the address:
//   const M = await import('/test/gfx-motor.js'); await M.open('formula', { venue: 'monaco' }); await M.film([1, 4, 7, 11]); await M.drive([5, 20], [0, 2]);
import { install } from './browser-harness.js';
const g = () => window.__game, nap = (ms = 0) => new Promise((ok) => setTimeout(ok, ms)); let H = null, asleep = false;
const run = (secs, dt = 1 / 60) => { for (let t = 0; t < secs; t += dt) g().tick(dt, performance.now() / 1000); };
export async function open(id, over = {}, players = 1) {
  if (!asleep) { asleep = true; window.requestAnimationFrame = () => 0; Object.defineProperty(document, 'hidden', { get: () => false, configurable: true }); await nap(60); H = install(players); } const G = g(); G.party.rules.players = players; G.party.rules.level = 2; G.party.rules[id] = { venue: id === 'formula' ? 'spielberg' : 'bristol', far: 'laps5', field: 16, grid: 'middle', sky: 'dry', damage: 1, rules: true, ...over };
  const t0 = performance.now(); H.party([id], players); const ms = Math.round(performance.now() - t0); run(0.1); const s = G.sim; return { state: G.state, id: s.id, venue: s.track?.id, birds: s.birds.length, flag: s.flag, ms };
}
export const sim = () => g().sim;
export const sheetOf = (...a) => sheet(...a);
function sheet(shots, cols) { const src = g().renderer.domElement, over = [...document.querySelectorAll('canvas')].find((c) => c !== src && c.id !== 'sheet'), w = Math.floor(innerWidth / cols), h = Math.floor((w * src.height) / src.width), cv = document.createElement('canvas'), rows = Math.ceil(shots.length / cols); cv.width = w * cols * 2; cv.height = h * rows * 2; cv.id = 'sheet'; cv.style.cssText = `position:fixed;left:0;top:0;width:${w * cols}px;z-index:9999;background:#000`; document.querySelector('#sheet')?.remove(); const c = cv.getContext('2d'); shots.forEach((f, i) => { f(); run(1 / 60); const x = (i % cols) * w * 2, y = Math.floor(i / cols) * h * 2; c.drawImage(src, x, y, w * 2, h * 2); c.drawImage(over, x, y, w * 2, h * 2); }); document.body.append(cv); cv.onclick = () => cv.remove(); }
/** The opening film at these seconds. */
export function film(at = [1, 3, 5, 7, 10, 13], cols = 2) { const s = sim(); sheet(at.map((t) => () => { while (15 - s.film < t && s.flag === 'film') run(1 / 60); }), cols); return s.flag; }
/** The player's car drives itself: at these seconds after the start, from these cameras. */
export function drive(at = [4, 12], cams = [0, 2], cols = 2) { const s = sim(), b = s.locals()[0]; plan(); for (const q of s.birds) if (q.book) q.book.ready = true; run(0.05); s.self = true; const shots = []; let t = 0; for (const q of at) cams.forEach((c, i) => shots.push(() => { b.camera = c; if (!i) while (t < q && s.flag !== 'over') { run(1 / 30, 1 / 30); t += 1 / 30; } run(0.05); })); sheet(shots, cols); return { flag: s.flag, lap: b.lap, place: b.place, speed: Math.round(b.speed), pit: b.pit }; }
/** On to the strategy screen. */
export function plan() { const s = sim(); if (s.flag === 'film') { s.film = 0.01; run(0.1); } return s.flag; }
export { run };
/** One car on the turntable from several sides: [turn, height, distance]. */
export async function car(kind, angles = [[0.6, 2.2, 7], [2.5, 2.2, 7], [1.57, 1.4, 7], [0, 5, 5]], art = 0) {
  const { CarStage } = await import('/src/motor/garageMenu.js'), st = new CarStage(), R = g().renderer, src = R.domElement, cv = document.createElement('canvas'); document.querySelector('#sheet')?.remove(); st.show(kind, { no: 8, a: '#e02a32', b: '#ffffff', art, by: 'Team Squawk' }, 'medium'); cv.width = 1280; cv.height = 800; cv.id = 'sheet'; cv.style.cssText = 'position:fixed;left:0;top:0;z-index:9999'; const c = cv.getContext('2d');
  angles.forEach(([a, h, d], i) => { st.turn = a; st.update(0); st.frame(1.6, 0, [0, h, d], [0, 0.9, 0]); st.update(0); st.frame(1.6, 0, [0, h, d], [0, 0.75, 0]); g().post.render(st.scene, [{ x: 0, y: 0, w: 1, h: 1, camera: st.cam, rush: 0 }]); c.drawImage(src, (i % 2) * 640, Math.floor(i / 2) * 400, 640, 400); }); document.body.append(cv);
}
/** Many tracks on one page, each at one moment of its opening film or after some seconds of racing. */
export async function tour(id, venues, at = 2.4, cols = 6, race = 0, cam = 0) {
  const cv = document.createElement('canvas'), w = Math.floor(innerWidth / cols), h = Math.floor((w * innerHeight) / innerWidth), c = cv.getContext('2d'), bad = []; cv.width = w * cols * 2; cv.height = h * Math.ceil(venues.length / cols) * 2; cv.id = 'sheet';
  for (let i = 0; i < venues.length; i++) { try { await open(id, { venue: venues[i], field: id === 'formula' ? 10 : 12 }); const s = sim(); if (race) { s.film = 0.01; run(0.05); s.self = true; s.locals()[0].camera = cam; run(race, 1 / 30); } else while (15 - s.film < at) run(1 / 60); const src = g().renderer.domElement; c.drawImage(src, (i % cols) * w * 2, Math.floor(i / cols) * h * 2, w * 2, h * 2); c.font = '24px sans-serif'; c.fillStyle = '#ff0'; c.fillText(venues[i], (i % cols) * w * 2 + 8, Math.floor(i / cols) * h * 2 + (race ? 26 : 56)); } catch (e) { bad.push(venues[i] + ' ' + e.stack.slice(0, 300)); } }
  document.querySelector('#sheet')?.remove(); cv.style.cssText = `position:fixed;left:0;top:0;width:${w * cols}px;z-index:9999`; document.body.append(cv); return bad;
}
/** Milliseconds for one frame, drawn and finished, in the middle of the pack. */
export function cost(n = 90) { const s = sim(), b = s.locals()[0]; plan(); for (const q of s.birds) if (q.book) q.book.ready = true; run(0.05); s.self = true; run(12, 1 / 30); const gl = g().renderer.getContext(), px = new Uint8Array(4), ts = []; for (let i = 0; i < n; i++) { const t = performance.now(); g().tick(1 / 60, t / 1000); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ts.push(performance.now() - t); } ts.sort((a, b2) => a - b2); const I = g().renderer.info; return { mid: +ts[n >> 1].toFixed(1), slow: +ts[Math.floor(n * 0.95)].toFixed(1), calls: I.render.calls, tris: I.render.triangles, place: b.place }; }
