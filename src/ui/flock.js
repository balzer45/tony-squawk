// Picking a flamingo: who is playing, the list of up to 30, and catching up with somebody in the party. src/game/flock.js keeps the list.
import { MOST, made } from '../game/flock.js';

export function createFlockMenu(ctx) {
  const { show, btn, item, tab, esc, money, glitter, C, flock } = ctx, save = () => ctx.save(), LEAST = 100;   // SB somebody must be ahead by before catching up is worth a question
  const parts = (p) => Object.values(p.upgrades).reduce((a, b) => a + b, 0), about = (p) => `Level ${C.playerLevel(p)}, ${parts(p)} upgrade${parts(p) === 1 ? '' : 's'}, ${money(p.bucks)} and ${glitter(p.sequins)} to spend`, full = () => ctx.toast(`${MOST} flamingos is the most there can be. Delete one first, under Your flamingos.`);
  /** The bird under the highlight stands on the turntable. rows: a list of players, in the order of their data-see. */
  const look = (rows, first) => { ctx.state('garage'); const put = (i) => { const p = i === null ? first : rows[+i]; if (p) ctx.see(C.lookOfPlayer(p)); }; put(null); ctx.rows(put); };
  /**
   * "Who is Player 2?" n: how many play here once this one has sat down. live: a race is waiting behind this, so nothing else may take the screen. poor: whether catching up is offered.
   */
  function who(seat, { n = seat + 1, live = false, poor = true, back, then }) {
    ctx.bank(); ctx.persist(); const now = save().players[seat], mine = made(now), L = flock.list().filter((p) => p.id !== now.id), at = (p) => { const i = flock.seatOf(save(), p.id); return i >= 0 && i < n ? i : -1; };
    const leave = (f) => { ctx.rows(() => {}, true); f(); }, next = () => leave(() => { ctx.persist(); if (poor) catchUp(seat, then, n); else then(); });
    if (!live) look([now, ...L], now);
    show(() => [`<section class="card mid tall"><h2>Who is Player ${seat + 1}?</h2><p>${L.length || mine ? 'Pick any flamingo on this computer. Each keeps its own looks, money, upgrades and career.' : 'Every player has a flamingo of their own.'}</p><div class="stack">
      ${item(esc(now.name), mine ? about(now) : 'Straight in. Change looks and name whenever you like', mine ? 'Keep' : 'Go', 'keep', '', { cls: 'go', see: 'row:0' })}${btn('New flamingo', 'fresh', undefined, 'main')}</div>${L.length ? `<h3>Your flamingos, ${flock.size} of ${MOST}</h3>` : ''}<div class="stack">${L.map((p, i) => item(esc(p.name), about(p), at(p) >= 0 ? `Player ${at(p) + 1}` : 'Choose', 'take', p.id, { off: at(p) >= 0, see: `row:${i + 1}` })).join('')}${btn('Back', 'back')}</div><p class="note"></p></section>`,
    { keep: () => { now.joined = true; next(); }, back: () => leave(back), take: (id) => (flock.seat(save(), seat, id) ? next() : full()),
      fresh: () => { if (!flock.fresh(save(), seat)) return full(); ctx.persist(); if (live) return next(); leave(() => ctx.creator.open(seat, { back: next })); } }], 'flock-who');
  }
  /** Auto catch-up. Somebody who has earned less than others here may have the difference, to spend at once. Nobody has to. */
  function catchUp(seat, then, n = seat + 1) {
    const p = save().players[seat], rich = ctx.party(seat, n).filter((q) => C.behind(p, q) >= LEAST).sort((a, b) => b.earned - a.earned); if (!rich.length) return then();
    show(() => [`<section class="card mid tall"><h2>Catch up, ${esc(p.name)}?</h2><p>The others have been at this for a while. Pick somebody to match, and you get the Shrimp Bucks to have earned as much as they have in their whole career, for upgrades of your own choice.</p><div class="stack">
      ${rich.map((q, i) => item(`Match ${esc(q.name)}`, `${money(q.earned)} earned so far. You go to level ${Math.max(C.playerLevel(p), C.playerLevel(q))}`, `+${money(C.behind(p, q))}`, 'take', i, { cls: i ? '' : 'go' })).join('')}${btn('No thanks, I start from here', 'no')}</div></section>`,
    { take: (i) => { const got = C.lift(p, rich[+i]); ctx.persist(); ctx.audio.cheer?.(true); then(); ctx.toast(`${p.name} gets ${money(got)}. And sequins to dress up with.`); }, no: then, back: then }], 'flock-catch');
  }
  /** Everybody at this computer, to change places or catch up. done(): back to where this came from. */
  function seats(n, done, poor = true) {
    ctx.bank(); const again = () => seats(n, done, poor), P = save().players.slice(0, n), late = (p, i) => poor && ctx.party(i, n).some((q) => C.behind(p, q) >= LEAST); look(P, P[0]);
    show(() => [`<section class="card mid tall"><h2>Who is playing</h2><div class="stack">${P.map((p, i) => `<div class="row">${item(`Player ${i + 1}: ${esc(p.name)}`, about(p), 'Change', 'who', i, { see: `row:${i}` })}${late(p, i) ? btn('Catch up', 'late', i, 'fit alt') : ''}</div>`).join('')}${btn('Done', 'back', undefined, 'main')}</div><p class="note"></p></section>`,
      { who: (i) => who(+i, { n, poor, back: again, then: again }), late: (i) => catchUp(+i, again, n), back: () => { ctx.rows(() => {}, true); done(); } }], 'flock-seats');
  }
  /** From the title screen: every flamingo there is. */
  function home() {
    ctx.bank(); ctx.persist(); const L = flock.list(), at = (p) => flock.seatOf(save(), p.id); look(L, L[0]);
    show(() => [`<section class="card mid tall"><h2>Your flamingos</h2><p>${L.length} of ${MOST}. Whoever joins a game on this computer can play as any of them, in every save slot.</p><div class="stack">${btn('New flamingo', 'fresh', undefined, 'main')}${L.map((p, i) => item(esc(p.name), about(p), at(p) >= 0 ? `Player ${at(p) + 1}` : 'Open', 'one', p.id, { see: `row:${i}` })).join('')}${btn('Back', 'back')}</div><p class="note"></p></section>`,
      { fresh: () => { const p = flock.fresh(save(), null); if (!p) return full(); edit(p.id); }, one: (id) => one(id), back: () => { ctx.rows(() => {}, true); ctx.menu(); } }], 'flock-home');
  }
  /** Shape, colours and name. A bird in a seat is changed there, one without is changed on the list. */
  function edit(id) { ctx.rows(() => {}, true); const i = flock.seatOf(save(), id), back = () => one(id); if (i >= 0) return ctx.creator.open(i, { back }); ctx.creator.open(0, { bird: flock.get(id), keep: () => flock.touch(id), back }); }
  function one(id) {
    const p = flock.get(id); if (!p) return home(); let sure = false; look([p], p);
    show(() => { const at = flock.seatOf(save(), id); return [`<section class="card mid tall"><h2>${esc(p.name)}</h2><p>${about(p)}. ${money(p.earned)} earned in a whole career.</p><div class="stack">${btn('Looks and name', 'edit', undefined, 'main')}</div><h3>Plays as</h3><div class="tabs">${save().players.map((_, i) => tab(`Player ${i + 1}`, 'seat', i, i === at)).join('')}</div>
      <div class="stack" style="margin-top:14px">${at >= 0 ? '<p class="hint">Sits in this save. To delete it, let somebody else have the seat first.</p>' : btn(sure ? 'Really delete? This cannot be undone' : 'Delete', 'drop')}${btn('Back', 'back')}</div><p class="note"></p></section>`,
      { edit: () => edit(id), seat: (i) => { if (!flock.seat(save(), +i, id)) return full(); ctx.persist(); ctx.redraw(); }, drop: () => { if (!sure) { sure = true; return ctx.redraw(); } flock.remove(id); home(); }, back: home }]; }, 'flock-one');
  }
  return { who, catchUp, seats, home };
}
