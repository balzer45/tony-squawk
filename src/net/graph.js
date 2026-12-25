// Sends a running simulation to other computers as small changes. Both sides build the same game from the same recipe, number every object in it the
// same way, and from then on only what changed travels. Objects keep their identity, so models and effects tied to them never notice.
const SKIP = new Set(['human', 'ai', 'benched', 'mind', 'inp', 'events', 'S', 'track', 'game', 'rng', 'look', 'marks', 'held', 'nodes', 'boxes', 'zones', 'pads', 'posts', 'spawns', 'kits', 'cars', 'people', 'bench', 'mods']);
const plain = (v) => v !== null && typeof v === 'object' && !((ArrayBuffer.isView(v) && !(v instanceof Int8Array)) || v instanceof Map || v instanceof Set);
const send = (k, v) => !SKIP.has(k) && typeof v !== 'function' && v !== undefined && !(typeof v === 'object' && v !== null && !plain(v));
const keysOf = (o) => (o instanceof Int8Array ? Array.from(o, (_, i) => i) : Array.isArray(o) ? o.map((_, i) => i) : Object.keys(o));

/** Numbers everything reachable from the root in a fixed order. */
class Book {
  constructor(root) { this.ids = new WeakMap(); this.next = 1; this.first = []; const walk = (o) => { if (this.ids.has(o)) return; this.ids.set(o, this.next++); this.first.push(o); for (const k of keysOf(o)) if (send(k, o[k]) && plain(o[k])) walk(o[k]); }; walk(root); }
}
const round = (v) => (typeof v === 'number' ? (Number.isInteger(v) ? v : Number.isFinite(v) ? Math.round(v * 1e4) / 1e4 : v > 0 ? 1e99 : v < 0 ? -1e99 : 0) : v);

export class Teller {
  constructor(root) { this.root = root; this.book = new Book(root); this.last = new WeakMap(); for (const o of this.book.first) this.last.set(o, this.flat(o)); }
  id(o) { let i = this.book.ids.get(o); if (!i) { i = this.book.next++; this.book.ids.set(o, i); } return i; }
  flat(o) { const m = new Map(); for (const k of keysOf(o)) if (send(k, o[k])) m.set(String(k), plain(o[k]) ? { ref: o[k] } : round(o[k])); return m; }
  /** Everything that changed since last time: [[id, isArray length or null, { key: value | [id] }, [gone keys]], …] */
  diff() {
    const out = [], seen = new Set(), walk = (o) => {
      if (seen.has(o)) return; seen.add(o); const was = this.last.get(o), now = this.flat(o), set = {}; let n = 0, gone = null;
      for (const [k, v] of now) { const w = was?.get(k); if (v !== null && typeof v === 'object') { if (!was || w?.ref !== v.ref) { set[k] = [this.id(v.ref), Array.isArray(v.ref) ? 1 : 0]; n++; } } else if (!was || w !== v || !was.has(k)) { set[k] = v; n++; } }
      if (was) for (const k of was.keys()) if (!now.has(k)) (gone ??= []).push(k);
      if (n || gone || !was) { const row = [this.id(o), Array.isArray(o) ? o.length : -1, set]; if (gone) row.push(gone); out.push(row); this.last.set(o, now); }
      for (const v of now.values()) if (v !== null && typeof v === 'object') walk(v.ref);
    }; walk(this.root); return out;
  }
  /** Things that happen once, such as events: copied whole, with references kept for objects the other side already has. */
  copy(v, deep = 0) { if (!plain(v)) return typeof v === 'object' && v !== null ? null : round(v); const i = this.book.ids.get(v); if (i) return { $: i }; if (deep > 4) return null; return Array.isArray(v) ? v.map((x) => this.copy(x, deep + 1)) : Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x !== 'function' && x !== undefined).map(([k, x]) => [k, this.copy(x, deep + 1)])); }
}

export class Listener {
  constructor(root) { this.at = new Map(); const b = new Book(root); for (const o of b.first) this.at.set(b.ids.get(o), o); }
  get(id, isArray) { let o = this.at.get(id); if (!o) this.at.set(id, (o = isArray ? [] : {})); return o; }
  apply(diff) {
    for (const [id, len] of diff) if (!this.at.has(id)) this.get(id, len >= 0);
    for (const [id, len, set, gone] of diff) { const o = this.at.get(id); for (const k in set) { if (k === '__proto__') continue; const v = set[k]; o[k] = Array.isArray(v) ? this.get(v[0], v[1]) : v === 1e99 ? Infinity : v === -1e99 ? -Infinity : v; } if (gone) for (const k of gone) if (len < 0) delete o[k]; if (len >= 0) o.length = len; }
  }
  paste(v) { if (v === null || typeof v !== 'object') return v; if (typeof v.$ === 'number') return this.at.get(v.$) ?? {}; return Array.isArray(v) ? v.map((x) => this.paste(x)) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, this.paste(x)])); }
}
