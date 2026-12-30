// Hearing a wheel's buttons straight from its USB reports, once the player has connected it for force feedback.
// The browser's gamepad list can miss buttons on some wheels; the wheel's own report still carries them. This adds only what the wheel says, and never takes a button away.
import { wheelOf } from './wheels.js';

const heard = new Set();
/** Where the button bits live, by report: [{ at, usages, range, size, words }]. Only real button fields count. */
export function buttonLayout(collections) {
  const out = new Map(), walk = (c) => { for (const r of c.inputReports ?? []) { let at = 0; const fields = []; for (const item of r.items ?? []) { const n = item.reportSize * item.reportCount; const page = item.usagePage ?? ((item.isRange ? item.usageMinimum : item.usages?.[0]) >>> 16); if (page === 9 && !item.isConstant) { if (item.isArray) fields.push({ at, size: item.reportSize, words: (item.usages ?? []).map(u => u & 65535), least: item.logicalMinimum ?? 0 }); else if (item.reportSize === 1) { const usages = item.isRange ? Array.from({ length: item.reportCount }, (_, i) => (item.usageMinimum & 65535) + i) : (item.usages ?? []).map(u => u & 65535); fields.push({ at, usages: usages.map(u => u <= 512 ? u : 0) }); } } at += n; } if (fields.length) out.set(r.reportId, fields); } for (const k of c.children ?? []) walk(k); };
  for (const c of collections ?? []) walk(c); return out;
}
const bit = (view, at) => at >= 0 && at < view.byteLength*8 ? (view.getUint8(at >> 3) >> (at & 7)) & 1 : 0;
/** One report from the wheel. Returns the button usages it says are down. */
export function reportButtons(fields, view) {
  const down = new Set();
  for (const f of fields) { if (f.words) { const v = (() => { let n = 0; for (let i = 0; i < f.size; i++) n += bit(view, f.at + i) * 2 ** i; return n; })(); const u = f.words[v - f.least]; if (u > 0 && u <= 512) down.add(u); } else f.usages.forEach((u, i) => { if (u && bit(view, f.at + i)) down.add(u); }); }
  return down;
}
/** Start listening on a device the player has already allowed. Safe to call more than once. */
export function hearUsb(dev) {
  if (!dev || heard.has(dev)) return; heard.add(dev); dev.__usb = { layout: buttonLayout(dev.collections), down: new Map() };
  dev.addEventListener?.('inputreport', (e) => { const L = dev.__usb.layout.get(e.reportId); if (L) dev.__usb.down.set(e.reportId, reportButtons(L, e.data)); });
}
export function forgetUsb() { heard.clear(); }
/** Does this gamepad name belong to that USB device? A maker number is enough; a product name works when Windows leaves the number out. */
function same(rawId, dev) {
  const id = rawId.toLowerCase(), hex = dev.vendorId?.toString(16).padStart(4, '0'), name = (dev.productName ?? '').trim().toLowerCase();
  if (hex && new RegExp(`vendor: ?0*${hex.replace(/^0+/, '')}(\\D|$)`).test(id)) return true;
  if (name && name.length > 2 && id.includes(name)) return true;
  return [...heard].length === 1 && !!wheelOf(rawId);
}
/** The raw pad, with whatever the wheel itself says is pressed added in. */
export function withUsb(raw) {
  if (!raw || raw.nativeWheel || !heard.size || !wheelOf(raw.id)) return raw;
  const dev = [...heard].find((d) => same(raw.id, d)); if (!dev?.__usb) return raw;
  let down = new Set(); for (const s of dev.__usb.down.values()) for (const u of s) down.add(u);
  if (!down.size) return raw;
  const buttons = Array.from({ length: Math.max(raw.buttons.length, ...down) }, (_, i) => raw.buttons[i] ? { pressed: raw.buttons[i].pressed, value: raw.buttons[i].value } : { pressed: false, value: 0 });
  for (const u of down) if (u > 0) buttons[u - 1] = { pressed: true, value: 1 };
  return { index: raw.index, id: raw.id, connected: raw.connected, mapping: raw.mapping, axes: raw.axes, buttons, vibrationActuator: raw.vibrationActuator, hapticActuators: raw.hapticActuators };
}
