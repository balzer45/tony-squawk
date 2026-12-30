// Force feedback for racing wheels. Browsers have no word for it, but Chrome and Edge can hand messages straight to a USB device once the player has allowed it. Two languages:
// Logitech's classic wheels know short messages of their own. Most others (Moza, PXN and many direct drive wheels) speak the standard one, USB PID, usage page 0x0F: the wheel itself
// describes which reports it takes, one constant force is made in its memory, and from then on only its strength is sent.
import { clamp } from '../core/math.js';
import { hasRim, forceError, rimForce, retryRim, nativeId } from './rim.js';
import { hearUsb } from './usb.js';

const LOGI = [0xc24f, 0xc29b, 0xc299, 0xc29a, 0xc260, 0xc267], P = (u) => 0x0f0000 | u, HOLD = 1000, AGAIN = 400;   // HOLD: a force dies by itself after this many ms, so a frozen window never leaves a wheel pulling
export const STRENGTHS = { off: ['Off', 'The wheel turns freely', 0], light: ['Light (30%)', 'For strong direct drive wheels, and a safe start', 0.3], medium: ['Medium (60%)', 'Balanced weight for most wheels', 0.6], strong: ['Strong (100%)', 'Full wheel torque. Hold with both hands', 1] };
export const DAMPING = { off: ['Minimal', 'Very lively wheel, almost no smoothing', 0.2], low: ['Low', 'Light resistance, quick self-centering', 0.4], medium: ['Medium', 'Steady on straights, stops direct drive oscillation', 0.6], high: ['High', 'Heavy, calm wheel for strong direct drive bases', 0.85] };
export const ROAD_FX = { off: ['Off', 'Pure steering torque only, no curb or bump jolts', 0], low: ['Low', 'Subtle curbs and surface feel', 0.45], medium: ['Medium', 'Clear curbs, gravel, and tire scrub', 0.85], high: ['High', 'Strong curbs, bumps, and impact kicks', 1.25] };
export const MIN_FORCE = { off: ['Off (Direct Drive)', 'Best for Moza and direct drive wheels: no center jolt', 0], low: ['Low (3%)', 'Gentle boost for belt-driven wheels', 0.03], medium: ['Medium (6%)', 'Helps gear-driven wheels (Logitech) feel light forces', 0.06], high: ['High (10%)', 'Stronger low-force boost for heavy gear wheels', 0.1] };

// ---------- the wheel's own description
/** Every field of a report: [{ item, at, n }], at: its first bit. Of several places that describe the same report, the most complete one counts. */
function layouts(collections, kind) {
  const best = new Map(), walk = (c) => { for (const r of c[kind] ?? []) { let at = 0; const f = []; for (const item of r.items ?? []) { mend(item); f.push({ item, at, n: item.reportCount }); at += item.reportSize * item.reportCount; } if (at > (best.get(r.reportId)?.bits ?? 0)) best.set(r.reportId, { id: r.reportId, bits: at, fields: f }); } for (const k of c.children ?? []) walk(k); };
  for (const c of collections ?? []) walk(c); return [...best.values()];
}
const WINDOWS = typeof navigator !== 'undefined' && /windows/i.test(navigator.userAgent ?? '');
/* The order USB PID says these choices come in. Chrome on Windows cannot read the real description and mixes them up, which sends the wrong effect and leaves the motor silent. */
const SPEC_ORDER = [[0x26, 0x27, 0x30, 0x31, 0x32, 0x33, 0x34, 0x40, 0x41, 0x42, 0x43], [0x79, 0x7a, 0x7b], [0x8c, 0x8d, 0x8e], [0x97, 0x98, 0x99, 0x9a, 0x9b, 0x9c]].map((L) => L.map(P));
function mend(item) {
  if (!item.isConstant && item.logicalMinimum === 0 && item.logicalMaximum === 0) item.logicalMaximum = 2 ** item.reportSize - 1;   /* a flag that says 0..0 means one bit */
  if (WINDOWS && item.isArray && Array.isArray(item.usages)) for (const order of SPEC_ORDER) { const have = item.usages.filter((u) => order.includes(u)); if (have.length >= 2 && have.every((u, i) => u === order[i])) continue; if (have.length === item.usages.length && have.length >= 2 && order.slice(0, have.length).every((u) => have.includes(u))) { const fixed = [...item.usages].sort((a, b) => order.indexOf(a) - order.indexOf(b)); if (fixed.some((u, i) => u !== item.usages[i])) item.usages = fixed; break; } }
  return item;
}
const nth = (item, u) => { if (item.isConstant) return -1; if (item.isRange) return u >= item.usageMinimum && u <= item.usageMaximum ? u - item.usageMinimum : -1; return (item.usages ?? []).indexOf(u); };
/** Where a usage is: a value of its own ({ at, item }), or one of the words a list may say ({ at, item, word }). */
function spot(rep, u, fits = () => true) { for (const { item, at } of rep.fields) { const i = nth(item, u); if (i < 0 || !fits(item)) continue; return item.isArray ? { item, at, word: i + item.logicalMinimum } : { item, at: at + i * item.reportSize }; } return null; }
const has = (rep, ...us) => us.every((u) => spot(rep, P(u))), put = (bytes, at, size, v) => { let n = BigInt.asUintN(size, BigInt(Math.round(v))); for (let i = 0; i < size; i++, n >>= 1n) if (n & 1n) bytes[(at + i) >> 3] |= 1 << ((at + i) & 7); }, take = (view, at, size) => { let v = 0; for (let i = 0; i < size; i++) if ((view.getUint8((at + i) >> 3) >> ((at + i) & 7)) & 1) v += 2 ** i; return v; };
const most = (item) => item.logicalMaximum, fit = (item, v) => clamp(v, item.logicalMinimum, item.logicalMaximum);
/** What a wheel needs to understand, or null when it does not speak the standard language. */
export function readPID(collections) {
  const out = layouts(collections, 'outputReports'), feat = layouts(collections, 'featureReports'), pick = (L, ...us) => L.find((r) => has(r, ...us)); const effect = out.find((r) => has(r, 0x22, 0x26, 0x50)), level = out.find((r) => has(r, 0x22, 0x70) && !has(r, 0x72) && !has(r, 0x71)), play = pick(out, 0x22, 0x79); if (!effect || !level || !play) return null;
  const either = (u) => { const o = pick(out, u); if (o) return { rep: o }; const f = pick(feat, u); return f ? { rep: f, feature: true } : null; }; return { effect, level, play, create: pick(feat, 0x26) ?? null, loaded: pick(feat, 0x22, 0x8c) ?? null, control: either(0x97), gain: either(0x7e) };
}
/** Bytes for a report: set is a list of [usage, value, fits]. A word from a list says itself. */
function fill(rep, set) { const b = new Uint8Array(Math.ceil(rep.bits / 8)); for (const [u, v, fits] of set) { const s = spot(rep, u, fits); if (!s) continue; const val = s.word ?? (typeof v === 'function' ? v(s.item) : v); put(b, s.at, s.item.reportSize, fit(s.item, val)); } return b; }
const ms = (t) => (item) => { let v = t; for (let e = item.unitExponent || -3; e < -3; e++) v *= 10; for (let e = item.unitExponent || -3; e > -3; e--) v /= 10; return v; };

// ---------- the two kinds of wheel. Both: start(), level(-1 to 1, positive pulls right), stop()
export class PidWheel {
  constructor(dev, spec = readPID(dev.collections)) { this.dev = dev; this.spec = spec; this.block = 1; this.begun = -1e9; }
  send(rep, set, feature) { return feature ? this.dev.sendFeatureReport(rep.id, fill(rep, set)) : this.dev.sendReport(rep.id, fill(rep, set)); }
  tell(u) { const c = this.spec.control; return c ? this.send(c.rep, [[P(u), 1]], c.feature) : null; }
  async start() {
    const S = this.spec, wide = (i) => i.reportSize >= 8, bit = (i) => i.reportSize === 1; await this.tell(0x9a); await this.tell(0x99); await this.tell(0x97); if (S.gain) await this.send(S.gain.rep, [[P(0x7e), most]], S.gain.feature);
    if (S.create && S.loaded) { await this.send(S.create, [[P(0x26), 1]], true); this.block = await this.asked(); }
    await this.send(S.effect, [[P(0x22), this.block], [P(0x26), 1], [P(0x50), ms(HOLD)], [P(0x52), most], [P(0x53), 0], [P(0x54), 0], [P(0x51), 0], [P(0xa7), 0], [P(0x56), 1, bit], ...[0x0a0001, 0x010030].map((u) => [u, (i) => i.logicalMinimum + (i.logicalMaximum - i.logicalMinimum) / 4, wide])]); await this.level(0, 0);
  }
  /** The wheel says where in its memory the force lies. It may need a moment. */
  async asked() {
    const L = this.spec.loaded, need = Math.ceil(L.bits / 8), at = spot(L, P(0x22)); for (let i = 0; i < 40; i++) { const v = await this.dev.receiveFeatureReport(L.id), b = new DataView(v.buffer, v.byteOffset + (L.id && v.byteLength > need - 1 && v.getUint8(0) === L.id ? 1 : 0)); if (b.byteLength >= need) { const is = (u) => { const w = spot(L, P(u)); return !!w && take(b, w.at, w.item.reportSize) === (w.word ?? 1); }; if (is(0x8c)) return take(b, at.at, at.item.reportSize); if (is(0x8d) || is(0x8e)) throw new Error('full'); } await new Promise((ok) => setTimeout(ok, 5)); } throw new Error('no answer');
  }
  async level(f, now) { const S = this.spec; await this.send(S.level, [[P(0x22), this.block], [P(0x70), (i) => (i.logicalMinimum < 0 ? (f < 0 ? -f * i.logicalMinimum : f * i.logicalMaximum) : i.logicalMinimum + ((f + 1) / 2) * (i.logicalMaximum - i.logicalMinimum))]]); if (now - this.begun >= AGAIN || now < this.begun) { this.begun = now; await this.send(S.play, [[P(0x22), this.block], [P(0x79), 1], [P(0x7c), 1]]); } }
  async stop() { await this.level(0, this.begun); await this.send(this.spec.play, [[P(0x22), this.block], [P(0x7b), 1], [P(0x7c), 0]]); this.begun = -1e9; }
}
export class LogiWheel {
  constructor(dev, degrees = 900) { this.dev = dev; this.degrees = degrees; }
  send(...b) { return this.dev.sendReport(0, new Uint8Array([...b, 0, 0, 0, 0, 0, 0, 0].slice(0, 7))); }
  async start() { await this.send(0xf5); const r = Math.min(900, this.degrees); await this.send(0xf8, 0x81, r & 255, r >> 8); }
  level(f) { return this.send(0x11, 0x08, Math.round(128 - f * 127), 0x80); }
  stop() { return this.send(0x13); }
}

// ---------- which force a car gives
const softClip = (x) => { const a = Math.abs(x); return a <= 0.8 ? x : Math.sign(x) * (0.8 + 0.2 * Math.tanh((a - 0.8) / 0.2)); };
/** What the front tires do to the steering wheel, -1 to 1. turned: how far, 1 is 450 degrees to the right, spin: how fast, in the same measure per second.
 * Modeled after modern sim racing FFB (iRacing / ACC / AMS2): speed-gated self-aligning torque with smooth progressive center,
 * configurable dynamic damping to prevent direct-drive oscillation, separate road/curb gain, optional smooth minimum force (off by default for DD), and soft-clipping. */
export function forceOf(b, turned, spin, kind, road = 0, loose = 0, cfg = {}) {
  const speedK = clamp((b.speed ?? 30) / 10, 0, 1);
  const slide = clamp(b.skid ?? 0, 0, 1), grip = (1 - 0.55 * slide) * (1 - 0.35 * loose);
  const pull = clamp(0.10 + Math.abs(b.lat ?? 0) * (kind === 'grand' ? 0.16 : 0.28), 0, 0.82) * grip * speedK;
  const dampK = DAMPING[cfg.damp]?.[2] ?? DAMPING.medium[2];
  const roadK = ROAD_FX[cfg.road]?.[2] ?? ROAD_FX.medium[2];
  const minK = MIN_FORCE[cfg.minForce]?.[2] ?? 0;
  const align = -Math.tanh(turned * 2.4) * pull;
  const damp = -clamp(spin * dampK, -0.55, 0.55);
  const base = align + damp;
  const lifted = minK > 0 ? base + Math.tanh(base / 0.04) * minK : base;
  const slip = slide > 0.35 ? Math.sin((b.at ?? 0) * 9) * 0.055 * slide * speedK : 0;
  return clamp(softClip(lifted + (road + slip) * roadK), -1, 1);
}

// ---------- the one wheel that is connected
const DIRECT = { level: rimForce, stop: () => rimForce(0) };
let on = null, name = '', maker = '', want = 0, now0 = 0, sent = -1e9, last = 0, busy = false, watch = null, nudging = false;
export const hasForce = () => hasRim() || (typeof navigator !== 'undefined' && (!!navigator.hid || !!globalThis.window?.mozaWheel));
export const forceName = () => hasRim() ? (forceError() ? '' : nativeId().startsWith('PXN') ? 'V10 Ultra DirectInput' : 'R3 DirectInput') : on === MOZA_SDK || on?.dev?.opened ? name : '';
class MozaSdkWheel { async start() {} level(f) { window.mozaWheel.force(f, Date.now()); } stop() { window.mozaWheel.stop(); } }
function useWheel(w) { on = w; name = w === DIRECT ? forceName() : w === MOZA_SDK ? 'Moza through its own SDK' : w.dev?.productName || 'your wheel'; maker = w === DIRECT ? nativeId() : w === MOZA_SDK ? '346e' : w.dev.vendorId.toString(16).padStart(4, '0'); want = last = 0; sent = -1e9; watch ??= setInterval(() => { if (on && !nudging && last && performance.now() - now0 > 300) restWheel(); }, 150); watch.unref?.(); }
const MOZA_SDK = new MozaSdkWheel();
const drop = () => { on = null; name = ''; }, kindOf = (d, degrees) => (d.vendorId === 0x046d && LOGI.includes(d.productId) ? new LogiWheel(d, degrees) : readPID(d.collections) ? new PidWheel(d) : null);
async function sdkFirst() { if (hasRim()) { restWheel(); retryRim(); useWheel(DIRECT); return true; } if (typeof window === 'undefined' || !window.mozaWheel) return false; try { if (await window.mozaWheel.available()) { restWheel(); useWheel(MOZA_SDK); return true; } } catch { /* no SDK here: USB is next */ } return false; }
async function take1(list, degrees) { const rank = (d) => readPID(d.collections) ? 0 : 1, order = [...list].sort((a, b) => rank(a) - rank(b)); let failed = 0;
  for (const d of order) { try { if (!d.opened) await d.open(); hearUsb(d); } catch { failed++; continue; }   /* Windows can refuse one interface of a wheel while another works; one refusal must not sink the rest */
  const w = kindOf(d, degrees); if (!w) continue; await w.start(); useWheel(w); return true; } if (order.length && failed === order.length) throw new Error('locked'); return false; }
/** Asks which wheel. Returns 'on', 'none' (nothing chosen), 'mute' (this one takes no force from a browser) or 'shut' (the computer does not let the browser in). */
export async function connectForce(degrees = 900) {
  try { if (await sdkFirst()) return 'on'; const list = await navigator.hid.requestDevice({ filters: [...LOGI.map((productId) => ({ vendorId: 0x046d, productId })), { vendorId: 0x346e }, { vendorId: 0x11ff }, { vendorId: 0x36e6 }, { usagePage: 1, usage: 4 }, { usagePage: 0x0f }] }); if (!list.length) return 'none'; restWheel(); return (await take1(list, degrees)) ? 'on' : 'mute'; } catch { drop(); return 'shut'; }
}
/** A wheel allowed earlier comes back by itself. */
export async function resumeForce(degrees = 900) { if (on === DIRECT && !hasRim()) drop(); if ((on && (on === DIRECT || !hasRim())) || busy) return; if (hasRim() && await sdkFirst()) return; if (!hasForce() || !globalThis.navigator?.hid) return; busy = true; try { await take1(await navigator.hid.getDevices(), degrees); } catch { drop(); } finally { busy = false; } }
async function out(f, t) { if (busy || !on) return; busy = true; try { sent = t; last = f; await on.level(f, t); } catch { drop(); } finally { busy = false; } }
/** f: -1 pulls left, 1 pulls right. id: the pad the turning came from, so one player's wheel never feels another's car. It changes at most by a quarter of its reach per message, so nothing jerks out of a hand. */
export function pushWheel(f, { id = '', strength = 'medium', flip = false } = {}, t = performance.now()) { const said = /vendor:\s*([0-9a-f]{4})/i.exec(id)?.[1] ?? /\b([0-9a-f]{4})-[0-9a-f]{4}/i.exec(id)?.[1]; if (hasRim() && id === nativeId() && (on !== DIRECT || maker !== id)) { restWheel(); useWheel(DIRECT); } if (on === DIRECT && (id !== nativeId() || !hasRim() || forceError())) return; if (!on || nudging || (on !== DIRECT && said && said !== maker)) return;   /* a name without a maker number (Windows often drops it) must not be refused */ if (!Number.isFinite(f) || strength === "off" || (typeof document !== "undefined" && document.hidden)) { if (last) restWheel(); return; } want = clamp(f, -1, 1) * (STRENGTHS[strength] ?? STRENGTHS.medium)[2] * (flip ? -1 : 1); now0 = t; if (t - sent < 8 || busy) return; const next = last + clamp(want - last, -0.25, 0.25); if (Math.abs(next - last) < 0.002 && t - sent < (on === DIRECT ? 60 : 200)) return; out(next, t); }
export function restWheel() { want = 0; const w = on; last = 0; if (w) (async () => { for (let i = 0; busy && i < 50; i++) await new Promise((ok) => setTimeout(ok, 4)); try { await w.stop(); } catch { if (on === w) drop(); } })(); }
/** Which way is right? A soft push that grows until the wheel moves tells it. Returns true when its directions are swapped, false when not, null when it did not move. */
export async function feelOut(turns = () => [...(navigator.getGamepads?.() ?? [])].filter((p) => p?.id.toLowerCase().includes(maker)).map((p) => p.axes[0])) {   // pedals and shifters of the same maker may be devices of their own, so all are watched
  if (!on || nudging) return null; nudging = true; const at = turns(); let got = null;
  try { for (let i = 1; at.length && i <= 75 && on && got === null; i++) { await out(Math.min(0.3, i * 0.004), performance.now()); await new Promise((ok) => setTimeout(ok, 16)); const d = turns().map((v, k) => v - (at[k] ?? v)).reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0); if (Math.abs(d) > 0.008) got = d < 0; } } finally { nudging = false; restWheel(); } return got;
}
