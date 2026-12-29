// The way to the target on screen: ramp, rings, balloons, warm air, stone arches, thunderclouds and what there is to catch. Each player sees only what they have not taken yet.
import * as THREE from 'three';
import { clamp } from '../core/math.js';
import { gearMaterial, merged } from '../render/gear.js';
import { END, RAMP, RINGS, whereX } from './longshot.js';
import { C, HIDE, INK, calmLand, canvas, deck, many, mesh, paint, put, shrimpGeo } from './setkit.js';
import * as TSL from '../render/tsl/index.js';

const PI = Math.PI, ball = (r, d = 2) => new THREE.IcosahedronGeometry(r, d), cyl = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n), MAX = 40;
const stripes = (n) => canvas(512, 64, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#b9b2c4'; g.fillRect((i * w) / n, 0, w / n + 1, h); } });
const strata = () => canvas(64, 256, (g, w, h) => { const c = ['#ffb98a', '#f08a6a', '#ffd0a0', '#d9705f', '#f5a07a']; for (let y = 0, i = 0; y < h; i++) { const t = 14 + ((i * 37) % 22); g.fillStyle = c[i % 5]; g.fillRect(0, y, w, t + 1); y += t; } });
/** Warm air: pale bands climbing a column. */
const warm = () => { const c = { value: 0 }, at = TSL.usable() ? TSL.clock(c) : null; return at ? Object.assign(TSL.warmAir(at), { tick: (t) => { c.value = t; at.value = t; } }) : new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: c }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; uniform float uT; void main(){ float w=sin((vU.y*9.+vU.x*2.-uT*.9)*6.283)*.5+.5; float e=smoothstep(0.,.12,vU.y)*smoothstep(1.,.7,vU.y); gl_FragColor=vec4(mix(vec3(1.,.62,.3),vec3(1.,.93,.62),w),(.10+.24*smoothstep(.55,.95,w))*e); }' }); };

export function longShotSet(s, scene, ses) {
  calmLand(ses, '#2b86b5', '#3193c0'); ses.land.position.z = END / 2; ses.land.scale.setScalar(2.6); ses.land.material.map.repeat.set(44, 44); ses.land.material.roughness = 0.4; scene.fog = new THREE.Fog('#f2a0a8', 420, 1500);
  // the ramp, on tall legs
  const dy = RAMP.y0 - RAMP.y1, L = Math.hypot(RAMP.z0, dy), a = Math.atan2(dy, -RAMP.z0), ink = paint(INK), ramp = mesh(scene, new THREE.BoxGeometry(22, 0.8, L), [ink, ink, deck('#ff8a5c', '#ff9c74', '#ffd21f', 'waves'), ink, ink, ink], 0, (RAMP.y0 + RAMP.y1) / 2 - 0.42, RAMP.z0 / 2); ramp.rotation.x = a; mesh(scene, new THREE.BoxGeometry(22, 0.14, 1.4), paint('#ffd21f'), 0, RAMP.y1 + 0.3, -0.7).rotation.x = a;
  const legs = paint('#ff3f97'), brace = paint('#ffc61a'); for (const x of [-9, 9]) for (const z of [-5, -28]) mesh(scene, cyl(1, 1.8, RAMP.y1 + 6), legs, x, RAMP.y1 / 2 - 4, z); for (let y = 14; y < 108; y += 24) { for (const z of [-5, -28]) mesh(scene, new THREE.BoxGeometry(19, 0.9, 0.9), brace, 0, y, z); for (const x of [-9, 9]) mesh(scene, new THREE.BoxGeometry(0.9, 0.9, 24), brace, x, y, -16.5); }
  // the target and its windsock
  const isle = new THREE.Group(), cols = ['#fff3d1', '#12b5a6', '#ffd21f', '#ff7a14', '#ff2d86']; mesh(isle, cyl(16, 18, 1.5, 64), paint('#2f6fb8'), 0, -0.8, 0); [...RINGS].reverse().forEach(([r], i) => { mesh(isle, new THREE.CircleGeometry(r, 56).rotateX(-PI / 2), paint(cols[i]), 0, 0.01 + i * 0.03, 0).castShadow = false; }); mesh(isle, cyl(0.1, 0.1, 7, 8), paint('#fff3d1'), 0, 3.5, 0).receiveShadow = false; const sock = mesh(isle, new THREE.ConeGeometry(0.7, 3, 14, 1, true).rotateZ(-PI / 2), paint('#ff2d86', { side: THREE.DoubleSide }), 0, 6.6, 0); scene.add(isle);
  // things to catch
  const glow = (c, k = 0.45) => paint(c, { emissive: c, emissiveIntensity: k }), dyed = gearMaterial(), kit = {
    ring: many(scene, new THREE.TorusGeometry(4.7, 0.3, 10, 40), glow('#f0a81c', 0.22), MAX, false), shrimp: many(scene, shrimpGeo().scale(1.7, 1.7, 1.7), glow('#ff6f8f', 0.35), 90, false),
    feather: many(scene, merged([['#8fe8ff', ball(1).scale(0.62, 1.9, 0.16)], ['#ffffff', cyl(0.07, 0.07, 4.4, 6).translate(0, -0.6, 0)], ['#35c4ff', ball(0.7).scale(0.6, 1.4, 0.2).translate(0.1, 0.9, 0)]]), dyed, 4, false), magnet: many(scene, merged([['#ff2d86', new THREE.TorusGeometry(1.1, 0.42, 10, 18, PI)], ['#ff2d86', cyl(0.42, 0.42, 0.9, 12).translate(-1.1, -0.45, 0)], ['#ff2d86', cyl(0.42, 0.42, 0.9, 12).translate(1.1, -0.45, 0)], ['#ffffff', cyl(0.44, 0.44, 0.6, 12).translate(-1.1, -1.1, 0)], ['#ffffff', cyl(0.44, 0.44, 0.6, 12).translate(1.1, -1.1, 0)]]), dyed, 3, false),
    bubble: many(scene, ball(1.7, 3), new THREE.MeshPhongMaterial({ color: '#c9b8ff', transparent: true, opacity: 0.5, shininess: 120, specular: '#ffffff', depthWrite: false }), 3, false), chili: many(scene, merged([['#ff3a1f', new THREE.ConeGeometry(0.62, 3, 12).rotateZ(PI).translate(0, -0.4, 0)], ['#ff3a1f', ball(0.62).translate(0, 1.1, 0)], ['#3fae4a', cyl(0.12, 0.3, 0.9, 8).translate(0.1, 1.9, 0)]]), dyed, 3, false), egg: many(scene, ball(1.25, 3).scale(1, 1.32, 1), paint('#ffd21f', { metalness: 0.4, roughness: 0.25, emissive: '#ff9a00', emissiveIntensity: 0.35 }), 3, false),
  };
  // what is in the way
  const envelope = many(scene, new THREE.SphereGeometry(1, 28, 20).scale(1, 1.08, 1), paint('#ffffff', { map: stripes(12), roughness: 0.6 }), 24), under = many(scene, merged([['#8a5a34', cyl(0.2, 0.17, 0.22, 12).translate(0, -1.62, 0)], ...[0, 1, 2, 3].map((i) => ['#fff3d1', cyl(0.012, 0.012, 0.62, 5).translate(Math.sin((i * PI) / 2) * 0.19, -1.26, Math.cos((i * PI) / 2) * 0.19)]), ['#ffd21f', cyl(0.42, 0.24, 0.16, 16).translate(0, -1, 0)]]), dyed, 24), DYE = ['#ff3f97', '#ffb52e', '#35c4ff', '#7ee081', '#b98cff', '#ff7a4a'];
  const rock = paint('#ffffff', { map: strata(), roughness: 0.95 }), teeth = many(scene, cyl(0.82, 1.12, 1, 11).translate(0, 0.5, 0), rock, 30), cap = many(scene, ball(1, 1).scale(1, 0.4, 1), paint('#5fae6a', { roughness: 1 }), 30), posts = many(scene, new THREE.BoxGeometry(5.4, 1, 6).translate(0, 0.5, 0), rock, 10), trim = many(scene, new THREE.TorusGeometry(1, 0.045, 8, 40, PI), glow('#ffd21f', 0.6), 5, false), bows = [];
  const storm = merged([['#4a3f6e', ball(0.8).translate(0, 0.1, 0)], ['#5a4d84', ball(0.55).translate(0.62, 0, 0.1)], ['#5a4d84', ball(0.55).translate(-0.62, 0.02, -0.1)], ['#6a5c98', ball(0.5).translate(0.2, 0.42, 0)], ['#40365f', ball(0.5).translate(-0.2, -0.3, 0.2)], ['#ffe14d', new THREE.ConeGeometry(0.13, 0.62, 4).rotateZ(PI + 0.35).translate(0.12, -0.8, 0)], ['#ffe14d', new THREE.ConeGeometry(0.1, 0.5, 4).rotateZ(PI + 0.35).translate(-0.1, -1.12, 0)]]), clouds = many(scene, storm, dyed, 20, false);
  const haze = warm(), lifts = many(scene, new THREE.CylinderGeometry(1, 0.8, 1, 32, 1, true).translate(0, 0.5, 0), haze, 6, false); lifts.renderOrder = 4;
  // little islands either side, to show how fast you are going
  const isles = many(scene, new THREE.SphereGeometry(1, 20, 10, 0, PI * 2, 0, PI / 2), paint('#5fbf7a', { roughness: 1 }), 44, false), sand = many(scene, cyl(1, 1.15, 1, 24), paint('#ffe0a8', { roughness: 1 }), 44, false), palms = many(scene, merged([['#9a6a42', cyl(0.12, 0.2, 3, 7).translate(0, 1.5, 0)], ...Array.from({ length: 6 }, (_, i) => ['#2fa866', ball(0.9, 1).scale(1, 0.14, 0.32).translate(0.85, 0, 0).rotateZ(-0.3).rotateY((i * PI) / 3).translate(0, 3, 0)])]), dyed, 44, false); for (let i = 0; i < 44; i++) { const k = i % 2 ? 1 : -1, x = k * (58 + ((i * 47) % 130)), z = -40 + i * 28 + ((i * 13) % 17), r = 6 + ((i * 7) % 11); put(isles, i, x, -0.6, z, r, r * 0.42, r); put(sand, i, x, -0.8, z, r * 1.25, 0.9, r * 1.25); put(palms, i, x, r * 0.36, z, 1.5 + (i % 3) * 0.4, 1.5 + (i % 3) * 0.4, 1.5 + (i % 3) * 0.4, 0, i); }
  // the whale that does not let you drown
  const whale = new THREE.Group(); mesh(whale, merged([['#3f6fb5', ball(1, 3).scale(3.4, 2.7, 5.6)], ['#dfeaf5', ball(1, 3).scale(3, 2.1, 5).translate(0, -0.7, 0.3)], ['#3f6fb5', ball(1, 2).scale(3.2, 0.35, 1.3).translate(0, 0.6, -6.6)], ...[-1, 1].flatMap((k) => [['#ffffff', ball(0.5).translate(k * 2.5, 0.8, 3.1)], [INK, ball(0.3).translate(k * 2.8, 0.85, 3.4)]])]), dyed); whale.rotation.order = 'YXZ'; scene.add(whale); let up = 9;
  let round = -1; const pools = [envelope, under, teeth, cap, posts, trim, clouds, lifts], at = { balloon: [], cloud: [] };
  const lay = () => {
    round = s.round; const A = s.air; for (const m of pools) for (let i = 0; i < m.count; i++) m.setMatrixAt(i, HIDE); for (const o of bows.splice(0)) { scene.remove(o); o.geometry.dispose(); } at.balloon = A.solids.filter((o) => o.k === 'balloon'); at.cloud = A.solids.filter((o) => o.k === 'cloud'); at.balloon.forEach((o, i) => envelope.setColorAt(i, C.set(DYE[o.c % 6]))); if (envelope.instanceColor) envelope.instanceColor.needsUpdate = true;
    A.solids.filter((o) => o.k === 'stone').forEach((o, i) => { put(teeth, i, o.x, -4, o.z, o.r, o.h + 4, o.r, 0, o.p); put(cap, i, o.x, o.h, o.z, o.r * 0.84, 2.6, o.r * 0.84, 0, o.p); });
    A.solids.filter((o) => o.k === 'arch').forEach((o, i) => { const mid = o.gap + o.t / 2; for (const k of [-1, 1]) put(posts, i * 2 + (k + 1) / 2, o.x + k * mid, -4, o.z, o.t / 5.4, o.h + 4, 1); bows.push(mesh(scene, new THREE.TorusGeometry(mid, o.t / 2, 10, 28, PI), rock, o.x, o.h, o.z)); put(trim, i, o.x, o.h, o.z - 2.5, o.gap - 0.1, o.gap - 0.1, 6); });
    A.lifts.forEach((l, i) => put(lifts, i, l.x, 0, l.z, l.r, l.h + 6, l.r)); for (const m of pools) m.instanceMatrix.needsUpdate = true;
  };
  let clock = 0;
  return {
    mark(m) { if (m.whale) { up = 0; whale.position.set(m.x, -8, m.z); } },
    update(dt, t) {
      if (s.round !== round) lay(); clock = t; if (haze.uniforms) haze.uniforms.uT.value = t; else haze.tick(t); isle.position.set(s.goal.x, 0, s.goal.z); sock.rotation.y = s.wind > 0 ? 0 : PI; sock.position.x = Math.sign(s.wind) * 1.5; sock.scale.setScalar(0.7 + Math.abs(s.wind) * 0.12 + 0.04 * Math.sin(t * 5));
      at.balloon.forEach((o, i) => { const x = whereX(s, o), y = o.y + Math.sin(t * 0.6 + o.p) * 0.5; put(envelope, i, x, y, o.z, o.r, o.r, o.r, 0, o.p + t * 0.06); put(under, i, x, y, o.z, o.r, o.r, o.r, 0, o.p + t * 0.06); }); at.cloud.forEach((o, i) => put(clouds, i, whereX(s, o), o.y, o.z, o.r * 0.95, o.r * 0.9, o.r * 0.9, 0, Math.sin(o.p + t * 0.2) * 0.3)); for (const m of [envelope, under, clouds]) m.instanceMatrix.needsUpdate = true;
      up += dt; whale.visible = up < 1.7; if (whale.visible) { const q = up / 1.7; whale.position.y = -8 + Math.sin(q * PI) * 9; whale.rotation.x = -0.9 + q * 1.5; }
    },
    /** Each player's own sky: what is taken is gone, and only what is near enough to matter is drawn. */
    before(cam, seat) {
      const n = {}, z0 = cam.position.z - 14, z1 = z0 + (ses.humans.length > 2 ? 250 : 380), v = ses.view[seat.id], S = ses.sun; for (const k in kit) n[k] = 0;
      for (const q of s.air.items) { const m = kit[q.k]; if (q.z < z0 || q.z > z1 || n[q.k] >= m.count || seat.took?.includes(q.id)) continue; const i = n[q.k]++, bob = Math.sin(clock * 2 + q.id) * 0.25, big = clamp((z1 - q.z) / 40, 0, 1); let { x, y, z } = q; if (q.k === 'shrimp' && seat.pull > 0) { const dx = v.x - x, dy = v.y + 1.4 - y, dz = v.z - z, d = Math.hypot(dx, dy, dz), p = clamp((26 - d) / 26, 0, 0.7); x += dx * p; y += dy * p; z += dz * p; } if (q.k === 'ring') put(m, i, x, y, z, big, big, big, 0, 0, clock * 0.8); else put(m, i, x, y + bob, z, big, big, big, q.k === 'chili' ? 0.4 : 0, clock * 1.8 + q.id, 0); }
      for (const k in kit) { const m = kit[k]; for (let i = n[k]; i < (m.was ?? m.count); i++) m.setMatrixAt(i, HIDE); m.was = n[k]; m.instanceMatrix.needsUpdate = true; }
      S.target.position.set(v.x, v.y - 6, v.z + 14); S.position.set(v.x - 26, v.y + 60, v.z - 20); S.updateMatrixWorld(); S.target.updateMatrixWorld();
    },
  };
}
