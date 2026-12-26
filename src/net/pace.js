// How far behind each computer of a LAN game is. A question goes down the same line as everything else and waits its turn there, so the time until the answer shows how much that computer still has to work through:
// a slow connection, a phone on the other side of the country, or a page that is busy building a track. The host asks before anything new begins, and waits until everybody is level.
export const QUICK = 0.25, LATE = 1.5, ENOUGH = 3;        // seconds: an answer this quick is always fine, one this late never is; answers needed before a line's own usual delay counts
export function createPace(ask, now = () => performance.now() / 1000) {
  const P = new Map(), of = (id) => { let p = P.get(id); if (!p) P.set(id, (p = { n: 0, at: 0, open: false, level: false, last: [] })); return p; };
  const send = (id) => { const p = of(id); p.n++; p.at = now(); p.open = true; ask(id, p.n); };
  return {
    /** Now and then, so that a line's usual delay is known when it matters. */
    probe(id) { if (!of(id).open) send(id); },
    /** Whatever was known no longer counts: ask afresh. */
    reset(id) { of(id).level = false; send(id); },
    heard(id, n) { const p = P.get(id); if (!p || !p.open || n !== p.n) return; const t = now() - p.at; p.open = false; const usual = p.last.length >= ENOUGH ? Math.min(...p.last) : 0; p.level = t <= Math.min(LATE, Math.max(QUICK, usual * 2.5)); p.last.push(t); if (p.last.length > 12) p.last.shift(); },
    /** Is this one up to date? If the last answer came late, it is asked again. */
    level(id) { const p = of(id); if (!p.level && !p.open) send(id); return p.level; },
    /** Its usual delay in seconds, or null while nothing is known. */
    usual: (id) => { const L = P.get(id)?.last; return L?.length ? Math.min(...L) : null; },
    drop: (id) => P.delete(id), clear: () => P.clear(),
  };
}
/** "Bo", "Bo and Kiki", "Bo, Kiki and 2 more". */
export const waitWord = (L) => (L.length > 3 ? `${L.slice(0, 2).join(', ')} and ${L.length - 2} more` : L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${L.at(-1)}` : L[0] ?? '');
