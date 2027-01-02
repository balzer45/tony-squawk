// Every kind of controller: what it is, what its buttons are called, and how to read one the browser does not know.
// Whatever comes in, the rest of the game sees the browser's "standard" layout: 18 buttons and 4 stick axes, numbered by position.
import { clamp } from '../core/math.js';
import { wheelOf } from './wheels.js';

export const BTN = { CROSS: 0, CIRCLE: 1, SQUARE: 2, TRIANGLE: 3, L1: 4, R1: 5, L2: 6, R2: 7, SHARE: 8, OPTIONS: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15, PS: 16, TOUCH: 17 };

/** Button names by family. Ours are written the Sony way in every table, and swapped for the player's own. */
const NAMES = {
  sony: {}, xbox: { Cross: 'A', Circle: 'B', Square: 'X', Triangle: 'Y', L1: 'LB', R1: 'RB', L2: 'LT', R2: 'RT', L3: 'LS click', R3: 'RS click', Options: 'Menu', touchpad: 'View' },
  nintendo: { Cross: 'B', Circle: 'A', Square: 'Y', Triangle: 'X', L1: 'L', R1: 'R', L2: 'ZL', R2: 'ZR', L3: 'Left stick click', R3: 'Right stick click', Options: 'Plus', touchpad: 'Minus' },
  touch: { Cross: '✕', Circle: '○', Square: '□', Triangle: '△', Options: 'the pause button', touchpad: 'Map' },
  steam: { Cross: 'A', Circle: 'B', Square: 'X', Triangle: 'Y', Options: 'Menu', touchpad: 'View' }, plain: { Cross: 'Bottom button', Circle: 'Right button', Square: 'Left button', Triangle: 'Top button', Options: 'Start', touchpad: 'Select' },
};
export const HEADS = { sony: 'PlayStation', xbox: 'Xbox', nintendo: 'Nintendo', steam: 'Steam', touch: 'Touch screen', plain: 'Controller' };
/** A thumb on the glass has no stick to click and no cross to press: the right side of the screen is the right stick, and the arrows, L3 and R3 wait behind More. */
const onGlass = (t) => t.replace(/\b[Cc]lick the (left|right) stick( twice)?/g, (_, s, n) => `${s === 'left' ? 'L3' : 'R3'}${n ?? ''} under More`).replace(/\bRight stick\b/g, 'Right side of the screen').replace(/\bright stick\b/g, 'right side of the screen').replace(/\bD-pad\b/g, 'Arrows');
/** Put a sentence written with PlayStation names into another controller's words. */
export const padWords = (text, family = 'sony') => { const N = NAMES[family] ?? {}; if (family === 'touch') text = onGlass(text); return text.replace(/\bShare\b/g, family === 'sony' ? 'Share / Create' : N.touchpad ?? 'Select').replace(/\b(Cross|Circle|Square|Triangle|L1|R1|L2|R2|L3|R3|Options|touchpad)\b/g, (w) => N[w] ?? w); };

const vendor = (s, v) => new RegExp(`(vendor: ?|^|[^0-9a-f])0*${v.replace(/^0+/, '')}([^0-9a-f]|$)`).test(s);
/** What the buttons on the glass of a phone call themselves. */
export const TOUCH_SCREEN = 'Touch screen';
export function identifyPad(id) {
  if (id === TOUCH_SCREEN) return TOUCH_SCREEN;
  const wheel = wheelOf(id); if (wheel) return wheel.name;
  const s = id.toLowerCase();
  if (/0ce6/.test(s)) return 'DualSense'; if (/0df2/.test(s)) return 'DualSense Edge'; if (/05c4|09cc|0ba0/.test(s)) return 'DualShock 4';
  if (/xbox adaptive/.test(s)) return 'Xbox Adaptive Controller'; if (/8bitdo/.test(s) || vendor(s, '2dc8')) return '8BitDo controller';
  if (/xbox|x-box|xinput|x-input/.test(s) || vendor(s, '045e')) return /360/.test(s) ? 'Xbox 360 controller' : /elite/.test(s) ? 'Xbox Elite controller' : 'Xbox controller';
  if (/joy-?con/.test(s)) return 'Joy-Con'; if (/pro controller|switch|nintendo/.test(s) || vendor(s, '057e')) return /2006|2007/.test(s) ? 'Joy-Con' : 'Switch Pro controller';
  if (/dualsense/.test(s)) return 'DualSense'; if (/dualshock ?3|playstation\(r\)3|0268/.test(s)) return 'DualShock 3'; if (/dualshock|^wireless controller/.test(s) || vendor(s, '054c')) return 'DualShock 4';
  if (/steam/.test(s) || vendor(s, '28de')) return 'Steam controller'; if (/backbone/.test(s)) return 'Backbone'; if (/stadia/.test(s) || vendor(s, '18d1')) return 'Stadia controller'; if (/luna/.test(s)) return 'Luna controller'; if (/shield/.test(s) || vendor(s, '0955')) return 'Shield controller';
  for (const [v, n] of [['046d', 'Logitech'], ['1532', 'Razer'], ['0f0d', 'Hori'], ['0e6f', 'PDP'], ['20d6', 'PowerA'], ['044f', 'Thrustmaster'], ['0738', 'Mad Catz'], ['2f24', 'GameSir'], ['3537', 'GameSir'], ['1949', 'Amazon']]) if (vendor(s, v) || s.includes(n.toLowerCase())) return `${n} controller`;
  return 'Gamepad';
}
export function familyOf(id) {
  if (id === TOUCH_SCREEN) return 'touch'; const wheel = wheelOf(id); if (wheel) return wheel.family;
  const m = identifyPad(id); if (/^Dual/.test(m)) return 'sony'; if (/Switch|Joy-Con/.test(m)) return 'nintendo'; if (/Steam/.test(m)) return 'steam';
  return m === 'Gamepad' ? 'plain' : 'xbox';
}

// ---------- reading unknown pads
// A map says where each control lives: { b: 3 } a button, { a: 2, s: -1, r: 0 } one direction of an axis that rests at r, { a: 9, hat: -0.43 } one direction of a hat switch.
export const CONTROLS = ['Cross', 'Circle', 'Square', 'Triangle', 'L1', 'R1', 'L2', 'R2', 'touchpad', 'Options', 'L3', 'R3', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right'];
export const STICKS = { 'Left stick right': [0, 1], 'Left stick left': [0, -1], 'Left stick down': [1, 1], 'Left stick up': [1, -1], 'Right stick right': [2, 1], 'Right stick left': [2, -1], 'Right stick down': [3, 1], 'Right stick up': [3, -1] };
const HAT = { 'D-pad up': -1, 'D-pad right': -3 / 7, 'D-pad down': 1 / 7, 'D-pad left': 5 / 7 }, step = (v) => Math.round((v + 1) * 3.5);
/** How hard one control is pressed, from 0 to 1. */
export function read(raw, src) {
  if (!src) return 0; if (src.b !== undefined) { const b = src.or !== undefined && raw.buttons[src.or]?.pressed ? raw.buttons[src.or] : raw.buttons[src.b]; return b ? Math.max(b.value ?? 0, b.pressed ? 1 : 0) : 0; }
  const v = raw.axes[src.a]; if (v === undefined || !Number.isFinite(v)) return 0; if (src.hat !== undefined) { if (Math.abs(v) > 1.05) return 0; const d = (step(v) - step(src.hat) + 8) % 8; return d < 2 || d > 6 ? 1 : 0; }
  return clamp(((v - src.r) * src.s) / Math.max(0.2, 1 - src.r * src.s), 0, 1);
}
/** Best guess for a pad the browser cannot name: buttons in the usual order, a hat switch on axis 9 if there is one. */
export function guess(raw) { const wheel = wheelOf(raw.id); if (wheel) return wheel.map; const m = {}; CONTROLS.forEach((k, i) => { m[k] = { b: i }; }); if (familyOf(raw.id) === 'sony') Object.assign(m, { Square: { b: 0 }, Cross: { b: 1 }, Circle: { b: 2 }, touchpad: { b: 13 } });   // Sony pads count from Square
  if (raw.axes.length > 9) for (const k in HAT) m[k] = { a: 9, hat: HAT[k] }; for (const [k, [a, s]] of Object.entries(STICKS)) { const at = a > 1 && raw.axes.length > 5 && a === 3 ? 5 : a; m[k] = { a: at, s, r: 0 }; } return m; }
/** A pad in the standard layout. Standard pads pass straight through unless the player has set their own buttons. */
export function normal(raw, map) {
  if (!raw || (!map && raw.mapping === 'standard') || (!map && raw.mapping === undefined)) return raw; const m = map ?? guess(raw);
  const buttons = Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })); CONTROLS.forEach((k, i) => { const v = read(raw, m[k]); buttons[i === 8 ? 17 : i] = { pressed: v > 0.35, value: v }; });
  const axes = [0, 0, 0, 0]; for (const [k, [a, s]] of Object.entries(STICKS)) axes[a] += s * read(raw, m[k]);
  return { index: raw.index, id: raw.id, connected: raw.connected, mapping: 'standard', buttons, axes, vibrationActuator: raw.vibrationActuator, hapticActuators: raw.hapticActuators };
}
/** Accepts anything from storage and keeps only maps that make sense. */
export function cleanMaps(raw) {
  const out = {}; if (!raw || typeof raw !== 'object') return out; const known = new Set([...CONTROLS, ...Object.keys(STICKS)]);
    for (const [id, m] of Object.entries(raw)) { if (!m || typeof m !== 'object') continue; const o = {}; for (const [k, s] of Object.entries(m)) { if (!(known.has(k) && s && (Number.isInteger(s.b) || (Number.isInteger(s.a) && (Number.isFinite(s.hat) || (Number.isFinite(s.r) && Math.abs(s.s) === 1)))))) continue; o[k] = { ...s }; if (!(Number.isFinite(s.lock) && s.lock >= 0.08 && s.lock <= 2)) delete o[k].lock; } if (Object.keys(o).length) out[id] = o; }
  return out;
}

/** What a racing wheel is asked for, and in which words. The first three are all a car needs. */
export const WHEEL_ASKS = { 'Left stick right': 'Turn the wheel all the way to the right, as far as it goes, and keep it there until it is counted', R2: 'Press the gas pedal all the way', L2: 'Press the brake pedal all the way', R1: 'Pull the right paddle: next gear', L1: 'Pull the left paddle: gear down', Cross: 'Press the button you want for yes', Circle: 'Press the button you want for back', 'D-pad up': 'Press up on the little cross or stick', 'D-pad right': 'Press right on the little cross or stick', 'D-pad down': 'Press down on the little cross or stick', 'D-pad left': 'Press left on the little cross or stick', Options: 'Press the button you want for pause', R3: 'Press the button that should change the camera', Square: 'Press the button that should call a pit stop', Triangle: 'Press the button that should open the wing of a formula car', L3: 'Press the button that should look back' };
/** Walks a player through their pad, one control at a time, by watching what moves. */
export class PadSetup {
  constructor(raw) { this.index = raw.index; this.id = raw.id; this.map = {}; this.list = [...CONTROLS.slice(0, 4), ...CONTROLS.slice(12), 'Left stick right', 'Left stick left', 'Left stick down', 'Left stick up', 'Right stick right', 'Right stick left', 'Right stick down', 'Right stick up', 'L1', 'R1', 'L2', 'R2', 'R3', 'Options', 'touchpad']; this.at = 0; this.t = 0; this.rest = null; this.calm = false; this.total = this.list.length; this.wheel = !!wheelOf(raw.id) && raw.mapping !== 'standard'; if (this.wheel) { this.list = Object.keys(WHEEL_ASKS); this.total = this.list.length; } }
  get asking() { return this.list[this.at]; }
  get done() { return this.at >= this.list.length; }
  skip() { this.t = 0; this.calm = false; this.at++; this.peak = 0; this.held = 0; }
  /** Call once a frame with the raw pad. Returns true when the question changes. */
  step(raw, dt) {
    if (this.done || !raw) return false; const idle = !raw.buttons.some((b) => b.pressed || b.value > 0.3); this.rest ??= idle ? [...raw.axes] : null; if (!this.rest) return false;
    if (this.wheel && !raw.nativeWheel) raw.axes.forEach((v, i) => { if (Math.abs(v) > 1.05 || (i > 0 && this.rest[i] === 0 && Math.abs(v) > 0.9)) this.rest[i] = v; });   // a pedal says nothing until it is touched, and its first word is where it rests
    const moved = raw.axes.map((v, i) => v - this.rest[i]), far = this.wheel && STICKS[this.asking] ? 0.12 : 0.6; this.t += dt;
    if (!this.calm) { this.calm = idle && (this.wheel || moved.every((d) => Math.abs(d) < 0.25)); return false; }      // let go of the last button first. A wheel's pedal axes can float and jitter, so they never hold a wheel back
    if (!raw.nativeWheel && this.t > 9) { this.skip(); return true; }
    const b = raw.buttons.findIndex((q) => q.pressed || q.value > 0.6); let src = null;
    if (this.wheel && b >= 0 && (STICKS[this.asking] || raw.buttons.some((q,i)=>i!==b && q.pressed))) return false;
    if (b >= 0) src = { b }; else { let a = -1; moved.forEach((d, i) => { if (Math.abs(d) > far && !(this.wheel && STICKS[this.asking] ? i > 0 : this.wheel && i === 0) && (a < 0 || Math.abs(d) > Math.abs(moved[a]))) a = i; }); if (a >= 0) { const r = this.rest[a]; src = Math.abs(r) > 1.05 ? { a, hat: raw.axes[a] } : { a, s: Math.sign(moved[a]), r: Math.abs(r) < 0.3 ? 0 : Math.sign(r) }; } }
    if (this.wheel && src?.a !== undefined && src.hat === undefined && !STICKS[this.asking] && !['L2', 'R2'].includes(this.asking)) src = null;   // a floating pedal axis is not a button: paddles, the D-pad and face buttons bind to real buttons (or a hat)
    if (!src || (src.a !== undefined && src.hat === undefined && this.t < 0.1)) return false;
    // A pedal counts when it is pressed and held, not while an unplugged or noisy axis wanders.
    if (this.wheel && ['L2', 'R2'].includes(this.asking) && src.a !== undefined) { const v = raw.axes[src.a]; if (this.steady === undefined || Math.abs(v - this.steady) > 0.05) { this.steady = v; this.held = this.t; } if (this.t - this.held < 0.35) return false; }
    // The same control twice means the player is guessing, so ask again. A stick's other direction follows from the first.
    if (Object.values(this.map).some((o) => JSON.stringify(o) === JSON.stringify(src))) { this.calm = false; return false; }
    // Full lock, not a quarter turn: while the wheel is still turning we keep watching, and it counts once it has been held at its stop for a moment.
    if (this.wheel && this.asking === 'Left stick right' && src.a !== undefined && src.hat === undefined) { const v = Math.abs(raw.axes[src.a] ?? 0); if (v > (this.peak ?? 0) + 0.004) { this.peak = v; this.held = this.t; } if (this.t - (this.held ?? 0) < 0.7) return false; src.lock = Math.max(0.08, this.peak ?? v); }
    const k = this.asking; this.map[k] = src; const [axis, sign] = STICKS[k] ?? []; if (src.r === 0 && src.s && axis !== undefined) { const other = Object.keys(STICKS).find((o) => STICKS[o][0] === axis && STICKS[o][1] === -sign); if (!this.map[other]) { this.map[other] = { a: src.a, s: -src.s, r: 0 }; this.list = this.list.filter((o) => o !== other); } }
    this.skip(); return true;
  }
}

// Keep skipped controls. If a button is already taken, let the player swap rather than losing a control.
export function wheelBindings(before, changed) {
  const next={...before};
  for (const [key,src] of Object.entries(changed)) {
    const old=next[key];
    for(const [k,v] of Object.entries(next)) {
      if (k===key) continue;
      if (src.b!==undefined && v.or===src.b) { const {or,...primary}=v; next[k]=primary; }
      if (src.b!==undefined ? v.b===src.b : v.a===src.a && v.hat===src.hat && v.s===src.s) {
        if (old && (old.b!==undefined || old.hat!==undefined) === (src.b!==undefined || src.hat!==undefined)) next[k]=old;
        else delete next[k];
      }
    }
    next[key]=src;
  }
  return next;
}
