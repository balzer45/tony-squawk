// The car garage: setup, paint, number and driving help for each player, with the car turning in front of you.
import * as THREE from 'three';
import { Stage } from '../render/Stage.js';
import { optRow } from '../ui/picker.js';
import { beside } from '../ui/scale.js';
import { lookOfPlayer } from '../game/Campaign.js';
import { resolveLook } from '../render/FlamingoModel.js';
import { Car, bandGeo, numberSheet, wheelGeo, wheelSpots } from './carModel.js';
import { CARS, KNOBS, PRESETS, cleanTune } from './cars.js';
import { ASSISTS } from './race.js';
import { GUIDES } from './line.js';
import { HANDS, SCHEMES, TRIMS, TURNS, cleanCars } from './garage.js';
import { TIRE_COLORS } from './motorSet.js';
import { hasForce, connectForce, forceName } from '../input/wheels.js';
import { FEELS, SHAKES, SHIFTS } from './hands.js';
export class CarStage extends Stage {
  constructor() { super('concrete', 'poster'); this.rig = new THREE.Group(); this.scene.add(this.rig); const m = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.5, 0.3, 64), new THREE.MeshStandardMaterial({ color: '#2a2c35', roughness: 0.35, metalness: 0.4 })); m.position.y = 0.15; m.receiveShadow = true; this.scene.add(m); this.turn = 0.6; }
  show(kind, car, tire) { const key = JSON.stringify([kind, car, tire]); if (key === this.key) return; this.key = key; this.rig.clear(); Car.paint = Car.glass = null; const sheet = numberSheet([car]); sheet.mat = new THREE.MeshStandardMaterial({ map: sheet.t, transparent: true, alphaTest: 0.05, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }); const c = new Car(kind, car, sheet, 0); c.wings(0); this.rig.add(c.root); for (const [x, z] of wheelSpots(kind)) { const w = new THREE.Mesh(wheelGeo(kind), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })), b = new THREE.Mesh(bandGeo(kind), new THREE.MeshBasicMaterial({ color: TIRE_COLORS[tire] ?? '#ffd21f' })); w.castShadow = true; for (const o of [w, b]) { o.position.set(x, CARS[kind].radius, z); this.rig.add(o); } } this.rig.position.y = 0.3; }
  update(dt) { this.turn += dt * 0.35; this.rig.rotation.y = this.turn; super.update(dt); }
  view(aspect) { const wide = aspect > 1.1; this.frame(aspect, wide ? Math.min(0.24, Math.max(0.1, beside(380))) : 0, [0, 3.2, wide ? 13 : 13 * Math.max(1, 1.1 / aspect)], [0, wide ? 0.9 : -0.4, 0]); }
}
const STEPS = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1], say = (v) => (v === 0 ? 'Standard' : `${v > 0 ? '+' : '−'}${Math.abs(v * 4)}`);

/** open(who, crew, back, kind): who starts, how many players there are, where to go afterwards and which car to show first. */
export function createCarGarage(ctx) {
  const { show, pickOne, btn, esc } = ctx; let who = 0, crew = 1, kind = 'stock', back = null; const tab = (label, act, arg, on) => `<button data-do="${act}" data-arg="${arg}" aria-pressed="${on}">${label}</button>`;
  const P = () => ctx.save().players[who], all = () => (P().cars = cleanCars(P().cars)), K = () => all()[kind], color = () => resolveLook(lookOfPlayer(P())).color ?? '#ff5fa2', keep = () => { ctx.persist(); look(); };
  const look = (q = K()) => { if (!(ctx.stage() instanceof CarStage)) ctx.setStage(new CarStage()); ctx.stage().show(kind, { no: q.no ?? [8, 88, 99, 13][who], a: color(), b: q.trim, art: q.art, by: 'Team Squawk' }, kind === 'grand' ? q.tire : 'slick'); };
  const preset = () => Object.entries(PRESETS[kind]).find(([, p]) => JSON.stringify(cleanTune(kind, p[2])) === JSON.stringify(K().tune));
  function page() {
    ctx.state('menu'); look(); const k = K(), A = all();
    show(() => [`<section class="card mid tall"><h2>${crew > 1 ? `${esc(P().name)}'s car` : 'Car garage'}</h2>${crew > 1 ? `<div class="tabs">${Array.from({ length: crew }, (_, i) => tab(esc(ctx.save().players[i].name), 'who', i, i === who)).join('')}</div>` : ''}<div class="tabs">${tab('Stock car', 'kind', 'stock', kind === 'stock')}${tab('Formula car', 'kind', 'grand', kind === 'grand')}</div>
      <h3>Setup</h3><div class="stack">${optRow('Ready-made setup', preset()?.[1][0] ?? 'Your own', 'preset')}${Object.entries(KNOBS[kind]).map(([id, n]) => optRow(n[0], say(k.tune[id]), 'knob', id)).join('')}${kind === 'grand' ? optRow('Starting tires', { soft: 'Soft', medium: 'Medium', hard: 'Hard' }[k.tire], 'tire') : ''}</div>
      <h3>Looks</h3><div class="stack">${optRow('Number', k.no ?? [8, 88, 99, 13][who], 'no')}${optRow('Second color', `<i class="dot" style="background:${k.trim}"></i>`, 'trim')}${kind === 'stock' ? optRow('Paint scheme', SCHEMES[k.art], 'art') : ''}</div>
      <h3>Driving help</h3><div class="stack">${Object.entries(ASSISTS).map(([id, n]) => optRow(n[0], k.assists[id] ? 'On' : 'Off', 'help', id, true)).join('')}${optRow('Racing line', GUIDES[k.assists.line][0], 'line')}</div>
      <h3>Steering</h3><div class="stack">${optRow('Stick feel', FEELS[A.feel][0], 'pad', 'feel')}${optRow('Gear buttons', SHIFTS[A.shift][0], 'pad', 'shift', true)}${optRow('Vibration', SHAKES[A.shake][0], 'pad', 'shake')}${optRow('Without a controller, steer with', HANDS[A.hands][0], 'hands', undefined, true)}${optRow('Your racing wheel turns', `${A.turn}°`, 'turn')}${hasForce() ? btn(forceName() ? `Force feedback: ${forceName()}` : 'Connect force feedback of a Logitech wheel', 'force') : ''}</div><p class="hint" style="margin-top:14px">A racing wheel and pedals work as soon as you turn or press them. If something is on the wrong button, press Set up controllers and walk through it once.</p>
      <div class="stack">${btn('Done', 'back', undefined, 'main')}${btn('Put this car back to how it was', 'reset')}</div></section>`,
    { who: (i) => { who = +i; page(); }, kind: (q) => { kind = q; page(); }, preset: () => pickOne({ title: 'Ready-made setup', always: true, rows: () => Object.entries(PRESETS[kind]).map(([id, p]) => [id, p[0], p[1]]), now: () => preset()?.[0], set: (id) => { K().tune = cleanTune(kind, PRESETS[kind][id][2]); keep(); }, back: page }),
      knob: (id) => { const n = KNOBS[kind][id]; pickOne({ title: n[0], always: true, head: () => `<p>${n[1]}.</p>`, rows: () => STEPS.map((v) => [v, say(v), v === -1 ? n[2] : v === 1 ? n[3] : v === 0 ? 'What the crew chief would do' : '']), now: () => STEPS.reduce((a, b) => (Math.abs(b - K().tune[id]) < Math.abs(a - K().tune[id]) ? b : a)), set: (v) => { K().tune[id] = v; keep(); }, back: page }); },
      tire: () => pickOne({ title: 'Starting tires', always: true, look: (v) => look({ ...K(), ...(v ? { tire: v } : {}) }), rows: () => [['soft', 'Soft', 'Quickest, gone soonest'], ['medium', 'Medium', 'The usual'], ['hard', 'Hard', 'Slow to warm, lasts longest']], now: () => K().tire, set: (v) => { K().tire = v; keep(); }, back: page }),
      no: () => pickOne({ title: 'Number', look: (v) => look({ ...K(), ...(v === null ? {} : { no: v }) }), rows: () => Array.from({ length: 100 }, (_, i) => [i, `${i}`]), now: () => K().no ?? [8, 88, 99, 13][who], set: (v) => { K().no = v; keep(); }, back: page }), trim: () => pickOne({ title: 'Second color', look: (v) => look({ ...K(), ...(v ? { trim: v } : {}) }), rows: () => TRIMS.map((c, i) => [c, ['White', 'Black', 'Yellow', 'Red', 'Orange', 'Green', 'Blue', 'Purple', 'Pink', 'Silver'][i], '', { dot: c }]), now: () => K().trim, set: (v) => { K().trim = v; keep(); }, back: page }), art: () => pickOne({ title: 'Paint scheme', look: (v) => look({ ...K(), ...(v === null ? {} : { art: v }) }), rows: () => SCHEMES.map((n, i) => [i, n]), now: () => K().art, set: (v) => { K().art = v; keep(); }, back: page }),
      line: () => pickOne({ title: 'Racing line', rows: () => Object.entries(GUIDES).map(([id, g]) => [id, g[0], g[1]]), now: () => K().assists.line, set: (v) => { K().assists.line = v; ctx.persist(); }, back: page }), help: (id) => { K().assists[id] = !K().assists[id]; ctx.persist(); page(); }, hands: () => pickOne({ title: 'Without a controller, steer with', rows: () => Object.entries(HANDS).map(([id, h]) => [id, h[0], h[1]]), now: () => all().hands, set: (v) => { P().cars.hands = v; ctx.persist(); }, back: page }), turn: () => pickOne({ title: 'Your racing wheel turns', rows: () => TURNS.map((d) => [d, `${d}°`, { 900: 'Most Logitech and Thrustmaster wheels', 1080: 'Thrustmaster T300 and most direct drive wheels', 360: 'Formula rims' }[d] ?? '']), now: () => all().turn, set: (v) => { P().cars.turn = v; ctx.persist(); }, back: page }),
      pad: (id) => { const L = { feel: FEELS, shift: SHIFTS, shake: SHAKES }[id]; pickOne({ title: { feel: 'Stick feel', shift: 'Gear buttons', shake: 'Vibration' }[id], rows: () => Object.entries(L).map(([k, v]) => [k, v[0], v[1]]), now: () => all()[id], set: (v) => { P().cars[id] = v; ctx.persist(); }, back: page }); },
      force: () => connectForce(all().turn).then(page), reset: () => { const A2 = all(); A2[kind] = cleanCars(null)[kind]; keep(); page(); }, back: () => back() }], 'cars');
  }
  return { open(w, c, b, k = 'stock') { who = w; crew = c; back = b; kind = k; page(); } };
}
