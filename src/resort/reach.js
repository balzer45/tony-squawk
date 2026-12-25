// Which places can be walked to from the front gate. Used by the tests and by tools; the game itself never needs it.
import { BOX, CELL } from './map.js';
/** Floods the ground from a place. Low fences count as open, since birds hop them. Returns (x, z) -> reachable. */
export function flood(M, x0, z0, r = 0.8) {
  const { nx, nz, tall } = M, w = Math.ceil(r / CELL), shut = new Uint8Array(nx * nz), seen = new Uint8Array(nx * nz), at = (x, z) => Math.floor((z - BOX.z0) / CELL) * nx + Math.floor((x - BOX.x0) / CELL);
  for (let j = w; j < nz - w; j++) for (let i = w; i < nx - w; i++) if (tall[j * nx + i]) for (let b = -w; b <= w; b++) shut.fill(1, (j + b) * nx + i - w, (j + b) * nx + i + w + 1);
  for (const [ax, az, bx, bz, h, low] of M.segs) if (!low && h > 0.7) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / CELL) + 1; for (let k = 0; k <= n; k++) { const c = at(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n); for (let b = -w; b <= w; b++) for (let a = -w; a <= w; a++) shut[c + b * nx + a] = 1; } }
  const Q = [at(x0, z0)]; seen[Q[0]] = 1; for (let q = 0; q < Q.length; q++) { const c = Q[q]; for (const d of [1, -1, nx, -nx]) { const e = c + d; if (e < nx || e >= nx * (nz - 1) || seen[e] || shut[e]) continue; seen[e] = 1; Q.push(e); } }
  const ok = (x, z) => !!seen[at(x, z)]; ok.count = Q.length; ok.near = (x, z, far = 40, want = () => true) => { for (let d = 0; d < far; d += CELL) for (let a = 0; a < 40; a++) { const X = x + Math.sin(a / 6.4) * d, Z = z + Math.cos(a / 6.4) * d; if (ok(X, Z) && want(X, Z)) return [X, Z, d]; } return null; }; return ok;
}
