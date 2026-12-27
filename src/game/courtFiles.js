// Seasons and careers of Flamingsketball. Every one is a file of its own: on this computer's disk through the game's server (saves.mjs, in the folder "flamingsketball"), and a copy in the browser.
// The disk is the one that counts, so another browser, or a cleaned out one, finds everything again. A game opened from somewhere else than this computer only has the browser.
const HEAD = 'flamingo-gp/court/', LIST = `${HEAD}list`, GOOD = /^[a-z0-9-]{3,60}$/;
const row = (f) => ({ id: f.id, kind: f.kind, title: `${f.title ?? ''}`.slice(0, 60), sub: `${f.sub ?? ''}`.slice(0, 90), updated: +f.updated || 0 });
export function courtFiles(st, ask = (q, o) => fetch(`/saves/court${q}`, { ...o, headers: { 'x-tony-squawk': 'saves' } }), wait = 900) {
  let disk = null, dir = ''; const held = new Map(), due = new Map(), safe = new Set();
  const read = () => { try { const L = JSON.parse(st.getItem(LIST) ?? '[]'); return Array.isArray(L) ? L.filter((f) => GOOD.test(f?.id)) : []; } catch { return []; } }, note = (L) => { try { st.setItem(LIST, JSON.stringify(L)); } catch { /* full: the disk has it */ } };
  const mine = (id) => { if (held.has(id)) return held.get(id); try { const f = JSON.parse(st.getItem(HEAD + id) ?? 'null'); return f?.id === id && f.value ? f : null; } catch { return null; } };
  /** Into the browser. When it is full, copies of other files that are safe on disk make room. */
  const put = (f) => { const text = JSON.stringify(f); for (let i = 0; i < 40; i++) { try { st.setItem(HEAD + f.id, text); held.delete(f.id); return true; } catch { const old = read().filter((q) => q.id !== f.id && safe.has(q.id) && !q.gone).sort((a, b) => a.updated - b.updated)[0]; if (!old) break; try { st.removeItem(HEAD + old.id); } catch { break; } note(read().map((q) => (q.id === old.id ? { ...q, gone: 1 } : q))); } } held.set(f.id, f); try { st.removeItem(HEAD + f.id); } catch { /* nothing there */ } return !!disk; };
  const send = async (id) => { const f = due.get(id); due.delete(id); if (!f || disk === false) return false; try { const r = await ask('', { method: 'POST', body: JSON.stringify(f) }); if (!r.ok) return false; safe.add(id); return true; } catch { return false; } };
  return {
    /** Where the files are, in words, or an empty text when this page has no disk. */
    get dir() { return disk ? dir : ''; },
    /** Everything there is of one kind, the newest first. Whatever only the browser had goes to disk on the way. */
    async list(kind) {
      let there = []; try { const r = await ask('', {}); if (!r.ok) throw new Error(); const o = await r.json(); there = o.files.filter((f) => GOOD.test(f?.id)); dir = o.dir; disk = true; } catch { disk = false; }
      const all = new Map(there.map((f) => [f.id, row(f)])); for (const f of read()) { const d = all.get(f.id); if (d && d.updated >= f.updated) { safe.add(f.id); continue; } const full = mine(f.id); if (!full) { if (!d) continue; } else { all.set(f.id, row(f)); if (disk && !due.has(f.id)) { due.set(f.id, full); send(f.id); } } }
      return [...all.values()].filter((f) => f.kind === kind).sort((a, b) => b.updated - a.updated);
    },
    /** What is inside a file, from wherever it is newest. */
    async load(id) { const here = mine(id); try { if (disk !== false) { const r = await ask(`?id=${id}`, {}); if (r.ok) { const f = await r.json(); if (f?.value && !(here?.updated > f.updated)) return f.value; } } } catch { /* the browser's then */ } return here?.value ?? null; },
    write(id, kind, title, sub, value) { if (value?.copied) sub = `${value.copied}. ${sub}`; const f = { id, kind, title, sub, updated: Date.now(), value }, ok = put(f); note([row(f), ...read().filter((q) => q.id !== id)]); if (disk !== false) { const was = due.has(id); due.set(id, f); if (!was) setTimeout(() => due.has(id) && send(id), wait); } return ok; },
    async drop(id) { due.delete(id); held.delete(id); safe.delete(id); note(read().filter((q) => q.id !== id)); try { st.removeItem(HEAD + id); } catch { /* nothing there */ } if (disk) try { await ask('', { method: 'POST', body: JSON.stringify({ id, gone: true }) }); } catch { /* still on disk, and it will be listed */ } },
    /** Sends what is waiting. Resolves to whether all of it arrived. */
    async flush() { return (await Promise.all([...due.keys()].map(send))).every(Boolean); },
  };
}
/** The seasons from when every save slot held one, inside the slot. Each becomes a file of its own, and only then leaves its old place. store: a SaveStore. revive: makes sense of a league, or null. */
export async function adopt(files, store, revive, tell) {
  for (let n = 0; n < 3; n++) { const raw = store.loadLeague(n); if (!raw || raw === 'null') continue; const S = revive(raw); if (!S) continue; const { id, title, sub } = tell(S); files.write(id, 'season', title, sub, S); const sent = await files.flush(); if ((await files.load(id)) && (sent || !files.dir)) store.dropLeague(n); }
}
/** A name for a new file that says what it is, also in the folder. */
const slug = (t) => `${t}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** The seed always stays whole: two careers of a bird with a very long name must never land in the same file. */
export const fileName = (kind, title, seed) => { const end = `-${slug(seed)}`.slice(0, 40); return `${slug(`${kind}-${title}`).slice(0, 60 - end.length).replace(/-$/, '')}${end}`; };
/** A copy of a season, career or championship as it is right now, as a file of its own that can be opened later. tell: { title, sub }. Resolves to its id, or '' when there was no room. */
export async function saveCopy(files, kind, tell, S, now = new Date()) {
  const id = fileName(kind, tell.title, `copy-${now.getTime().toString(36)}`), day = now.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), hour = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  const value = { ...JSON.parse(JSON.stringify(S)), copied: `Copy, ${day} ${hour}` }; if (!files.write(id, kind, tell.title, tell.sub, value)) return ''; await files.flush?.(); await new Promise((r) => setTimeout(r, 4)); return id;
}
