// The loadout screen: six classes per player, each a gun with four attachments, a sidearm, something to throw and a set of killstreaks. The gun turns in front of you with everything fitted.
import * as THREE from 'three';
import { Stage } from '../render/Stage.js';
import { propMaterial } from '../render/psychedelia.js';
import { armoury, shapeOf } from './guns.js';
import { optRow } from '../ui/picker.js';
import { GUNS, KITS, LOBS, MAINS, PACKS, PARTS, SIDES, SLOTS, STREAKS, cleanKit, fits, gauges, partName, partsOf, tuned } from './opsGuns.js';
import { beside } from '../ui/scale.js';

export class GunStage extends Stage {
  constructor() {
    super('boardwalk'); this.make = armoury(); this.rig = new THREE.Group(); this.rig.position.y = 3.2; this.scene.add(this.rig); this.pop = 0;
    const table = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3, 0.7, 48), propMaterial(0.2, 0.5, 0.4)); table.position.y = 0.35; table.receiveShadow = true; this.scene.add(table); for (const [x, z, s] of [[-8, -8, 0.55], [9, -9, 0.7], [1, -14, 0.8]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2, 11, 18), propMaterial(0.13 * x, 0.18, 0.8)); l.scale.setScalar(s); l.position.set(x, 5.5 * s, z); this.scene.add(l); }
  }
  show(id, parts) {
    const key = id + parts; if (key === this.key) return; const fresh = !this.key?.startsWith(id); this.key = key; this.rig.clear(); const g = this.make(id, true, parts), S = shapeOf(id, parts), back = id === 'mac10' ? -0.32 : MAINS.includes(id) ? -0.47 : -0.12, mid = (S.muzzle + back) / 2; g.position.z = -mid; this.rig.add(g); this.size = 3.5 / Math.max(0.75, S.muzzle - back); this.pop = fresh ? 0.35 : 0.14; if (this.turn === undefined) this.turn = 0;
  }
  update(dt) { this.pop = Math.max(0, this.pop - dt); this.turn = (this.turn ?? 0) + dt; this.rig.rotation.set(0.08 * Math.sin(this.t * 0.7), Math.PI / 2 + 0.55 * Math.sin(this.turn * 0.55), 0); this.rig.position.y = 3 + 0.08 * Math.sin(this.t * 1.3); this.rig.scale.setScalar((this.size ?? 4) * (1 + 0.5 * this.pop)); super.update(dt); }
  view(aspect) { const wide = aspect > 1.1; this.frame(aspect, wide ? Math.min(0.32, Math.max(0.1, beside(380))) : 0, [0, 3.7, wide ? 8.4 : 8.4 * Math.max(1, 1.1 / aspect)], [0, wide ? 2.7 : 1.4, 0]); }
}

/** ctx is what the other party screens use. open(who, crew, back): who starts, how many players there are, and where to go afterwards. */
export function createLoadouts(ctx) {
  const { show, pickOne, btn, esc } = ctx; let who = 0, crew = 1, n = 0, back = null; 
  const tab = (label, act, arg, on) => `<button data-do="${act}" data-arg="${arg}" aria-pressed="${on}">${label}</button>`;
  const P = () => ctx.save().players[who], K = () => P().kits[n], G = () => tuned(K().main, partsOf(K()));
  const look = () => { if (!(ctx.stage() instanceof GunStage) || !ctx.stage().rig) ctx.setStage(new GunStage()); ctx.stage().show(K().main, partsOf(K())); };
  const bars = () => barsOf(G()), barsOf = (gun) => `<div class="gauges">${Object.entries(gauges(gun)).map(([k, v]) => `<span>${k}</span><i><em style="width:${Math.round(v * 100)}%"></em></i>`).join('')}</div>`;
  const set = (k, v) => { const d = K(); d[k] = v; if (k === 'main') for (const s of SLOTS) if (!fits(v, s).includes(d[s])) d[s] = fits(v, s)[0]; P().kits[n] = cleanKit(d, n); ctx.persist(); look(); };
  const notes = (k) => PACKS[k].list.map((id) => `${STREAKS[id].name} at ${STREAKS[id].at}`).join(', ');
  function page() {
    ctx.state('menu'); look(); const k = K(), fire = GUNS[k.main];
    show(() => [`<section class="card mid tall"><h2>${crew > 1 ? `${esc(P().name)}'s loadouts` : 'Loadouts'}</h2><p>Pick one with D-pad left or right before a match and while you wait to come back.</p>${crew > 1 ? `<div class="tabs">${Array.from({ length: crew }, (_, i) => tab(esc(ctx.save().players[i].name), 'who', i, i === who)).join('')}</div>` : ''}<div class="tabs">${KITS.map((q, i) => tab(q.name, 'kit', i, i === n)).join('')}</div>
      <div class="stack">${optRow('Gun', fire.name, 'pick', 'main')}${SLOTS.map((s) => optRow(PARTS[s].label, partName(k.main, s, k[s]), 'pick', s)).join('')}</div>${bars()}<div class="stack">${optRow('Sidearm', GUNS[k.side].name, 'pick', 'side')}${optRow('Grenade', LOBS[k.lob].name, 'pick', 'lob')}${optRow('Killstreaks', PACKS[k.pack].name, 'pick', 'pack')}<p>${notes(k.pack)}</p>${btn('Done', 'back', undefined, 'main')}${btn('Put this loadout back to how it was', 'reset')}</div></section>`,
    { who: (i) => { who = +i; page(); }, kit: (i) => { n = +i; page(); }, pick: (s) => list(s), reset: () => { P().kits[n] = { ...KITS[n] }; ctx.persist(); page(); }, back: () => back() }], 'kits');
  }
  /** Choosing puts it on the gun at once, so you can see it before you leave. */
  function list(s) {
    const k = K(), rows = s === 'main' ? MAINS.map((id) => [id, GUNS[id].name, GUNS[id].kind]) : s === 'side' ? SIDES.map((id) => [id, GUNS[id].name, GUNS[id].kind]) : s === 'lob' ? Object.entries(LOBS).map(([id, l]) => [id, l.name, l.note]) : s === 'pack' ? Object.entries(PACKS).map(([id, p]) => [id, p.name, notes(id)]) : fits(k.main, s).map((id) => [id, partName(k.main, s, id), PARTS[s].parts[id].note ?? 'Nothing changes']), title = { main: 'Gun', side: 'Sidearm', lob: 'Grenade', pack: 'Killstreaks' }[s] ?? PARTS[s].label;
    const lit = (id) => { const d = id === null ? K() : { ...K(), [s]: id }; if (id !== null && s === 'main') for (const q of SLOTS) if (!fits(id, q).includes(d[q])) d[q] = fits(id, q)[0]; if (s === 'side') return ctx.stage().show(d.side, null); ctx.stage().show(d.main, partsOf(d)); const g = document.querySelector('.pick .gauges'); if (g) g.outerHTML = barsOf(tuned(d.main, partsOf(d))); };
    if (s === 'side') ctx.stage().show(k.side, null); pickOne({ title, look: s === 'lob' || s === 'pack' ? undefined : lit, rows: () => rows, now: () => K()[s], set: (id) => { set(s, id); if (s === 'side') ctx.stage().show(id, null); }, back: page, always: true, head: s === 'main' || PARTS[s] ? bars : undefined });
  }
  return { open(w, c, b) { who = w; crew = c; n = 0; back = b; page(); } };
}
