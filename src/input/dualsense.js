// The adaptive triggers and the light bar of the DualSense, through WebHID. The Gamepad API cannot reach them, so the player gives permission once, with a real click.
// Everything here fails quietly: without WebHID, without permission or without the right controller, the game plays as it always did.
//   Report layout: hid-playstation in the Linux kernel. Trigger effects: Nielk1's public notes on the official ones.
const SONY = 0x054c, PADS = [0x0ce6, 0x0df2], USB = 0x02, BLUE = 0x31, PULL_RIGHT = 0x04, PULL_LEFT = 0x08, AT_RIGHT = 10, AT_LEFT = 21, COMMON = 47;
const LIGHT_ON = 0x04, LIGHT_RESET = 0x08, LIGHT_SETUP = 0x02, AT_FLAG2 = 38, AT_SETUP = 41, AT_LIGHT = 44, SETTLED = 11000;   // SETTLED: a controller that has just joined over Bluetooth plays a light show of its own for about ten seconds
const lim = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));

// ---------- effects: eleven bytes each. Places along the pull run from 0 (let go) to 9 (all the way), forces from 0 to 8.
const OFF = Object.freeze([0x05, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
/** One force for each of the ten places. hz: shake at that speed instead of pushing back. */
function zones(force, hz = 0) {
  let on = 0, bits = 0; force.forEach((f, i) => { const n = lim(f, 0, 8); if (n) { on |= 1 << i; bits += (n - 1) * 2 ** (3 * i); } }); if (!on) return OFF;
  const e = [hz ? 0x26 : 0x21, on & 255, on >> 8, bits % 256, Math.floor(bits / 256) % 256, Math.floor(bits / 65536) % 256, Math.floor(bits / 16777216) % 256, 0, 0, hz ? lim(hz, 1, 255) : 0, 0]; return e;
}
export const FX = {
  off: () => OFF,
  /** Pushes back from one place on, a little or a lot harder towards the end. */
  push: (from, f0, f1 = f0) => zones(Array.from({ length: 10 }, (_, i) => (i < from ? 0 : f0 + ((f1 - f0) * (i - from)) / Math.max(1, 9 - from)))),
  /** Shakes from one place on. */
  buzz: (from, force, hz) => (force < 0.5 ? OFF : zones(Array.from({ length: 10 }, (_, i) => (i < from ? 0 : force)), hz)),
  /** A trigger that gives way with a snap. */
  snap: (from, to, force) => { const a = lim(from, 2, 7), b = lim(to, a + 1, 8), f = lim(force, 0, 8), on = (1 << a) | (1 << b); return f ? [0x25, on & 255, on >> 8, f - 1, 0, 0, 0, 0, 0, 0, 0] : OFF; },
};

// ---------- light
/** What the light bar shows while no player's color is asked for: a faint blue. */
export const CALM = Object.freeze([0, 0, 64]);
/** '#rrggbb' as the lamps need it. They mix light, not paint: sent as it is, every color would come out pale. Dark feathers keep their hue and still glow. */
export function glowOf(color) {
  const m = /^#?([0-9a-f]{6})$/i.exec(color ?? ''); if (!m) return null; const c = [0, 2, 4].map((i) => (parseInt(m[1].slice(i, i + 2), 16) / 255) ** 2.2), top = Math.max(...c);
  return top < 0.002 ? [40, 40, 40] : c.map((v) => Math.round((200 * v) / top));
}

// ---------- reports
const TABLE = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; return c >>> 0; });
export const crc32 = (bytes) => { let c = 0xffffffff; for (const b of bytes) c = TABLE[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/** What to send, without the report's own number. Only the triggers are marked as changed, and the light bar when there is something for it, so rumble and sound stay with the browser.
 *  light: [red, green, blue]. wake: 1 or 2, the two ways to end a Bluetooth controller's own light show before it takes a color. */
export function report(left, right, { blue = false, seq = 0, size = COMMON, light = null, wake = 0 } = {}) {
  const common = new Uint8Array(Math.max(COMMON, blue ? COMMON : size)); common[0] = PULL_RIGHT | PULL_LEFT; common.set(right, AT_RIGHT); common.set(left, AT_LEFT);
  if (light) { common[1] |= LIGHT_ON; common.set(light, AT_LIGHT); } if (wake === 1) { common[AT_FLAG2] = LIGHT_SETUP; common[AT_SETUP] = 2; } if (wake === 2) common[1] |= LIGHT_RESET; if (!blue) return { id: USB, data: common };
  const data = new Uint8Array(77); data[0] = (seq & 15) << 4; data[1] = 0x10; data.set(common.subarray(0, COMMON), 2); const sum = crc32([0xa2, BLUE, ...data.subarray(0, 73)]); for (let i = 0; i < 4; i++) data[73 + i] = (sum >>> (8 * i)) & 255; return { id: BLUE, data };
}
/** Sticks and triggers as the controller itself reports them, -1 to 1 and 0 to 1. Used to tell two of the same controller apart. */
export function readSticks(id, view) {
  const at = id === BLUE ? 1 : 0, short = id === 1 && view.byteLength < 20; if ((id !== 1 && id !== BLUE) || view.byteLength < at + 9) return null; const s = (i) => (view.getUint8(at + i) - 127.5) / 127.5, t = (i) => view.getUint8(at + i) / 255;
  return [s(0), s(1), s(2), s(3), short ? t(7) : t(4), short ? t(8) : t(5)];
}
/** Which controller is being held like this? pads: [[seat, sticks]]. null while nobody is doing anything tell-tale. */
export function sameHands(sticks, pads) {
  if (!sticks || sticks.reduce((n, v) => n + Math.abs(v), 0) < 0.6) return null; const by = pads.map(([seat, q]) => [seat, q.reduce((n, v, i) => n + Math.abs(v - sticks[i]), 0)]).sort((a, b) => a[1] - b[1]);
  return by.length && by[0][1] < 0.35 && (by.length < 2 || by[1][1] > 0.6) ? by[0][0] : null;
}

const same = (a, b) => a && a.every((v, i) => v === b[i]);
export class Triggers {
  /** input: the InputManager. hid: navigator.hid, or nothing where the browser has none. */
  constructor(input, hid = globalThis.navigator?.hid) {
    this.input = input; this.hid = hid; this.list = []; this.level = 1; this.glow = true; this.note = ''; this.onChange = () => {}; if (!hid) return;
    hid.addEventListener?.('connect', () => this.look()); hid.addEventListener?.('disconnect', (e) => { this.list = this.list.filter((d) => d.dev !== e.device); this.onChange(); }); this.look();
  }
  get able() { return !!this.hid; }
  /** Seats that hold a DualSense, and how many of those can be reached. */
  seats() { return this.input.slots.flatMap((s, i) => (s.index >= 0 && /^DualSense/.test(s.model) ? [i] : [])); }
  get on() { return this.list.length; }
  /** Controllers allowed earlier need no second click. */
  async look() { try { for (const d of await this.hid.getDevices()) await this.open(d); } catch { /* none, then */ } }
  /** Has to come straight from a mouse click or a key: browsers ignore controller buttons here. */
  async ask() {
    if (!this.hid) return false; this.note = '';
    try { for (const d of await this.hid.requestDevice({ filters: PADS.map((productId) => ({ vendorId: SONY, productId })) })) await this.open(d, true); if (!this.on && !this.note) this.note = 'No controller was chosen.'; }
    catch (e) { this.note = e?.name === 'SecurityError' ? 'The browser only allows this from a mouse click or the Enter key.' : 'The browser would not open the list of controllers.'; }
    this.onChange(); return this.on > 0;
  }
  async open(dev, loud = false) {
    if (dev.vendorId !== SONY || !PADS.includes(dev.productId) || this.list.some((d) => d.dev === dev)) return; const outs = (dev.collections ?? []).flatMap((c) => c.outputReports ?? []); if (dev.collections?.length && !outs.length) return;
    try { if (!dev.opened) await dev.open(); } catch { if (loud) this.note = 'The system would not let the browser open the controller. On Linux, install the package steam-devices, then plug the controller in again.'; return; } if (this.list.some((d) => d.dev === dev)) return;
    const blue = outs.some((r) => r.reportId === BLUE), out = outs.find((r) => r.reportId === USB), size = (out?.items ?? []).reduce((n, i) => n + (i.reportSize * i.reportCount) / 8, 0), d = { dev, blue, size: Math.min(63, size || COMMON), seq: 0, seat: -1, pad: -1, light: null, wake: blue ? 1 : 0, again: blue ? performance.now() + SETTLED : Infinity, sure: false, left: OFF, right: OFF, busy: false, next: 0 };
    d.hear = (e) => { d.sticks = readSticks(e.reportId, e.data); }; this.list.push(d); this.pull(d, FX.push(2, 5, 8), FX.push(2, 5, 8)); d.hello = performance.now() + 700; this.onChange();
  }
  /** Who holds which controller. With one there is nothing to decide; with more, whoever moves a stick gives it away. */
  pair(pads) {
    const seats = this.seats(); for (const d of this.list) { if (d.sure && pads[d.pad]) { d.seat = this.input.slots.findIndex((s) => s.index === d.pad); continue; } if (d.sure || !seats.includes(d.seat)) { d.seat = -1; d.sure = false; } }   // a known controller keeps its player's seat, also when seats are swapped
    const open = this.list.filter((d) => !d.sure); if (seats.length < 2 && this.list.length < 2) { if (open[0] && seats.length) Object.assign(open[0], { seat: seats[0], sure: false }); return; }
    for (const d of open) {
      if (!d.ears) { d.ears = true; d.dev.addEventListener('inputreport', d.hear); } const seat = sameHands(d.sticks, seats.filter((i) => !this.list.some((o) => o.sure && o.seat === i)).map((i) => { const p = pads[this.input.slots[i].index]; return [i, p ? [...[0, 1, 2, 3].map((k) => p.axes[k] ?? 0), p.buttons[6]?.value ?? 0, p.buttons[7]?.value ?? 0] : Array(6).fill(9)]; }));
      if (seat !== null) { for (const o of this.list) if (o !== d && o.seat === seat) o.seat = -1; Object.assign(d, { seat, pad: this.input.slots[seat].index, sure: true, ears: false }); d.dev.removeEventListener('inputreport', d.hear); }
    }
  }
  /** wants: for each seat [left, right] effects, or nothing for both at rest. lights: for each seat a color from glowOf. Called once a frame; only changes are sent. */
  frame(wants, pads = [], lights = null) {
    if (!this.list.length) return; this.pair(pads ?? []); const now = performance.now();
    for (const d of this.list) { if (d.hello > now) continue; if (now > d.again) { d.again = Infinity; d.wake = 2; } const w = (this.level > 0 && d.seat >= 0 && wants?.[d.seat]) || [OFF, OFF]; this.pull(d, w[0] ?? OFF, w[1] ?? OFF, now, this.glow ? lights?.[d.seat] ?? null : d.light && CALM); }
  }
  /** light: null leaves the light bar as it is. */
  pull(d, left, right, now = performance.now(), light = null) {
    const wake = d.wake; if (wake || same(d.light, light ?? d.light)) light = null; if ((same(d.left, left) && same(d.right, right) && !light && !wake) || d.busy || now < d.next) return; d.left = left; d.right = right; if (light) d.light = light; if (wake) { d.wake = 0; d.light = null; } d.busy = true; d.next = now + 12; const r = report(left, right, { blue: d.blue, seq: d.seq++, size: d.size, light, wake });
    d.dev.sendReport(r.id, r.data).then(() => { d.busy = false; }, () => { d.busy = false; d.left = d.right = null; if (light) d.light = null; if (wake) d.wake = wake; if (!d.dev.opened) { this.list = this.list.filter((o) => o !== d); this.onChange(); } });
  }
  /** Let go of everything, whatever was last sent. For when the page closes. */
  rest() { for (const d of this.list) { const r = report(OFF, OFF, { blue: d.blue, seq: d.seq++, size: d.size, light: d.light && CALM }); d.left = d.right = OFF; d.dev.sendReport(r.id, r.data).catch(() => {}); } }
}
