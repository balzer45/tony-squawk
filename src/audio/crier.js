// Barnaby Bellows, the town crier: the one voice that says the names players give their birds. Nobody could record those, so VoxForge Studio makes his lines on this computer while a race is still being run (voxforge.mjs).
//   Without the studio he is not there at all. He never talks over anybody, and nobody has to wait for him: a line that is late is left out.
import { askVoice } from '../ai/home.js';
export const CRIER = 'arena_shoutcaster', PATIENCE = 7;
export const CRIES = {
  won: ['{a} wins it! Somebody hold my bell!', 'Hear ye, hear ye! {a} takes the race!', 'It is {a}! {a}, by a beak!', 'First across the line, {a}! I felt the breeze from here!', '{a} has done it! Ring everything that rings!'],
  second: ['{a} wins, and {b} was right there! What a finish!', '{a} first, {b} second! Shake wings, you two!', '{a} takes it, and {b} will want a word!'],
  beaten: ['{a} wins this one. {b}, chin up! It is a long neck, use it!', 'The day goes to {a}! {b}, I still cried your name the loudest!', '{a} by a feather! {b}, they heard you coming three streets away!'],
  party: ['And the winner is {a}!', '{a} wins! Hang it on the wall!', 'Hear ye! {a} beats the whole flock!', 'That one belongs to {a}! Everybody look jealous!'],
  pair: ['{a} and {b} win! I shall need a bigger bell!', 'It goes to {a} and {b}! Well flapped!'],
  draw: ['A draw! I have two arms and one bell! Nobody wins!', 'All square! I climbed up here for that?'],
};
/** A name as it can be said: no pictures, no odd signs, and not a whole song. */
export const sayable = (name) => { const t = String(name ?? '').normalize('NFKC').replace(/[^\p{L}\p{M}\p{N} '.&-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 48); return /[\p{L}\p{N}]/u.test(t) ? t : ''; };
/** What he makes of a result. order: [{ name, human, rank }], the best first. Null when there is nothing to cry. */
export function cryFor(order, { party = false, turn = 0 } = {}) {
  const pick = (k, a, b) => { const L = CRIES[k], x = sayable(a), y = sayable(b); return !x && k !== 'draw' || (!y && L[0].includes('{b}')) ? null : L[turn % L.length].replaceAll('{a}', x).replaceAll('{b}', y); }, top = order.filter((r) => r.rank === 1), us = order.filter((r) => r.human >= 0);
  if (order.length < 2 || !us.length || !top.length) return null; if (party) return top.length === order.length ? pick('draw') : top.length === 1 ? pick('party', top[0].name) : top.length === 2 ? pick('pair', top[0].name, top[1].name) : null;
  if (top[0].human < 0) return pick('beaten', top[0].name, us.reduce((a, b) => (a.rank <= b.rank ? a : b)).name) ?? pick('won', top[0].name); const two = order.find((r) => r.rank === 2); return (two?.human >= 0 && pick('second', top[0].name, two.name)) || pick('won', top[0].name);
}
const H = { 'x-tony-squawk': 'voice' };
export function createCrier(audio, { on = () => true, seek = on, ask = askVoice } = {}) {
  let state = 'ask', next = 0, wait = null, turn = Math.floor(Math.random() * 60), at = 0; const loud = () => [...(audio.lips?.values() ?? [])].some((l) => l.on), ready = () => state === 'on' && on() && audio.spoken !== false && !!audio.ctx;
  const look = () => { state = 'asked'; Promise.resolve().then(() => ask({ headers: H })).then((r) => (r.ok ? r.json() : { state: 'none' })).catch(() => ({ state: 'none' })).then((o) => { state = o.state === 'on' ? 'on' : o.state === 'waking' ? 'ask' : 'none'; next = at + 3; }); };
  const make = async (text) => { try { const r = await ask({ method: 'POST', headers: { ...H, 'content-type': 'application/json' }, body: JSON.stringify({ speaker: CRIER, text, emotion: 'excited' }) }); return r.ok ? await audio.ctx.decodeAudioData(await r.arrayBuffer()) : null; } catch { return null; } };
  return {
    get state() { return state; }, get there() { return state === 'on'; },
    /** Says who won. He waits a moment for whoever is talking, and then lets it go. */
    result(order, o = {}) { if (!ready()) return false; const text = cryFor(order, { ...o, turn: turn++ }); if (!text) return false; const me = wait = { left: PATIENCE, buf: null }; make(text).then((b) => { if (!b && wait === me) wait = null; me.buf = b; }); return true; },
    /** Whatever he was about to say is old news. A line he has begun is finished. */
    forget() { wait = null; },
    tick(dt) { at += dt; if ((state === 'ask' || state === 'none') && seek() && at >= next) look(); if (!wait) return; wait.left -= dt; if (wait.left <= 0) { wait = null; return; } if (wait.buf && !loud()) { const b = wait.buf; wait = null; audio.sayMade(b, { who: 'crier' }); } },
  };
}
