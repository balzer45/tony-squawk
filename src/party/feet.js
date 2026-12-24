// Small things every minigame needs: walking somewhere, staying inside, noticing a press.
const hyp = Math.hypot;
export const VOID = -99;
/** Walk to x, z. slow: ease off within this many metres. */
export const go = (b, x, z, slow = 0) => { const dx = x - b.x, dz = z - b.z, d = hyp(dx, dz) || 1, k = slow ? Math.min(1, d / slow) : 1; return { wx: (dx / d) * k, wz: (dz / d) * k }; };
export const inDisc = (b, r) => { const d = hyp(b.x, b.z); if (d > r) { const nx = b.x / d, nz = b.z / d, out = b.vx * nx + b.vz * nz; b.x = nx * r; b.z = nz * r; if (out > 0) { b.vx -= nx * out * 1.4; b.vz -= nz * out * 1.4; } } };
export const inBox = (b, hx, hz) => { if (Math.abs(b.x) > hx) { b.x = Math.sign(b.x) * hx; b.vx *= -0.4; } if (Math.abs(b.z) > hz) { b.z = Math.sign(b.z) * hz; b.vz *= -0.4; } };
/** Is b lined up to dash into o, close enough to matter? */
export const lined = (b, o, range) => { const dx = o.x - b.x, dz = o.z - b.z, d = hyp(dx, dz), v = hyp(b.vx, b.vz); return d < range && v > 2 && (b.vx * dx + b.vz * dz) / (d * v) > 0.93; };
export const bell = (rng) => rng.next() + rng.next() + rng.next() - 1.5;   // roughly -1.5 to 1.5, mostly small
/** True in the instant a button goes down. For games that replace walking. */
export const hit = (b, inp, k) => { const now = !!inp[k], was = !!b.held[k]; b.held[k] = now; return now && !was; };
/** Birds side by side, first one on the left of the screen, facing the camera. */
export const line = (s, gap, z = 0, psi = Math.PI) => { const n = s.birds.length; s.birds.forEach((b, i) => s.spawnAt(b, ((n - 1) / 2 - i) * gap, z, psi)); };
export const mix = (rng, L) => { for (let i = L.length - 1; i > 0; i--) { const j = rng.int(0, i); [L[i], L[j]] = [L[j], L[i]]; } return L; };
