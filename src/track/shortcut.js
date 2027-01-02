// True shortcuts: a second road across the infield, with a spline of its own and an open mouth at each end.
// The shortcut is kept as a whole lap of its own (cut.road): the main road up to s0, the new road, and the main road again from s1. So before s0 both laps count metres the same way,
// and anything that looks ahead along a road can look down the shortcut without knowing it is one. A bird is on one road at a time: f.via is 0 on the main road, or the number of the shortcut.
import { clamp, lerp, mod, wrapAngle, smoothstep } from '../core/math.js';
import { Math, sq } from '../core/steady.js';

/** Metres: half its width, the verge beside it, the tightest bend it may have, and how much road it has to save. */
export const CUT = { half: 5.5, shoulder: 2.2, radius: 30, save: [90, 260], surface: 'sand' };
const PAD = 0.7, AHEAD = 90;
/** How far from its middle a bird can stand on a road: up to the barrier. */
export const reach = (track, s) => track.sample(s).half + track.shoulder - PAD;
/** The nearest point of a road between a and b (metres along it) to a spot. */
export function spotOn(track, x, z, a, b) {
  let best = a, m = Infinity; for (let i = Math.floor(a / track.ds); i <= Math.ceil(b / track.ds); i++) { const j = mod(i, track.N), g = sq(x - track.x[j]) + sq(z - track.z[j]); if (g < m) { m = g; best = j * track.ds; } }
  return track.project(x, z, { s: best, d: 0 });
}

// ---------- which road a bird is on
/** The same spot on the other road, where a mouth joins the two: null anywhere else. via: the road it would be on then. */
function across(track, f) {
  const main = track.main ?? track; if (!main.cuts) return null;
  for (const [i, c] of main.cuts.entries()) {
    if (track.main && track !== c.road) continue; const here = track.main ? [c.s0 - 4, c.a, c.b, c.u1 + 4] : [c.s0 - 4, c.ma, c.mb, c.s1 + 4], there = track.main ? [c.s0 - 8, c.ma + 8, c.mb - 8, c.s1 + 8] : [c.s0, c.a + 8, c.b - 8, c.u1], k = f.s >= here[0] && f.s <= here[1] ? 0 : f.s >= here[2] && f.s <= here[3] ? 2 : -1;
    if (k < 0) continue; const road = track.main ? main : c.road; return { road, via: track.main ? 0 : i + 1, ...spotOn(road, f.x, f.z, there[k], there[k + 1]) };
  }
  return null;
}
/** Put a bird on whichever road it is deeper inside. Between the two there is no edge to cross, so barriers only hold where both roads end. Returns the road it is on now. */
export function takeWay(f, track) {
  if (track.main) { const c = track.main.cuts[f.via - 1]; if (f.s < c.s0 || f.s > c.u1) { f.via = 0; if (f.s > c.u1) f.s += c.s1 - c.u1; track.main.project(f.x, f.z, f); return track.main; } }
  const o = across(track, f); if (!o || Math.abs(o.d) - reach(o.road, o.s) > Math.abs(f.d) - reach(track, f.s) - 0.3) return track;
  f.via = o.via; f.s = o.s; f.d = o.d; return o.road;
}
/** What is underfoot where two roads overlap: the main road lies on top, then the shortcut, then the verges. */
export function groundOn(track, f) {
  const o = across(track, f), on = (t, q) => Math.abs(q.d) <= t.sample(q.s).half; if (!o) return track.surfaceAt(f.s, f.d);
  const [a, qa, b, qb] = track.main ? [o.road, o, track, f] : [track, f, o.road, o]; return on(a, qa) ? a.surfaceAt(qa.s, qa.d) : on(b, qb) ? b.surfaceAt(qb.s, qb.d) : track.surfaceAt(f.s, f.d);
}
/** How far round the lap a spot is, in metres of the main road. Down a shortcut they go by faster, and at both ends the two roads agree, so places and laps count the same whichever way a bird came. */
export function progress(track, s) {
  if (!track.main) return s; const c = track.main.cuts.find((q) => q.road === track); if (s <= c.s0) return s; if (s >= c.u1) return s + c.s1 - c.u1;
  return s + (c.s1 - c.u1) * smoothstep(c.a, c.b, s);
}
/** How far that spot is ahead of another, on either road: never more than half a lap. */
export function gained(from, s0, to, s1) { const L = (to.main ?? to).L, g = progress(to, s1) - progress(from, s0); return g > L / 2 ? g - L : g < -L / 2 ? g + L : g; }
/** The shortcut a bird on the main road is coming up to, or in the mouth of. */
export const cutAhead = (track, s) => track.cuts?.find((c) => s > c.s0 - AHEAD && s < c.ma);
/** Is this edge of a road (k: -1 left, 1 right) open at s, because the other road runs there? out: how far past the edge to ask about. */
export function openAt(track, s, k, out = 0) {
  const main = track.main ?? track; if (!main.cuts) return false; const p = track.sample(s), d = k * (p.half + track.shoulder + out), x = p.x - Math.cos(p.psi) * d, z = p.z + Math.sin(p.psi) * d, o = across(track, { s: mod(s, track.L), d, x, z });
  return !!o && o.s > (o.road.main ? main.cuts[o.via - 1].s0 + 0.5 : 0) && Math.abs(o.d) < o.road.sample(o.s).half + o.road.shoulder;
}

// ---------- drawing one
/** A smooth way from one spot and heading to another. */
function swing(A, B, pull, ds) {
  const g = pull * Math.hypot(B.x - A.x, B.z - A.z), ax = Math.sin(A.psi) * g, az = Math.cos(A.psi) * g, bx = Math.sin(B.psi) * g, bz = Math.cos(B.psi) * g, fine = [];
  for (let i = 0; i <= 240; i++) { const t = i / 240, u = t * t, v = u * t, a = 2 * v - 3 * u + 1, b = v - 2 * u + t, c = 3 * u - 2 * v, d = v - u; fine.push({ x: a * A.x + b * ax + c * B.x + d * bx, z: a * A.z + b * az + c * B.z + d * bz }); }
  const at = [0]; for (let i = 1; i < fine.length; i++) at.push(at[i - 1] + Math.hypot(fine[i].x - fine[i - 1].x, fine[i].z - fine[i - 1].z)); const len = at.at(-1), n = Math.max(8, Math.round(len / ds)), out = []; let j = 1;
  for (let i = 0; i <= n; i++) { const w = (i / n) * len; while (j < at.length - 1 && at[j] < w) j++; const t = clamp((w - at[j - 1]) / (at[j] - at[j - 1]), 0, 1); out.push({ x: lerp(fine[j - 1].x, fine[j].x, t), z: lerp(fine[j - 1].z, fine[j].z, t) }); }
  return out;
}
const bendsOf = (p, ds) => { const psi = p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; return Math.atan2(b.x - a.x, b.z - a.z); }); return { psi, kappa: p.map((_, i) => { const a = Math.max(0, i - 1), b = Math.min(p.length - 1, i + 1); return wrapAngle(psi[b] - psi[a]) / ((b - a) * ds); }) }; };

/** Things on the road that a mouth keeps away from, as stretches of it. */
const busy = (t) => [...(t.ramps ?? []).map((q) => [q.s0 - 30, q.s1 + 110]), ...(t.splits ?? []).map((q) => [q.s0 - 50, q.s1 + 50]), ...(t.passages ?? []).map((q) => [q.s0 - 12, q.s1 + 12]), ...(t.launchers ?? []).map((q) => [q.s - 20, q.s + 130]), ...[...(t.movers ?? []), ...(t.geysers ?? []), ...(t.pads ?? [])].map((q) => [q.s - 10, q.s + 10]), ...(t.patches ?? []).map((q) => [q.s - q.a - 6, q.s + q.a + 6])];

/** Find the best place for a shortcut on a finished road: { s0, s1, pts } or null. */
export function findCut(track) {
  const { N, ds, L } = track, lim = CUT.half + CUT.shoulder, taken = busy(track), giants = (track.moments ?? []).map((q) => [q.s0 - 60, q.s1 + 60]), hits = (a, b, list) => list.some(([p, q]) => a < q && b > p); let best = null, top = -Infinity;
  for (let i0 = Math.ceil(110 / ds); i0 * ds < L - 300; i0 += 5) {
    const s0 = i0 * ds; if (hits(s0 - 25, s0 + 60, taken)) continue; const A = { x: track.x[i0], z: track.z[i0], psi: track.psi[i0] };
    for (let i1 = i0 + Math.ceil(180 / ds); i1 * ds < Math.min(L - 120, s0 + 900); i1 += 5) {
      const s1 = i1 * ds, W = s1 - s0, B = { x: track.x[i1], z: track.z[i1], psi: track.psi[i1] }, gap = Math.hypot(B.x - A.x, B.z - A.z); if (gap > W - CUT.save[0] || gap < 55 || hits(s1 - 60, s1 + 25, taken) || hits(s0, s1, giants)) continue;
      for (const pull of [0.9, 1.25, 1.6]) {
        const pts = swing(A, B, pull, ds), len = (pts.length - 1) * ds, save = W - len; if (save < CUT.save[0] || save > CUT.save[1]) continue;
        const { kappa } = bendsOf(pts, ds), worst = Math.max(...kappa.map(Math.abs)); if (worst > 1 / CUT.radius) continue;
        const score = save - worst * 2500 - len * 0.15; if (score <= top || !clearWay(track, pts, i0, i1, lim)) continue; top = score; best = { i0, i1, pts };
      }
    }
  }
  return best;
}
/** It leaves the main road for good, comes back to it once, and touches nothing on the way. */
function clearWay(track, pts, i0, i1, lim) {
  const { N, ds } = track, n = pts.length - 1, room = (j) => track.half[j] + track.shoulder + lim, far = (q, j) => Math.hypot(q.x - track.x[j], q.z - track.z[j]) - room(j); let out = -1, back = -1;
  const near = (q) => { let m = 1e9, at = 0; for (let j = 0; j < N; j += 2) { const g = far(q, j); if (g < m) { m = g; at = j; } } return [m, at]; }, G = pts.map(near);
  for (let k = 0; k <= n; k++) { if (out < 0 && G[k][0] > 0) out = k; if (back < 0 && G[n - k][0] > 0) back = n - k; } if (out < 0 || out * ds > 85 || (n - back) * ds > 85 || back - out < 20) return false;
  for (let k = 0; k <= n; k++) { const [m, at] = G[k]; if (k <= out ? at < i0 - 4 || at > i0 + 50 : k >= back ? at < i1 - 50 || at > i1 + 4 : m < (k < out + 12 || k > back - 12 ? 0 : 5)) return false; }
  return !(track.landmarks ?? []).some((q) => pts.some((p) => Math.hypot(p.x - q.x, p.z - q.z) < q.room + lim + 4));
}

/** Give a finished road a shortcut. Track is handed in, because the file it lives in knows nothing about shortcuts. Returns the road, which has track.cuts from now on if there was room for one. */
export function addShortcut(track, Track) {
  const found = findCut(track); if (!found) return track; const { i0, i1, pts } = found, { N, ds, L } = track, s0 = i0 * ds, s1 = i1 * ds, n = pts.length - 1, u1 = s0 + n * ds, { psi, kappa } = bendsOf(pts, ds), lim = CUT.half + CUT.shoulder;
  // The main road lies flat across where the two meet, so that they are one surface there.
  for (const m of [s0 + 25, s1 - 25]) for (let i = 0; i < N; i++) track.bank[i] = track.bank[i] * smoothstep(65, 95, Math.abs(i * ds - m)) + 0;   // + 0: never minus nothing, which does not survive being sent
  const on = (q, a, b) => { const o = spotOn(track, q.x, q.z, a, b); return { s: o.s, gap: Math.abs(o.d) - track.sample(o.s).half - track.shoulder - lim }; };
  let ka = 0, kb = n; while (ka < n && on(pts[ka], s0, s0 + 100).gap <= 0) ka++; while (kb > 0 && on(pts[kb], s1 - 100, s1).gap <= 0) kb--;
  const a = s0 + ka * ds, b = s0 + kb * ds, ma = on(pts[ka], s0, s0 + 100).s, mb = on(pts[kb], s1 - 100, s1).s, high = pts.map((q, k) => (k <= ka + 1 ? track.sample(on(q, s0, s0 + 110).s).y : k >= kb - 1 ? track.sample(on(q, s1 - 110, s1).s).y : 0));
  const A = ka + 1, B = kb - 1, W = B - A, ga = (high[A] - high[A - 1]) * W, gb = (high[B + 1] - high[B]) * W; for (let k = A + 1; k < B; k++) { const t = (k - A) / W, u = t * t, v = u * t; high[k] = (2 * v - 3 * u + 1) * high[A] + (v - 2 * u + t) * ga + (3 * u - 2 * v) * high[B] + (v - u) * gb; }
  const join = (key, own) => [...track[key].slice(0, i0), ...own, ...track[key].slice(i1 + 1)], ahead = (list, f) => (list ?? []).flatMap((q) => f(q)), far = s1 - u1;
  // What stands on the main road before and after is known to this lap as well, so that rivals who look ahead see it.
  const spots = (list) => ahead(list, (q) => (q.s < s0 ? [q] : q.s > s1 ? [{ ...q, s: q.s - far }] : [])), parts = (list) => ahead(list, (q) => (q.s1 < s0 ? [q] : q.s0 > s1 ? [{ ...q, s0: q.s0 - far, s1: q.s1 - far }] : []));
  const road = new Track({
    seed: `${track.seed}/shortcut`, biome: track.biome, layout: track.layout, goal: 0, rally: false, N: N - (i1 - i0) + n, L: (N - (i1 - i0) + n) * ds, ds, shoulder: CUT.shoulder, shoulderType: track.shoulderType,
    x: join('x', pts.map((q) => q.x)), y: join('y', high), z: join('z', pts.map((q) => q.z)), psi: join('psi', psi), kappa: join('kappa', kappa), half: join('half', pts.map(() => CUT.half)), bank: join('bank', pts.map(() => 0)),
    ramps: parts(track.ramps), splits: parts(track.splits), zones: [...parts(track.zones), { s0, s1: u1, type: CUT.surface }], patches: spots(track.patches), geysers: spots(track.geysers), pads: spots(track.pads), movers: spots(track.movers),
  });
  track.cuts = [{ s0, s1, u1, a, b, ma, mb, i0, n, road }]; return linkCuts(track);
}
/** Every shortcut knows the road it belongs to. Kept out of what is sent and compared, where it would go round in circles. */
export function linkCuts(track) { for (const c of track.cuts ?? []) Object.defineProperty(c.road, 'main', { value: track, configurable: true }); return track; }
