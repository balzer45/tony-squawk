// How a single match of a sport is set up: the choices on its rules card, at this computer and on a LAN alike, and what they mean to the game.
import { optRow } from '../ui/picker.js';
import { PROGRAMMES, listFor } from './decathlon.js';
import { LEVELS50, WORLDS, jobWord, levelOf, rollNow } from './rollLevels.js';
import { CLUBS, CLUB_IDS, clash, nextClub } from './hoopsTeams.js';

export const COURSES = { full: ['All 18 holes', 0, 18], front: ['Front nine', 0, 9], back: ['Back nine', 9, 9], short: ['Three holes', 0, 3] };
const starsOf = (n) => { const k = rollNow().stars[n] ?? 0; return k ? ` ${'★'.repeat(k)}${'☆'.repeat(3 - k)}` : ''; };
export const SETUPS = {
  hoops: {
    start: { v: 2, size: 5, mins: 2, sides: 'mixed', home: 'stilts', away: 'skaters', control: 'team', calls: 'full' },
    rows: (o) => [['size', 'Players', `${o.size} on ${o.size}`], ['mins', 'Quarters', `${o.mins} minute${o.mins > 1 ? 's' : ''} each`], ['home', 'Home club', CLUBS[o.home].name], ['away', 'Away club', CLUBS[o.away].name], ['calls', 'Referee', o.calls === 'full' ? 'Calls everything' : 'Street rules']],
    /** The bigger court needs longer quarters, and the old default of one minute was stored just by looking at the card. Once only. */
    renew(o) { if (o.mins === 1) o.mins = 2; },
    /** What each row of the card can be: [[value, name, note, extras]]. */
    list: (o, k) => ({ size: [[3, '3 on 3'], [5, '5 on 5']], mins: [[1, '1 minute each', 'Over in a flash'], [2, '2 minutes each', 'Time to run some plays'], [3, '3 minutes each'], [5, '5 minutes each', 'The long night']], home: CLUB_IDS.map((id) => [id, CLUBS[id].name, '', { dot: CLUBS[id].color }]), away: CLUB_IDS.map((id) => [id, CLUBS[id].name, '', { dot: CLUBS[id].color, off: id === o.home ? 'The home club' : clash(id, o.home) ? 'Colours too close to the other club' : '' }]), calls: [['full', 'Calls everything'], ['street', 'Street rules']] })[k],
    /** Choosing a home club moves the other side on if their colours would be too alike. */
    put(o, k, v) { o[k] = v; if (k === 'home' && clash(o.home, o.away)) o.away = nextClub(o.away, o.home); },
    extra: (o) => ({ deal: { size: o.size, secs: o.mins * 60, periods: 4, sides: o.sides, clubs: [o.home, o.away], control: o.control, calls: o.calls } }),
    ok: (o) => [3, 5].includes(o.size) && [1, 2, 3, 5].includes(o.mins) && CLUB_IDS.includes(o.home) && CLUB_IDS.includes(o.away) && !clash(o.home, o.away) && ['team', 'bird'].includes(o.control) && ['full', 'street'].includes(o.calls),
  },
  rollOut: {
    start: { play: 'levels', level: 0 }, rows: (o) => [['play', 'What to play', o.play === 'levels' ? 'The fifty levels' : 'A road by chance'], ...(o.play === 'levels' ? [['level', 'Level', `${o.level + 1}. ${levelOf(o.level).name}${starsOf(o.level)}`]] : [])],
    list: (o, k) => (k === 'play' ? [['levels', 'The fifty levels', 'Each one you finish opens the next'], ['race', 'A road by chance', 'A new one every time']] : Array.from({ length: LEVELS50 }, (_, n) => { const L = levelOf(n), W = WORLDS[L.world]; return [n, `${n + 1}. ${L.name}${starsOf(n)}`, jobWord(L), { see: `roll:${L.world}`, group: `${L.world + 1}. ${W.name}`, off: n > rollNow().open ? `Finish level ${n} first` : '' }]; })), put(o, k, v) { o[k] = v; },
    extra: (o) => (o.play === 'levels' ? { roll: { n: o.level } } : undefined), ok: (o) => ['levels', 'race'].includes(o.play) && Number.isInteger(o.level) && o.level >= 0 && o.level <= Math.min(LEVELS50 - 1, rollNow().open),
  },
  golf: {
    start: { holes: 'full' }, rows: (o) => [['holes', 'Course', COURSES[o.holes][0]]], list: () => Object.entries(COURSES).map(([k, [n, , holes]]) => [k, n, `${holes} holes`, { see: `golf:${k === 'back' ? 'back' : 'front'}` }]), put(o, k, v) { o[k] = v; },
    extra: (o) => ({ round: { from: COURSES[o.holes][1], holes: COURSES[o.holes][2] } }), ok: (o) => !!COURSES[o.holes],
  },
  decathlon: {
    start: { plan: 'all' }, rows: (o) => [['plan', 'Events', PROGRAMMES[o.plan][0]]], list: () => Object.entries(PROGRAMMES).map(([k, [n, w]]) => [k, n, w, { see: `deca:${k}` }]), put(o, k, v) { o[k] = v; },
    extra: (o) => ({ list: listFor(o.plan) }), ok: (o) => !!PROGRAMMES[o.plan],
  },
};
/** The player's own choices for one sport, or a fresh start if what was stored makes no sense. P: where they are kept. */
export function setupOf(P, id) { const S = SETUPS[id]; if (!S) return null; const old = P[id] && !P[id].v, o = (P[id] = { ...S.start, ...P[id] }); if (old) S.renew?.(o); if (!S.ok(o)) P[id] = { ...S.start }; return P[id]; }
/** The rows of the card. act: the name of the click handler, which gets the row's key. */
export const setupRows = (P, id, crew, act = 'deal') => (SETUPS[id] ? SETUPS[id].rows(setupOf(P, id), crew).map(([k, n, v]) => optRow(n, v, act, k, SETUPS[id].list(P[id], k, crew).length < 3)).join('') : '');
/** One row of the card as a list to choose from, for pickOne. */
export const setupPick = (P, id, k, crew) => ({ title: [...SETUPS[id].rows(setupOf(P, id), crew), ...SETUPS[id].rows({ ...SETUPS[id].start }, crew)].find((q) => q[0] === k)[1], rows: () => SETUPS[id].list(setupOf(P, id), k, crew), now: () => setupOf(P, id)[k], set: (v) => SETUPS[id].put(setupOf(P, id), k, v) });
/** What the player asked for, for whichever game is about to start alone. */
export const armsOf = (P, id) => (SETUPS[id] ? { ...setupOf(P, id) } : id === 'ops' || id === 'royale' ? { ...P[id] } : undefined);
/** Box scores and scorecards on a results card. */
export const sheetHTML = (sim, esc) => (sim.game.sheet?.(sim) ?? []).map((T) => `<h3>${esc(T.title)}</h3><div class="scroll"><table class="sheet"><tr>${T.heads.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${T.rows.map((r) => `<tr class="${r.me ? 'me' : ''}">${r.cells.map((c, i) => `<td${r.colors?.[i] ? ` style="color:${r.colors[i]}"` : ''}>${esc(`${c}`)}</td>`).join('')}</tr>`).join('')}</table></div>`).join('');
