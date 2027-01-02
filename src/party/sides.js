// The screen before every match of Flamingsketball: everybody moves their own controller to a side, and says whether they play the whole team or only their own bird.
// One list of people is the truth (V below). At one computer it changes on the spot; on a LAN the host keeps it, the others send what they pressed and draw what comes back.
import { padWords, familyOf } from '../input/pads.js';
import { padArt } from '../ui/padArt.js';

const HOME = 0, AWAY = 1, WATCH = -1;
/** V: { clubs: [home, away] as { name, color, sub }, folk: [{ name, side, lock, ready, birds: [who they would be at home, away], pc }], max: places on a side, idle: may somebody sit out, both: does each side need a person }. */
export const sideOrder = (V) => (V.idle ? [AWAY, WATCH, HOME] : [AWAY, HOME]);   // left to right, like the scoreboard
const on = (V, side) => V.folk.filter((p) => p.side === side).length;
/** One person changes their mind. patch: { side } or { lock } or { ready }. Returns false when that cannot be. */
export function turnSide(V, i, patch) {
  const p = V.folk[i]; if (!p || !patch) return false;
  if (patch.side !== undefined) { if (p.stay || !sideOrder(V).includes(patch.side) || patch.side === p.side || (patch.side !== WATCH && on(V, patch.side) >= V.max)) return false; p.side = patch.side; p.ready = false; return true; }
  if (patch.lock !== undefined) { if (p.fixed || p.side === WATCH) return false; p.lock = !!patch.lock; return true; }
  if (patch.ready !== undefined) { p.ready = !!patch.ready; return true; } return false;
}
/** Why the match cannot start yet, or an empty text. */
export const sideWhy = (V) => (!on(V, HOME) && !on(V, AWAY) ? 'Somebody has to play.' : V.both && (!on(V, HOME) || !on(V, AWAY)) ? 'There are no computer rivals, so each side needs a player.' : '');
export const sidesReady = (V) => !sideWhy(V) && V.folk.every((p) => p.ready || p.side === WATCH);
/** Who sits where to begin with. together: friends on one side. */
export const firstSides = (n, together, max) => Array.from({ length: n }, (_, i) => (together ? (i < max ? HOME : AWAY) : i % 2 ? AWAY : HOME));
/** Places for a match without a league: people where they chose to be, computer birds in what is left. picks: { [key of the entrant]: { side, lock } }. */
export function seatBirds(birds, picks, size) {
  const n = [0, 0], seats = birds.map((b) => { const s = b.human >= 0 ? picks[b.key]?.side ?? HOME : null; if (s !== null) n[s]++; return s; }); for (let i = 0; i < birds.length; i++) if (seats[i] === null) { const s = n[0] <= n[1] && n[0] < size ? HOME : n[1] < size ? AWAY : n[0] < size ? HOME : n[0] <= n[1] ? HOME : AWAY; seats[i] = s; n[s]++; }
  return { seats, locks: birds.map((b) => b.human >= 0 && !!picks[b.key]?.lock) };
}

/** ctx: show, esc, btn, audio, toast, kit, grab(f): every frame of the controllers goes to f until another screen opens. */
export function createSides(ctx) {
  const { show, esc, btn, audio } = ctx; let V = null, H = null, wait = 0;
  const seatOf = (p) => H.mine(p), slot = (n) => ctx.kit.input.slots[n], word = (n, k, key) => { const s = slot(n); return s?.index >= 0 ? padWords(k, familyOf(s.id)) : key; };
  function change(i, patch) { if (H.change(i, patch) === false) audio.ui(false); else audio.ui(); }
  function lane(p, i) {
    const mine = seatOf(p) >= 0, s = slot(seatOf(p)), row = sideOrder(V), what = p.side === WATCH ? 'Watching' : p.lock ? `Only ${esc(p.birds[p.side])}` : 'The whole team';
    return `<div class="lane${p.ready ? ' set' : ''}" style="--n:${row.length}">${row.map((side) => (side === p.side ? `<button class="chip${mine ? ' mine' : ''}" data-do="lock" data-arg="${i}"${mine ? '' : ' aria-disabled="true"'} style="--c:${side === WATCH ? '#8d7bb0' : V.clubs[side].color}">${mine ? padArt(s?.index >= 0 ? familyOf(s.id) : 'keyboard') : ''}<b>${esc(p.name)}</b><small>${what}</small><em>${p.ready ? 'Ready' : mine || p.still ? '' : esc(p.pc ?? '')}</em></button>` : `<button class="gap" data-do="to" data-arg="${i}:${side}"${mine ? '' : ' aria-disabled="true"'} aria-label="${esc(p.name)}: ${side === WATCH ? 'watch' : esc(V.clubs[side].name)}"></button>`)).join('')}</div>`;
  }
  function draw() {
    const club = (c) => `<div style="--c:${c.color}"><b>${esc(c.name)}</b><small>${esc(c.sub ?? '')}</small></div>`, mine = V.folk.find((p) => seatOf(p) >= 0), n = mine ? seatOf(mine) : 0, why = sideWhy(V);
    show(() => [`<section class="card order sides"><h2>${H.title ?? 'Pick your side'}</h2><div class="halls" style="--n:${V.idle ? 3 : 2}">${club(V.clubs[1])}${V.idle ? '<div class="mid"><small>Watch</small></div>' : ''}${club(V.clubs[0])}</div>${V.folk.map(lane).join('')}
      <p class="note" aria-live="polite">${why || (V.folk.every((p) => p.ready || p.still || p.side === WATCH || seatOf(p) >= 0) ? H.note ?? '' : 'Waiting for the others.')}</p><p class="keys">${slot(n)?.index >= 0 && familyOf(slot(n).id) === 'touch' ? '<span><b>Tap the other side</b> to change sides</span><span><b>Tap your bird</b> for the whole team, or only your own</span>' : `<span><b>Left, right</b> change sides</span><span><b>${word(n, 'Triangle', slot(n)?.kb === 1 ? '/' : 'F')}</b> the whole team, or only your own bird</span><span><b>${word(n, 'Cross', slot(n)?.kb === 1 ? 'Right Shift' : 'Space')}</b> ready</span>`}</p>
      <div class="row">${H.boss ? btn(H.go ?? 'Start', 'go', undefined, 'main') : ''}${H.back ? btn('Back', 'back') : ''}</div></section>`,
    { to: (a) => { const [i, side] = a.split(':'); if (seatOf(V.folk[+i]) >= 0) change(+i, { side: +side }); }, lock: (a) => { const p = V.folk[+a]; if (p && seatOf(p) >= 0) change(+a, { lock: !p.lock }); }, go: () => { const w = sideWhy(V); if (w) return ctx.toast(w); H.start(); }, back: () => H.back() }], 'sides');
    document.activeElement?.blur();
  }
  /** What every controller at this computer does here. */
  function press(who, m, dt) {
    wait = Math.max(0, wait - dt); if (!V || wait) return; const input = ctx.kit.input, alone = V.folk.filter((p) => seatOf(p) >= 0).length < 2; if (input.escaped) return H.back?.(); if (input.entered && H.boss) { const w = sideWhy(V); return w ? ctx.toast(w) : H.start(); }
    const now = V; for (let i = 0; i < now.folk.length; i++) {
      const p = now.folk[i], n = seatOf(p); if (n < 0) continue; const k = who[n]?.pick; if (!k) continue; const row = sideOrder(now), at = row.indexOf(p.side), by = (k.right || (alone && m.right) ? 1 : 0) - (k.left || (alone && m.left) ? 1 : 0);
      if (by) { const to = row[at + by], skip = row[at + by * 2]; if (to === undefined) continue; if (H.change(i, { side: to }) === false && skip !== undefined) change(i, { side: skip }); else audio.ui(); } else if (k.alt) change(i, { lock: !p.lock }); else if (k.back) { if (p.ready) change(i, { ready: false }); else return H.back?.(); } else if (k.ok && !p.ready) change(i, { ready: true }); if (V !== now) return;
    }
  }
  return {
    /** hooks: mine(person): the seat at this computer or -1, change(i, patch): false when refused, start, back, boss: may this computer start the match. */
    open(state, hooks) { V = state; H = hooks; wait = 0.25; draw(); ctx.grab(press); },
    /** The list has changed. */
    draw(state = V) { V = state; if (V) { draw(); ctx.grab(press); } }, close() { V = H = null; ctx.grab(null); }, get state() { return V; },
  };
}
/** The screen for people at one computer: the list changes on the spot, and the match starts when all are ready. */
export function sidesHere(sides, V, { start, back }) {
  const go = () => { sides.close(); start(V); }; sides.open(V, { boss: true, mine: (p) => p.seat, back: back && (() => { sides.close(); back(); }), start: go, change(i, patch) { if (!turnSide(V, i, patch)) return false; if (sidesReady(V)) go(); else sides.draw(V); return true; } });
}
