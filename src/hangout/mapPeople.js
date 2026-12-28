// The people on the maps: friends, nemeses and whoever plays along. Worked out from what each player's own save says, so everybody sees their own friends and foes.
import { doorstep } from '../resort/rooms.js';
import { lifeOf } from './townsfolk.js';
const INK = '#2a0d3f', CREAM = '#fff3d1', hyp = Math.hypot;
export const MARK = { foe: ['☠', '#ff3b4f', 'nemesis'], friend: ['♥', '#22c777', 'friend'] };
/** The groups of the big map, in the order of its tabs. */
export const GROUPS = [['all', 'Everything', null], ['people', 'Friends and foes', ['friend', 'foe']], ['mates', 'Players', ['mate']], ['shops', 'Shops', ['tune', 'wear', 'store', 'gas', 'sell']], ['games', 'Minigames', ['court', 'games', 'venue']], ['races', 'Races', ['board', 'street']], ['todo', 'Things to do', ['act', 'fish', 'thing']]];
export const inGroup = (o, g) => !GROUPS[g][2] || GROUPS[g][2].includes(o.kind);
/** Where a player is for the others: at the door of the house they are in, or where their attraction began. */
export function spotOf(S, o) { if (o.act?.from) return [o.act.from[0], o.act.from[1], o.act.from[2] ?? 0]; const D = S.map?.rooms && doorstep(S, o); return D ?? [o.x, o.z, o.view ?? 0]; }
/** The other players, as seen by b. */
export const matesOf = (S, b) => S.birds.filter((o) => o !== b).map((o) => { const [x, z] = spotOf(S, o); return { id: `mate/${o.id}`, kind: 'mate', name: o.name, x, z, ink: o.color, icon: `${o.id + 1}`, i: -1, bird: o }; });
const tmp = {};
/** Where somebody you know is right now, or null when they are not around. id: c and a number for a bird of the city, otherwise that of a resident. */
export function whereIs(S, id) {
  if (/^c\d+$/.test(id)) { if (!S.place.city) return null; const L = lifeOf(S, +id.slice(1), tmp); return L.st === 'gone' || !Number.isFinite(L.x) ? null : [L.x, L.z]; }
  const n = S.folk.find((f) => f.bond === id); return n ? [n.x, n.z] : null;
}
/** Friends and foes with their places. known: [{ id, name, foe }] */
export const peopleOf = (S, known) => known.flatMap((q) => { const p = whereIs(S, q.id), M = MARK[q.foe ? 'foe' : 'friend']; return p ? [{ id: `who/${q.id}`, kind: q.foe ? 'foe' : 'friend', name: q.name, sub: M[2], x: p[0], z: p[1], icon: M[0], ink: M[1], i: -1 }] : []; });
/** Who gets a mark on the rim of the little map although they are out of its sight: every player, and the nearest nemesis and friend. */
export function onRim(L, x, z) { const near = {}, out = []; for (const o of L) { const d = hyp(o.x - x, o.z - z); if (o.kind === 'mate') out.push(o); else if (!near[o.kind] || d < near[o.kind][0]) near[o.kind] = [d, o]; } return [...Object.values(near).map((n) => n[1]), ...out]; }
/** A round badge: a skull or a heart for people you know, a number for a player. beat: 0 to 1, a slow glow around a nemesis and the players. */
export function badge(g, o, x, y, r, beat = 0, hot = false) {
  g.save(); if (o.kind !== 'friend') { g.globalAlpha = 0.45 * (1 - beat); g.strokeStyle = o.ink; g.lineWidth = r * 0.3; g.beginPath(); g.arc(x, y, r * (1.25 + beat * 0.75), 0, 7); g.stroke(); g.globalAlpha = 1; }
  g.fillStyle = INK; g.beginPath(); g.arc(x, y, r * 1.38, 0, 7); g.fill(); g.fillStyle = hot ? '#ffd21f' : CREAM; g.beginPath(); g.arc(x, y, r * 1.2, 0, 7); g.fill(); g.fillStyle = o.ink; g.beginPath(); g.arc(x, y, r * 0.98, 0, 7); g.fill();
  g.font = `bold ${r * (o.kind === 'mate' ? 1.35 : 1.45)}px "Arial Rounded MT Bold",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = r * 0.3; g.strokeStyle = INK; g.fillStyle = '#ffffff'; if (o.kind === 'mate') g.strokeText(o.icon, x, y + r * 0.06); g.fillText(o.icon, x, y + r * 0.06); g.restore();
}
