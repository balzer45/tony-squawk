// The pins of Mingo Kingdom as real things: an enamel badge for every subject, worn on the chest of whoever won it for the rest of the game, and the short film in which a new one comes soaring in and lands there.
import * as THREE from 'three';
import { lerp } from '../core/math.js';
import { canvas, paint } from './setkit.js';
import { merged } from '../render/gear.js';
import { landsFor } from './customPack.js';
import { cutting } from './cut.js';
import { LAND, flightAt } from './pinFlight.js';

/** How big a pin is on the bird, from side to side, in metres. */
const WIDE = 0.21;
/** Where on the chest they go, seen from in front, in the order they are won: [across, up]. */
const SPOTS = [[0.265, -0.13], [-0.265, -0.13], [0.115, -0.29], [-0.115, -0.29], [0.34, 0.08], [-0.34, 0.08]];   // an arc under the neck, which hides the middle
/** One picture for every subject, drawn in white on its color: g is 256 wide, with 0, 0 in the middle. */
const poly = (g, L) => { g.beginPath(); L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }, dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const ICONS = {
  train: (g) => { g.fillRect(-58, -8, 74, 40); g.fillRect(10, -46, 48, 78); g.fillRect(-50, -44, 20, 40); poly(g, [[-58, 32], [-84, 46], [-58, 46]]); for (const x of [-38, 0, 40]) dot(g, x, 46, 17); g.clearRect?.(22, -34, 24, 24); },
  peaks: (g) => { poly(g, [[-86, 56], [-26, -58], [14, 14], [34, -20], [86, 56]]); },
  crown: (g) => { poly(g, [[-66, 46], [-78, -36], [-36, 2], [0, -60], [36, 2], [78, -36], [66, 46]]); },
  rocket: (g) => { g.beginPath(); g.moveTo(0, -80); g.quadraticCurveTo(38, -30, 28, 40); g.lineTo(-28, 40); g.quadraticCurveTo(-38, -30, 0, -80); g.fill(); poly(g, [[-28, 4], [-60, 56], [-26, 40]]); poly(g, [[28, 4], [60, 56], [26, 40]]); poly(g, [[-14, 48], [14, 48], [0, 82]]); },
  ghost: (g) => { g.beginPath(); g.moveTo(-50, 62); g.lineTo(-50, -12); g.arc(0, -12, 50, Math.PI, 0); g.lineTo(50, 62); g.lineTo(26, 40); g.lineTo(0, 62); g.lineTo(-26, 40); g.closePath(); g.fill(); },
  globe: (g) => { g.lineWidth = 11; g.strokeStyle = '#ffffff'; for (const w of [64, 28]) { g.beginPath(); g.ellipse(0, 0, w, 64, 0, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(-64, 0); g.lineTo(64, 0); g.moveTo(-54, -34); g.lineTo(54, -34); g.moveTo(-54, 34); g.lineTo(54, 34); g.stroke(); },
  pencil: (g) => { g.rotate(0.7); g.fillRect(-17, -76, 34, 104); poly(g, [[-17, 36], [17, 36], [0, 76]]); },
  cube: (g) => { poly(g, [[0, -70], [60, -36], [0, -4], [-60, -36]]); poly(g, [[-64, -24], [-5, 8], [-5, 72], [-64, 38]]); poly(g, [[64, -24], [5, 8], [5, 72], [64, 38]]); },
  note: (g) => { dot(g, -34, 44, 22); dot(g, 38, 32, 22); g.fillRect(-22, -56, 11, 100); g.fillRect(50, -68, 11, 100); poly(g, [[-22, -56], [61, -72], [61, -44], [-22, -28]]); },
  heart: (g) => { g.beginPath(); g.moveTo(0, 66); g.bezierCurveTo(-104, -6, -58, -84, 0, -34); g.bezierCurveTo(58, -84, 104, -6, 0, 66); g.fill(); },
};
const ART = { park: ['train', 'peaks', 'crown', 'rocket', 'ghost', 'globe'], all: ['pencil', 'cube', 'note', 'heart', 'crown', 'globe'], custom: ['crown', 'peaks', 'rocket', 'note', 'heart', 'globe'] }, INK = '#2a0d3f';
const artOf = (set) => ART[set] ?? ART.custom;
const face = (trip, land) => canvas(256, 256, (g, w) => { const c = landsFor(trip)[land][1], icon = artOf(trip.set)[land]; g.fillStyle = c; g.fillRect(0, 0, w, w); g.translate(w / 2, w / 2); const shine = g.createLinearGradient(-90, -110, 80, 120); shine.addColorStop(0, 'rgba(255,255,255,.4)'); shine.addColorStop(0.45, 'rgba(255,255,255,0)'); shine.addColorStop(1, 'rgba(42,13,63,.28)'); g.fillStyle = shine; g.fillRect(-w / 2, -w / 2, w, w); g.save(); g.shadowColor = INK; g.shadowBlur = 5; g.shadowOffsetY = 3; g.fillStyle = '#ffffff'; ICONS[icon](g); g.restore(); if (icon === 'ghost') { g.fillStyle = INK; dot(g, -18, -14, 9); dot(g, 18, -14, 9); } });

/** Everything about pins for one game on one screen. ses: the party session, whose models wear them. */
export class Pins {
  constructor(ses, scene) {
    this.ses = ses; this.s = ses.sim; const trip = this.s.trip, gold = paint('#ffd76a', { roughness: 0.22, metalness: 0.75, emissive: '#7a4a00', emissiveIntensity: 0.35 });
    const rim = merged([['#ffffff', new THREE.TorusGeometry(0.46, 0.055, 10, 36)], ['#ffffff', new THREE.CylinderGeometry(0.47, 0.47, 0.09, 36).rotateX(Math.PI / 2).translate(0, 0, -0.03)]]), disc = new THREE.CircleGeometry(0.45, 36).translate(0, 0, 0.022);
    this.kinds = landsFor(trip).map((_, i) => paint('#ffffff', { map: face(trip, i), roughness: 0.28, metalness: 0.05, emissive: '#ffffff', emissiveIntensity: 0.22, emissiveMap: face(trip, i) }));
    this.make = (land) => { const g = new THREE.Group(), a = new THREE.Mesh(rim, gold), b = new THREE.Mesh(disc, this.kinds[land]); a.castShadow = true; g.add(a, b); g.scale.setScalar(WIDE); return g; };
    this.worn = new WeakMap(); this.order = this.s.birds.map(() => []); this.air = null; this.scene = scene; this.landed = -1; this.chest = [];
  }
  /** The place for the nth pin on this model, worked out once by feeling for its chest: whatever is there, feathers, bib or muscles, the pin sits on top of it. */
  spot(m, n) {
    const W = this.worn.get(m) ?? this.worn.set(m, { on: new Map(), at: [] }).get(m); if (W.at[n]) return W.at[n]; m.root.updateMatrixWorld(true);
    const x = SPOTS[n][0] * m.girth, y = SPOTS[n][1] * m.hull.scale.y, size = Math.min(1, m.girth, m.hull.scale.y), r = WIDE * 0.52 * size, ray = new THREE.Raycaster(), at = (dx, dy) => { const from = m.body.localToWorld(new THREE.Vector3(x + dx, y + dy, 3)), dir = m.body.localToWorld(new THREE.Vector3(x + dx, y + dy, 0)).sub(from).normalize(); ray.set(from, dir); const hit = ray.intersectObject(m.hull, true)[0]; return hit ? m.body.worldToLocal(hit.point.clone()) : null; };
    const p = at(0, 0) ?? new THREE.Vector3(x, y, 0.55), rim = Array.from({ length: 12 }, (_, i) => at(Math.cos((i / 12) * Math.PI * 2) * r, Math.sin((i / 12) * Math.PI * 2) * r)).filter(Boolean), q = new THREE.Vector3(x * 0.75, y * 0.4, 1).normalize();   // it leans with the body, but mostly looks ahead
    p.addScaledVector(q, 0.012 + Math.max(0, ...rim.map((o) => o.sub(p).dot(q)))); return (W.at[n] = { p, size, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), q) });
  }
  /** Is this pin still on its way? It is won with the answer, and goes on when it lands. */
  coming(b, land) { const s = this.s; if (!s.film || s.limit < 1000 || b.id !== s.turn || b.got !== land || !b.last) return false; return s.stage === 'tell' || (cutting(s) && s.cut.kind === 'pin' && s.cut.who === b.id && 1 - s.left / s.span < LAND); }
  update(view) {
    const { s, ses } = this; let fly = null; s.birds.forEach((b, i) => {
      const m = ses.models[i], order = this.order[i]; let fresh = -1; if (!m) return; b.pins.forEach((has, land) => { if (has && !order.includes(land) && !this.coming(b, land)) { order.push(land); if (this.going && !cutting(s)) fresh = land; } }); const first = this.spot(m, 0), W = this.worn.get(m), v = view[i]; if (!cutting(s) || !this.chest[i]) { const c = m.body.localToWorld(P.copy(first.p)); this.chest[i] = [c.y - v.y, Math.hypot(c.x - v.x, c.z - v.z)]; }   // for the camera: how high this one's chest is
      order.forEach((land, n) => { if (W.on.has(land)) return; const g = this.make(land), at = this.spot(m, n); g.position.copy(at.p); g.quaternion.copy(at.q); g.scale.multiplyScalar(at.size); m.body.add(g); W.on.set(land, g); }); if (fresh >= 0) { const at = m.body.localToWorld(P.copy(this.spot(m, Math.min(5, order.indexOf(fresh))).p)); ses.fx.burst(at.x, at.y, at.z, 16, [landsFor(s.trip)[fresh][1], 0xffffff], 3, 0.6, 4); }   // won without a film
      if (cutting(s) && s.cut.kind === 'pin' && s.cut.who === i && b.got >= 0) { const k = 1 - s.left / s.span; if (k < LAND) fly = { i, m, land: b.got, at: this.spot(m, Math.min(5, order.length)), k, v: view[i] }; else if (this.landed !== s.no) { this.landed = s.no; this.touch(b, m, order.indexOf(b.got)); } }
    });
    this.going = true; if (!fly) { if (this.air) { this.scene.remove(this.air.g); this.air = null; } return; } if (this.air?.land !== fly.land) { if (this.air) this.scene.remove(this.air.g); this.scene.add((this.air = { land: fly.land, g: this.make(fly.land) }).g); }
    const g = this.air.g, F = flightAt(s, view, fly.k), end = fly.m.body.localToWorld(P.copy(fly.at.p)); fly.m.body.getWorldQuaternion(Q).multiply(fly.at.q); g.position.set(...F.p).lerp(end, F.near); g.quaternion.setFromEuler(E.set(F.tip, F.face + F.spin, 0, 'YXZ')).slerp(Q, F.near); g.scale.setScalar(WIDE * F.size * lerp(1, fly.at.size, F.near));
    if ((this.beat = (this.beat ?? 0) + 1) % 3 === 0) ses.fx.emit?.(g.position.x, g.position.y, g.position.z, (Math.random() - 0.5) * 0.8, (Math.random() - 0.3) * 0.8, (Math.random() - 0.5) * 0.8, Math.random() < 0.5 ? 0xffe9a0 : landsFor(s.trip)[fly.land][1], 0.7, 0.6);
  }
  /** It touches the feathers: a chime, sparks, and the park claps. */
  touch(b, m, n) { const p = m.body.localToWorld(P.copy(this.spot(m, Math.max(0, Math.min(5, n))).p)), A = this.ses.audio; this.ses.fx.burst(p.x, p.y, p.z, 26, [landsFor(this.s.trip)[b.got][1], 0xffd54f, 0xffffff], 3.2, 0.7, 4); A.fx?.('great'); A.fx?.('applause', { after: 0.25 }); }
}
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
