// The controls on the glass of a phone or a tablet. They are a controller like any other: thumbs fill in the sticks and buttons of a pad (InputManager.glass), and the game reads that pad.
// What they show comes from touchLayout.js. They leave as soon as a real controller is picked up, and wherever a menu, a scene or a game with buttons of its own is up.
import { PHONE } from '../ui/phone.js';
import { TOUCH_SCREEN } from './pads.js';
import { GLASS } from './InputManager.js';
import { SIGN } from './touchLayout.js';

const NUMBER = { X: 0, C: 1, S: 2, T: 3, L1: 4, R1: 5, L2: 6, R2: 7, P: 9, L3: 10, R3: 11, U: 12, D: 13, L: 14, R: 15, M: 17 }, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Where the thumb finds each button, in points from the lower corner: across, up, and how wide it is. Negative: counted from the other corner. */
const ARC = [[60, 62, 80], [147, 50, 62], [135, 124, 62], [58, 152, 62], [221, 52, 56], [209, 123, 56], [134, 197, 54], [60, 222, 54]], ARC_TALL = [...ARC.slice(0, 4), [134, 197, 56], [58, 223, 56], [134, 266, 54], [58, 292, 54]];
const FACE = [[110, 50, 60], [52, 106, 60], [168, 106, 60], [110, 162, 60], [230, 54, 54], [233, 118, 54], [214, 179, 52], [157, 217, 52]], FACE_TALL = [...FACE.slice(0, 4), [226, 232, 54], [166, 232, 54], [106, 232, 54], [46, 232, 54]];
const PLAN = [[66, 72, 84], [-46, 100, 56], [-104, 44, 56], [-104, 156, 56], [-162, 100, 56]], FOUR = [[-64, 78, 92], [-166, 78, 92], [166, 78, 92], [64, 78, 92]];
export const placesOf = (shape, tall) => ({ face: tall ? FACE_TALL : FACE, plan: PLAN, arrows: FOUR }[shape] ?? (tall ? ARC_TALL : ARC));

// ---------- what fingers do, without a page
/** A button remembers a press that came and went between two pictures, and gives every press and every letting go a picture of its own. */
export class Press {
  constructor() { this.now = false; this.line = []; }
  set(on) { if ((this.line.at(-1) ?? this.now) !== on) { this.line.push(on); if (this.line.length > 6) this.line.splice(0, 2); } }
  step() { if (this.line.length) this.now = this.line.shift(); return this.now; }
  clear() { this.now = false; this.line.length = 0; }
}
/** What a real stick would have to show so that the game, after its own dead zone and curve, feels v. */
export const unshape = (v, { deadzone = 0.12, curve = 1.5 } = {}) => (v ? Math.sign(v) * (deadzone + Math.min(1, Math.abs(v)) ** (1 / curve) * (0.97 - deadzone)) : 0);
/** Turning the view: the picture follows the finger however fast it goes. What one picture cannot turn is carried into the next ones, but never for long. */
export class Look {
  constructor() { this.x = this.y = 0; }
  add(dx, dy) { this.x += dx; this.y += dy; }
  clear() { this.x = this.y = 0; }
  /** full: points a second that a stick held all the way over is worth. */
  take(dt, full) { const one = (k) => { const v = this[k] / (full * dt); if (Math.abs(v) < 0.13) return 0; const out = clamp(v, -1, 1); this[k] = clamp(this[k] - out * full * dt, -full * 0.12, full * 0.12); return out; }; return [one('x'), one('y')]; }
}
/** The left stick under a thumb at (dx, dy) from where it stands. far: leaning past the edge. */
export function lean(dx, dy, r) { const d = Math.hypot(dx, dy), m = Math.min(1, d / r), k = d > 0 ? m / d : 0; return { x: dx * k, y: dy * k, far: d > r * 1.32 }; }
/** In the open city the stick is the gas too: forward and sideways go, straight back brakes. */
export const pedals = (x, y) => { const m = Math.hypot(x, y); return m < 0.25 ? [0, 0] : y > 0.55 && Math.abs(x) < y * 0.9 ? [0, 1] : [Math.min(1, m * 1.15), 0]; };

const CSS = `
#touch-pad{position:fixed;inset:0;z-index:4;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;touch-action:none;font-family:system-ui,-apple-system,sans-serif;--k:1}
#touch-pad[hidden],#touch-pad [hidden]{display:none!important}
#touch-pad .tp-field{position:absolute;inset:0;pointer-events:auto;touch-action:none}
#touch-pad .tp-safe{position:absolute;inset:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)}
#touch-pad .tp-stick{position:absolute;width:calc(112px*var(--k));height:calc(112px*var(--k));margin:calc(-56px*var(--k)) 0 0 calc(-56px*var(--k));border-radius:50%;background:rgba(20,9,34,.34);border:2px solid rgba(255,210,31,.42);box-sizing:border-box;opacity:.62;transition:opacity .15s}
#touch-pad .tp-stick.on{opacity:1}#touch-pad .tp-stick.far{border-color:#ffd21f;box-shadow:0 0 0 4px rgba(255,210,31,.35)}
#touch-pad .tp-stick i{position:absolute;left:50%;top:50%;width:46%;height:46%;margin:-23% 0 0 -23%;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe478,#ff7eb6 72%,#8c2c7a);border:2px solid rgba(255,243,209,.85);box-sizing:border-box}
#touch-pad .tp-flick{position:absolute;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;border:2px dashed rgba(109,230,255,.7);box-sizing:border-box}
#touch-pad .tp-flick i{position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:rgba(109,230,255,.75)}
#touch-pad .tp-btn{position:absolute;box-sizing:border-box;pointer-events:auto;touch-action:none;transform:translate(50%,50%);border-radius:50%;border:2px solid rgba(255,243,209,.55);background:rgba(26,11,44,.62);color:#fff3d1;font-weight:800;line-height:1.04;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:3px;margin:0}
#touch-pad .tp-btn b{font-size:calc(12.5px*var(--k));font-weight:800;max-width:100%}#touch-pad .tp-btn b.long{font-size:calc(10.5px*var(--k))}#touch-pad .tp-btn small{font-size:calc(10px*var(--k));opacity:.72;font-weight:700;margin-top:2px}#touch-pad .tp-btn small.only{font-size:calc(19px*var(--k));opacity:.9;margin:0}
#touch-pad .tp-btn.gold{border-color:#ffd21f;background:rgba(122,84,10,.66)}#touch-pad .tp-btn.hot{border-color:#ff6b9d;background:rgba(122,20,62,.66)}#touch-pad .tp-btn.cool{border-color:#6de6ff;background:rgba(14,78,104,.66)}
#touch-pad .tp-bars{position:absolute;top:8px;right:10px;display:flex;flex-direction:column;align-items:flex-end;gap:8px;max-width:calc(100% - 20px)}#touch-pad .tp-row{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px}
#touch-pad .tp-pill{pointer-events:auto;touch-action:none;min-width:44px;height:38px;margin:0;padding:0 11px;border-radius:999px;border:1.5px solid rgba(255,210,31,.5);background:rgba(20,9,34,.66);color:#fff3d1;font-size:13px;font-weight:800;display:grid;place-items:center;white-space:nowrap}
#touch-pad .on.tp-pill,#touch-pad .down{background:rgba(255,210,31,.92)!important;color:#20092e!important;border-color:#fff!important}
#touch-pad.col .tp-row:first-child{flex-direction:column;align-items:flex-end}#touch-pad.col [data-b=P]{order:-1}#touch-pad.col.flip .tp-row:first-child{align-items:flex-start}
#touch-pad.flip .tp-bars{right:auto;left:10px;align-items:flex-start}#touch-pad.flip .tp-row{justify-content:flex-start}
body:has(#touch-pad:not([hidden]))::after{bottom:auto!important;top:calc(64px + env(safe-area-inset-top,0px));animation:tp-tip 5s forwards}@keyframes tp-tip{0%,85%{opacity:1}100%{opacity:0;visibility:hidden}}
`;

/** settings: touchSize, touchSide and touchGas are kept there. save: writes them down. */
export function createTouchPad({ settings = {}, save = () => {} } = {}) {
  const asked = new URLSearchParams(globalThis.location?.search ?? '').has('touch'), able = typeof document !== 'undefined' && (PHONE || asked || (globalThis.navigator?.maxTouchPoints ?? 0) > 0);
  if (!able) return { frame: () => null, hide() {}, get on() { return false; } };
  // The watcher (ui/phone.js) says what a phone or a tablet is, and those always get the buttons. A laptop with a touch screen gets them while it is touched, and loses them to a key or the mouse.
  let live = PHONE || asked; if (!live) { addEventListener('pointerdown', (e) => { live = e.pointerType === 'touch'; }, true); addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) live = false; }, true); addEventListener('keydown', () => { live = false; }, true); }

  const pad = { index: GLASS, id: TOUCH_SCREEN, mapping: 'standard', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) };
  let buzzed = 0; if (navigator.vibrate) pad.vibrationActuator = { playEffect: (_, { strongMagnitude: a = 0, weakMagnitude: b = 0 }) => { const now = performance.now(), m = Math.max(a, b); if (m > 0.42 && now - buzzed > 160) { buzzed = now; navigator.vibrate(Math.round(10 + 25 * m)); } return Promise.resolve(); }, reset: () => Promise.resolve() };   // a phone can only buzz or not: knocks, never the hum of running

  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const el = (tag, cls, up) => { const e = document.createElement(tag); e.className = cls; if (tag === 'button') { e.type = 'button'; e.tabIndex = -1; } up?.append(e); return e; };
  const root = el('div', ''); root.id = 'touch-pad'; root.hidden = true; const field = el('div', 'tp-field', root), safe = el('div', 'tp-safe', root), stick = el('div', 'tp-stick', safe), knob = el('i', '', stick), flick = el('div', 'tp-flick', safe), nub = el('i', '', flick), bars = el('div', 'tp-bars', safe), top = el('div', 'tp-row', bars), rest = el('div', 'tp-row', bars); flick.hidden = true; document.body.append(root);
  const rounds = {}, pills = {}; for (const k of Object.keys(SIGN)) { const r = (rounds[k] = el('button', 'tp-btn', safe)); r.dataset.b = k; r.hidden = true; r.append(el('b', ''), el('small', '')); const p = (pills[k] = el('button', 'tp-pill', rest)); p.dataset.b = k; p.hidden = true; }
  const gas = el('button', 'tp-pill', top), more = el('button', 'tp-pill', top); gas.dataset.own = 'gas'; more.dataset.own = 'more'; more.textContent = 'More'; top.append(pills.P); pills.P.textContent = SIGN.P; pills.P.setAttribute('aria-label', 'Pause');

  const fingers = new Map(), press = Object.fromEntries(Object.keys(SIGN).map((k) => [k, new Press()])), look = new Look(); let L = null, drawn = '', open = false, kept = new Set(), shown = [], k = 1, box = { w: 0, h: 0, left: 0, top: 0 }, tick = 0, peak = null;
  const down = (b) => [...fingers.values()].some((f) => f.b === b), paint = (b) => { const on = down(b) || kept.has(b); rounds[b].classList.toggle('down', on); pills[b].classList.toggle('down', on); press[b].set(on); };
  const drop = (f) => { const b = f.b; f.b = null; if (b) paint(b); };
  function clear() { fingers.clear(); kept.clear(); look.clear(); peak = null; for (const b in press) { press[b].clear(); rounds[b].classList.remove('down'); pills[b].classList.remove('down'); } home(); flick.hidden = true; pad.axes.fill(0); for (const b of pad.buttons) { b.pressed = false; b.value = 0; } }
  const flip = () => settings.touchSide === 'left', R = () => 46 * k;
  /** The stick at rest: where the thumb of a hand that holds the corner lies. */
  function home() { const x = 88 * k, y = box.h - lift() - 82 * k; stick.style.left = `${flip() ? box.w - x : x}px`; stick.style.top = `${y}px`; stick.classList.remove('on', 'far'); knob.style.transform = ''; }
  const lift = () => (box.h > 700 && box.w > box.h ? box.h * 0.12 : box.h > box.w ? box.h * 0.03 : 0);   // a tablet is held at its sides, not in its corners
  const ownStick = (f) => { stick.style.left = `${f.x0 - box.left}px`; stick.style.top = `${f.y0 - box.top}px`; knob.style.transform = `translate(${f.v.x * R()}px,${f.v.y * R()}px)`; stick.classList.toggle('far', f.v.far && !!L?.push); };

  /** The button under a finger. Beside one is still on it, as long as it is the nearest. */
  function under(x, y, slack = 11) { let best = null, far = Infinity; for (const q of shown) { const d = Math.hypot(x - q.x, y - q.y) - q.r; if (d < slack && d < far) { far = d; best = q.b; } } return best; }
  function start(e) {
    if (root.hidden || !L || e.pointerType === 'mouse' && e.button) return; const own = e.target.closest('[data-own]')?.dataset.own, x = e.clientX, y = e.clientY; if (e.cancelable) e.preventDefault(); try { root.setPointerCapture(e.pointerId); } catch { /* it is gone already */ }
    if (own === 'gas') { settings.touchGas = settings.touchGas === false; save(); tick = 0; return; } if (own === 'more') { open = !open; tick = 0; return; }
    const f = { x, y, x0: x, y0: y, b: null, at: performance.now() }, b = e.target.closest('[data-b]')?.dataset.b ?? under(x, y) ?? L.tiles?.find((q) => x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h)?.b; fingers.set(e.pointerId, f);
    if (b) { f.b = b; f.keep = L.keep.has(b) && !kept.delete(b); f.look = L.right === 'look'; paint(b); return; }
    const left = (x < box.left + box.w * 0.46) !== flip(); if (left && L.stick && ![...fingers.values()].some((q) => q.stick)) { f.stick = true; const r = R() * 1.15; f.x0 = clamp(x, box.left + r, box.left + box.w - r); f.y0 = clamp(y, box.top + r, box.top + box.h - r); f.v = lean(x - f.x0, y - f.y0, R()); stick.classList.add('on'); ownStick(f); return; }
    if (L.right && !left && ![...fingers.values()].some((q) => q.side)) { f.side = true; f.look = L.right === 'look'; f.v = { x: 0, y: 0 }; if (!f.look) { flick.hidden = false; flick.style.left = `${x - box.left}px`; flick.style.top = `${y - box.top}px`; nub.style.transform = ''; } }
  }
  function move(e) {
    const f = fingers.get(e.pointerId); if (!f || !L) return; const list = e.getCoalescedEvents?.() ?? [], x = e.clientX, y = e.clientY, dx = x - f.x, dy = y - f.y; f.x = x; f.y = y;
    if (f.stick) { const d = Math.hypot(x - f.x0, y - f.y0), max = R() * (L.push ? 1.9 : 1.45); if (d > max) { f.x0 = x - ((x - f.x0) / d) * max; f.y0 = y - ((y - f.y0) / d) * max; } f.v = lean(x - f.x0, y - f.y0, R()); ownStick(f); return; }   // a thumb that wanders off takes the stick along, so turning back answers at once
    if (f.side && !f.look) { for (const q of list.length ? list : [e]) { const v = lean(q.clientX - f.x0, q.clientY - f.y0, 34 * k); if (!peak || Math.hypot(v.x, v.y) > Math.hypot(peak.x, peak.y)) peak = { ...v, t: 0.07 }; f.v = v; } nub.style.transform = `translate(${f.v.x * 34}px,${f.v.y * 34}px)`; return; }
    if (f.look && (f.side || (f.drag ||= Math.hypot(x - f.x0, y - f.y0) > 9))) look.add(dx, dy);   // the thumb on Fire aims as well
    if (f.b && L.slide) { const b = under(x, y, 2); if (b && b !== f.b) { const was = f.b; f.b = b; paint(was); paint(b); } }   // rolling from one button to its neighbour without lifting
  }
  function end(e) {
    const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (f.stick) home(); if (f.side) flick.hidden = true; if (!f.b) return; const b = f.b; if (f.keep && e.type === 'pointerup' && performance.now() - f.at < 320) kept.add(b); paint(b);   // Aim: a tap keeps it, a hold lets go with the finger
  }
  root.addEventListener('pointerdown', start); addEventListener('pointermove', move); for (const k2 of ['pointerup', 'pointercancel']) addEventListener(k2, end);
  for (const t of ['touchstart', 'touchmove']) root.addEventListener(t, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });   // no zoom, no scrolling, no going back a page from the edge
  for (const t of ['touchend', 'touchcancel']) addEventListener(t, (e) => { if (!e.touches.length && fingers.size) setTimeout(() => { if (!root.hidden && ![...fingers.values()].some((f) => performance.now() - f.at < 60)) for (const [id, f] of [...fingers]) { fingers.delete(id); drop(f); if (f.stick) home(); flick.hidden = true; } }, 50); });   // nobody touches the glass: nothing is held, whatever the browser forgot to say
  root.addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('blur', clear); addEventListener('resize', () => { tick = 0; drawn = ''; }); document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); });

  function draw(next) {
    const r = safe.getBoundingClientRect(), key = JSON.stringify([next, open, settings.touchSize, settings.touchSide, settings.touchGas, r.width, r.height, r.left, r.top]); if (key === drawn) return; drawn = key; const was = shown.map((q) => q.b); L = { ...next, keep: new Set(next.buttons.filter((b) => b[2] === 'keep').map(([b]) => b)) }; box = { w: r.width, h: r.height, left: r.left, top: r.top };
    const tall = box.h > box.w; k = clamp(Math.min(box.w, box.h) / 375, 0.86, 1.28) * (settings.touchSize ?? 1); k = Math.min(k, box.w / (tall ? 385 : 560), box.h / 300); root.style.setProperty('--k', k); root.classList.toggle('flip', flip()); root.classList.toggle('col', tall && next.shape === 'face'); const at = placesOf(next.shape, tall), up = lift(); shown = [];
    for (const b in rounds) rounds[b].hidden = true; next.buttons.forEach(([b, word, cls], i) => { const e = rounds[b], q = at[i]; if (!q || cls === 'gone') return; const z = q[2] * k, x = q[0] * k, y = q[1] * k + up, fromLeft = (q[0] < 0) !== flip(), ax = Math.abs(x); e.hidden = false; e.className = `tp-btn ${cls && cls !== 'keep' ? cls : ''}${down(b) || kept.has(b) ? ' down' : ''}`; e.style.cssText = `width:${z}px;height:${z}px;bottom:${y}px;${fromLeft ? `left:${ax - z}px` : `right:${ax}px`}`; const [w, s] = e.children; w.textContent = word; w.className = word.length > 9 || word.split(' ').some((t) => t.length > 6) ? 'long' : ''; w.hidden = !word; s.textContent = SIGN[b]; s.className = word ? '' : 'only'; e.setAttribute('aria-label', word || SIGN[b]); shown.push({ b, x: fromLeft ? box.left + ax : box.left + box.w - ax, y: box.top + box.h - y, r: z / 2 }); });
    const wide = next.open || open; gas.hidden = !next.gas; gas.textContent = settings.touchGas === false ? 'Auto gas: off' : 'Auto gas'; gas.classList.toggle('on', settings.touchGas !== false); more.hidden = !next.more?.length || !!next.open; more.classList.toggle('on', open); for (const b in pills) pills[b].hidden = b !== 'P'; const fill = (list, row, before) => { for (const [b, word] of list) { const e = pills[b]; e.hidden = false; e.textContent = word || SIGN[b] || 'Map'; row.insertBefore(e, before); } }; const roomy = ([, , c]) => c !== 'wide' || !tall; fill(next.top.filter(roomy), top, more); if (next.more && wide) fill([...next.top.filter((q) => !roomy(q)), ...next.more], rest, null);
    for (const b of Object.keys(SIGN)) if (rounds[b].hidden && pills[b].hidden && !next.tiles?.some((q) => q.b === b)) { kept.delete(b); for (const f of fingers.values()) if (f.b === b) f.b = null; paint(b); } if (!L.stick) for (const f of fingers.values()) f.stick = false; if (!L.right) { for (const f of fingers.values()) f.side = f.look = false; flick.hidden = true; } for (const b of kept) if (!L.keep.has(b)) { kept.delete(b); paint(b); }
    stick.hidden = !next.stick; if (![...fingers.values()].some((f) => f.stick)) home(); void was;
  }
  function hide() { if (!root.hidden) { clear(); root.hidden = true; open = false; drawn = ''; tick = 0; } }

  return {
    get on() { return !root.hidden; }, root, hide,
    /** Call before the controllers are read. words: gives the layout, or null for nothing. real: somebody holds a controller. Returns the pad for InputManager.glass, or null on a device that is not being touched. */
    frame(words, dt, { real = false, shape = {} } = {}) {
      if (!live || real) { hide(); return null; } const fresh = root.hidden || tick-- <= 0, next = fresh ? words({ auto: settings.touchGas !== false }) : L; if (!next) { hide(); return pad; } if (root.hidden) root.hidden = false; if (fresh) { tick = 3; draw(next); }
      const on = Object.fromEntries(Object.keys(press).map((b) => [b, press[b].step()])), f = [...fingers.values()].find((q) => q.stick), side = [...fingers.values()].find((q) => q.side && !q.look), v = f?.v ?? { x: 0, y: 0, far: false }; pad.axes[0] = v.x; pad.axes[1] = v.y;
      if (L.push && v.far) on[L.push] = true; if (L.gas && settings.touchGas !== false && !on.L2) on.R2 = true; if (L.drive) { const [go, stop] = pedals(v.x, v.y); if (go) on.R2 = go; if (stop) on.L2 = stop; }
      if (L.right === 'look') { const [x, y] = look.take(Math.max(dt, 1 / 120), L.aim ? 520 : 430); pad.axes[2] = unshape(x, shape); pad.axes[3] = unshape(y, shape); } else { look.clear(); const q = peak && (peak.t -= dt) > 0 ? peak : side?.v; if (peak?.t <= 0) peak = null; pad.axes[2] = q?.x ?? 0; pad.axes[3] = q?.y ?? 0; }   // a flick is often shorter than a picture: its far end is shown for a moment
      for (const b in on) { const B = pad.buttons[NUMBER[b]]; B.value = +on[b]; B.pressed = !!on[b]; } return pad;
    },
  };
}
