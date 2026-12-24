// How a single match of a sport is set up: the choices on its rules card, at this computer and on a LAN alike, and what they mean to the game.
import { CLUBS, CLUB_IDS, clash, nextClub } from './hoopsTeams.js';

const cycle = (list, v) => list[(list.indexOf(v) + 1) % list.length];
export const COURSES = { full: ['All 18 holes', 0, 18], front: ['Front nine', 0, 9], back: ['Back nine', 9, 9], short: ['Three holes', 0, 3] };
export const SETUPS = {
  hoops: {
    start: { v: 2, size: 5, mins: 2, sides: 'mixed', home: 'stilts', away: 'skaters', control: 'team', calls: 'full' },
    rows: (o, crew) => [['size', 'Players', `${o.size} on ${o.size}`], ['mins', 'Quarters', `${o.mins} minute${o.mins > 1 ? 's' : ''} each`], ...(crew > 1 ? [['sides', 'You play', o.sides === 'together' ? 'On the same side' : 'On both sides']] : []), ['home', crew > 1 && o.sides !== 'together' ? 'Home club' : 'Your club', CLUBS[o.home].name], ['away', 'Against', CLUBS[o.away].name], ['control', 'You control', o.control === 'team' ? 'Whoever has the ball' : 'Only your own bird'], ['calls', 'Referee', o.calls === 'full' ? 'Calls everything' : 'Street rules']],
    /** The bigger court needs longer quarters, and the old default of one minute was stored just by looking at the card. Once only. */
    renew(o) { if (o.mins === 1) o.mins = 2; },
    turn(o, k) { if (k === 'size') o.size = o.size === 3 ? 5 : 3; else if (k === 'mins') o.mins = cycle([1, 2, 3, 5], o.mins); else if (k === 'sides') o.sides = o.sides === 'mixed' ? 'together' : 'mixed'; else if (k === 'control') o.control = o.control === 'team' ? 'bird' : 'team'; else if (k === 'calls') o.calls = o.calls === 'full' ? 'street' : 'full'; else if (k === 'home') { o.home = nextClub(o.home); if (clash(o.home, o.away)) o.away = nextClub(o.away, o.home); } else if (k === 'away') o.away = nextClub(o.away, o.home); },
    extra: (o) => ({ deal: { size: o.size, secs: o.mins * 60, periods: 4, sides: o.sides, clubs: [o.home, o.away], control: o.control, calls: o.calls } }),
    ok: (o) => [3, 5].includes(o.size) && [1, 2, 3, 5].includes(o.mins) && CLUB_IDS.includes(o.home) && CLUB_IDS.includes(o.away) && !clash(o.home, o.away) && ['team', 'bird'].includes(o.control) && ['full', 'street'].includes(o.calls),
  },
  golf: {
    start: { holes: 'full' }, rows: (o) => [['holes', 'Course', COURSES[o.holes][0]]], turn(o) { o.holes = cycle(Object.keys(COURSES), o.holes); },
    extra: (o) => ({ round: { from: COURSES[o.holes][1], holes: COURSES[o.holes][2] } }), ok: (o) => !!COURSES[o.holes],
  },
};
/** The player's own choices for one sport, or a fresh start if what was stored makes no sense. P: where they are kept. */
export function setupOf(P, id) { const S = SETUPS[id]; if (!S) return null; const old = P[id] && !P[id].v, o = (P[id] = { ...S.start, ...P[id] }); if (old) S.renew?.(o); if (!S.ok(o)) P[id] = { ...S.start }; return P[id]; }
/** The rows of the card. act: the name of the click handler, which gets the row's key. */
export const setupRows = (P, id, crew, act = 'deal') => (SETUPS[id] ? SETUPS[id].rows(setupOf(P, id), crew).map(([k, n, v]) => `<button class="opt" data-do="${act}" data-arg="${k}">${n} <b>${v}</b></button>`).join('') : '');
/** What the player asked for, for whichever game is about to start alone. */
export const armsOf = (P, id) => (SETUPS[id] ? { ...setupOf(P, id) } : id === 'ops' || id === 'royale' ? { ...P[id] } : undefined);
/** Box scores and scorecards on a results card. */
export const sheetHTML = (sim, esc) => (sim.game.sheet?.(sim) ?? []).map((T) => `<h3>${esc(T.title)}</h3><div class="scroll"><table class="sheet"><tr>${T.heads.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${T.rows.map((r) => `<tr class="${r.me ? 'me' : ''}">${r.cells.map((c, i) => `<td${r.colors?.[i] ? ` style="color:${r.colors[i]}"` : ''}>${esc(`${c}`)}</td>`).join('')}</tr>`).join('')}</table></div>`).join('');
