// Editing a season by hand: who plays where, and everything about a bird. Pay limits, trade rules and deadlines do not count here. No screen.
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { BUILDS } from './hoopsBuilds.js';
import { TENDS } from './hoopsTend.js';
import { badgeIds } from './career.js';
import * as L from './season.js';

/** What can be set, from and to, in steps of. */
export const SPAN = { skill: [25, 99, 1], pot: [25, 99, 1], age: [18, 42, 1], pay: [1, 60, 0.5], years: [1, 5, 1], hurt: [0, 82, 1], badge: [0, 4, 1], tend: [0, 100, 1] }, MOST_FREE = 120;
const fair = (k, v) => { const [a, b, s] = SPAN[k]; return clamp(Math.round((Number.isFinite(+v) ? +v : a) / s) * s, a, b); };
export const paid = (S, c) => S.clubs[c].roster.filter((id) => S.birds[id].me === undefined).length;
export const buildsAt = (pos) => Object.keys(BUILDS).filter((k) => BUILDS[k][1].includes(pos) && BUILDS[k][3] !== 2);
export const cleanName = (v) => String(v ?? '').replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 22).trim();

/** One thing about one bird. k: a skill's number 0 to 11, badge:<id> (0 none to 4 Hall of Fame), or name, pos, b, age, pot, pay, years, hurt. Gives back why it cannot be, or ''. */
export function change(S, id, k, v) {
  const p = S.birds[id]; if (!p) return 'That bird is gone.'; const own = p.me !== undefined;
  if (Number.isInteger(k)) { if (k < 0 || k >= p.r.length) return 'There is no such skill.'; const r = [...p.r]; r[k] = fair('skill', v); return skills(S, id, r); }
  if (`${k}`.startsWith('badge:')) { const b = k.slice(6); if (!badgeIds().includes(b)) return 'There is no such badge.'; p.bt = { ...(p.bt ?? L.badgesFor(p)), [b]: fair('badge', v) }; return ''; }
  if (`${k}`.startsWith('tend:')) { const t = k.slice(5); if (!TENDS[t]) return 'There is no such tendency.'; p.td = { ...p.td, [t]: fair('tend', v) }; return ''; }
  if (k === 'pos') { p.pos = clamp(v | 0, 0, 4); if (p.b && !buildsAt(p.pos).includes(p.b)) p.b = buildsAt(p.pos)[0]; return raised(p); }
  if (own) return 'That belongs to the player and comes from their own flamingo.';
  if (k === 'name') { const n = cleanName(v); if (!n) return 'It needs a name, with letters or numbers.'; if (Object.values(S.birds).some((q) => q !== p && q.name === n)) return 'Somebody in the league has that name already.'; p.name = n; return ''; }
  if (k === 'b') { if (!buildsAt(p.pos).includes(v)) return 'That kind does not play there.'; p.b = v; return ''; }
  if (k === 'pot') { p.pot = Math.max(fair('pot', v), L.overall(p)); return ''; }
  if (['age', 'pay', 'years', 'hurt'].includes(k)) { if ((k === 'pay' || k === 'years') && !L.clubOf(S, id)) return 'Free agents have no contract.'; p[k] = fair(k, v); return ''; }
  return 'That cannot be changed.';
}
const raised = (p) => { p.pot = Math.max(p.pot, L.overall(p)); return ''; };
/** All twelve skills at once. A player's own flamingo keeps them instead of what its upgrades give, until ownAgain. */
export function skills(S, id, r) { const p = S.birds[id]; p.r = r.map((v) => fair('skill', v)); if (p.me !== undefined) p.fix = [...p.r]; return raised(p); }
export const ownAgain = (S, id) => { delete S.birds[id].fix; delete S.birds[id].bt; delete S.birds[id].td; };
/** The same bird, better or worse all over, until its overall is what you want. base: the skills it starts from, so going up and down again brings them back. */
export function lift(base, pos, want) { const at = (d) => base.map((v) => clamp(v + d, 25, 99)); let best = 0; for (let d = -74; d <= 74; d++) { const a = Math.abs(L.overall({ r: at(d), pos }) - want), b = Math.abs(L.overall({ r: at(best), pos }) - want); if (a < b || (a === b && Math.abs(d) < Math.abs(best))) best = d; } return at(best); }

// ---------- who plays where. '' stands for the free agents
const drafting = (S, id) => S.phase === 'draft' && S.draft.pool.includes(id);
/** Why a bird cannot simply go there, or ''. */
export function moveWhy(S, id, to) {
  const p = S.birds[id], from = L.clubOf(S, id) ?? ''; if (!p) return 'That bird is gone.'; if (p.me !== undefined) return 'Players choose their club themselves, under Players and clubs'; if (S.phase === 'expo') return 'Not during the expansion draft'; if (drafting(S, id)) return 'Waiting for the draft'; if (from === to) return '';
  if (to && !S.clubs[to]) return 'There is no such club'; if (from && paid(S, from) <= L.ROSTER.min) return `Leaves fewer than ${L.ROSTER.min} behind. Swap instead`; if (to && paid(S, to) >= L.ROSTER.max) return `Full with ${L.ROSTER.max}. Swap instead`; return '';
}
function put(S, id, to) {
  const p = S.birds[id], from = L.clubOf(S, id); if (from) { const T = S.clubs[from]; for (const k of ['roster', 'line', 'ending']) if (T[k]) T[k] = T[k].filter((q) => q !== id); } S.free = S.free.filter((q) => q !== id);
  if (!to) { S.free.push(id); p.pay = p.years = 0; return; } S.clubs[to].roster.push(id); if (!p.years || !p.pay) { p.pay = L.askOf(p); p.years = Math.max(1, p.years); }
}
export function move(S, id, to) { const why = moveWhy(S, id, to); if (why) return why; if ((L.clubOf(S, id) ?? '') !== to) { put(S, id, to); L.settleAll(S); } return ''; }
/** Two birds change places, whatever they cost. */
export function swap(S, a, b) {
  const [A, B] = [a, b].map((id) => L.clubOf(S, id) ?? ''), bad = [a, b].map((id) => S.birds[id]); if (bad.some((p) => !p)) return 'That bird is gone.'; if (bad.some((p) => p.me !== undefined)) return 'Players choose their club themselves, under Players and clubs'; if (S.phase === 'expo') return 'Not during the expansion draft'; if ([a, b].some((id) => drafting(S, id))) return 'Waiting for the draft'; if (A === B) return 'They are together already.'; put(S, a, B); put(S, b, A); L.settleAll(S); return '';
}
/** A new flamingo, at a club if it has room and among the free agents if not. Gives back its id, or null when there are too many. */
export function create(S, to = '') { if (S.free.length >= MOST_FREE) return null; const rng = makeRng(`${S.seed}/made/${S.next}`), p = L.hatch(S, rng, { pos: rng.int(0, 4), level: 72, age: 22 }); delete S.called; delete S.firsts; S.free.push(p.id); if (to) move(S, p.id, to); return p.id; }
