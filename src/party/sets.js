// What each minigame looks like. A set builds its meshes once, then copies the simulation into them every frame.
import * as THREE from 'three';
import { propMaterial } from '../render/psychedelia.js';
import { BALL } from './rollout.js';
import { BEAT } from './games.js';
import { TEAMS as TEAM_COLORS } from './teams.js';

import { INK, M, Q, P, S, C, C2, E, HIDE, paint, mesh, many, put, canvas, deckArt, deck, disc, slab, rim, shrimpGeo, floaters, calmLand } from './setkit.js';
import { opsSet } from './opsSet.js';
import { brawlSet } from './brawlSet.js';
import { baseballSet } from './baseballSet.js';
import { golfSet } from './golfSet.js';
import { decaSet } from './decaSet.js';
import { hoopsSet } from './hoopsSet.js';
import { fishingSet } from './fishingSet.js';
import { longShotSet } from './longshotSet.js';
import { MINI_SETS } from './miniSets.js';
const FAR = [[-34, -6, 34, 1.4], [30, -6, 42, 1.7], [-52, -6, 14, 1.2], [54, -6, 18, 1.3], [6, -6, 60, 2]];

export const SETS = {
  ...MINI_SETS,
  ops: opsSet, royale: opsSet, golf: golfSet, decathlon: decaSet,
  hotTiles(s, scene) {
    const m = many(scene, new THREE.CylinderGeometry(1.42, 1.25, 0.7, 6).rotateY(Math.PI / 6), paint('#ffffff'), s.tiles.length); floaters(scene, FAR);
    return { update(dt) { s.tiles.forEach((t, i) => { const g = t.gone, warm = t.heat ? Math.min(1, t.heat / 0.8) : 0; if (g) put(m, i, t.x, -0.35 - g * g * 14, t.z, Math.max(0, 1 - g * 0.9), Math.max(0, 1 - g * 0.9), Math.max(0, 1 - g * 0.9), g, 0, g * 0.7); else { const near = t.show = Math.min(1, (t.show ?? 1) + dt * 3); put(m, i, t.x, -0.35 - warm * 0.18, t.z, near); } if (g) t.show = 0; C.set((t.i + t.j) & 1 ? '#5fd6c4' : '#8f6be0').lerp(C2.set('#ff5a14'), Math.min(1, warm * 1.4)); m.setColorAt(i, C); }); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } };
  },
  bumperNest(s, scene) { const g = disc(scene, 1, deck('#f4b544', '#f7c768', '#c2410c', 'daisy'), propMaterial(0.3, 0.6, 0.3)), edge = mesh(scene, new THREE.TorusGeometry(1, 0.02, 8, 80).rotateX(Math.PI / 2), paint('#ff2d86', { emissive: '#ff2d86', emissiveIntensity: 0.4 }), 0, 0.05, 0, false); floaters(scene, FAR); return { update() { g.scale.set(s.size, 1, s.size); edge.scale.set(s.size, 6, s.size); } }; },
  hotEgg(s, scene, ses) {
    slab(scene, 31.5, 23.5, deck('#6a57c9', '#7a69d6', '#ffd21f', 'rings'), paint(INK)); rim(scene, 31.5, 23.5, paint('#ff7a14')); for (const p of s.posts) mesh(scene, new THREE.CylinderGeometry(p.r * 0.85, p.r, 3.4, 24), propMaterial(p.x * 0.05, 0.5, 0.4), p.x, 1.7, p.z);
    const egg = mesh(scene, new THREE.SphereGeometry(0.75, 24, 18), paint('#ff7a14', { emissive: '#ff3a00', emissiveIntensity: 0.4 })); floaters(scene, FAR); let ph = 0;
    return { update(dt, t, view) { egg.visible = !!s.holder && !s.holder.out && s.phase !== 'done'; if (!egg.visible) return; const v = view[s.holder.id], heat = 1 - Math.max(0, s.fuse) / s.fuse0; ph += dt * (4 + heat * 12); const k = 1 + (0.06 + heat * 0.16) * Math.sin(ph); egg.position.set(v.x, v.y + 4.6 + 0.1 * Math.sin(ph * 0.5), v.z); egg.scale.set(k, 1.28 * k, k); egg.material.color.set('#ffe14d').lerp(C2.set('#ff2a14'), heat); } };
  },
  skipBeak(s, scene) {
    const g = disc(scene, 1, deck('#dcd6c8', '#c9c2b2', '#2b2740', 'rings'), paint('#3a3550')); mesh(scene, new THREE.CylinderGeometry(0.9, 1.2, 2.2, 24), paint('#ff3d6e'), 0, 1.1, 0); floaters(scene, FAR);
    const arms = s.arms.map((a, i) => { const q = new THREE.Group(), mat = paint(i ? '#12b5a6' : '#ff2d86'), tip = paint('#1c1a22'); for (const k of [1, -1]) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 7.2, 14).rotateX(Math.PI / 2), mat), nib = new THREE.Mesh(new THREE.ConeGeometry(0.36, 2, 14).rotateX(k * Math.PI / 2), tip); bar.position.set(0, 0, k * 4); nib.position.set(0, -0.05, k * 8.5); bar.castShadow = nib.castShadow = true; q.add(bar, nib); } q.position.y = 0.42; scene.add(q); return q; });
    return { update() { g.scale.set(s.size, 1, s.size); arms.forEach((q, i) => { q.visible = s.arms[i].on; q.rotation.y = s.arms[i].a; }); } };
  },
  shrimpStorm(s, scene) {
    slab(scene, 32, 24, deck('#3f8fc0', '#4a9bca', '#ffe6a8', 'waves'), paint(INK)); rim(scene, 32, 24, paint('#ffc61a')); floaters(scene, FAR); for (const m of s.mud) { const d = mesh(scene, new THREE.CircleGeometry(m.r, 36).rotateX(-Math.PI / 2), paint('#6b4a2c'), m.x, 0.02, m.z); d.castShadow = false; }
    const kinds = { shrimp: many(scene, shrimpGeo(), paint('#ff8f7a'), 70), gold: many(scene, shrimpGeo(), paint('#ffd21f', { emissive: '#c98a00', emissiveIntensity: 0.5, metalness: 0.3 }), 30), urchin: many(scene, new THREE.IcosahedronGeometry(0.62, 0), paint('#5a2a8f', { flatShading: true }), 40) }, spots = many(scene, new THREE.CircleGeometry(0.62, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.4, depthWrite: false }), 120, false);
    return { update(dt, t) { const n = { shrimp: 0, gold: 0, urchin: 0 }; let k = 0; for (const f of s.food) { const m = kinds[f.kind]; if (n[f.kind] < m.count) put(m, n[f.kind]++, f.x, f.y + 0.25, f.z, f.kind === 'gold' ? 1.25 : 1, undefined, undefined, 0.3, t * 2 + f.id, 0.4); if (k < 120) { const c = Math.max(0.4, 1.35 - f.y / 14); put(spots, k++, f.x, 0.04, f.z, c); } } for (const q in kinds) { for (let i = n[q]; i < kinds[q].count; i++) kinds[q].setMatrixAt(i, HIDE); kinds[q].instanceMatrix.needsUpdate = true; } for (; k < 120; k++) spots.setMatrixAt(k, HIDE); spots.instanceMatrix.needsUpdate = true; } };
  },
  paintPond(s, scene) {
    const { nx, nz, size } = s.grid, data = new Uint8Array(nx * nz * 4), tex = new THREE.DataTexture(data, nx, nz); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = tex.minFilter = THREE.NearestFilter; const cols = s.birds.map((b) => new THREE.Color(b.color).getHex()), geo = new THREE.PlaneGeometry(nx * size, nz * size).rotateX(-Math.PI / 2); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));   // row 0 of the grid is at -z
    const top = mesh(scene, geo, paint('#ffffff', { map: tex, roughness: 0.55 })); top.castShadow = false; mesh(scene, new THREE.BoxGeometry(nx * size, 2, nz * size), paint(INK), 0, -1.02, 0, false); rim(scene, nx * size, nz * size, paint('#fff3d1')); floaters(scene, FAR);
    const pots = many(scene, new THREE.SphereGeometry(0.8, 20, 14), paint('#ffffff'), 12), blank = new THREE.Color('#4a3a63').getHex(), blank2 = new THREE.Color('#524070').getHex();
    return { update(dt, t) { for (let k = 0; k < nx * nz; k++) { const c = s.cells[k], h = c >= 0 ? cols[c] : ((k % nx) + Math.floor(k / nx)) & 1 ? blank : blank2; data[k * 4] = h >> 16; data[k * 4 + 1] = (h >> 8) & 255; data[k * 4 + 2] = h & 255; data[k * 4 + 3] = 255; } tex.needsUpdate = true; for (let i = 0; i < 12; i++) { const p = s.pots[i]; if (p) { put(pots, i, p.x, 1.1 + Math.sin(t * 3 + i) * 0.15, p.z, Math.min(1, p.age * 3)); pots.setColorAt(i, C.setHSL((t * 0.12 + i * 0.3) % 1, 0.9, 0.6)); } else pots.setMatrixAt(i, HIDE); } pots.instanceMatrix.needsUpdate = true; if (pots.instanceColor) pots.instanceColor.needsUpdate = true; } };
  },
  kingNest(s, scene) {
    disc(scene, 14, deck('#cfe9f7', '#bcdff2', '#7a8fe0', 'rings'), propMaterial(0.1, 0.4, 0.3)); const edge = mesh(scene, new THREE.TorusGeometry(14, 0.35, 10, 90).rotateX(Math.PI / 2), paint('#ff7a14'), 0, 0.3, 0); edge.receiveShadow = false; floaters(scene, FAR);
    const nest = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.24, 10, 60).rotateX(Math.PI / 2), paint('#ffc61a', { emissive: '#ff9d00', emissiveIntensity: 0.7 })), glow = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 5, 48, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd21f', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })), mid = new THREE.Mesh(new THREE.CircleGeometry(3.4, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb21f', transparent: true, opacity: 0.45, depthWrite: false })), hub = new THREE.Mesh(new THREE.CircleGeometry(0.7, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff2d86' })); ring.position.y = 0.2; glow.position.y = 2.5; mid.position.y = 0.03; hub.position.y = 0.04; nest.add(ring, glow, mid, hub); scene.add(nest);
    const next = mesh(scene, new THREE.TorusGeometry(3.4, 0.14, 8, 50).rotateX(Math.PI / 2), paint('#ff2d86', { emissive: '#ff2d86', emissiveIntensity: 0.6 }), 0, 0.15, 0, false);
    return { update() { const n = s.nest; nest.position.set(n.x, 0, n.z); nest.scale.setScalar(Math.min(1, 0.55 + n.left * 0.5)); next.visible = !!n.next; if (n.next) next.position.set(n.next.x, 0.15, n.next.z); } };
  },
  flamingoal(s, scene) {
    const W = 34, D = 21; const art = canvas(1360, 840, (g, w, h) => { for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#3aa56a' : '#43b074'; g.fillRect((i * w) / 10, 0, w / 10 + 1, h); } g.strokeStyle = '#fff3d1'; g.lineWidth = 9; g.strokeRect(12, 12, w - 24, h - 24); g.beginPath(); g.moveTo(w / 2, 12); g.lineTo(w / 2, h - 12); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, 130, 0, 7); g.stroke(); for (const x of [12, w - 172]) g.strokeRect(x, h / 2 - 220, 160, 440); }); slab(scene, W, D, paint('#ffffff', { map: art }), paint(INK));
    const wall = paint('#5b2a7d'); for (const k of [-1, 1]) { mesh(scene, new THREE.BoxGeometry(W + 1.2, 1.2, 0.6), wall, 0, 0.6, k * (D / 2 + 0.3)); for (const j of [-1, 1]) mesh(scene, new THREE.BoxGeometry(0.6, 1.2, D / 2 - 4.8), wall, k * (W / 2 + 0.3), 0.6, j * (D / 4 + 2.4)); const team = paint(TEAM_COLORS[k > 0 ? 1 : 0], { emissive: TEAM_COLORS[k > 0 ? 1 : 0], emissiveIntensity: 0.25 }), net = new THREE.MeshBasicMaterial({ color: TEAM_COLORS[k > 0 ? 1 : 0], transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }); for (const j of [-1, 1]) mesh(scene, new THREE.CylinderGeometry(0.22, 0.22, 4.6, 12), team, k * (W / 2 + 0.2), 2.3, j * 4.8); mesh(scene, new THREE.CylinderGeometry(0.22, 0.22, 9.6, 12).rotateX(Math.PI / 2), team, k * (W / 2 + 0.2), 4.6, 0); mesh(scene, new THREE.PlaneGeometry(9.6, 4.6).rotateY(Math.PI / 2), net, k * (W / 2 + 2.4), 2.3, 0, false); mesh(scene, new THREE.PlaneGeometry(2.4, 9.6).rotateX(-Math.PI / 2), paint('#2f8a58'), k * (W / 2 + 1.2), 0.01, 0).castShadow = false; }
    const egg = mesh(scene, new THREE.SphereGeometry(1.3, 28, 20), paint('#ffffff', { map: canvas(256, 128, (g) => { g.fillStyle = '#fff3d1'; g.fillRect(0, 0, 256, 128); const c = ['#ff2d86', '#ff7a14', '#12b5a6', '#5b2a7d']; for (let i = 0; i < 16; i++) { g.fillStyle = c[i % 4]; g.beginPath(); g.arc((i * 61) % 256, 20 + ((i * 37) % 90), 13, 0, 7); g.fill(); } }) })); floaters(scene, FAR); const ax = new THREE.Vector3();
    return { update(dt) { const o = s.ball; egg.position.set(o.x, o.y, o.z); const v = Math.hypot(o.vx, o.vz); if (v > 0.2 && dt) egg.quaternion.premultiply(Q.setFromAxisAngle(ax.set(o.vz / v, 0, -o.vx / v), (v * dt) / o.r)); } };
  },
  danceOff(s, scene) {
    const NX = 14, NZ = 8, m = many(scene, new THREE.BoxGeometry(2.3, 0.4, 2.3), paint('#ffffff', { roughness: 0.4 }), NX * NZ), now = Array.from({ length: NX * NZ }, () => new THREE.Color('#5b2a7d')), dyes = ['#ff2d86', '#ffc61a', '#12b5a6', '#7a4be0', '#ff7a14'].map((c) => new THREE.Color(c)); for (let i = 0; i < NX * NZ; i++) put(m, i, ((i % NX) - (NX - 1) / 2) * 2.4, -0.22, (Math.floor(i / NX) - 2.5) * 2.4); floaters(scene, [[-26, 2, 30, 1.4], [26, 2, 30, 1.4], [-40, 0, 18, 1], [40, 0, 18, 1]]);
    const ball = mesh(scene, new THREE.IcosahedronGeometry(1.7, 3), paint('#e6ecff', { metalness: 0.7, roughness: 0.25, flatShading: true }), 0, 12.5, 6);
    return { update(dt, t) { const n = Math.floor(Math.max(0, s.time) / (BEAT * 2)); now.forEach((c, i) => { const x = i % NX, z = Math.floor(i / NX); c.lerp(dyes[(x + z * 2 + n * 2) % 5], 1 - Math.exp(-2.2 * dt)); m.setColorAt(i, c); }); m.instanceColor.needsUpdate = true; ball.rotation.y = t * 0.5; } };   // tiles melt into each other; they never blink
  },
  rollOut(s, scene, ses) {
    const cr = s.course, top = [deck('#8f7bf0', '#9d8bf4', '#ffd21f', 'waves'), deck('#ff8a5c', '#ff9a70', '#fff3d1', 'waves'), deck('#35b8a8', '#48c4b4', '#fff3d1', 'waves')], side = paint(INK), rail = paint('#ffd21f');
    for (const g of cr.segs) {
      const t = Math.atan(-g.m), len = g.L / Math.cos(t), q = new THREE.Group(); q.position.set(g.x + g.sx * g.L / 2, g.y + g.m * g.L / 2, g.z + g.cz * g.L / 2); q.rotation.set(t, g.h, 0, 'YXZ'); const road = new THREE.Mesh(new THREE.BoxGeometry(g.w, 0.8, len), [side, side, top[g.i % 3], side, side, side]); road.position.y = -0.4; road.receiveShadow = true; q.add(road);
      if (g.rail) for (const k of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, Math.max(1, len - 6), 10).rotateX(Math.PI / 2), rail); r.position.set(k * g.w / 2, 0.75, 0); r.castShadow = true; q.add(r); } if (g.kind === 'gap') { const e = new THREE.Mesh(new THREE.BoxGeometry(g.w, 0.12, 1), rail); e.position.set(0, 0.03, len / 2 - 0.5); q.add(e); } scene.add(q);
    }
    cr.pads.forEach((p, i) => { const g = disc(scene, p.r, i === cr.pads.length - 1 ? paint('#ffffff', { map: canvas(256, 256, (c) => { for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { c.fillStyle = (a + b) & 1 ? '#2a0d3f' : '#fff3d1'; c.fillRect(a * 32, b * 32, 32, 32); } }) }) : top[(i + 1) % 3], side); g.position.set(p.x, p.y - 0.015, p.z); g.scale.y = 0.4; }); for (const p of cr.posts) mesh(scene, new THREE.CylinderGeometry(p.r * 0.8, p.r, 3, 20), propMaterial(p.x * 0.03, 0.6, 0.5), p.x, p.y + 1.4, p.z);
    const e = cr.pads.at(-1), h = cr.segs.at(-1).h, arch = new THREE.Group(); arch.position.set(e.x, e.y, e.z); arch.rotation.y = h; for (const k of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 8, 14), propMaterial(0.2, 0.5, 0.5)); c.position.set(k * 6, 4, 0); arch.add(c); } const flag = new THREE.Mesh(new THREE.BoxGeometry(13, 1.8, 0.3), new THREE.MeshBasicMaterial({ map: canvas(1024, 144, (g, w, hh) => { g.translate(w, 0); g.scale(1, 1); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = INK; g.fillRect(0, 0, w, hh); g.fillStyle = '#ffd21f'; g.font = '104px "Arial Rounded MT Bold",system-ui'; g.textAlign = 'center'; g.fillText('HOME ROOST', w / 2, 110); }) })); flag.position.y = 8.4; arch.add(flag); scene.add(arch);
    const balls = s.birds.map((b) => { const g = new THREE.Group(), glass = new THREE.Mesh(new THREE.SphereGeometry(BALL, 28, 20), new THREE.MeshStandardMaterial({ color: b.color, transparent: true, opacity: 0.2, roughness: 0.1, depthWrite: false })), spin = new THREE.Group(), band = paint(b.color); for (const a of [0, Math.PI / 2]) { const r = new THREE.Mesh(new THREE.TorusGeometry(BALL * 1.005, 0.07, 8, 48), band); r.rotation.y = a; r.castShadow = true; spin.add(r); } g.add(glass, spin); scene.add(g); return { g, spin }; }), ax = new THREE.Vector3();
    return { update(dt, t, view) { view.forEach((v, i) => { const b = balls[i]; b.g.position.set(v.x, v.y + BALL, v.z); const sp = Math.hypot(v.vx, v.vz); if (sp > 0.2 && dt && s.phase !== 'countdown') b.spin.quaternion.premultiply(Q.setFromAxisAngle(ax.set(v.vz / sp, 0, -v.vx / sp), (sp * dt) / BALL)); }); } };
  },
  longShot: longShotSet,
  brawl: brawlSet, baseball: baseballSet, hoops: hoopsSet, fishing: fishingSet,
};
