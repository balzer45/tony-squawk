// What a bird is good at on the court, in numbers: twelve skills, what each does for a shot, a pass or a steal, and badges with levels. Seasons, careers and quick play all use this. No rendering.
import { clamp } from '../core/math.js';
import { GROUPS, SKILLS } from './hoopsBuilds.js';
import { stepTier, speedTier } from './sportBuild.js';
import { tendFrom } from './hoopsTend.js';

const SK = Object.keys(SKILLS), round = Math.round;
/** Twelve skills out of a flamingo's upgrades. S: its party stats, ovr: its rating. */
export function skillsOf(S, ovr) {
  const up = (k, span) => clamp((S[k] - 1) / span, 0, 1) * 24 - 9, by = { rim: up('jump', 0.45), mid: up('steady', 0.6), three: up('steady', 0.6), free: up('steady', 0.6), handle: up('turn', 0.55), pass: up('grip', 0.7), board: up('jump', 0.45), guard: up('stop', 0.7), protect: up('reach', 0.5), speed: up('speed', 0.4), power: up('dash', 0.6), motor: up('tank', 0.7) };
  return SK.map((k) => round(clamp(ovr + 9 + by[k] * 0.7, 30, 99)));
}
/** What the skills do to each thing on the court: 1 is plain. r: the twelve skills. */
export const giftFrom = (r) => { const g = (n, by) => 1 + clamp((r[SK.indexOf(n)] - 72) / 27, -1.2, 1) * by; return { deep: g('three', 0.2), mid: g('mid', 0.16), rim: g('rim', 0.12), soft: g('rim', 0.12), free: g('free', 0.22), dime: g('pass', 0.07), pass: g('pass', 0.3), break: g('handle', 0.4), hold: g('handle', 0.3), steal: g('guard', 0.35), block: g('protect', 0.25) }; };
/** What each kind of bird is known for, the most typical first. */
const FITS = {
  Sharpshooter: ['deadeye', 'limitless', 'clutch', 'spotup', 'corner', 'quickdraw', 'mini', 'shifty'], 'High flyer': ['poster', 'chaser', 'anchor', 'aerial', 'chase', 'pogo', 'contact', 'backstop'], Speedster: ['handles', 'reader', 'touch', 'launch', 'second', 'floaty', 'mixer', 'engine'],
  'Ball wizard': ['ankles', 'dimer', 'unpluck', 'needle', 'shifty', 'bailout', 'outlet', 'hotblood'], Lockdown: ['glove', 'menace', 'anchor', 'dodger', 'immovable', 'reader', 'chase', 'engine'], Powerhouse: ['bully', 'wall', 'chaser', 'boxout', 'poet', 'immovable', 'backstop', 'contact'],
};
/** The better a bird, the more of them it has: two for the last one on the bench, eight for the very best. */
export const badgesOf = (type, ovr) => FITS[type].slice(0, ovr < 72 ? 2 : ovr < 79 ? 3 : ovr < 83 ? 4 : ovr < 87 ? 5 : ovr < 91 ? 6 : 8);
/** Badges that come with a kind of bird, as { id: level }: 1 bronze to 5 Legend, after the skills they belong to. */
export function levelsFrom(type, r, ovr) { const by = (id) => { const L = Object.values(GROUPS).find((g) => g[2].includes(id))[1], v = L.reduce((n, k) => n + r[SK.indexOf(k)], 0) / L.length; return v >= 98 ? 5 : v >= 90 ? 4 : v >= 83 ? 3 : v >= 75 ? 2 : 1; }; return Object.fromEntries(badgesOf(type, ovr).map((id) => [id, by(id)])); }
/** How twelve skills move a bird about, as tuning. Speed and the first step follow their own rating curves, so a sprinter and a heavy bird separate by more than a straight line. */
export const bodyOf = (r) => { const m = (mul) => ({ mul, add: 0 }), k = (n) => clamp((r[SK.indexOf(n)] - 58) / 40, 0, 1), sp = k('speed'); return { vMax: m(speedTier(sp)), accelMul: m(1 + (stepTier(sp) - 1) / 0.7), yawRate: m(1 + 0.5 * k('handle')), brake: m(1 + 0.3 * k('guard')), grip: m(1 + 0.3 * k('pass')), gravity: m(1 - 0.18 * (k('rim') + k('board')) / 2), draftTime: m(1 - 0.35 * k('protect')), draftDrag: m(1 - 0.25 * k('protect')), boostMul: m(1 + 0.4 * k('power')), tankMax: m(1 + 0.7 * k('motor')), slideRetain: m(1 + 0.4 * k('mid')) }; };   // accelMul is carried by partyStats at 0.7, so the first step lands exactly on its tier

// ---------- a player's own flamingo in quick play: { r, ovr, type, bt } from its career, or the plain card
/** Without a career: pretty good at everything, great at nothing. */
export const PLAIN = { r: SK.map(() => 78), ovr: 78, type: 'All-rounder', bt: { deadeye: 2, spotup: 2, touch: 2, mixer: 2, handles: 2, dimer: 2, glove: 2, menace: 2, chaser: 2, second: 2 } };
const IDS = Object.values(GROUPS).flatMap((g) => g[2]), whole = (v, lo, hi) => (Number.isFinite(+v) ? round(clamp(+v, lo, hi)) : lo), listed = (v) => (Array.isArray(v) && v.length === 2 && Number.isFinite(+v[0]) && Number.isFinite(+v[1]) && +v[0] >= 60 && +v[0] <= 96 && +v[1] >= 90 && +v[1] <= 420 ? [+v[0], +v[1]] : null);
/** Checks a card, which may come from another computer. Anything odd is no card at all. */
export function cleanCourt(o) { if (!o || !Array.isArray(o.r) || o.r.length !== SK.length) return null; const size = listed(o.big); return { r: o.r.map((v) => whole(v, 25, 99)), ovr: whole(o.ovr, 25, 99), type: FITS[o.type] ? o.type : PLAIN.type, bt: Object.fromEntries(IDS.filter((id) => whole(o.bt?.[id], 0, 5)).map((id) => [id, whole(o.bt[id], 0, 5)])), ...(o.style ? { style: cleanStyle(o.style) } : {}), ...(Number.isInteger(o.pos) && o.pos >= 0 && o.pos < 5 ? { pos: o.pos } : {}), ...(size ? { big: size } : {}) }; }
/** The same as the court wants it, size and place included. */
/** Shots: name, what it does, and how it changes the moment (best), the green (wide) and a wing in the face (cover). */
export const FORMS = { plain: ['By the book', 'Nothing special, nothing wrong', {}], quick: ['Flick', 'Out of the wing sooner, a little less green', { best: 0.9, wide: 0.94 }], high: ['Over the top', 'Let go from very high: wings bother it less, but it takes longer', { best: 1.08, cover: 0.9 }], smooth: ['Velvet', 'Slow and soft, with a little more green', { best: 1.12, wide: 1.06 }] };
/** The style somebody chose in a career: their shot and their takeover. Anything unknown is left out. */
export const cleanStyle = (q) => { const take = ['shoot', 'finish', 'play', 'guard', 'board'], t = take.includes(q?.take) ? q.take : ''; return { form: Object.hasOwn(FORMS, q?.form ?? '') ? q.form : 'plain', take: t, two: t && take.includes(q?.two) && q.two !== t ? q.two : '' }; };
export const courtCard = (o) => { const q = o ?? PLAIN, ids = Object.keys(q.bt), size = listed(q.big); return { ovr: q.ovr, type: q.type, gift: giftFrom(q.r), tend: tendFrom(q.r), badges: ids, tiers: Object.fromEntries(ids.map((id) => [id, q.bt[id] - 1])), ...(q.style ? { style: cleanStyle(q.style) } : {}), ...(Number.isInteger(q.pos) && q.pos >= 0 && q.pos < 5 ? { pos: q.pos } : {}), ...(size ? { big: size } : {}) }; };
/** What rivals may spend on themselves so that they match these cards. A better career helps, but they come some of the way along. */
export const matching = (cards) => { const o = cards.reduce((n, q) => n + (q ?? PLAIN).ovr, 0) / Math.max(1, cards.length); return cards.length ? 24000 * 2 ** (((o - 78) * 0.6) / 7) : 24000; };
