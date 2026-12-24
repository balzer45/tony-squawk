// Stand-in players for the attractions of the hangouts, for the tests and for looking at them in the browser with /?debug.
import { ACTS, BLOCKS, FLIES, RINGS, actOf, flyAt, ringAt } from '../src/hangout/acts.js';
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** The stick that walks a bird towards a point, with its own view. */
const toward = (b, x, z) => { const a = wrap(Math.atan2(x - b.x, z - b.z) - b.view); return { mx: -Math.sin(a), my: Math.cos(a) }; };
/** Stand-in players: decent, not brilliant. */
export const BOTS = {
  pond(s, b, i) { const A = b.act; let q = null, d = 1e9; for (let k = 0; k < FLIES; k++) { if (s.fun.eaten[k] > s.time) continue; const f = flyAt(s, k), e = Math.hypot(f.x - b.x, f.z - b.z) - f.kind * 3; if (e < d) { d = e; q = f; } } return { ...(q ? toward(b, q.x, q.z) : {}), jump: !A.air && A.charge < 0.7, sq: i % 20 < 4 }; },
  marsh(s, b, i) { const A = b.act; if (A.st === 'aim') return { mx: A.yaw > 0.9 ? 1 : A.yaw < 0.7 ? -1 : 0, jump: A.t - A.st0 > 1 && ACTS.marsh.gauge(A) > 0.85 }; if (A.st === 'down') return {}; let q = null, d = 1e9; for (let k = 0; k < RINGS; k++) { if (A.got[k]) continue; const r = ringAt(k), e = Math.hypot(r.x - b.x, r.z - b.z), a = Math.abs(wrap(Math.atan2(r.x - b.x, r.z - b.z) - A.yaw)); if (a < 1.3 && e + a * 14 < d) { d = e + a * 14; q = r; } } if (!q) return { mx: 0.6 }; const a = wrap(Math.atan2(q.x - b.x, q.z - b.z) - A.yaw), up = Math.atan2(q.y - b.y - 1, Math.hypot(q.x - b.x, q.z - b.z)); return { mx: -Math.max(-1, Math.min(1, a * 3)), my: -Math.max(-1, Math.min(1, up * 1.3)), jump: A.v < 13 && i % 40 < 3 }; },
  lagoon(s, b, i) { const F = s.fun, B = F.boss; let q = null, d = 1e9; const see = (o, k = 0) => { const e = Math.hypot(o.x - b.x, o.z - b.z) - k; if (e < d) { d = e; q = o; } }; if (F.scene === 2 && B) q = B; else { F.army.forEach((o) => o.hp > 0 && !o.fly && see(o, 6)); BLOCKS.forEach((o, k) => F.hp[k] > 0 && see(o)); } if (!q) return {}; const run = B && F.scene === 2 && B.st === 'wind' && Math.hypot(B.tx - b.x, B.tz - b.z) < 6 ? { x: 2 * b.x - B.tx, z: 2 * b.z - B.tz } : q; return { ...toward(b, run.x, run.z), sq: i % 26 < 4, jump: !!F.wave && Math.abs(Math.hypot(b.x - F.wave[0], b.z - F.wave[1]) - F.wave[2]) < 4 }; },
};
/** In the browser: open hangout li with n players, walk up to its attraction and let the stand-ins play. go(secs, until) runs the game. */
export async function watch(li, n = 1) {
  const { look } = await import('./hang-look.js'); await look(n); const G = window.__game; if (n > 1) { window.sv.crew = n; G.save.crew = n; } G.hang.open(li); const s = G.sim, X = actOf(s), real = s.step.bind(s); let i = 0;
  s.step = () => { i++; real(s.birds.map((b) => (b.act && s.play !== 'off' ? BOTS[b.act.id](s, b, i + b.id * 7) : {}))); }; document.head.append(Object.assign(document.createElement('style'), { textContent: '.panel{visibility:hidden!important}' })); const go = (secs, until) => { document.querySelector('[data-do=resume]')?.click(); let t = 0; for (; t < secs && !until?.(s); t += 1 / 30) G.tick(1 / 30, performance.now() / 1000); return +t.toFixed(1); };
  go(0.5); s.birds.forEach((b, k) => s.spawnAt(b, X.at[0] + (k % 2) * 0.8, X.at[1] - (k >> 1), 0)); G.ses.hello = 0; go(0.5); return { G, s, X, go, join: async () => { const { join } = await import('../src/hangout/acts.js'); s.birds.forEach((b) => join(s, b)); } };
}
