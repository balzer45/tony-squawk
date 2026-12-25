// Look at Flamingenius, or with the last word 'kingdom' at Mingo Kingdom, stage by stage. In the browser console, with ?debug in the address:
//   const Q = await import('/test/gfx-quiz.js'); await Q.open(3, { how: 'buzz' }); Q.sheet(['board', 'pick', 'read', 'open']);
import { install } from './browser-harness.js';
const g = () => window.__game, nap = (ms = 0) => new Promise((ok) => setTimeout(ok, ms)); let H = null;
export const run = (secs, dt = 1 / 60) => { for (let t = 0; t < secs; t += dt) g().tick(dt, performance.now() / 1000); };
export async function open(players = 1, over = {}, level = 1, id = 'quiz') { if (!H) { window.requestAnimationFrame = () => 0; Object.defineProperty(document, 'hidden', { get: () => false, configurable: true }); await nap(60); H = install(players); } const G = g(); G.party.rules.players = players; G.party.rules.level = level; G.party.rules[id] = id === 'quiz' ? { len: 'short', how: 'buzz', topic: 'all', level: 'hard', ...over } : { len: 'normal', set: 'park', level: 'hard', clock: 'full', how: 'own', ...over }; H.party([id], players); run(0.1); return G.state; }
/** Play on until this stage. Everything a player should press is pressed by nobody, so the clock decides. */
export function until(stage, more = 0.5) { const s = g().sim; let n = 0; while (s.stage !== stage && s.phase !== 'done' && n++ < 60000) { s.step([]); s.birds.forEach((b) => { b.events.length = 0; }); s.marks.length = 0; if (s.stage === 'answer' && s.left < s.span - 3 && stage !== 'answer' && s.birds[s.who]?.human >= 0) s.left = Math.min(s.left, 0.1); } run(more); return s.stage; }
export function sheet(list, cols = 2) {
  const src = g().renderer.domElement, over = [...document.querySelectorAll('canvas')].find((c) => c !== src && c.id !== 'sheet'), w = Math.floor(innerWidth / cols), h = Math.floor((w * innerHeight) / innerWidth), cv = document.createElement('canvas'), c = cv.getContext('2d'), got = []; cv.width = w * cols * 2; cv.height = h * Math.ceil(list.length / cols) * 2; cv.id = 'sheet'; document.querySelector('#sheet')?.remove();
  list.forEach((q, i) => { if (typeof q === 'function') q(); else got.push(until(...[].concat(q))); const X = (i % cols) * w * 2, Y = Math.floor(i / cols) * h * 2; c.drawImage(src, X, Y, w * 2, h * 2); if (over) c.drawImage(over, X, Y, w * 2, h * 2); }); cv.style.cssText = `position:fixed;left:0;top:0;width:${w * cols}px;z-index:9999`; document.body.append(cv); return got;
}
export const sim = () => g().sim;
