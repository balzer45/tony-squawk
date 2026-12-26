// Flamingo party: choosing a board, the way from the board to a minigame and back, and the last podium. party/menu.js opens it from the party screen; the rules are in rules.js and table.js.
import { ownTune } from '../audio/tunes.js';
import { BIOMES } from '../core/data.js';
import { randomSeedName } from '../core/rng.js';
import { PodiumStage } from '../render/Stage.js';
import { PartySession } from '../party/PartySession.js';
import { tally } from '../party/PartyHUD.js';
import { LEVELS, here, seatPlayers } from '../party/cup.js';
import { TEAMS, TEAM_NAMES } from '../party/teams.js';
import { ord } from '../ui/HUD.js';
import { optRow } from '../ui/picker.js';
import { padWords } from '../input/pads.js';
import { BOARDS, BOARD_IDS } from './boards.js';
import { BoardSession } from './BoardSession.js';
import { ITEMS, MOST, ROUNDS, act, gameOver, newBoardGame } from './rules.js';
import { GAMES } from '../party/games.js';
import { grouped } from '../party/kinds.js';
import { ALL_IDS, gameOpen, shutWord } from '../party/cup.js';
import { backWords } from '../ui/picker.js';
import { PRESETS, chosen } from './short.js';
import { birdOf, cast, cleanChoice, newTable, openGames, payTable, placesOf, reviveTable, seated, seatsAt } from './table.js';

export const HELP = [['Your turn', 'Roll the dice and walk. Before you roll you may use one item.'], ['Golden eggs', 'Whoever has the most at the end wins. The golden goose sells them, and moves on after every sale. Shrimp break a tie.'], ['Blue, red', 'Blue spaces give three shrimp, red ones take three. When as many birds stand on blue as on the rest, the minigame is played two sides against each other.'], ['Other spaces', 'Green: something only this board does. Orange: an item. Yellow: a lucky wheel. Purple: Count Quackula, who is bad news. Pink: a duel for shrimp.'], ['Stops', 'The shop, the bank and the pigeon loft are places you pass. They do not count as a step.'], ['After every round', 'A short minigame. Ten shrimp for the winner, six and three for the next two.']];
export const helpHTML = () => `<table>${HELP.map(([a, b]) => `<tr><td><b>${a}</b></td><td>${b}</td></tr>`).join('')}</table>`;
export const itemsHTML = () => `<table>${Object.values(ITEMS).map((I) => `<tr><td>${I.name}</td><td>${I.word}</td></tr>`).join('')}</table>`;
export const BOARD_KEYS = [['Choose a way, an item, a target', 'Left stick', 'W A S D', 'Arrows'], ['Roll, say yes', 'Cross', 'Space', 'Right Shift'], ['See the whole board', 'Hold Triangle', 'Hold C', 'Hold M'], ['Hurry things along', 'Hold Circle', 'Hold Left Shift', 'Hold Enter']];

/** What a minigame did, for its card. won: shrimp per bird of the board; duel: the stake moves over instead. */
export function gameRows(T, E, Q, field, sim, places, won) { return Q.birds.map((i, k) => ({ i, name: E[i].name, mine: here(E[i].human), place: places[k], word: ((b) => (sim.game.survival ? (b.out ? `${b.outAt.toFixed(1)} s` : 'Survived') : tally(sim, b)))(birdOf(T, field, sim, i)), won: Q.duel ? (places[k] > 1 ? -Q.duel.stake : places.some((p) => p > 1) ? Q.duel.stake : 0) : won[i] })).sort((a, b) => a.place - b.place); }
export const gameTitle = (rows, esc) => { const top = rows.filter((r) => r.place === 1); return top.length === rows.length ? 'A draw!' : `${top.map((r) => esc(r.name)).join(' and ')} win${top.length > 1 ? '' : 's'}!`; };
export const gameTable = (rows, esc) => `<div class="scroll"><table><tr><th>Pos</th><th>Flamingo</th><th>Result</th><th>Shrimp</th></tr>${rows.map((r) => `<tr class="${r.mine ? 'me' : ''}"><td>${r.place}</td><td>${esc(r.name)}</td><td>${esc(r.word)}</td><td>${r.won > 0 ? '+' : ''}${r.won}</td></tr>`).join('')}</table></div>`;
export const endTitle = (rows, esc) => { const first = rows.filter((r) => r.place === 1); return `${first.map((r) => esc(r.name)).join(' and ')} win${first.length > 1 ? '' : 's'} the party!`; };
export const endTable = (rows, esc, money, glitter) => `<div class="scroll"><table><tr><th>Place</th><th>Flamingo</th><th>Golden eggs</th><th>Shrimp</th><th>Minigames won</th></tr>${rows.map((r) => `<tr class="${here(r.human) ? 'me' : ''}"><td>${ord(r.place)}</td><td>${esc(r.name)}</td><td>${r.eggs}</td><td>${r.shrimp}</td><td>${r.games}</td></tr>`).join('')}</table></div>${rows.filter((r) => here(r.human)).sort((a, b) => a.human - b.human).map((r) => `<p class="purse"><span>${esc(r.name)}</span><b>+${money(r.paid)}</b>${r.sequins ? `<b class="sequins">+${glitter(r.sequins)}</b>` : ''}${r.levelUp ? `<span class="good">Level ${r.levelUp} reached</span>` : ''}</p>`).join('')}`;
export const keyTable = (kit) => { const F = kit.input.families(); return `<div class="scroll"><table><tr><th></th><th>Controller</th><th>WASD keys</th><th>Arrow keys</th></tr>${BOARD_KEYS.map((k) => `<tr><td>${k[0]}</td><td>${padWords(k[1], F[0] ?? 'sony')}</td><td>${k[2]}</td><td>${k[3]}</td></tr>`).join('')}</table></div>`; };
const firstWords = (t) => t.split('. ')[0].replace(/\.$/, '');
/** Which minigames may come up: a ready-made choice, or your own from a list of all of them. ctx: { show, pickOne, btn, save, families, changed(), back() }. */
export function chooseGames(ctx, c) {
  const open = () => openGames(ctx.save()), groups = grouped(ALL_IDS), L = () => groups.flatMap((g) => g[2]);
  const sets = () => ctx.pickOne({ title: 'Minigames', now: () => c.set, always: true, back: ctx.back, rows: () => Object.entries(PRESETS).map(([k, [name, word, ids]]) => { const n = k === 'own' ? c.own.filter((id) => open().includes(id)).length : ids ? open().filter((id) => ids.includes(id)).length : open().length; return [k, name, `${word}. ${k === 'own' ? `${n} ticked` : `${n} open`}`, { off: n || k === 'own' ? '' : 'Opens later in the campaign' }]; }), set: (v) => { if (v === 'own' && !c.own.some((id) => open().includes(id))) c.own = chosen(open(), c); c.set = v; ctx.changed(); if (v === 'own') own(); } });
  const own = () => { const S = ctx.show(() => { const now = open(); return [`<section class="card mid tall pick"><h2>Your own choice</h2><p class="hint">Tick every minigame you want, then press ${backWords(ctx.families())} or Esc to go back. At least one stays ticked.</p><div class="row" style="margin-bottom:10px">${ctx.btn('Tick all', 'every')}${ctx.btn('Only the first', 'none')}</div><div class="ticks">${groups.map(([k, name, ids]) => { const can = ids.filter((id) => now.includes(id)); return `<h3>${name}${can.length ? ctx.btn(can.every((id) => c.own.includes(id)) ? 'Untick these' : 'Tick these', 'kind', k, 'fit') : ''}</h3>${ids.map((id) => { const off = !gameOpen(ctx.save() ?? null, id); return `<button class="tick many" role="checkbox" aria-checked="${!off && c.own.includes(id)}" data-do="flip" data-arg="${id}" data-see="game:${id}"${off ? ' aria-disabled="true"' : ''}><i class="box"></i><span>${GAMES[id].name}</span><small>${off ? shutWord(id) : firstWords(GAMES[id].blurb)}</small></button>`; }).join('')}`; }).join('')}</div><div class="stack done"><button class="main" data-do="back">Done</button></div></section>`,
    { flip: (id) => { const on = c.own.includes(id); if (on && c.own.filter((q) => now.includes(q)).length < 2) return; c.own = on ? c.own.filter((q) => q !== id) : [...c.own, id]; ctx.changed(); S.redraw(); }, kind: (k) => { const ids = groups.find((g) => g[0] === k)[2].filter((id) => now.includes(id)), full = ids.every((id) => c.own.includes(id)), rest = c.own.filter((id) => !ids.includes(id)); if (full && !rest.some((id) => now.includes(id))) return; c.own = full ? rest : [...rest, ...ids]; ctx.changed(); S.redraw(); }, every: () => { c.own = [...now]; ctx.changed(); S.redraw(); }, none: () => { c.own = [L().find((id) => now.includes(id))]; ctx.changed(); S.redraw(); }, back: sets }]; }); };
  sets();
}
export const gamesWord = (c, save) => { const n = chosen(openGames(save), c).length; return c.set === 'own' ? `${n} of your own` : PRESETS[c.set][0]; };
/** The rows of the setup card that are the same on a LAN. turn(title, rows, now, set): what a press does. */
export const boardOpts = (c, n, save) => `${optRow('Board', BOARDS[c.board].name, 'board')}${optRow('Rounds', c.rounds, 'rounds')}${optRow('Minigames', gamesWord(c, save), 'minis')}${n ? optRow('Flamingos', n, 'birds') : ''}${optRow('Bonus eggs at the end', c.honours ? 'On' : 'Off', 'honours', undefined, true)}`;
export const boardTurns = (turn, c, players, n) => ({ board: turn('Board', () => BOARD_IDS.map((id) => [id, BOARDS[id].name, BOARDS[id].trick, { see: `board:${id}` }]), () => c.board, (v) => { c.board = v; }), rounds: turn('Rounds', () => ROUNDS.map((k) => [k, `${k} rounds`, { 5: 'A quick one', 10: 'The usual evening', 20: 'All night long' }[k] ?? '']), () => c.rounds, (v) => { c.rounds = v; }), birds: turn('Flamingos', () => Array.from({ length: MOST - 3 }, (_, i) => i + 4).filter((k) => k >= players).map((k) => [k, `${k} flamingos`, k > players ? `${k - players} of them computer birds` : 'Only the people here']), n, (v) => { c.birds = v; }) });

export function createBoard(ctx) {
  const { show, pickOne, listen, hide, btn, esc, money, glitter, audio, hud, kit, padText, savePrefs, keys } = ctx, P = ctx.prefs, save = () => ctx.save(); let T = null, E = null, ses = null, job = null, trial = false;
  P.board = cleanChoice(P.board); const C = () => P.board, off = () => LEVELS[P.level].off, count = () => seatsAt(C(), P.players, P.level), put = () => { P.table = T ? structuredClone(T) : null; savePrefs(); }, kept = () => (P.table ? reviveTable(P.table) : null);

  // ---------- choosing
  /** The board turns slowly behind the card. */
  function peek() { if (ses?.preview === C().board && ctx.session() === ses) return; const looks = ctx.looks(), G = newBoardGame({ seed: 'peek', board: C().board, rounds: 5, people: looks.map((_, i) => ({ key: `P${i}`, name: save().players[i].name, human: true })), pool: { solo: [], teams: [], duel: [] } }); ses = new BoardSession(G, G, [], looks, kit, { mine: () => -1 }); ses.preview = C().board; ctx.setSession(ses); }
  function open() {
    T = null; ctx.state('menu'); ctx.crew(P.players); const old = kept(), turn = (title, rows, now, set, more) => () => pickOne({ title, rows, now, set: (v) => { set(v); savePrefs(); peek(); }, back: open, always: true, ...more });
    peek(); const B = BOARDS[C().board];
    show(() => [`<section class="card mid tall"><h2>Flamingo party</h2><p>A board, dice, golden eggs, and a short minigame after every round. Whoever has the most golden eggs at the end wins.</p><div class="stack">${old ? btn('Carry on with your party', 'on', undefined, 'main') : ''}${btn(old ? 'Start a new party' : 'Start', 'go', undefined, old ? 'alt' : 'main')}${boardOpts(C(), off() && P.players > 1 ? 0 : count(), save())}${optRow('Players', P.players, 'players')}<p class="pads">${padText()}</p>${optRow('Computer rivals', LEVELS[P.level].name, 'level')}${optRow('Upgrades', P.own ? 'Your own' : 'Same for everyone', 'own', undefined, true)}</div>
      ${old ? `<p class="hint">Put away: ${esc(BOARDS[old.G.board].name)}, round ${old.G.round} of ${old.G.rounds}, with ${old.G.people.filter((p) => p.human).map((p) => esc(p.name)).join(', ')}.</p>` : ''}<h3>${B.name}</h3><p>${B.word}. ${B.trick}</p><h3>How it works</h3>${helpHTML()}<h3>Controls</h3>${keyTable(kit)}<h3>Items</h3>${itemsHTML()}<div class="stack">${btn('Controllers', 'seats')}${btn('Back', 'back')}</div></section>`,
    { on: () => carryOn(old), go: () => begin(), ...boardTurns(turn, C(), P.players, count), players: turn('Players', () => ctx.crewRows(4), () => P.players, (v) => { P.players = v; ctx.seat(); ctx.crew(v); ses = null; peek(); }), level: turn('Computer rivals', () => ctx.levelRows(P.players < 2 ? 'A board needs somebody to beat' : ''), () => (off() && P.players < 2 ? 1 : P.level), (v) => { P.level = v; }), minis: () => chooseGames({ show: listen, pickOne, btn, save, families: () => kit.input.families(), changed: savePrefs, back: open }, C()), honours: () => { C().honours = !C().honours; savePrefs(); ctx.redraw(); }, own: () => { P.own = !P.own; savePrefs(); ctx.redraw(); }, seats: () => ctx.seats(open), back: () => { ses = null; ctx.lobby(); } }], 'board');
  }

  // ---------- the evening
  function begin() { ctx.seat(); T = newTable(save(), { choice: C(), players: P.players, level: P.level, own: P.own, stories: ctx.settings.stories !== false, seed: randomSeedName() }); E = seated(save(), T); const was = structuredClone(T.G), beats = act(T.G); put(); sit(was, beats); }
  function carryOn(old) { T = old; P.players = T.cup.rules.players; seatPlayers(save(), P.players); ctx.persist(); ctx.crew(P.players); E = seated(save(), T); E.forEach((e, i) => { T.G.people[i].name = e.name; }); if (T.G.phase === 'start') { const was = structuredClone(T.G); return sit(was, act(T.G)); } if (T.G.phase === 'game') { ses = null; return intro(); } sit(structuredClone(T.G), []); }
  const hooks = { mine: (i) => (T?.G.people[i].human ? E[i].human : -1), choose(v) { const b = act(T.G, v); if (!b) return; put(); ses.push(b); }, game: () => intro(), over: () => awards() };
  /** Back on the board, or there for the first time. It is kept while a minigame is on, so coming back takes no time. */
  function sit(was, beats) { if (ses?.G === T.G && !ses.gone) { ses.wake(beats); if (ctx.session() !== ses) ctx.setSession(ses); } else { ses?.end?.(); ses = new BoardSession(T.G, was, beats, E.map((e) => e.look), kit, hooks); ses.keep = true; ctx.setSession(ses); } job = null; const B = BOARDS[T.G.board]; hide(); document.activeElement?.blur(); hud.msg = []; audio.still = false; hud.tune(null); audio.nextSong(BIOMES[B.biome].song, B.style); ctx.state('race'); }
  /** The card before a minigame, with the arena behind it. */
  function intro() {
    ctx.state('menu'); trial = false; audio.still = false; job = cast(T, E); arena(); const Q = T.G.game, G = ctx.session().sim.game, side = (t) => Q.birds.filter((_, k) => Q.side[k] === t).map((i) => esc(E[i].name)).join(' and ');
    show(() => [`<section class="card mid tall"><h2>${G.title ? `${G.name}: ${G.title}` : G.name}</h2>${Q.duel ? `<p class="good">A duel: ${esc(E[Q.duel.a].name)} against ${esc(E[Q.duel.b].name)}, for ${Q.duel.stake} shrimp.</p>` : Q.teams ? `<p><b style="color:${TEAMS[0]}">${TEAM_NAMES[0]}: ${side(0)}</b><br><b style="color:${TEAMS[1]}">${TEAM_NAMES[1]}: ${side(1)}</b></p>` : '<p>Everybody for themselves.</p>'}<p>${G.blurb}</p><div class="stack">${btn('Play', 'play', undefined, 'main')}${btn('Practice first', 'try', undefined, 'alt')}</div><h3>Controls</h3>${keys(job.id, kit.input.families())}<p class="pads">${padText()}</p><div class="row" style="margin-top:12px">${btn('Controllers', 'seats')}${btn('Put the party away', 'away')}</div></section>`, { play: () => play(), try: () => play(true), seats: () => ctx.seats(intro), away: leave }], 'board-game');
  }
  /** The minigame itself. A practice round has its own luck, so nobody learns the real one by heart. */
  function arena() { ctx.setSession(new PartySession(job.id, job.field, { seed: trial ? `${job.seed}/try${Math.floor(Math.random() * 1e6)}` : job.seed, skill: job.skill, extra: job.extra }, kit)); ctx.session().trial = trial; }
  /** Practice counts for nothing, ends whenever the players like, and can be had again. */
  function play(practice = false) {
    if (practice || trial) { trial = practice; arena(); }
    hide(); document.activeElement?.blur(); hud.msg = []; audio.nextSong(job.id === 'ops' || job.id === 'royale' ? 'thrash' : null, ownTune(job.id), null, () => ownTune(job.id)); audio.still = job.id === 'danceOff'; hud.tune(null); ctx.state('race'); }
  /** A minigame is over: shrimp for the winners, then on with the evening. */
  function finished() {
    if (trial) { ctx.state('results'); audio.still = false; return show(() => ['<section class="card mid"><h2>That was practice</h2><p>Nothing counted. Ready for the real one?</p><div class="stack">' + btn('Play for real', 'play', undefined, 'main') + btn('Practice again', 'try', undefined, 'alt') + btn('Read the rules again', 'rules') + '</div></section>', { play: () => play(), try: () => play(true), rules: intro }], 'board-try'); }
    const sim = ctx.session().sim, Q = T.G.game, places = placesOf(T, job.field, sim), was = structuredClone(T.G), out = gameOver(T.G, places); audio.still = false; put(); ctx.state('results'); const rows = gameRows(T, E, Q, job.field, sim, places, out.won); audio.cheer(rows.some((r) => r.mine && r.place === 1));
    show(() => [`<section class="card mid tall"><h2>${gameTitle(rows, esc)}</h2><div class="stack">${btn('Back to the board', 'on', undefined, 'main')}</div>${gameTable(rows, esc)}</section>`, { on: () => sit(was, out.beats) }], 'board-result');
  }
  function awards() {
    const rows = payTable(save(), T, E), B = BOARDS[T.G.board]; T = null; put(); ctx.persist(); ses?.end(); ses = null; ctx.state('results'); ctx.setStage(new PodiumStage(rows, B.biome, B.style)); audio.cheer(rows.some((r) => r.place === 1 && r.human >= 0));
    show(() => [`<section class="card mid tall"><h2>${endTitle(rows, esc)}</h2><div class="stack" style="margin-bottom:14px">${btn('Another party', 'again', undefined, 'main')}<div class="row">${btn('Party lobby', 'lobby')}${btn('Main menu', 'menu')}</div></div>${endTable(rows, esc, money, glitter)}</section>`, { again: open, lobby: ctx.lobby, menu: ctx.menu }], 'board-end');
  }
  function leave() { put(); T = null; ses?.end(); ses = null; audio.still = false; ctx.lobby(); }
  function paused(note) {
    const G = job && ctx.session().sim.game;
    show(() => [`<section class="card tall"><h2>${job && trial ? 'Practice' : 'Paused'}</h2>${ctx.coach.by ? `<p>By <b>${esc(ctx.coach.by)}</b></p>` : ''}${note ? `<p>${esc(note)}</p>` : ''}<div class="stack">${job && trial ? btn('Play for real', 'play', undefined, 'main') : ''}${btn(job && trial ? 'Keep practising' : 'Resume', 'resume', undefined, job && trial ? 'alt' : 'main')}${ctx.coach.rows()}${btn('Set up controllers', 'seats')}${job ? btn('Restart minigame', 'again') : ''}${btn('Put the party away for later', 'away')}</div>${G ? `<h3>${G.title ?? G.name}</h3>${keys(job.id, kit.input.families())}` : `<h3>Controls</h3>${keyTable(kit)}<h3>How it works</h3>${helpHTML()}<h3>Items</h3>${itemsHTML()}`}<details><summary>Options</summary>${ctx.optionList()}</details><p class="pads">${padText()}</p></section>`,
      { ...ctx.coach.on(() => paused(note)), resume: ctx.resume, play: () => play(), seats: () => ctx.seats(() => { ctx.state('paused'); paused(note); }), again: intro, away: leave, opt: ctx.opt }], 'pause');
  }
  return { open, paused, finished, get on() { return !!T; }, get table() { return T; }, get ses() { return ses; } };
}
