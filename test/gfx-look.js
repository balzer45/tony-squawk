// The same moments every time, to compare how the game looks and what a picture costs. In the browser console, with ?debug in the address:
//   const L = await import('/test/gfx-look.js'); await L.go('race'); await L.costs()
const S = { race: ['quick', { mode: 'circuit', biome: 'boardwalk', style: 'map', seed: 'LOOK-1', players: 1 }], four: ['quick', { mode: 'circuit', biome: 'boardwalk', style: 'map', seed: 'LOOK-1', players: 4 }], space: ['quick', { mode: 'circuit', biome: 'salt', style: 'space', seed: 'LOOK-2', players: 1 }], poster: ['quick', { mode: 'circuit', biome: 'frozen', style: 'poster', seed: 'LOOK-3', players: 1 }], inferno: ['quick', { mode: 'circuit', biome: 'fire', style: 'inferno', seed: 'LOOK-4', players: 1 }], hoops: ['party', 'hoops'], ops: ['party', 'ops'], golf: ['party', 'golf'] };
export const SCENES = Object.keys(S);
let T = 0; const nap = (ms = 0) => new Promise((ok) => setTimeout(ok, ms));
export const run = (n, g = window.__game) => { for (let i = 0; i < n; i++) { T += 1000 / 60; g.tick(1 / 60, T / 1000); } };
/** Opens a scene and plays it for a while without anybody at the pads. The game stands still afterwards. */
export async function go(name, frames = 420, g = window.__game) {
  window.requestAnimationFrame = () => 0; Object.defineProperty(document, 'hidden', { get: () => false, configurable: true }); await nap(60); const [kind, what] = S[name], $ = (q) => document.querySelector(q);
  if (kind === 'quick') { Object.assign(g.quick, { bots: true, league: 0, laps: 3 }, what); g.startQuick(what); } else { g.party.open(); run(2); $('[data-do=pick]').click(); run(2); $(`[data-do=one][data-arg=${what}]`).click(); run(2); $('[data-do=play]').click(); run(2); [...document.querySelectorAll('button')].find((b) => /^Start/.test(b.textContent.trim()))?.click(); }
  for (let i = 0; i < 40 && !g.sim; i++) { run(1); await nap(20); } for (let i = 0; i < frames; i += 60) { run(60); await nap(); } return `${name}: ${g.state}`;
}
/** ms per 1080p picture, middle of several rounds. */
export async function costs(rounds = 5, n = 20, w = 1920, h = 1080) { const { cost } = await import('/test/gfx-bench.js'), a = []; for (let i = 0; i < rounds; i++) { a.push(await cost(window.__game, n, w, h)); await nap(); } const mid = (k) => +a.map((x) => x[k]).sort((x, y) => x - y)[rounds >> 1].toFixed(2); window.__game.resize(); return { ms: mid(0), cpu: mid(1), calls: window.__game.renderer.info.render.calls, tris: window.__game.renderer.info.render.triangles }; }
