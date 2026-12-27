// Sends every save to the game's own server too, which keeps a copy on disk (saves.mjs), and fetches them back when the browser has lost its own.
import { SLOTS } from './Save.js';
export function diskSaves(ask = (o) => fetch('/saves', { ...o, headers: { 'x-tony-squawk': 'saves' } }), wait = 1200) {
  const due = new Map(); let on = true;
  const send = (key) => { const [n, kind, value] = due.get(key); due.delete(key); if (on) { const body = JSON.stringify({ n, kind, value }); return ask({ method: 'POST', body, keepalive: body.length < 30000 }).catch(() => {}); } };   // keepalive: arrives even when the window is closing
  return {
    copy(n, kind, value) { const key = `${kind}${n}`, was = due.get(key); if (was) { was[2] = value; return; } due.set(key, [n, kind, value]); setTimeout(() => due.has(key) && send(key), wait); },
    flush() { return Promise.all([...due.keys()].map(send)); },
    /** Brings lost saves back into the store and copies the others out. Resolves to the numbers brought back; newer: those of them that were played on in another browser. idle: nobody plays yet, so a save may still change. A game opened from another computer has no disk here: nothing happens. */
    async sync(store, flock = null, idle = () => true) {
      let all; try { const r = await ask({}); if (!r.ok) throw new Error(); all = await r.json(); } catch { on = false; flock?.back(null); return []; }
      const back = store.restore(all); this.newer = idle() ? all.slice(0, SLOTS).flatMap((c, n) => (!back.includes(n) && store.renew(n, c) ? [n] : [])) : []; back.push(...this.newer); this.flamingos = flock?.back(all[SLOTS]?.flock) ?? 0; all.slice(0, SLOTS).forEach((c, n) => { const mine = back.includes(n) ? null : store.load(n); if (mine && !(c.save?.updated >= mine.updated)) { this.copy(n, 'slot', mine); const L = store.loadLeague(n); if (L && L !== 'null') this.copy(n, 'league', JSON.parse(L)); } }); return back;
    },
  };
}
