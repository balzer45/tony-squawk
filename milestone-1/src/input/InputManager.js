// DualShock 4 / DualSense through the Gamepad API, plus a keyboard fallback per player.
// The browser's "standard" mapping gives both pads the same button indices.
import { clamp } from '../core/math.js';

export const BTN = { CROSS: 0, CIRCLE: 1, SQUARE: 2, TRIANGLE: 3, L1: 4, R1: 5, L2: 6, R2: 7, SHARE: 8, OPTIONS: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15, PS: 16, TOUCH: 17 };

const KEYS = [
  { throttle: 'KeyW', brake: 'KeyS', left: 'KeyA', right: 'KeyD', drift: 'Space', boost: 'ShiftLeft', lookBack: 'KeyQ', honk: 'KeyE', camera: 'KeyC', reset: 'KeyR', noseDown: 'KeyG', noseUp: 'KeyT' },
  { throttle: 'ArrowUp', brake: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', drift: 'ShiftRight', boost: 'Enter', lookBack: 'Comma', honk: 'Period', camera: 'KeyM', reset: 'Backspace', noseDown: 'BracketRight', noseUp: 'BracketLeft' },
];

export function identifyPad(id) {
  const s = id.toLowerCase();
  if (/0ce6/.test(s)) return 'DualSense';
  if (/0df2/.test(s)) return 'DualSense Edge';
  if (/05c4|09cc|0ba0/.test(s)) return 'DualShock 4';
  if (/dualsense/.test(s)) return 'DualSense';
  if (/dualshock|054c/.test(s)) return 'DualShock 4';
  return 'Gamepad';
}

/** Radial-free single axis: rescaled deadzone, then a power curve for fine control near centre. */
export function shapeAxis(v, { deadzone = 0.12, curve = 1.5 } = {}) {
  const m = Math.abs(v);
  return m <= deadzone ? 0 : Math.sign(v) * clamp((m - deadzone) / (0.97 - deadzone), 0, 1) ** curve;
}
const shapeTrigger = (v) => clamp((v - 0.04) / 0.92, 0, 1);

/** Layers are max-mixed and sent as short overlapping effects, because each playEffect replaces the last. */
class Rumble {
  constructor() { this.jolts = []; this.low = 0; this.high = 0; this.nextSend = 0; this.on = false; }
  jolt(low, high, ms) { this.jolts.push({ low, high, end: performance.now() + ms, ms }); }
  hold(low, high) { this.low = Math.max(this.low, low); this.high = Math.max(this.high, high); }
  flush(pad, scale) {
    const now = performance.now();
    let low = this.low, high = this.high;
    this.low = this.high = 0;
    this.jolts = this.jolts.filter((j) => j.end > now);
    for (const j of this.jolts) { const k = (j.end - now) / j.ms; low = Math.max(low, j.low * k); high = Math.max(high, j.high * k); }
    const act = pad?.vibrationActuator;
    if (!act?.playEffect || now < this.nextSend) return;
    low = clamp(low * scale, 0, 1); high = clamp(high * scale, 0, 1);
    this.nextSend = now + 45;
    if (low < 0.02 && high < 0.02) { if (this.on) act.reset?.()?.catch?.(() => {}); this.on = false; return; }
    this.on = true;
    // strong = left, low-frequency motor; weak = right, high-frequency motor.
    act.playEffect('dual-rumble', { duration: 90, strongMagnitude: low, weakMagnitude: high })?.catch?.(() => {});
  }
}

export class InputManager {
  constructor() {
    this.keys = new Set(); this.pressed = new Set();
    this.slots = [0, 1].map(() => ({ index: -1, model: '', id: '', prev: [], stickX: 0, stickY: 0, rumble: new Rumble() }));
    this.settings = { deadzone: 0.12, curve: 1.5, rumble: 1 };
    this.onChange = () => {}; this.onLost = () => {};
    const used = new Set(KEYS.flatMap((k) => Object.values(k)));
    addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (used.has(e.code)) { if (!(e.target instanceof HTMLButtonElement && (e.code === 'Enter' || e.code === 'Space'))) e.preventDefault(); }
      if (!e.repeat) { this.keys.add(e.code); this.pressed.add(e.code); }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    addEventListener('gamepaddisconnected', (e) => {
      const i = this.slots.findIndex((s) => s.index === e.gamepad.index);
      if (i < 0) return;
      this.slots[i].index = -1; this.slots[i].lost = true; this.onLost(i, this.slots[i].model); this.onChange();
    });
  }

  /** Call once per rendered frame. Returns { players: [input, input], menu }. */
  poll() {
    const pads = [...(navigator.getGamepads?.() ?? [])];
    for (const pad of pads) {
      if (!pad?.connected || this.slots.some((s) => s.index === pad.index)) continue;
      if (!pad.buttons.some((b) => b.pressed)) continue;      // claim a seat by pressing any button
      const free = this.slots.find((s) => s.lost && s.id === pad.id) ?? this.slots.find((s) => s.index < 0);
      if (!free) continue;
      Object.assign(free, { index: pad.index, id: pad.id, model: identifyPad(pad.id), prev: pad.buttons.map((b) => b.pressed), lost: false });
      free.rumble.jolt(0.4, 0.8, 250);
      this.onChange();
    }
    const menu = { up: false, down: false, left: false, right: false, ok: false, back: false, pause: false };
    const players = this.slots.map((slot, i) => {
      const K = KEYS[i], down = (k) => this.keys.has(K[k]), hit = (k) => this.pressed.has(K[k]);
      const inp = {
        throttle: down('throttle') ? 1 : 0, brake: down('brake') ? 1 : 0, steer: (down('right') ? 1 : 0) - (down('left') ? 1 : 0),
        pitch: (down('noseDown') ? 1 : 0) - (down('noseUp') ? 1 : 0),
        drift: down('drift'), boost: down('boost'), lookBack: down('lookBack'), honk: hit('honk'), camera: hit('camera'), reset: hit('reset'), analog: false,
      };
      const pad = slot.index >= 0 ? pads[slot.index] : null;
      if (pad) {
        const val = (b) => pad.buttons[b]?.value ?? 0, on = (b) => !!pad.buttons[b]?.pressed, edge = (b) => on(b) && !slot.prev[b];
        const sx = shapeAxis(pad.axes[0] ?? 0, this.settings);
        inp.throttle = Math.max(inp.throttle, shapeTrigger(val(BTN.R2))); inp.brake = Math.max(inp.brake, shapeTrigger(val(BTN.L2)));
        if (sx) { inp.steer = sx; inp.analog = true; }
        const sy = shapeAxis(pad.axes[1] ?? 0, this.settings); if (sy) inp.pitch = -sy;   // stick forward = nose down
        inp.drift ||= on(BTN.R1) || on(BTN.CIRCLE); inp.boost ||= on(BTN.CROSS); inp.lookBack ||= on(BTN.SQUARE);
        inp.honk ||= edge(BTN.TRIANGLE); inp.camera ||= edge(BTN.UP) || edge(BTN.TOUCH); inp.reset ||= edge(BTN.DOWN);
        const my = pad.axes[1] ?? 0, mx = pad.axes[0] ?? 0;
        menu.up ||= edge(BTN.UP) || (my < -0.6 && slot.stickY >= -0.6); menu.down ||= edge(BTN.DOWN) || (my > 0.6 && slot.stickY <= 0.6);
        menu.left ||= edge(BTN.LEFT) || (mx < -0.6 && slot.stickX >= -0.6); menu.right ||= edge(BTN.RIGHT) || (mx > 0.6 && slot.stickX <= 0.6);
        menu.ok ||= edge(BTN.CROSS); menu.back ||= edge(BTN.CIRCLE); menu.pause ||= edge(BTN.OPTIONS);
        slot.stickX = mx; slot.stickY = my; slot.prev = pad.buttons.map((b) => b.pressed);
      }
      return inp;
    });
    menu.up ||= this.pressed.has('ArrowUp'); menu.down ||= this.pressed.has('ArrowDown');
    menu.pause ||= this.pressed.has('Escape');
    this.pressed.clear();
    return { players, menu };
  }

  flushRumble(quiet) {
    const pads = navigator.getGamepads?.() ?? [];
    this.slots.forEach((s) => { if (s.index >= 0) s.rumble.flush(pads[s.index], quiet ? 0 : this.settings.rumble); });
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
  for (const e of events) {
    if (e.type === 'wall') r.jolt(e.force, e.force * 0.7, 260);
    else if (e.type === 'scrape') r.hold(0.15, 0.45);
    else if (e.type === 'bump') r.jolt(e.force * 0.8, e.force * 0.5, 180);
    else if (e.type === 'land') r.jolt(e.force * (e.grade === 'stumble' ? 1 : 0.6), 0.3, 220);
    else if (e.type === 'driftTier') r.jolt(0.1, 0.35 + e.tier * 0.2, 130);
    else if (e.type === 'boost' || e.type === 'nitro') r.jolt(0.8, 0.4, 320);
    else if (e.type === 'go') r.jolt(0.5, 0.5, 300);
  }
}
