// What you find out by talking: about the bird in front of you, and about birds of its temper. The first is a life (lives.js), the second is how that kind of bird takes things (bondTalk.js, bonds.js), so what you learn is true and can be used.
import { storyOf, topicsOf } from '../hangout/lives.js';
import { TEMPERS } from './bondTalk.js';

const PLURAL = { hot: 'Hotheads', vain: 'Show-offs', sly: 'Schemers', prof: 'Know-it-alls', old: 'Old-timers', sweet: 'Sweethearts', bard: 'Tragedians', flat: 'Deadpans' }, WAY = { nice: ['love to hear something kind', 'do not trust kind words'], joke: ['love a good joke', 'cannot stand jokes'], tease: ['like to be teased', 'take teasing very badly'] };
const HABIT = { hot: 'shout first and feel sorry afterwards', vain: 'think every story is about them', sly: 'answer a question with a hint', prof: 'count everything, twice', old: 'have seen it all, and it was better then', sweet: 'worry about you more than about themselves', bard: 'make a tragedy of a lost button', flat: 'are never as bored as they sound' };
const GRUDGE = { hot: 'take an insult or a knock harder than others', vain: 'hold a grudge like most birds do', sly: 'hold a grudge like most birds do', prof: 'hold a grudge like most birds do', old: 'shrug off a knock that others would never forgive', sweet: 'forgive more easily than others when you say sorry', bard: 'take an insult or a knock harder than others', flat: 'hold a grudge like most birds do' };
const FAULT = { honk: 'cannot stand a loud noise up close in a race', shadow: 'go to pieces when somebody runs right behind them', pass: 'fall apart for a while after being passed' };
/** After how many talks with birds of one kind each of these is learned. */
export const STEPS = [2, 5, 9, 14, 20];
const typeFact = (k, i) => { const t = TEMPERS[k]; return [WAY[t.likes]?.[0], WAY[t.hates]?.[1], HABIT[k], GRUDGE[k], FAULT[t.weak]][i]; };
export const typeName = (k) => PLURAL[k], typeFacts = (B, k) => STEPS.map((n, i) => ((B?.types?.[k] ?? 0) >= n ? typeFact(k, i) : null)).filter(Boolean);
export const cleanTypes = (o) => Object.fromEntries(Object.keys(TEMPERS).filter((k) => Number.isFinite(o?.[k])).map((k) => [k, Math.max(0, Math.min(1e6, Math.floor(o[k])))]));
const TELL = { job: (L) => `Works: ${L.job}`, home: (L) => `Lives in ${L.home}`, kin: (L) => (L.kin ? `Has a ${L.kin.rel}, ${L.kin.name}, who ${L.kin.does}` : 'Has no family in the city'), mate: (L) => (L.mate ? `Works with ${L.mate}` : null), food: (L) => `Loves ${L.food}`, likes: (L) => `Enjoys ${L.likes}`, hate: (L) => `Cannot stand ${L.hate}`, pet: (L) => (L.pet ? `Has ${L.pet}` : 'Has no pet'), past: (L) => L.past[0].toUpperCase() + L.past.slice(1), hope: (L) => `Wants to ${L.hope}`, age: (L) => `Is ${L.age} years old`, secret: (L) => `Secret: ${L.secret}` };
export const KNOWABLE = Object.keys(TELL), factOf = (q, k) => TELL[k]?.(storyOf(q)) ?? null, factsOf = (q) => (q.learned ?? []).map((k) => factOf(q, k)).filter(Boolean);
/** One exchange further. how: whether it went well (1), badly (-1) or neither. Returns [who, what] when something was found out, or null. A bird you upset tells you nothing about itself, but it still shows you what its kind is like. */
export function learn(B, q, { text = '', how = 0, friend = false } = {}) {
  const T = (B.types ??= {}), n = T[q.kind] = (T[q.kind] ?? 0) + 1, i = STEPS.indexOf(n); const L = (q.learned ??= []), open = KNOWABLE.filter((k) => !L.includes(k) && (k !== 'secret' || friend) && factOf(q, k)), asked = text && open.find((k) => topicsOf(text).includes(k)); let got = null; q.talks = (q.talks ?? 0) + 1;
  if (how >= 0 && (asked || (open.length && q.talks % 2 === 0))) { got = asked || open[(q.talks * 7 + q.name.length) % open.length]; L.push(got); } if (i >= 0) return [PLURAL[q.kind], `${typeFact(q.kind, i)}`]; return got ? [q.name.split(' ')[0], factOf(q, got)] : null;
}
