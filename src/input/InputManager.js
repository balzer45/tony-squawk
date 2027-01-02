// Any controller through the Gamepad API, plus two keyboard layouts, for up to four players. pads.js turns every pad into the same layout.
import { clamp } from '../core/math.js';

import { BTN, PadSetup, familyOf, identifyPad, normal } from './pads.js';
import { awake, readWheel, wheelOf } from './wheels.js';
import { withUsb } from './usb.js';
export { BTN, identifyPad };

const KEYS = [
  { throttle: 'KeyW', brake: 'KeyS', left: 'KeyA', right: 'KeyD', drift: 'Space', boost: 'ShiftLeft', lookBack: 'KeyQ', honk: 'KeyE', camera: 'KeyC', reset: 'KeyR', noseDown: 'KeyG', noseUp: 'KeyT', extra: 'KeyF', view: 'KeyV' },
  { throttle: 'ArrowUp', brake: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', drift: 'ShiftRight', boost: 'Enter', lookBack: 'Comma', honk: 'Period', camera: 'KeyM', reset: 'Backspace', noseDown: 'BracketRight', noseUp: 'BracketLeft', extra: 'Slash', view: 'KeyN' },
];

/** Browsers refuse controllers to a page that came over plain http from another computer, and some do it by throwing. */
import { padList, twin } from './rim.js';
/** Where the buttons on the glass of a phone stand in the list of pads: far past every real one. touchPad.js fills them in, and everything that reads a pad reads them too. */
export const GLASS = 32;
export const SEATS = 4, LAYOUTS = ['WASD', 'arrows'];

/** Radial-free single axis: rescaled deadzone, then a power curve for fine control near centre. */
export function shapeAxis(v, { deadzone = 0.12, curve = 1.5 } = {}) {
  const m = Math.abs(v);
  return m <= deadzone ? 0 : Math.sign(v) * clamp((m - deadzone) / (0.97 - deadzone), 0, 1) ** curve;
}
const shapeTrigger = (v) => clamp((v - 0.04) / 0.92, 0, 1);

/** Layers are max-mixed and sent as short overlapping effects, because each playEffect replaces the last. */
class Rumble {
  constructor() { this.jolts = []; this.low = 0; this.high = 0; this.nextSend = 0; this.on = false; this.trig = null; }   // trig: [left, right] for controllers with a motor in each trigger
  jolt(low, high, ms) { this.jolts.push({ low, high, end: performance.now() + ms, ms }); }
  hold(low, high) { this.low = Math.max(this.low, low); this.high = Math.max(this.high, high); }
  flush(pad, scale) {
    const now = performance.now();
    let low = this.low, high = this.high;
    this.low = this.high = 0; const trig = this.trig; this.trig = null;
    this.jolts = this.jolts.filter((j) => j.end > now);
    for (const j of this.jolts) { const k = (j.end - now) / j.ms; low = Math.max(low, j.low * k); high = Math.max(high, j.high * k); }
    const act = pad?.vibrationActuator;
    if (now < this.nextSend) return; if (!act?.playEffect) { const k = clamp(Math.max(low, high) * scale, 0, 1); if (k > 0.05) { this.nextSend = now + 90; pad?.hapticActuators?.[0]?.pulse?.(k, 100)?.catch?.(() => {}); } return; }
    low = clamp(low * scale, 0, 1); high = clamp(high * scale, 0, 1);
    this.nextSend = now + 45;
    if (low < 0.02 && high < 0.02) { if (this.on) act.reset?.()?.catch?.(() => {}); this.on = false; return; }
    this.on = true;
    // strong = left, low-frequency motor; weak = right, high-frequency motor.
    if (trig && (trig[0] > 0.02 || trig[1] > 0.02) && act.effects?.includes?.('trigger-rumble')) act.playEffect('trigger-rumble', { duration: 90, strongMagnitude: low, weakMagnitude: high, leftTrigger: clamp(trig[0] * scale, 0, 1), rightTrigger: clamp(trig[1] * scale, 0, 1) })?.catch?.(() => {});
    else act.playEffect('dual-rumble', { duration: 90, strongMagnitude: low, weakMagnitude: high })?.catch?.(() => {});
  }
}

/** What works a menu. Such a key or button, down while a menu is up, means nothing to the game until it has been let go. Gas, triggers and shoulders may be held ready. */
const MENU_KEYS = new Set(KEYS.flatMap((K) => Object.entries(K).flatMap(([k, c]) => (['throttle', 'brake', 'left', 'right'].includes(k) ? [] : [c])))), GAME_PADS = new Set([BTN.L1, BTN.R1, BTN.L2, BTN.R2, BTN.L3, BTN.R3]);

export class InputManager {
  constructor() {
    this.keys = new Set(); this.pressed = new Set(); this.dead = new Set(); this.menuUp = () => false;   // dead: keys that were pressed for a menu
    this.crew = 1;          // how many players are racing; decides who gets the keyboard
    this.slots = Array.from({ length: SEATS }, () => ({ index: -1, model: '', id: '', prev: [], stickX: 0, stickY: 0, kb: -1, rumble: new Rumble() })); this.order = null;   // kb: keyboard half a player signed up with. order: set while everyone is taking a seat
    this.settings = { deadzone: 0.12, curve: 1.5, rumble: 1 }; this.maps = {}; this.setup = null;   // maps: buttons a player has set up, by pad id
    this.waiting = new Set();   // pads that must let go of every button before they can claim a seat again
    this.onChange = () => {}; this.onLost = () => {}; this.only = null; this.shut = false; this.glass = null;   // glass: the pad on a touch screen, while there is one. only: the one seat whose controller works the menu, or null for everybody's
    const used = new Set(KEYS.flatMap((k) => Object.values(k)));
    addEventListener('keydown', (e) => {
      if (e.target.matches?.('input,textarea') || e.metaKey || e.ctrlKey) return;
      if (used.has(e.code)) { if (!(e.target.closest?.('button,summary') && (e.code === 'Enter' || e.code === 'Space'))) e.preventDefault(); }
      if (!e.repeat) { this.keys.add(e.code); this.pressed.add(e.code); if (this.menuUp() && MENU_KEYS.has(e.code)) this.dead.add(e.code); }
    });
    addEventListener('keyup', (e) => { this.keys.delete(e.code); });
    addEventListener('blur', () => { this.keys.clear(); this.dead.clear(); });
    addEventListener('gamepaddisconnected', (e) => {
      const i = this.slots.findIndex((s) => s.index === e.gamepad.index);
      if (i < 0) return;
      this.slots[i].index = -1; this.slots[i].lost = true; if (this.only === i) this.only = null; this.onLost(i, this.slots[i].model); this.onChange();
    });
  }

  /** Which keyboard layout each seat has, or -1. Players 1 and 2 own one each; with a pad in hand, theirs passes to a player who has none. */
  layouts() {
    const pad = (i) => this.slots[i].index >= 0; if (this.order || this.slots.some((s) => s.kb >= 0)) { const out = this.slots.map((s) => s.kb), spare = [0, 1].filter((k) => !out.includes(k)); if (!this.order) for (let i = 0; i < this.crew; i++) if (!pad(i) && out[i] < 0 && spare.length) out[i] = spare.shift(); return out; }
    const out = this.slots.map((_, i) => (i < 2 ? i : -1));
    for (let i = 2; i < this.crew; i++) if (!pad(i)) { const from = [0, 1].find((k) => out[k] === k && (pad(k) || k >= this.crew)); if (from !== undefined) { out[i] = from; out[from] = -1; } }
    return out;
  }

  /** Seats that really play on the keyboard: no pad in hand, and keys to press. */
  typists(own = this.layouts()) { return this.slots.flatMap((s, i) => (i < this.crew && s.index < 0 && own[i] >= 0 ? [i] : [])); }

  /** Move whatever pad is in seat a to seat b, and the other way round. Either seat may be empty. */
  swap(a, b) {
    if (a === b || !this.slots[a] || !this.slots[b]) return; const A = this.slots[a], B = this.slots[b];
    for (const k of ['index', 'model', 'id', 'prev', 'stickX', 'stickY', 'lost', 'kb']) [A[k], B[k]] = [B[k], A[k]];
    this.onChange();
  }
  /** Empty every seat. Pads sit down again in the order their buttons are pressed. */
  release() {
    const pads = padList() ?? []; this.waiting = new Set(this.slots.filter((s) => s.index >= 0 && pads[s.index]).map((s) => s.index));
    for (const s of this.slots) Object.assign(s, { index: -1, model: '', id: '', prev: [], stickX: 0, stickY: 0, lost: false, kb: -1 }); this.onChange();
  }
  /** Everyone stands up. From here a seat is taken with L + R together, or by holding any button on a pad without them; keyboards use Space or Right Shift. */
  startOrder(max) { const was = this.order?.was ?? this.slots.map(({ rumble, prev, ...s }) => s); this.release(); this.order = { max, was, held: new Map(), hint: null }; this.pressed.clear(); }
  /** keep: false puts everyone back where they were. */
  endOrder(keep) {
    const O = this.order; if (!O) return; this.order = null; const pads = padList() ?? []; if (!keep) this.slots.forEach((s, i) => Object.assign(s, O.was[i], { prev: Array(18).fill(true) }, O.was[i].index >= 0 && !pads[O.was[i].index] ? { index: -1 } : {}));
    this.waiting = new Set([...pads].filter(Boolean).map((p) => p.index)); this.pressed.clear(); this.onChange();
  }
  takeSeats(pads) {
    const O = this.order, now = performance.now(), free = () => this.slots.find((s, i) => i < O.max && s.index < 0 && s.kb < 0);
    for (const p of pads) {
      if (!p?.connected || p.index === GLASS || this.slots.some((s) => s.index === p.index)) continue; const on = (b) => !!p.buttons[b]?.pressed || p.buttons[b]?.value > 0.5, any = p.buttons.some((b) => b.pressed);
      if (!any) { this.waiting.delete(p.index); if (O.held.delete(p.index)) O.hint = { id: p.id, at: now }; continue; } if (this.waiting.has(p.index)) continue; if (!O.held.has(p.index)) O.held.set(p.index, now);
      if (!((on(BTN.L1) || on(BTN.L2)) && (on(BTN.R1) || on(BTN.R2))) && now - O.held.get(p.index) < 1100) continue; const s = free(); if (!s) continue;
      Object.assign(s, { index: p.index, id: p.id, model: identifyPad(p.id), prev: p.buttons.map((b) => b.pressed), lost: false }); O.held.delete(p.index); O.hint = null; s.rumble.jolt(0.6, 1, 300); this.onChange();
    }
    for (const [k, code] of [[0, 'Space'], [1, 'ShiftRight']]) if (this.pressed.has(code) && !this.slots.some((s) => s.kb === k)) { const s = free(); if (s) { s.kb = k; this.onChange(); } }
  }

  /** The family of names to use on screen for each kind of pad in play. */
  families(only = null) { const s = this.slots.filter((q, i) => q.index >= 0 && (only === null || i === only)).map((q) => familyOf(q.id)); return s.length ? [...new Set(s)] : ['sony']; }
  /** Start asking the player in this seat to press each button in turn. */
  configure(seat) { const raw = padList()[this.slots[seat]?.index]; if (raw) this.setup = new PadSetup(raw); return this.setup; }

  /** Is this seat played on the glass? */
  onGlass(i) { return this.slots[i]?.index === GLASS; }
  /** The buttons on the glass take the first seat while nobody holds a real pad, and give it up to the first one that is picked up. */
  sitGlass() {
    const on = this.slots.find((s) => s.index === GLASS), pad = this.slots.some((s) => s.index >= 0 && s.index !== GLASS); if (on && (!this.glass || pad)) { Object.assign(on, { index: -1, id: '', model: '', prev: [] }); this.onChange(); return; }
    const s = this.slots[0]; if (on || pad || !this.glass || this.order || s.index >= 0 || s.kb >= 0) return; Object.assign(s, { index: GLASS, id: this.glass.id, model: this.glass.id, prev: [], stickX: 0, stickY: 0, lost: false }); this.onChange();
  }
  /** Call once per rendered frame. Returns { players: [input per seat], menu, seats: [who pressed what, for the controller screen] }. */
  poll() {
    this.sitGlass(); const up = this.menuUp(); for (const c of this.dead) if (!this.keys.has(c) && !this.pressed.has(c)) this.dead.delete(c); if (up) for (const c of this.keys) if (MENU_KEYS.has(c)) this.dead.add(c);
    const busy = this.setup?.index, raws = [...(padList(true) ?? [])].map(withUsb).map((p) => (p && wheelOf(p.id) && p.mapping !== 'standard' ? awake(p, (this.moved ??= new Set()), this.maps[p.id], (this.rests ??= new Map())) : p)); if (this.glass) raws[GLASS] = this.glass; const pads = raws.map((p) => (p && p.index !== busy ? normal(p, this.maps[p.id]) : null));   // a pad being set up presses nothing
    const native = raws.find(p => p?.nativeWheel);
    for (const [i, slot] of this.slots.entries()) {
      if (slot.index < 0) continue;
      if (native && (slot.id === native.id || (!raws[slot.index] && twin(slot.id)))) { slot.index = native.index; slot.id = native.id; }
      else if (slot.index >= 4 && slot.id !== raws[slot.index]?.id && /MOZA R3 PC|PXN V10 Ultra/.test(slot.id)) { slot.index = -1; slot.lost = true; if (this.only === i) this.only = null; this.onLost(i, slot.model); this.onChange(); }
    }
    this.touched = pads.some((p) => p?.connected && p.index !== GLASS && p.buttons.some((q) => q.pressed));
    if (this.order) this.takeSeats(pads); else for (const pad of pads) {
      if (!pad?.connected || pad.index === GLASS || this.slots.some((s) => s.index === pad.index)) continue;
      if (!pad.buttons.some((b) => b.pressed)) { this.waiting.delete(pad.index); continue; }
      if (this.waiting.has(pad.index)) continue;     // claim a seat by pressing any button
      const free = this.slots.find((s) => s.index === GLASS) ?? this.slots.find((s) => s.lost && s.id === pad.id) ?? this.slots.find((s) => s.index < 0 && s.kb < 0) ?? this.slots.find((s) => s.index < 0);
      if (!free) continue;
      Object.assign(free, { index: pad.index, id: pad.id, model: identifyPad(pad.id), prev: pad.buttons.map((b) => b.pressed), lost: false });
      free.rumble.jolt(0.4, 0.8, 250);
      this.onChange();
    }
    const menu = { up: false, down: false, left: false, right: false, ok: false, back: false, pause: false, scroll: 0, push: 0, turn: 0 }, spare = {};
    const seats = this.slots.map(() => ({ any: false, left: false, right: false, ok: false, redo: false }));
    const own = this.layouts(), players = this.slots.map((slot, i) => {
      const K = KEYS[own[i]] ?? {}, down = (k) => this.keys.has(K[k]) && !this.dead.has(K[k]), hit = (k) => this.pressed.has(K[k]) && !this.dead.has(K[k]), tap = (k) => this.pressed.has(K[k]);
      const inp = {
        throttle: down('throttle') ? 1 : 0, brake: down('brake') ? 1 : 0, steer: (down('right') ? 1 : 0) - (down('left') ? 1 : 0),
        pitch: (down('noseDown') ? 1 : 0) - (down('noseUp') ? 1 : 0),
        drift: down('drift'), boost: down('boost'), lookBack: down('lookBack'), honk: hit('honk'), camera: hit('camera'), view: hit('view'), reset: hit('reset'), analog: false,
        // party mode: walk, look, and one tap per arrow for the dance
        mx: (down('right') ? 1 : 0) - (down('left') ? 1 : 0), my: (down('throttle') ? 1 : 0) - (down('brake') ? 1 : 0), ax: 0, ay: 0, jump: down('drift'), dash: down('boost'), fire: down('honk'), keys: true,
        // held state of the other buttons; each game says what they do
        circle: down('boost'), sq: down('reset'), tri: down('camera'), l2: down('lookBack'), r1: down('noseDown'), l1: down('extra'), map: down('view'), r3: false, r2: false, l3: false, next: down('noseUp'), prev: false, du: false, dd: false, dl: false, dr: false, pad: false,
        taps: ['left', 'brake', 'throttle', 'right'].flatMap((k, n) => (hit(k) ? [n] : [])),
      };
      seats[i].any = Object.values(K).some((c) => this.keys.has(c)); const pick = (seats[i].pick = { left: tap('left'), right: tap('right'), ok: tap('drift'), alt: tap('extra'), back: false }); const pad = slot.index >= 0 ? pads[slot.index] : null;
      if (pad) {
        const real = pad.buttons, dead = (slot.dead ??= new Set()); real.forEach((q, b) => { if (!q?.pressed) dead.delete(b); else if (up && !GAME_PADS.has(b)) dead.add(b); });
        const val = (b) => (dead.has(b) ? 0 : real[b]?.value ?? 0), on = (b) => !!real[b]?.pressed && !dead.has(b), edge = (b) => !!real[b]?.pressed && !slot.prev[b];
        const rim = readWheel(raws[slot.index], pad, this.maps[slot.id]); if (rim) inp.rim = rim;   // a racing wheel: the car games read it exactly, everything else sees a pad
        const cross = !!this.maps[slot.id] && !this.maps[slot.id]['Left stick right']; if (cross) { pad.axes[0] = val(BTN.RIGHT) - val(BTN.LEFT); pad.axes[1] = val(BTN.DOWN) - val(BTN.UP); }   // no stick at all: the D-pad steers
        const sx = shapeAxis(pad.axes[0] ?? 0, this.settings); if (!rim) inp.raw = pad.axes[0] ?? 0;
        inp.throttle = Math.max(inp.throttle, shapeTrigger(val(BTN.R2))); inp.brake = Math.max(inp.brake, shapeTrigger(val(BTN.L2)));
        if (sx) { inp.steer = sx; inp.analog = true; }
        const sy = shapeAxis(pad.axes[1] ?? 0, this.settings); if (sy) inp.pitch = -sy;   // stick forward = nose down
        inp.drift ||= on(BTN.R1) || on(BTN.CIRCLE); inp.boost ||= on(BTN.CROSS); inp.lookBack ||= on(BTN.SQUARE);
        inp.honk ||= edge(BTN.TRIANGLE); inp.camera ||= edge(BTN.UP) || edge(BTN.TOUCH); inp.reset ||= edge(BTN.DOWN); inp.view ||= edge(BTN.UP);
        if (sx || sy) { inp.mx = sx; inp.my = -sy; } inp.ax = shapeAxis(pad.axes[2] ?? 0, this.settings); inp.ay = -shapeAxis(pad.axes[3] ?? 0, this.settings); if (Object.keys(K).every((k) => !down(k))) inp.keys = false;
        inp.jump ||= on(BTN.CROSS); inp.dash ||= on(BTN.CIRCLE) || on(BTN.R1); inp.fire ||= val(BTN.R2) > 0.3 || on(BTN.R2);
        inp.circle ||= on(BTN.CIRCLE); inp.sq ||= on(BTN.SQUARE); inp.tri ||= on(BTN.TRIANGLE); inp.l2 ||= val(BTN.L2) > 0.3 || on(BTN.L2); inp.r1 ||= on(BTN.R1); inp.l1 ||= on(BTN.L1) || on(BTN.UP); inp.map ||= on(BTN.SHARE) || on(BTN.TOUCH); inp.r3 = on(BTN.R3); inp.l3 = on(BTN.L3); inp.r2 = val(BTN.R2) > 0.3 || on(BTN.R2); inp.next ||= on(BTN.RIGHT); inp.prev = on(BTN.LEFT); inp.du = on(BTN.UP); inp.dd = on(BTN.DOWN); inp.dl = on(BTN.LEFT); inp.dr = on(BTN.RIGHT); inp.pad = on(BTN.TOUCH);
        [[BTN.LEFT, BTN.SQUARE], [BTN.DOWN, BTN.CROSS], [BTN.UP, BTN.TRIANGLE], [BTN.RIGHT, BTN.CIRCLE]].forEach((bs, n) => { if (bs.some(edge)) inp.taps.push(n); });
        const M = this.only === null || this.only === i ? menu : spare; const my = pad.axes[1] ?? 0, mx = pad.axes[0] ?? 0;
        if (Math.hypot(mx, my) > Math.max(0.2, Math.hypot(M.pointer?.x ?? 0, M.pointer?.y ?? 0))) M.pointer = { x: mx, y: my };   // the stick moves the cursor; of several, the one pushed furthest. The D-pad steps
        M.pad ||= pad.buttons.some((q) => q.pressed);
        M.up ||= edge(BTN.UP) || (my < -0.6 && slot.stickY >= -0.6); M.down ||= edge(BTN.DOWN) || (my > 0.6 && slot.stickY <= 0.6);
        M.left ||= edge(BTN.LEFT) || (mx < -0.6 && slot.stickX >= -0.6); M.right ||= edge(BTN.RIGHT) || (mx > 0.6 && slot.stickX <= 0.6);
        const east = familyOf(slot.id) === 'nintendo'; M.ok ||= edge(east ? BTN.CIRCLE : BTN.CROSS); M.back ||= edge(east ? BTN.CROSS : BTN.CIRCLE); M.hold ||= !!real[east ? BTN.CIRCLE : BTN.CROSS]?.pressed;   // A says yes on a Nintendo pad, and A is on the right
        if (edge(BTN.OPTIONS)) { M.pause = true; M.by ??= i; }
        seats[i] = { any: seats[i].any || pad.buttons.some((b) => b.pressed) || Math.hypot(mx, my) > 0.5, left: edge(BTN.LEFT) || (mx < -0.6 && slot.stickX >= -0.6), right: edge(BTN.RIGHT) || (mx > 0.6 && slot.stickX <= 0.6), ok: edge(east ? BTN.CIRCLE : BTN.CROSS) || edge(BTN.OPTIONS), redo: edge(BTN.TRIANGLE), pick }; pick.left ||= seats[i].left; pick.right ||= seats[i].right; pick.ok ||= seats[i].ok; pick.alt ||= seats[i].redo; pick.back = edge(east ? BTN.CROSS : BTN.CIRCLE);
        const ry = pad.axes[3] ?? 0; if (Math.abs(ry) > 0.15) M.scroll = ry; const rx = pad.axes[2] ?? 0; if (Math.abs(rx) > 0.15) M.turn = rx; M.push ||= (real[BTN.RIGHT]?.pressed || mx > 0.6 ? 1 : 0) - (real[BTN.LEFT]?.pressed || mx < -0.6 ? 1 : 0);
        slot.stickX = mx; slot.stickY = my; slot.prev = pad.buttons.map((b) => b.pressed);
      }
      return inp;
    });
    // the keyboard belongs to whoever plays on it; without such a player it is anybody's, like the mouse
    const typing = this.typists(own); this.shut = this.only !== null && typing.length > 0 && !typing.includes(this.only); if (this.shut) for (const k of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Escape', 'Enter']) this.pressed.delete(k);
    menu.up ||= this.pressed.has('ArrowUp'); menu.down ||= this.pressed.has('ArrowDown'); menu.left ||= this.pressed.has('ArrowLeft'); menu.right ||= this.pressed.has('ArrowRight');
    if (this.pressed.has('Escape')) { menu.pause = true; if (menu.by === undefined) { menu.typed = typing; menu.by = typing[0] ?? (this.crew === 1 ? 0 : undefined); } }
    this.escaped = this.pressed.has('Escape'); this.entered = this.pressed.has('Enter');
    this.pressed.clear();
    return { players, menu, seats };
  }

  flushRumble(quiet) {
    const pads = padList() ?? [];
    this.slots.forEach((s) => { if (s.index >= 0) s.rumble.flush(s.index === GLASS ? this.glass : pads[s.index], quiet ? 0 : this.settings.rumble); });
  }
}

/** Physics state and events -> two-motor feedback. */
export function feedRumble(r, f, rough, events) {
  if (f.grounded && rough > 0.1 && f.speed > 4) {
    const pulse = 0.5 + 0.5 * Math.sin(f.stride * Math.PI * 2);
    r.hold(rough * 0.5 * pulse, rough * 0.25);
  }
  if (f.drift.mode === 'drift') r.hold(0.05 + 0.1 * f.drift.tier, 0.12 + 0.2 * f.drift.tier);
  if (f.boosting) r.hold(0.3, 0.15);
  if (f.brake > 0.1 && f.fwd > 10) r.hold(0.1, 0.25 * f.brake);
  if (f.warp > 0) r.hold(0.12, 0.18 + 0.22 * Math.max(0, 1 - f.warp / 2.3));
  for (const e of events) {
    if (e.type === 'warp') r.jolt(0.7, 0.9, 300);
    else if (e.type === 'wall') r.jolt(e.force, e.force * 0.7, 260);
    else if (e.type === 'portal') r.jolt(0.5, 0.8, 420);
    else if (e.type === 'scrape') r.hold(0.15, 0.45);
    else if (e.type === 'bump') r.jolt(e.force * 0.8, e.force * 0.5, 180);
    else if (e.type === 'land') r.jolt(e.force * (e.grade === 'stumble' ? 1 : 0.6), 0.3, 220);
    else if (e.type === 'driftTier') r.jolt(0.1, 0.35 + e.tier * 0.2, 130);
    else if (e.type === 'boost' || e.type === 'nitro') r.jolt(0.8, 0.4, 320);
    else if (e.type === 'geyser') r.jolt(1, 0.8, 420);
    else if (e.type === 'fling') r.jolt(0.9, 0.7, 380);
    else if (e.type === 'stamp') r.jolt(0.2, 0.5, 140); else if (e.type === 'door') r.jolt(0.7, 0.3, 220);
    else if (e.type === 'ring') r.jolt(0.1, 0.45, 110);
    else if (e.type === 'go') r.jolt(0.5, 0.5, 300);
  }
}
