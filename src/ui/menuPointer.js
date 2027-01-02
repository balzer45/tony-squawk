// One free cursor for every menu, moved with the left stick: it slows down over whatever can be pressed, settles on the nearest control when the stick is let go, and the D-pad steps from control to control with the cursor coming along.
// menuPointer() works the pages (main menu, pause, options, cutscenes), PanePointer the lists drawn on the canvas (talks with flamingos, the board game), one for every player.
import { UI, boxOf } from './scale.js';

/** How fast the cursor goes, as the options call it. 'off': the stick steps from button to button, as the D-pad does. */
export const PACE = { slow: 0.65, normal: 1, fast: 1.45 };
const DEAD = 0.2, OVER = 0.55, PRESS = 'button,input,summary,textarea,select';
/** A stick reading as a speed between 0 and 1 in its direction. */
export function drive({ x, y }, dead = DEAD, curve = 1.6) { const r = Math.hypot(x, y), m = r <= dead ? 0 : ((Math.min(1, r) - dead) / (1 - dead)) ** curve / r; return { x: x * m, y: y * m }; }
/** The cursor lives in points of the window (or of the canvas), outside anything that is zoomed. Top speed: one and a quarter window heights a second, in every direction. */
export function movePointer(p, stick, dt, w, h, pace = 1, how) {
  const d = drive(stick, ...(how ?? [])), step = Math.min(dt, 0.05) * h * 1.25 * pace;
  return { x: Math.max(1, Math.min(w - 1, p.x + d.x * step)), y: Math.max(1, Math.min(h - 1, p.y + d.y * step)) };
}
/** How far a point is from a box, 0 inside. */
export const away = (p, a) => Math.hypot(Math.max(a.left - p.x, 0, p.x - a.right), Math.max(a.top - p.y, 0, p.y - a.bottom));
/** The point in a box closest to p, a little way in. */
export const inside = (p, a, inset = 8) => { const ix = Math.min(inset, (a.right - a.left) / 2), iy = Math.min(inset, (a.bottom - a.top) / 2); return { x: Math.max(a.left + ix, Math.min(a.right - ix, p.x)), y: Math.max(a.top + iy, Math.min(a.bottom - iy, p.y)) }; };
/** Which box is closest, no further than reach. -1: none. */
export function nearest(p, boxes, reach = Infinity) { let best = -1, bd = reach; boxes.forEach((a, i) => { const d = away(p, a); if (d < bd || (d === 0 && best < 0)) { bd = d; best = i; } }); return best; }
/** Where the cursor rests on a control it was sent to: at the right-hand end, so it never stands on the words. */
export const restOn = (a, k = 1) => ({ x: Math.max((a.left + a.right) / 2, a.right - 13 * k), y: (a.top + a.bottom) / 2 });
const glide = (p, to, dt) => { const q = 1 - Math.exp(-24 * dt); return Math.hypot(to.x - p.x, to.y - p.y) < 0.5 ? { ...to } : { x: p.x + (to.x - p.x) * q, y: p.y + (to.y - p.y) * q }; };

/** The cursor of one player on the canvas. */
export class PanePointer {
  constructor() { this.p = null; this.free = false; this.at = -1; this.key = null; }
  /** stick: { x, y }, y down, already past its dead zone. rows: what can be picked, as boxes. area: this player's part of the window. pick: what is picked now. key: changes with the question, and the cursor goes back to what is picked. Gives back the row under the cursor, or -1 over nothing. */
  step({ stick, dt, rows, area, pick, key, pace = 1, k = 1 }) {
    if (key !== this.key) { this.key = key; this.free = false; } const moving = Math.hypot(stick.x, stick.y) > 0.02; if (!this.p) this.p = rows[pick] ? restOn(rows[pick], k) : { x: (area.left + area.right) / 2, y: (area.top + area.bottom) / 2 };
    if (moving) { this.free = true; const w = area.right - area.left, h = area.bottom - area.top, q = movePointer({ x: this.p.x - area.left, y: this.p.y - area.top }, stick, dt, w, h, pace * (nearest(this.p, rows, 1) < 0 ? 1 : OVER), [0, 1.1]); this.p = { x: q.x + area.left, y: q.y + area.top }; }
    if (!this.free) { this.at = pick; if (rows[pick]) this.p = glide(this.p, restOn(rows[pick], k), dt); return pick; }
    if (!moving) { const i = nearest(this.p, rows, 46 * k); if (i >= 0 && away(this.p, rows[i]) > 0) this.p = glide(this.p, inside(this.p, rows[i], 7 * k), dt); }
    return (this.at = nearest(this.p, rows, 7 * k));
  }
  /** The D-pad takes over: back to what is picked. */
  hold() { this.free = false; }
  draw(g, k = 1) {
    if (!this.p) return; const on = this.at >= 0, r = (on ? 11 : 8) * k; g.save(); g.beginPath(); g.arc(this.p.x, this.p.y, r, 0, 7); g.lineWidth = 6 * k; g.strokeStyle = '#1d0b2e'; g.stroke(); g.lineWidth = 2.6 * k; g.strokeStyle = on ? '#ffd21f' : '#fff'; g.stroke(); g.beginPath(); g.arc(this.p.x, this.p.y, 2 * k, 0, 7); g.fillStyle = '#fff'; g.fill(); g.restore();
  }
}

/** A mouse, or a finger, on the lists drawn on the canvas: for whoever has no controller in hand. */
const M = { x: 0, y: 0, moved: -1e9, click: -1e9, on: false };
export function paneMouse(hud, rows) {
  if (!M.on) { M.on = true; const put = (e) => { M.x = e.clientX; M.y = e.clientY; M.moved = performance.now(); }; addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') put(e); }, true); addEventListener('pointerdown', (e) => { if (e.target.closest?.('button,input,.tp-btn,.tp-pill')) return; put(e); M.click = M.moved; }, true); }
  const now = performance.now(), hot = now - M.click < 110; if (!hot && now - M.moved > 110) return null; const R = hud.c.getBoundingClientRect(), z = hud.w / (R.width || hud.w), at = rows.findIndex((a) => away({ x: (M.x - R.left) * z, y: (M.y - R.top) * z }, a) === 0); return at < 0 ? null : { at, click: hot };
}

/** The cursor of the pages. useMouse(on): says who is in charge. */
export function menuPointer(useMouse) {
  const ring = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'ring', hidden: true })); ring.setAttribute('aria-hidden', 'true');
  let p = null, used = false, free = false, own = null, grab = null, carry = 0, root = null, last = null, flat = false;
  addEventListener('keydown', (e) => { if (e.isTrusted) used = false; }); addEventListener('pointerdown', () => { used = false; }); addEventListener('pointermove', (e) => { last = { x: e.clientX, y: e.clientY }; });
  const hide = () => { ring.hidden = true; grab = null; }, box = (el) => (flat ? el.getBoundingClientRect() : boxOf(el)), live = (el) => el && root.contains(el) && !el.disabled;
  const under = (q) => { const el = document.elementFromPoint(q.x, q.y)?.closest(PRESS); return live(el) ? el : null; };
  const scrolls = (el) => { for (let e = el; e && root.contains(e); e = e.parentElement) if (e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return e; return null; }, roll = () => scrolls(document.elementFromPoint(p.x, p.y)) ?? scrolls(root.querySelector('.tall,.card')) ?? scrolls(root);
  /** The closest control somebody can really see and press, and the point in it. */
  const near = (reach) => { const L = [...root.querySelectorAll(PRESS)].filter((e) => !e.disabled && e.offsetParent !== null).map((e) => [e, box(e)]).map(([e, a]) => [away(p, a), e, a]).filter(([d]) => d <= reach).sort((a, b) => a[0] - b[0]); for (const [, el, a] of L.slice(0, 6)) { const to = inside(p, a); if (under(to) === el) return { el, to }; } return null; };
  const focus = (el) => { own = el ?? null; const was = document.activeElement; if (el) { if (el !== was) el.focus({ preventScroll: true }); } else if (root.contains(was)) was.blur(); };
  /** What is under the cursor lights up; the gap between two buttons belongs to the closer one. */
  const look = () => focus(under(p) ?? near(9 * UI.menu)?.el);
  const scroll = (S, px) => { if (!S) return; carry += px; const n = Math.trunc(carry); carry -= n; S.scrollTop += n; };
  /** A slider: where its knob stands, and the value under the cursor. */
  const knob = (el) => { const a = box(el), lo = +(el.min || 0), hi = +(el.max || 100), pad = (a.bottom - a.top) / 2; return { a, lo, hi, from: a.left + pad, room: Math.max(1, a.right - a.left - pad * 2) }; };
  const slide = (el) => { const { lo, hi, from, room } = knob(el), was = el.value; el.value = lo + (hi - lo) * Math.max(0, Math.min(1, (p.x - from) / room)); if (el.value !== was) el.dispatchEvent(new Event('input', { bubbles: true })); };
  const restAt = (el) => { if (el.type !== 'range') return restOn(box(el), UI.menu); const { a, lo, hi, from, room } = knob(el); return { x: from + (room * (el.value - lo)) / (hi - lo || 1), y: (a.top + a.bottom) / 2 }; };
  return {
    /** Has the stick the cursor, so that drawing a page again leaves it where it is? */
    get free() { return used && free && !ring.hidden; },
    /** Once a frame, before the menu reads m. Takes out of m what the cursor has dealt with. where: the page that is up. zoomed: is it drawn with the zoom of the menus? */
    frame(m, dt, { on, where, zoomed = true, mouse, pace = 1 }) {
      if (!on) { own = null; return hide(); } if (where !== root) { root = where; own = null; } flat = !zoomed; if (m.pad || m.pointer || m.scroll) used = true; if (mouse && !m.pointer) return hide(); if (!used) return hide();
      const w = innerWidth, h = innerHeight; let el = root.contains(document.activeElement) && document.activeElement !== root ? document.activeElement : null, first = ring.hidden;
      if (mouse) { useMouse(false); p = last ?? p; free = true; } if (first && (!p || !mouse)) { p = el ? restAt(el) : p ?? { x: w / 2, y: h / 2 }; free = mouse || (free && !el); } p = { x: Math.min(w - 1, p.x), y: Math.min(h - 1, p.y) };
      if (own && !own.isConnected) own = null; if (el && el !== own) { if (!(free && away(p, box(el)) < 9 * UI.menu)) free = false; own = el; }   // the page put the highlight somewhere else: go there
      const steps = m.up || m.down || m.left || m.right;
      if (m.pointer) {
        free = true; const d = drive(m.pointer), S = grab ? null : roll(); p = movePointer(p, m.pointer, dt, w, h, pace * (own ? OVER : 1)); m.up = m.down = m.left = m.right = false; m.push = 0;
        if (S && d.y) { const a = box(S), top = Math.max(0, a.top), low = Math.min(h, a.bottom), band = (low - top) * 0.12, more = d.y > 0 ? S.scrollTop + S.clientHeight < S.scrollHeight - 1 : S.scrollTop > 0; if (more && p.x > a.left && p.x < a.right && (d.y > 0 ? p.y > low - band : p.y < top + band)) { scroll(S, (d.y * dt * h * 1.1 * pace) / (flat ? 1 : UI.menu)); p.y = Math.max(top + band * 0.4, Math.min(low - band * 0.4, p.y)); } }   // leaning on the edge of a long list scrolls it
        if (!grab) look();
      } else if (steps) { if (!el) { const n = near(Infinity); if (n) { focus(n.el); n.el.scrollIntoView({ block: 'nearest' }); m.up = m.down = m.left = m.right = false; } } free = false; }
      else if (free && !grab) { if (!under(p)) { const n = near(46 * UI.menu); if (n) p = glide(p, n.to, dt); } look(); }
      if (m.scroll) { free = true; scroll(roll(), (m.scroll * dt * h) / (flat ? 1 : UI.menu)); m.scroll = 0; look(); }   // what stands still is the cursor, and the list moves under it
      if (!free && own) p = first ? restAt(own) : glide(p, restAt(own), dt);
      if (grab && (!m.hold || !grab.isConnected)) grab = null; if (m.ok && free) { if (!own) m.ok = false; else if (own.type === 'range') { grab = own; m.ok = false; } } if (grab) slide(grab);
      ring.hidden = !free && !own; ring.style.left = `${p.x}px`; ring.style.top = `${p.y}px`; ring.style.setProperty('--k', UI.menu); ring.classList.toggle('on', !!own); ring.classList.toggle('down', !!m.hold && !!own);
    },
  };
}
