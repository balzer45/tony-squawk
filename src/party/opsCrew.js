// Beak Ops: how many computers play, and who is on which team. One list, used on this computer and on a LAN.
import { optRow } from '../ui/picker.js';
import { TEAMS, TEAM_NAMES } from './teams.js';

const two = (v) => (v === 1 ? 1 : v === 0 ? 0 : null);
/**
 * want: what was chosen, { n: how many computers or null for a full house, us: [team of each player], ai: [team of each computer] }; anything left open is filled in evenly.
 * most: how many birds the mode and the map take. Always somebody to play against, and never an empty team: the last computer, or else the last player, goes over to it.
 */
export function crewFor(want, players, most, teams = true) {
  const room = Math.max(0, most - players), least = players < 2 ? 1 : 0, n = Math.round(Math.min(room, Math.max(least, Number.isFinite(want?.n) ? want.n : room))), us = Array.from({ length: players }, (_, i) => two(want?.us?.[i]) ?? i % 2);
  const ai = Array.from({ length: n }, (_, i) => two(want?.ai?.[i])), size = [0, 0]; for (const t of [...us, ...ai]) if (t !== null) size[t]++; for (let i = 0; i < n; i++) if (ai[i] === null) { ai[i] = +(size[0] > size[1]); size[ai[i]]++; }
  if (teams && players + n > 1) for (const t of [0, 1]) if (!size[t]) { if (n) ai[n - 1] = t; else us[players - 1] = t; } return { n, us, ai };
}
/** What the row on the card says. */
export const crewWord = (C, teams) => { if (!teams) return `${C.n} computer${C.n === 1 ? '' : 's'}`; const k = [0, 1].map((t) => [...C.us, ...C.ai].filter((x) => x === t).length); return `${C.n} computer${C.n === 1 ? '' : 's'}, ${k[0]} against ${k[1]}`; };

/**
 * The screen itself. ctx: { show, btn, esc, pickOne, toast, redraw }. O: the stored choices of Beak Ops, where O.crew goes. now(): { names, most, teams, off } for the match as it stands. save(): keep it. back(): where to go when done.
 */
export function openCrew(ctx, { O, now, save, back }) {
  const { show, btn, esc } = ctx, put = (C) => { O.crew = { n: C.n, us: C.us, ai: C.ai }; save(); }, get = () => { const W = now(); return { ...W, C: crewFor(O.crew, W.names.length, W.most, W.teams) }; };
  const flip = (k) => (i) => { const { C, names, most, teams } = get(), next = { n: C.n, us: [...C.us], ai: [...C.ai] }; next[k][+i] = 1 - next[k][+i]; const got = crewFor(next, names.length, most, teams); if (got[k][+i] !== next[k][+i] || JSON.stringify(got) !== JSON.stringify(next)) return ctx.toast('Each team needs at least one bird'); put(got); ctx.redraw(); };
  const all = (f) => () => { const { C, names, most, teams } = get(); put(crewFor(f(C), names.length, most, teams)); ctx.redraw(); }, team = (t) => `<i class="dot" style="background:${TEAMS[t]}"></i>${TEAM_NAMES[t]}`;
  const draw = () => {
    const { names, most, teams, off, C } = get(), room = most - names.length;
    return [`<section class="card mid tall"><h2>Computers and teams</h2>${off ? '<p>Computer rivals are switched off. Pick how good they are first, and then how many.</p>' : `<div class="stack">${optRow('Computers', C.n, 'count')}</div>`}
      ${teams && !off && C.n ? `<div class="row">${btn('Even teams', 'even')}${btn('Players against computers', 'versus')}</div>` : ''}${teams ? `<h3>Players</h3><p class="hint">Press a name to move that bird to the other team.</p><div class="stack">${names.map((n, i) => optRow(esc(n), team(C.us[i]), 'us', i, true)).join('')}</div>${off || !C.n ? '' : `<h3>Computers</h3><div class="stack">${C.ai.map((t, i) => optRow(`Computer ${i + 1}`, team(t), 'ai', i, true)).join('')}</div>`}` : '<p>In this mode it is every bird for itself, so there are no teams to choose.</p>'}
      <div class="stack done">${btn('Done', 'back', undefined, 'main')}</div></section>`,
    { us: flip('us'), ai: flip('ai'), even: all((q) => ({ n: q.n })), versus: all((q) => ({ n: q.n, us: q.us.map(() => 0), ai: q.ai.map(() => 1) })), back,
      count: () => ctx.pickOne({ title: 'Computers', now: () => get().C.n, set: (v) => put({ ...get().C, n: v }), rows: () => Array.from({ length: room + 1 }, (_, n) => [n, `${n}`, n === room ? 'A full house' : n ? '' : 'Only the players', { off: !n && names.length < 2 ? 'You need somebody to play against' : '' }]) }) }];
  };
  show(draw, 'ops-crew');
}
