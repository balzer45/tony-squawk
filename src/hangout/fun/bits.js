// Small helpers for the attractions. Nothing here draws or decides anything by itself.
export const hyp = Math.hypot, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), r2 = (n) => Math.round(n * 100) / 100, lerp = (a, b, u) => a + (b - a) * u;
/** n places on a circle: [x, z]. */
export const circle = (n, r, a0 = 0, x = 0, z = 0) => Array.from({ length: n }, (_, i) => [x + sin(a0 + (i / n) * TAU) * r, z + cos(a0 + (i / n) * TAU) * r]);
/** The place in L the bird is at, or -1. */
export const nearestTo = (L, x, z, r) => { let best = -1, d = r; L.forEach(([a, b], i) => { const e = hyp(a - x, b - z); if (e < d) { d = e; best = i; } }); return best; };
export const shuffle = (rng, L) => { for (let i = L.length - 1; i > 0; i--) { const j = rng.int(0, i); [L[i], L[j]] = [L[j], L[i]]; } return L; };
/** A bar that fills, standing up and facing the way in. */
export const gauge = (p, x, y, z, u, color, w = 3, mark = null) => { p('box', '#1c1230', x, y, z, w + 0.2, 0.5, 0.1); if (u > 0.01) p('box', color, x + (w * (1 - clamp(u))) / 2, y, z - 0.08, w * clamp(u), 0.32, 0.1, { glow: 1 }); if (mark !== null) p('box', '#ffffff', x + w / 2 - w * mark, y, z - 0.12, 0.09, 0.7, 0.1, { glow: 1 }); };
