// Look at the car games from any seat. In the browser console, with ?debug in the address:
//   const Q = await import('/test/gfx-cars.js'); await Q.open('formula', { venue: 'monza' }); Q.drive(12); Q.shot(2);
import { install } from './browser-harness.js';
const g = () => window.__game, nap = (ms = 0) => new Promise((ok) => setTimeout(ok, ms)); let H = null;
export const run = (secs, dt = 1 / 60) => { for (let t = 0; t < secs; t += dt) g().tick(dt, performance.now() / 1000); };
export async function open(id = 'formula', over = {}, players = 1) { if (!H) { window.requestAnimationFrame = () => 0; Object.defineProperty(document, 'hidden', { get: () => false, configurable: true }); await nap(60); H = install(players); } const G = g(); G.party.rules.players = players; G.party.rules.level = 1; G.party.rules[id] = { ...G.party.rules[id], far: 'laps5', grid: 'middle', ...over }; H.party([id], players); run(0.1); return G.state; }
/** The computer drives the players' cars: past the film and the plan, then on for so many seconds of racing. */
export function drive(secs) { const s = g().sim; s.film = Math.min(s.film, 0.05); s.self = true; let n = 0; const until = () => (s.flag === 'green' ? s.since : -1); while (until() < secs && n++ < 60 * 200) { s.step(s.birds.filter((b) => b.human >= 0).map(() => (s.flag === 'plan' ? { jump: n % 20 < 2 } : { throttle: 1 }))); for (const b of s.birds) b.events.length = 0; s.marks.length = 0; } return s.flag; }
export function shot(camera = 2, secs = 0.6) { for (const b of g().sim.birds) if (b.human >= 0) b.camera = camera; run(secs); const b = g().sim.birds.find((q) => q.human >= 0); return { speed: b.speed, mph: b.speed * 2.23694, kmh: b.speed * 3.6, rpm: b.rpm, gear: b.gear, flag: g().sim.flag }; }
export const sim = () => g().sim;
