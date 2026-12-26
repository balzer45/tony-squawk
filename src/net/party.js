// Flamingo party on a LAN. The host's computer keeps the board and works out what happens; the others are told, show it at their own pace, and send back what their players choose.
// A minigame is an ordinary LAN match in between. Whoever joins late watches until the next party.
import { BIOMES } from '../core/data.js';
import { cleanForm } from '../core/form.js';
import { randomSeedName } from '../core/rng.js';
import { BOARDS } from '../board/boards.js';
import { BoardSession } from '../board/BoardSession.js';
import { chooseGames, boardOpts, boardTurns, endTable, endTitle, gameRows, gameTable, gameTitle, helpHTML, itemsHTML, keyTable } from '../board/menu.js';
import { act, gameOver, reviveBoardGame, takeOver } from '../board/rules.js';
import { cast, cleanChoice, newTable, payTable, placesOf, seated, seatsAt } from '../board/table.js';
import { FIELD } from '../party/PartySim.js';
import { LEVELS } from '../party/cup.js';
import { GAMES } from '../party/games.js';
import { shortFor } from '../board/short.js';
import { text } from './crew.js';

export function createNight(ctx, net) {
  const { show, hide, btn, esc, money, glitter, audio, hud, kit, padText } = ctx, P = net.prefs, host = () => net.role() === 'host'; P.board = cleanChoice(P.board);
  let T = null, E = null, ses = null, spec = null, seen = new Set(), late = [], wait = 0, card = null;
  const mineAt = (i) => (E?.[i] && E[i].human >= 0 && E[i].human < 4 && T.G.people[i].human ? E[i].human : -1), G = () => T.G, all = (m) => net.say('*', { t: 'night', ...m });
  /** The birds as one other computer needs them: its own in seats 0 to 3. */
  const forPeer = (id) => { let k = 0; return E.map((e) => ({ key: e.key, name: e.name, look: e.look, owner: e.owner, human: !e.owner ? -1 : e.owner[0] === id ? e.owner[1] : 4 + k++ })); };
  const tellAll = (make) => { for (const [id, q] of net.peers) if (q.hello) net.say(id, { t: 'night', ...make(id) }); };
  const hooks = {
    mine: mineAt, choose(v) { if (host()) pick(v); else net.tell({ t: 'pick', v, tick: G().tick }); },
    /** Everybody sees the turn to its end before the minigame starts, but nobody waits for a sleeping computer for ever. */
    game() { if (!host()) return net.tell({ t: 'seen', tick: G().tick }); clearTimeout(wait); const from = performance.now(), go = () => { if (!T || G().phase !== 'game') return; if (!ctx.stateIs('race') || (performance.now() - from < 30000 && [...net.peers].some(([id, q]) => q.hello && !seen.has(id)))) { wait = setTimeout(go, 200); return; } rules(); }; go(); },
    over() { if (host()) awards(); else net.tell({ t: 'seen', tick: G().tick }); },
  };
  function pick(v) { const b = act(G(), v); if (!b) return; all({ k: 'more', G: G(), beats: b }); ses.push(b); }
  /** Put the board up, or bring it back after a minigame. */
  function sit(was, beats) {
    card = null; seen = new Set(); ctx.clear(); const old = ses && !ses.gone && ses.B.id === G().board && ses.models.length === E.length; if (old) { ses.G = G(); ses.V = structuredClone(was); ses.wake(beats); } else { ses?.end?.(); ses = new BoardSession(G(), was, beats, E.map((e) => e.look), kit, hooks); ses.keep = true; } if (!host()) ses.wire = { guest: true };
    ctx.begin(ses, true); ctx.crew(P.crew); const B = BOARDS[G().board]; hide(); document.activeElement?.blur(); hud.msg = []; audio.still = false; hud.tune(null); audio.nextSong(BIOMES[B.biome].song, B.style); ctx.state('race');
  }
  function start() {
    const us = net.people(), seed = randomSeedName(), level = LEVELS[P.level].off && us.length < 2 ? 1 : P.level, avg = us.reduce((s, e) => s + ctx.C.garageValue(e.up), 0) / us.length; const cup = { seed: `board/${seed}`, rules: { players: us.length, level, own: P.own, stories: ctx.settings.stories !== false }, games: ['shrimpStorm'], at: 0, budget: avg, field: ctx.C.makeField(`party/board/${seed}`, Math.max(0, FIELD - us.length), 2, { avoid: us.map((e) => e.name) }), points: {}, wins: {} };
    T = newTable(ctx.save(), { choice: P.board, players: us.length, level, own: P.own, seed, us, lan: cup }); E = seated(ctx.save(), T, us); const was = structuredClone(G()), beats = act(G()); back(was, beats);
  }
  function back(was, beats) { tellAll((id) => ({ k: 'sit', E: forPeer(id), rules: T.cup.rules, was, G: G(), beats })); sit(was, beats); net.update(); }
  /** The card before a minigame. The host decides whether everybody practises first. */
  function rules(tried = false) {
    const Q = G().game; if (!Q) return; const g = GAMES[Q.id], v = g.variant && shortFor(Q.id, Q.seed, Q.teams) ? g.variant(shortFor(Q.id, Q.seed, Q.teams)) : g, H = host(); if (H) all({ k: 'rules', tried, G: G() }); ctx.state('menu');
    show(() => [`<section class="card mid tall"><h2>${v.title ? `${v.name}: ${v.title}` : v.name}</h2>${tried ? '<p>That was practice. Nothing counted.</p>' : ''}<p>${v.blurb}</p><div class="stack">${H ? btn('Play', 'play', undefined, 'main') + btn(tried ? 'Practice again' : 'Practice first', 'try', undefined, 'alt') : '<p class="hint">The host starts the game, or a practice round.</p>'}</div>${net.controls(Q.id)}</section>`, { play: () => match(), try: () => match(true) }], 'night-rules');
  }
  function match(trial = false) { const j = cast(T, E); card = null; net.run({ kind: 'party', night: true, trial, id: j.id, extra: j.extra, seed: trial ? `${j.seed}/try${Math.floor(Math.random() * 1e6)}` : j.seed, skill: j.skill, level: T.cup.rules.level, entrants: j.field }); }
  /** A minigame is over. The host counts, and everybody gets the same card. */
  function finished(sim, field, trial) {
    if (trial) { if (host()) return rules(true); return show(() => ['<section class="card mid"><h2>That was practice</h2><p>Nothing counted.</p></section>', {}], 'night-result'); }
    if (!host()) { show(() => [`<section class="card mid"><h2>${sim.game.title ?? sim.game.name}</h2><p>Counting…</p></section>`, {}], 'night-result'); if (card) result(card); return; }
    const Q = G().game, places = placesOf(T, field, sim), was = structuredClone(G()), out = gameOver(G(), places), rows = gameRows(T, E, Q, field, sim, places, out.won), beats = [...late.splice(0), ...out.beats]; tellAll((id) => ({ k: 'card', rows: rows.map((r) => ({ ...r, mine: E[r.i].owner?.[0] === id })) })); result(rows, () => back(was, beats));
  }
  function result(rows, on) { ctx.state('results'); audio.cheer(rows.some((r) => r.mine && r.place === 1)); show(() => [`<section class="card mid tall"><h2>${gameTitle(rows, esc)}</h2><div class="stack">${on ? btn('Back to the board', 'on', undefined, 'main') : '<p>The host takes everybody back to the board.</p>'}</div>${gameTable(rows, esc)}</section>`, { on }], 'night-result'); }
  function awards() { all({ k: 'end', G: G() }); end(); }
  function end() {
    const rows = payTable(ctx.save(), T, E), top = rows.filter((r) => r.place === 1), B = BOARDS[G().board]; ctx.persist(); if (host()) for (const r of top) net.won(E[r.i].owner); off(); ctx.state('results'); ctx.podium(rows, null, B); audio.cheer(top.some((r) => r.human >= 0 && r.human < 4)); net.update();
    show(() => [`<section class="card mid tall"><h2>${endTitle(rows, esc)}</h2><div class="stack" style="margin-bottom:14px">${host() ? btn('Another party', 'again', undefined, 'main') : ''}${btn('Back to the room', 'room', undefined, host() ? 'alt' : 'main')}</div>${endTable(rows, esc, money, glitter)}</section>`, { again: start, room: net.lobby }], 'night-end');
  }
  function off() { clearTimeout(wait); T = E = card = null; late = []; ses?.end(); ses = null; }
  const cleanRows = (L) => (Array.isArray(L) ? L : []).slice(0, 6).map((r) => ({ i: r.i | 0, name: text(r.name, 24), place: +r.place || 0, word: text(r.word, 40), won: +r.won || 0, mine: !!r.mine }));
  return {
    get on() { return !!T; }, get table() { return T; }, start, finished, off,
    /** What the room's card shows for it. */
    match, rows: (n) => boardOpts(P.board, LEVELS[P.level].off && n > 1 ? 0 : seatsAt(P.board, n, P.level), ctx.save()), turns: (tune, n) => ({ ...boardTurns((title, rows, now, set) => () => tune({ title, rows, now, set, always: true }), P.board, n, () => seatsAt(P.board, n, P.level)), minis: () => chooseGames({ show: net.listen, pickOne: net.pickOne, btn, save: ctx.save, families: () => kit.input.families(), changed: ctx.savePrefs, back: net.lobby }, P.board), honours: () => { P.board.honours = !P.board.honours; ctx.savePrefs(); net.lobby(); } }),
    title: () => `Flamingo party: ${BOARDS[P.board.board].name}, ${P.board.rounds} rounds`,
    /** Somebody new in the room while a party is on gets to watch. */
    joined(id) { if (T && !net.playing()) net.say(id, { t: 'night', k: 'sit', E: forPeer(id), rules: T.cup.rules, was: G(), G: G(), beats: [] }); },
    /** A computer went away: computer birds take its places at the table. */
    gone(id) { if (!T || !host()) return; E.forEach((e, i) => { if (e.owner?.[0] !== id) return; e.owner = null; e.human = -1; const b = takeOver(G(), i); if (G().phase === 'game' && !b.some((q) => q.t === 'game')) late.push(...b); else if (b.length) { all({ k: 'more', G: G(), beats: b }); ses.push(b); } }); },
    fromGuest(id, m) { if (!T) return; if (m.t === 'seen') { if (m.tick === G().tick) seen.add(id); return; } const W = G().want; if (m.t === 'pick' && W && m.tick === G().tick && E[W.p].owner?.[0] === id) pick(m.v); },
    fromHost(m) {
      if (m.t !== 'night') return false; if (m.k === 'rules') { const Q = reviveBoardGame(m.G, () => true); if (T && Q) { T.G = Q; if (ses) ses.G = Q; net.unwire(); rules(!!m.tried); } return true; } if (m.k === 'card') { card = cleanRows(m.rows); if (ctx.stateIs('results')) result(card); return true; } if (m.k === 'off') { if (T) off(); return true; }
      const Q = reviveBoardGame(m.G, () => true), beats = Array.isArray(m.beats) ? m.beats : []; if (!Q) return true;
      if (m.k === 'sit') { const was = reviveBoardGame(m.was, () => true) ?? Q, L = Array.isArray(m.E) ? m.E.slice(0, 6) : []; if (L.length !== Q.people.length || !LEVELS[m.rules?.level]) return true; E = L.map((e) => ({ key: text(e.key, 24), name: text(e.name, 24), human: e.human | 0, owner: e.owner, look: { ...e.look, form: cleanForm(e.look?.form) } })); T = { G: Q, cup: { rules: m.rules } }; net.unwire(); sit(was, beats); }
      else if (T && m.k === 'more') { T.G = ses.G = Q; ses.push(beats); } else if (T && m.k === 'end') { T.G = Q; end(); } return true;
    },
    paused(msg, H) {
      show(() => [`<section class="card tall"><h2>${H ? 'Paused for everyone' : 'The game goes on!'}</h2>${msg ? `<p>${esc(msg)}</p>` : ''}<div class="stack">${btn('Resume', 'resume', undefined, 'main')}${btn('Controllers', 'seats', undefined, 'alt')}${H ? btn('End the party', 'stop') : btn('Leave', 'leave')}</div><h3>Controls</h3>${keyTable(kit)}<h3>How it works</h3>${helpHTML()}<h3>Items</h3>${itemsHTML()}<details><summary>Options</summary>${ctx.optionList()}</details><p class="pads">${padText()}</p></section>`,
        { resume: () => { if (H) net.say('*', { t: 'pause', on: false }); ctx.resume(); }, seats: () => ctx.seats(() => { ctx.state('paused'); this.paused(msg, H); }), stop: net.toRoom, leave: net.quit, opt: ctx.opt }], 'pause');
    },
  };
}
