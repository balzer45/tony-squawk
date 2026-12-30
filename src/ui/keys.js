// A keyboard on the screen, for whoever holds a controller. It writes into an ordinary text field, so a real keyboard goes on working next to it.
import { familyOf, padWords } from '../input/pads.js';
const LETTERS = ['1234567890', 'qwertyuiop', "asdfghjkl'", 'zxcvbnm,.?'], SIGNS = ['1234567890', '!?.,:;-_/@', '()&+=*"\'#%', '$~[]<>^|\\`'];
export const COLS = 10, isText = (el) => el?.tagName === 'INPUT' && ['', 'text', 'password', 'url', null, undefined].includes(el.getAttribute?.('type')) && !el.disabled && !el.readOnly;
/** Which key is where. Every row is ten wide: { k: what it does, t: what it says, at, w }. */
export function rowsOf(signs, send) { return [...(signs ? SIGNS : LETTERS).map((r) => [...r].map((c, i) => ({ k: 'type', t: c, at: i, w: 1 }))), [['caps', 'Capitals'], ['signs', signs ? 'Letters' : 'Signs'], ['space', 'Space'], ['del', 'Delete'], ['send', send]].map(([k, t], i) => ({ k, t, at: i * 2, w: 2 }))]; }
/** From one key to the next one in a direction. Past an edge it comes back in on the other side. */
export function step(rows, [r, c], dx, dy) { if (dx) return [r, (c + dx + rows[r].length) % rows[r].length]; const from = rows[r][c], mid = from.at + (from.w - 1) / 2, to = (r + dy + rows.length) % rows.length, i = rows[to].findIndex((q) => mid >= q.at && mid < q.at + q.w); return [to, Math.max(0, i)]; }
/** A capital at the start and after a full stop. */
export const starts = (text) => !text || /[.!?]\s+$/.test(text);
/** What the pad does this frame: every press once, directions and delete again and again while they are held. */
export class Repeat {
  constructor() { this.was = null; this.t = {}; }
  read(p, dt, swap = false) {
    const x = p.dl ? -1 : p.dr ? 1 : p.du || p.dd ? 0 : Math.abs(p.mx ?? 0) > 0.6 && Math.abs(p.mx) >= Math.abs(p.my ?? 0) ? Math.sign(p.mx) : 0, y = p.du ? -1 : p.dd ? 1 : x ? 0 : Math.abs(p.my ?? 0) > 0.6 ? -Math.sign(p.my) : 0;
    const now = { left: x < 0, right: x > 0, up: y < 0, down: y > 0, ok: !!(swap ? p.circle : p.jump), back: !!(swap ? p.jump : p.circle), del: !!p.sq, space: !!p.tri, caps: !!p.l1 && !p.du, send: !!p.r2 }, out = {};
    if (!this.was) { this.was = now; for (const k in now) this.t[k] = 1e9; return out; }   // whatever opened the keyboard is still held down
    for (const k in now) { if (!now[k]) this.t[k] = 0; else if (!this.was[k]) { out[k] = true; this.t[k] = 0.38; } else if (['left', 'right', 'up', 'down', 'del'].includes(k) && (this.t[k] -= dt) <= 0) { out[k] = true; this.t[k] = 0.085; } } this.was = now; return out;
  }
}
export function createKeys({ esc }) {
  const el = Object.assign(document.createElement('div'), { className: 'osk', hidden: true }); let field = null, o = {}, signs = false, caps = null, at = [1, 0], pad = new Repeat(), drawn = '', extra = -1; const kept = () => (extra >= 0 ? o.extras?.() ?? [] : []);
  const big = () => caps ?? starts(field.value), rows = () => rowsOf(signs, o.send ?? 'Done'), change = (v) => { field.value = v; field.setSelectionRange?.(v.length, v.length); field.scrollLeft = 1e5; field.dispatchEvent(new Event('input', { bubbles: true })); };
  const press = (q) => { const v = field.value; if (q.k === 'type' || q.k === 'space') { const c = q.k === 'space' ? ' ' : big() ? q.t.toUpperCase() : q.t; if (!(field.maxLength >= 0 && v.length + 1 > field.maxLength)) { change(v + c); if (caps === true && q.k === 'type' && !o.lock) caps = null; } } else if (q.k === 'del') change([...v].slice(0, -1).join('')); else if (q.k === 'caps') caps = !big(); else if (q.k === 'signs') signs = !signs; else if (q.k === 'send') end(true); };
  function end(sure) { const f = o.done, was = field; shut(); if (sure !== null && was?.isConnected) was.dispatchEvent(new Event('change', { bubbles: true })); f?.(sure); }
  function shut() { el.hidden = true; el.remove(); field?.removeAttribute('inputmode'); field = null; o = {}; drawn = ''; }
  function draw() {
    if (!field) return; const R = rows(), up = big(), shown = field.type === 'password' ? '•'.repeat(field.value.length) : field.value, key = `${signs}${up}${at}${extra}${o.loose ? shown : ''}`; if (key === drawn) return; drawn = key; const w = (n) => esc(padWords(n, o.family)), [ok, back] = o.swap ? ['Circle', 'Cross'] : ['Cross', 'Circle'];
    el.innerHTML = `${o.loose ? `<div class="osk-text">${esc(shown)}<i></i></div>` : ''}<div class="osk-keys">${R.map((r, y) => r.map((q, x) => `<button type="button" tabindex="-1" data-k="${y},${x}" class="${extra < 0 && y === at[0] && x === at[1] ? 'on' : ''}${q.w > 1 ? ' wide' : ''}${q.k === 'caps' && up ? ' set' : ''}" style="grid-column:${q.at + 1}/span ${q.w}">${esc(q.k === 'type' && up ? q.t.toUpperCase() : q.t)}</button>`).join('')).join('')}</div><div class="osk-help">${[[ok, 'type'], ['Square', 'delete'], ['Triangle', 'space'], ['L1', 'capitals'], ['R2', (o.send ?? 'Done').toLowerCase()], [back, o.leave ?? 'close']].map(([n, t]) => `<span><b>${w(n)}</b> ${esc(t)}</span>`).join('')}</div>`;
    const list = o.extras?.() ?? []; list.forEach((b, i) => b.classList.toggle('lit', i === extra));
  }
  el.addEventListener('pointerdown', (e) => e.preventDefault());   // the field keeps the caret
  el.addEventListener('click', (e) => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k || !field) return; at = k.split(',').map(Number); extra = -1; press(rows()[at[0]][at[1]]); draw(); });
  return {
    el, get on() { return !!field; }, get field() { return field; },
    /** field: where it writes. o: { parent, id of the pad, send: word on the last key, leave, loose: with the text above the keys, extras(): buttons below it, done(sure) }. */
    open(f, q = {}) { if (field === f) return; if (field) shut(); field = f; o = { ...q, family: familyOf(q.id ?? '') }; o.swap = q.loose && o.family === 'nintendo'; signs = false; caps = null; at = [1, 0]; extra = -1; pad = new Repeat(); f.setAttribute('inputmode', 'none'); el.classList.toggle('loose', !!q.loose); (q.parent ?? document.body).append(el); el.hidden = false; draw(); },
    shut() { if (field) shut(); },
    /** Once a frame, with what the controller does. */
    tick(p, dt) {
      if (!field) return; if (!field.isConnected) return shut(); const k = pad.read(p, dt, o.swap), R = rows(), list = o.extras?.() ?? []; if (extra >= list.length) extra = -1;
      const dx = k.left ? -1 : k.right ? 1 : 0, dy = k.up ? -1 : k.down ? 1 : 0; if (dy && list.length && ((extra < 0 && ((dy > 0 && at[0] === R.length - 1) || (dy < 0 && at[0] === 0))) || extra >= 0)) { if (extra < 0) extra = 0; else { extra = -1; at = [dy > 0 ? 0 : R.length - 1, 0]; } } else if (dx && extra >= 0) extra = (extra + dx + list.length) % list.length; else if (dx || dy) at = step(R, at, dx, dy);
      if (k.back) return end(false); if (k.del) press({ k: 'del' }); if (k.space) press({ k: 'space' }); if (k.caps) press({ k: 'caps' }); if (k.ok) { if (extra >= 0) list[extra]?.click(); else press(R[at[0]][at[1]]); } if (field && k.send) return end(true); draw();
    },
  };
}
