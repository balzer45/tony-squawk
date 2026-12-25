// Only at the pond: a jar of fireflies, a race of leaves, tea with Nana, and a skipping rope made of reeds.
import { TAU, circle, clamp, cos, gauge, hyp, r2, sin } from './bits.js';

const JAR = [0, 5], BUOY = [[-5, -5], [-8, 1], [-4, 6.5], [1, 3], [5, 7.5], [8.4, 1], [5, -5], [0, -8.5]], ROCK = [[-2.6, 0.4, 1.3], [4, 1.6, 1.2], [0.4, 8.4, 1]], CUPS = circle(5, 1.7, 0.3, 0, 3), TURN = 1.45;
export default {
  firefly: {
    told: 'Walk softly. The fireflies follow a quiet bird, and run from a loud one', talk: [['They like you if you go slowly.', '>And if I run?', 'Then they like somebody else.'], ['I read by that jar. One firefly is a page. Six is a chapter.']],
    lay(e) { e.s('stand', ...JAR, 0.9, 0.9, 1); e.s('log', -7, 6, 1.2, 0, 0.6); e.s('rockb', 8, 5, 1.3, 0, 1.6); e.shrimp(8, 2.7, 5); e.shrimp(-10, 1, -3); e.shrimp(-7, 1.7, 6); e.thing({ label: 'Light the firefly jar', at: [0, -6], secs: 75 }); e.local(-4, -9); },
    toy: () => ({ c: [] }), start(c) { c.G.c = circle(6, 10.5, 0.4).map(([x, z]) => [x, z, 0]); return { of: 6 }; },
    work(c) {
      const { G, b, dt, J } = c, loud = b.speed > 5.4 || !b.grounded; J.n = 0;
      for (const f of G.c) { if (f[2]) { J.n++; continue; } const dx = c.x - f[0], dz = c.z - f[1], d = hyp(dx, dz) || 1; let v = 0; if (loud && d < 6) v = -7; else if (d < 5.5 && d > 1.3) v = Math.min(4.6, b.speed + 0.9); f[0] += (dx / d) * v * dt; f[1] += (dz / d) * v * dt; const R = hyp(f[0], f[1]); if (R > 13) { f[0] *= 13 / R; f[1] *= 13 / R; } f[0] = r2(f[0]); f[1] = r2(f[1]); if (hyp(f[0] - JAR[0], f[1] - JAR[1]) < 3.2) { f[2] = 1; c.good(); c.mark('note', ...JAR, 2, { n: J.n }); } }
      if (J.n >= 6) c.win('A whole chapter of light!');
    },
    draw(p, G, t) {
      const lit = G.c.filter((f) => f[2]).length || (G.on ? 0 : 2); p('tube', '#bfe8ff', JAR[0], 1.9, JAR[1], 0.75, 1.7, 0.75, { glow: 0.62 + lit * 0.09 }); p('tube', '#d9a23a', JAR[0], 2.85, JAR[1], 0.6, 0.24, 0.6);
      const fly = (x, y, z, i) => { p('ball', '#f5ff7a', x, y, z, 0.16, { glow: 1.5 }); p('ball', '#3a2a1a', x, y + 0.05, z + 0.17, 0.1); for (const k of [-1, 1]) p('leaf', '#ffffff', x + k * 0.17, y + 0.16, z + 0.1, 0.16, 0.12, 0.03, { rz: k * (0.5 + 0.5 * sin(t * 40 + i)) }); };
      for (let i = 0; i < lit; i++) fly(JAR[0] + sin(t * 1.3 + i * 2) * 0.4, 1.5 + (i % 4) * 0.25, JAR[1] + cos(t * 1.1 + i * 2) * 0.4, i); (G.on ? G.c : circle(6, 10.5, 0.4).map(([x, z]) => [x, z, 0])).forEach((f, i) => { if (!f[2]) fly(f[0] + sin(t * 1.7 + i) * 0.3, 1.5 + sin(t * 2.3 + i * 1.4) * 0.35, f[1] + cos(t * 1.9 + i) * 0.3, i); });
    },
  },
  regatta: {
    told: 'Steer your leaf round the lilies in order. It drifts, so turn early', talk: [['Mine\'s an oak leaf. Fast in a straight line. I have never yet found a straight line.'], ['The leaf doesn\'t stop when you stop.', '>What does it do?', 'It thinks about it.']],
    lay(e) { e.water(0, 0, 12.4); e.shrimp(-12.8, 1, -4); e.shrimp(12.8, 1, 4); e.shrimp(6, 1, -12.8); e.thing({ label: 'Launch a leaf', at: [0, -13.3], secs: 48 }); e.local(-5, -13); },
    toy: () => ({ x: 0, z: -11, vx: 0, vz: 0, a: 0 }), start: () => ({ of: BUOY.length }), eye: () => ({ p: [0, 21, -19], l: [0, 0, -1], fov: 46 }),
    drive(c) {
      const { G, J, dt } = c; G.vx += c.mx * 11 * dt; G.vz += c.my * 11 * dt; const k = Math.exp(-0.75 * dt); G.vx *= k; G.vz *= k; G.x += G.vx * dt; G.z += G.vz * dt; const R = hyp(G.x, G.z);
      if (R > 11.3) { const nx = G.x / R, nz = G.z / R, q = G.vx * nx + G.vz * nz; G.x = nx * 11.3; G.z = nz * 11.3; if (q > 0) { G.vx -= 1.4 * q * nx; G.vz -= 1.4 * q * nz; } } for (const [x, z, r] of ROCK) { const dx = G.x - x, dz = G.z - z, d = hyp(dx, dz) || 1; if (d < r + 0.8) { G.x = x + (dx / d) * (r + 0.8); G.z = z + (dz / d) * (r + 0.8); const q = (G.vx * dx + G.vz * dz) / d; if (q < 0) { G.vx -= 1.6 * q * (dx / d); G.vz -= 1.6 * q * (dz / d); if (q < -1.5) c.bad(); } } }
      if (hyp(G.vx, G.vz) > 0.4) G.a = Math.atan2(G.vx, G.vz); for (const q of ['x', 'z', 'vx', 'vz', 'a']) G[q] = Math.round(G[q] * 1e3) / 1e3; c.put(G.x, G.z, 0.25); c.face(G.a); if (hyp(G.x - BUOY[J.n][0], G.z - BUOY[J.n][1]) < 1.9) { J.n++; c.good(); if (J.n >= J.of) c.win(`${J.t.toFixed(1)} seconds`); }
    },
    draw(p, G, t, J) {
      BUOY.forEach(([x, z], i) => { const on = J && J.n === i, past = J && J.n > i; p('tube', past ? '#5a8a5a' : '#46c060', x, 0.06, z, 1.1, 0.08, 1.1); p('gem', on ? '#ffd21f' : past ? '#7a8a7a' : '#ff8fd0', x, 0.8 + sin(t * 2 + i) * 0.1, z, on ? 0.6 : 0.4, { glow: on ? 1.4 : 0.8 }); if (!past) p.text(String(i + 1), '#ffffff', x, z - 1.7, 1.1); }); for (const [x, z, r] of ROCK) p('rock', '#8a93a0', x, 0.2, z, r, r * 0.8, r);
      const q = p.at(G.x, 0.1, G.z, G.a); q('leaf', '#8fdc4a', 0, 0, 0, 1, 1.7, 0.12, { rx: Math.PI / 2 }); q('tube', '#5a8a2a', 0, 0.05, -1.7, 0.06, 0.9, 0.06, { rx: Math.PI / 2 }); if (J) for (const k of [-1, 1]) q('ball', '#ffffff', k * 0.7, 0, -1.6, 0.25, 0.06, 0.4);
    },
  },
  tea: {
    told: 'Hold to pour, let go at the line. Five cups, and Nana is watching', talk: [['Not to the brim, dear. Not halfway. To the line. There has always been a line.'], ['I drink it cold.', '>Why?', 'It took me that long to get to the line.']],
    lay(e) { e.s('stand', 0, 3, 2.6, 0, 1.1); e.s('house', -9, 5, 2, 1.8, 3); e.s('bench2', 7.6, 4, 2, 0.6, 0.8); e.shrimp(-9, 4, 5); e.shrimp(7.6, 1.9, 4); e.shrimp(4, 1, 10); e.thing({ label: 'Pour the tea', at: [0, -1.4], secs: 50 }); e.local(4.4, 1.6); e.local(-5, -2); },
    toy: () => ({ k: 0, u: 0, v: 0, l: [], m: 2 }), start(c) { c.G.l = CUPS.map(() => r2(c.rng.range(0.5, 0.92))); return { of: 5 }; }, eye: { p: [0, 6, -6], l: [0, 1.7, 2.6], fov: 44 }, hud: (G) => `Spills left: ${G.m}`,
    drive(c) {
      const { G, J, dt } = c; c.put(-3.9, 1.6, 0); c.face(1.2); if (J.t < 0.5) return; if (c.hold && G.v >= 0) { G.v += dt * 0.55; G.u = r2(G.u + (0.12 + G.v) * dt * 0.9); if (G.u < 1.08) return; } if (G.u <= 0) return; if (c.hold && G.u < 1.08) return;
      const d = G.u - G.l[J.n]; G.v = 0; if (Math.abs(d) < 0.085) { J.n++; G.k = J.n; c.good(); c.say(Math.abs(d) < 0.03 ? 'Perfect, dear' : 'Lovely'); if (J.n >= 5) return c.win('Tea is served!'); } else { c.bad(d > 0 ? 'Too much!' : 'Not enough!'); if (--G.m < 0) return c.lose('Nana pours it herself'); } G.u = 0; if (c.hold) G.v = -1;
    },
    draw(p, G, t, J) {
      p('tube', '#ffffff', 0, 1.06, 3, 2.7, 0.1, 2.7); for (let i = 0; i < 16; i++) p('ball', '#ff8fd0', sin(i * 0.3927) * 2.7, 1.04, 3 + cos(i * 0.3927) * 2.7, 0.3, 0.12, 0.3); p('taper', '#b06a3a', 0, 0.5, 3, 0.7, 1, 0.7);
      CUPS.forEach(([x, z], i) => { const now = J && i === J.n, u = J ? (i < J.n ? G.l[i] : now ? Math.min(1.05, G.u) : 0) : 0; p('tube', '#ffffff', x, 1.18, z, 0.62, 0.1, 0.62); p('tube', '#fff3e0', x, 1.75, z, 0.42, 1, 0.42); if (u > 0) p('tube', '#c8702e', x, 1.26 + u / 2, z, 0.45, u, 0.45); if (now) { p('tube', '#ff3f97', x, 1.26 + G.l[i], z, 0.49, 0.07, 0.49, { glow: 1.2 }); p('cone', '#ffd21f', x, 3.9 + sin(t * 5) * 0.1, z, 0.25, 0.5, 0.25, { rx: Math.PI, glow: 1.2 }); } });
      const n = J ? Math.min(J.n, 4) : 0, [x, z] = CUPS[n], pour = J && G.u > 0 && G.v > 0, q = p.at(x + 1.4, 3.2, z, 0); q('ball', '#e0559a', 0, 0, 0, 0.7, 0.62, 0.7, { rz: pour ? 0.55 : 0 }); q('tube', '#e0559a', -0.75, 0.05, 0, 0.11, 0.8, 0.11, { rz: pour ? 1.6 : 0.9 }); q('ring', '#ffd21f', 0.75, 0.1, 0, 0.36); q('ball', '#ffd21f', 0.1, 0.66, 0, 0.14); if (pour) p('tube', '#b8642a', x, 2.3, z, 0.06, 1.9, 0.06, { glow: 1 });
    },
  },
  rope: {
    told: 'Jump when the rope comes round. Ten in a row, and it gets quicker', talk: [['The reeds do the turning. I just shout.'], ['My record is eleven.', '>What stopped you?', 'Lunch.']],
    lay(e) { for (const x of [-7, 7]) e.s('post', x, 2, 0.35, 0, 2.6); e.s('log', 0, 9, 1.4, 0, 0.6); e.s('log', -5, 9, 1.3, 0, 0.6); e.shrimp(0, 1.7, 9); e.shrimp(-9.6, 1, -4); e.shrimp(9.6, 1, 6); e.thing({ label: 'Jump the rope', at: [0, 2], secs: 60 }); e.local(-3, -5); e.local(4, 10.6); },
    toy: () => ({ a: 3 }), start: () => ({ of: 10 }), hud: () => 'Jump as the rope sweeps under you',
    work(c) { const { G, J, dt } = c, was = G.a; G.a = Math.round((G.a + (dt * TAU) / (2.1 - J.n * 0.085)) * 1e3) / 1e3; if (Math.floor(was / TAU) === Math.floor(G.a / TAU)) return; if (Math.abs(c.x) > 6 || Math.abs(c.z - 2) > 2.6) return c.lose('Stay in the middle!'); if (c.y < 0.3) return c.lose('Tangled! Try again'); J.n++; c.mark('note', 0, 2, 0.5, { n: J.n % 6 }); if (J.n >= 10) c.win('Ten in a row!'); },
    draw(p, G, t) { const a = G.on ? G.a : 0.5, n = 22; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, h = sin(u * Math.PI), slope = cos(u * Math.PI) * 0.55, r = h * 2.2; p('tube', i % 2 ? '#7fcf5a' : '#e8d58a', 6.8 - u * 13.6, 2.3 - cos(a) * r, 2 + sin(a) * r, 0.08, 0.7, 0.08, { rz: TURN + slope * cos(a) }); } p('ring', '#ffffff', 0, 0.06, 2, 1.6, { rx: Math.PI / 2 }); if (G.on) gauge(p, 0, 5.2, 4, clamp((a % TAU) / TAU), '#ffd21f', 4, 0.86); },
  },
};
