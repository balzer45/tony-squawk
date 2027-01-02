// The campaign on a LAN. The host's save is the one being played; everybody else joins its crew with their own flamingos, and takes home what they earn.
// lan.js is the room and carries matches. This keeps every computer in the same place: hangout, scene, race, results.
import { hand } from '../game/atlas.js';
import { GAMES } from '../party/games.js';
import { armsNow, nextGame, tooFew } from '../party/cup.js';
import { armsOf } from '../party/setups.js';
import { FIELD } from '../party/PartySim.js';
import { cribMatch } from '../story/crib.js';
import { SCENES } from '../story/script.js';
import { PLACES } from '../hangout/places.js';
import { inWorld } from '../hangout/cityGrid.js';
import { venueOf } from '../hangout/venues.js';
import { waitWord } from './pace.js';
import { GuestWire, HostWire } from './wire.js';
import { cleanTable, packOut, readOut, rosterOf, squads, tableOf, text, viewOf } from './crew.js';

const NOTICE = 4;                                         // seconds between somebody picking something and everybody going there
export function createCamp(ctx, net) {
  const { C, S, hud, audio, show, btn, esc } = ctx; let on = false, table = null, roster = { players: [], owners: [] }, place = null, call = null, next = null, again = null, worn = [], sent = '', stale = 0, out = null, settling = false;
  const banner = document.body.appendChild(Object.assign(document.createElement('p'), { id: 'call', hidden: true })), host = () => net.role() === 'host', all = (m) => net.all(m), company = () => [...net.peers.values()].some((q) => q.hello);
  const wear = (p) => JSON.stringify([p.name, p.look, p.upgrades]), slots = net.slots;

  // ---------- who is here
  /** The host counts heads whenever everybody goes somewhere, and tells the rest how the campaign stands. */
  function sync() { if (!on || !host()) return; quiet(); roster = Object.assign(roster, rosterOf(ctx.mine(), [...net.peers].filter(([, q]) => q.hello))); worn = roster.players.map(wear); fresh(); }
  const fresh = () => { const m = { t: 'camp', table: viewOf(table, C.keyOf) }; for (const [id, q] of net.peers) if (q.hello) net.say(id, { ...m, you: roster.owners.map(([p, seat]) => (p === id ? seat : -1)) }); };
  /** Entrants numbered by their place in the crew become entrants who belong to a computer. */
  const seat = (list) => { let n = 0; return list.map((e) => { if (!(e.human >= 0)) return e; const owner = roster.owners[e.human]; return { ...e, owner, human: owner[0] ? 4 + n++ : owner[1] }; }); };
  const seatOf = (i) => (host() ? (roster.owners[i]?.[0] === 0 ? roster.owners[i][1] : -1) : roster.owners[i] ?? -1);

  // ---------- going places together. Anybody may choose; everybody gets a moment's notice
  const plans = {
    event: (m) => { const f = place === 'hang' && C.findEvent(m.id); return f && C.eventOpen(table, m.id) && { text: `picked ${f.ev.name}`, go: () => { if (table.active?.id !== m.id) C.startEvent(table, m.id); ctx.out(ctx.launch); } }; },
    next: () => { const todo = place === 'hang' && S.nextStep(table); return todo && todo.act !== 'done' && { text: `picked ${todo.title}`, go: () => ctx.out(ctx.goNext) }; },
    go: (m) => place === 'hang' && PLACES[m.li] && ctx.hang.reached(m.li) && m.li !== ctx.hang.at && { text: `is taking everybody to ${PLACES[m.li].name}`, go: () => ctx.hang.open(m.li) },
    game: (m) => { if (place !== 'hang' || !Object.hasOwn(GAMES, m.id) || !(GAMES[m.id].mini || inWorld(PLACES[ctx.hang.at].id, () => venueOf(m.id)))) return null; const G = GAMES[m.id], most = G.squad ? net.ROOM : FIELD; if (roster.players.length > most) return { no: `${G.name} takes up to ${most} players` }; return { text: `wants to play ${G.name}`, go: () => { ctx.hang.keep(); arcade(m.id); } }; },
    on: () => place === 'results' && next && { text: 'is ready to go on', go: () => next() },
    again: () => place === 'results' && again && { text: 'wants another go', go: () => again() },
    yes: () => place === 'offer' && { text: 'wants to play', go: match }, no: () => place === 'offer' && { text: 'says not tonight', go: () => ctx.crib.leave() },
  };
  function want(act, m = {}, who = 0) { if (!host()) return net.tell({ t: 'want', act, who, ...m }); ask(act, m, 0, who); }
  function ask(act, m, peer, who) {
    const plan = !call && !settling && Object.hasOwn(plans, act) && plans[act](m); if (!plan) return; const i = Math.max(0, roster.owners.findIndex(([p, s]) => p === peer && s === who)); if (plan.no) return note(i, plan.no, '#ff9a8a', 3); if (!company()) return plan.go();
    call = { text: `${roster.players[i].name} ${plan.text}`, go: plan.go, t: NOTICE }; all({ t: 'call', text: call.text });
  }
  const quiet = () => { call = null; banner.hidden = true; };
  function tick(dt) {
    if (!on) return; if (stale > 0 && (stale -= dt) <= 0) changed(); if (!call) return; call.t -= dt; if (call.t <= 0) { const { go } = call; quiet(); if (!go) return; settling = true; return net.settle(() => { settling = false; slow([]); if (on) go(); }); }
    const line = `${call.text}. Off in ${Math.ceil(call.t)}`; if (banner.textContent !== line) banner.textContent = line; banner.hidden = false;
  }

  /** The same line says who is still being waited for. */
  const slow = (L) => { if (!on) return; if (L.length) { banner.textContent = `Waiting for ${waitWord(L)} to catch up…`; banner.hidden = false; } else if (!call) banner.hidden = true; };

  // ---------- the host leads
  /** Start the host's campaign for everybody in the room. */
  function start() { ctx.seat(net.prefs.crew); const s = ctx.mine(); s.crew = net.prefs.crew; roster = rosterOf(s, []); table = tableOf(s, roster); on = true; sent = ''; ctx.campaign(); }
  function scene(ids) { sync(); place = 'scene'; all({ t: 'scene', ids }); }
  /** A new hangout has opened here: hand everybody the recipe. stay: nobody walked anywhere, somebody just joined or left. */
  function hang(ses, spec, stay) {
    if (!host()) { const w = new GuestWire(ses, net.me(), net.tell); ses.wire = w; return net.wire(w); }
    place = 'hang'; next = again = null; const w = new HostWire(ses, spec.entrants.filter((e) => e.owner[0]).map((e) => ({ peer: e.owner[0], seat: e.owner[1] })), all); for (const [id, q] of net.peers) if (q.hello) net.say(id, { t: 'hang', stay, spec: net.strip(spec, id) }); ses.wire = w; net.wire(w);
  }
  function race() { sync(); const r = C.currentRace(table); place = 'race'; next = again = null; net.run({ kind: 'race', camp: 'race', ...r, title: `${r.title}: ${r.sub}`, entrants: seat(r.entrants) }); }
  function results(info, then) { place = 'results'; next = then; all({ t: 'out', out: packOut(info) }); net.wire(null); }
  function arcade(id) {
    sync(); const P = ctx.arcade(), us = seat(roster.players.map((_, i) => C.humanEntrant(table, i))).map((e, i) => ({ ...e, up: roster.players[i].upgrades })); place = 'game'; next = ctx.hang.back; again = () => arcade(id);
    net.run({ ...net.partySpec(id, us, { level: tooFew(id, us.length, P.level) ? 1 : P.level, own: true, arms: armsOf(P.rules, id), keyFor: (e) => e.key }), camp: 'arcade', back: PLACES[ctx.hang.at].name });
  }
  function offer() { sync(); place = 'offer'; all({ t: 'offer' }); ctx.crib.page(); }
  function match() { sync(); const { cup, field } = cribMatch(table), list = seat(field), g = nextGame(cup); place = 'game'; next = ctx.crib.leave; again = null; net.run({ kind: 'party', camp: 'crib', id: 'ops', extra: armsNow(cup), seed: g.seed, skill: g.skill, level: 1, entrants: roster.players.length > 6 ? squads(list, 6) : list }); }

  // ---------- money, words and clothes
  /** Something for one player, on whichever computer they are. */
  function note(i, words, color, time, cheer) { const [p, s] = roster.owners[i] ?? [0, 0]; if (p) net.say(p, { t: 'note', seat: s, text: words, color, time, cheer }); else { hud.say(s, words, color, time); if (cheer) audio.cheer(true); } }
  function paid(i, n, q = 0) { const [p, s] = roster.owners[i] ?? [0, 0]; if (p) net.say(p, { t: 'pay', seat: s, n, q }); }
  /** New clothes, parts or a name: everybody sees them, without anybody having to stop. */
  function changed() {
    const c = JSON.stringify(net.crew()); if (c === sent) return; sent = c; if (!host()) return net.tell({ t: 'crew', crew: net.crew() }); refresh();
  }
  function refresh() { if (place !== 'hang') return; const r = rosterOf(ctx.mine(), [...net.peers].filter(([, q]) => q.hello)); if (r.players.length !== roster.players.length) return ctx.hang.regroup(); Object.assign(roster, r); r.players.forEach((p, i) => { const w = wear(p); if (w === worn[i]) return; worn[i] = w; const m = { i, name: p.name, look: p.look, up: p.upgrades }; all({ t: 'dress', ...m }); ctx.hang.dress(i, p.name, p.look, p.upgrades); }); }
  /** One more or one fewer player at this computer. */
  function more(n) { const s = ctx.mine(); if (host()) { n > s.crew ? C.addPlayer(s) : C.dropPlayer(s); net.prefs.crew = s.crew; } else net.prefs.crew = n; ctx.savePrefs(); ctx.seat(net.prefs.crew); ctx.crew(net.prefs.crew); if (host()) { ctx.hang.regroup(); net.update(); } else { sent = JSON.stringify(net.crew()); net.tell({ t: 'crew', crew: net.crew() }); } }

  // ---------- the host listens
  function fromGuest(id, m) { if (!on) return; if (m.t === 'act') return ctx.story.heard(m); if (m.t === 'want' && m.act === 'typed') { const i = roster.owners.findIndex(([p, s]) => p === id && s === (Math.floor(+m.who) || 0)); if (i >= 0) ctx.hang.typed(i, m.text === null ? null : text(m.text, 160)); return; } if (m.t === 'want') ask(String(m.act), { id: text(m.id, 30), li: Math.floor(+m.li) }, id, Math.floor(+m.who) || 0); }
  /** Somebody arrived, left, or brought another player. In a hangout that shows at once; anywhere else they come along to the next stop. */
  const crowd = () => { if (on && host()) refresh(); };

  // ---------- a guest follows
  function fromHost(m) {
    if (m.t === 'camp') { const t = cleanTable(m.table, slots); if (!t) return true; const first = !on; table = t; on = true; roster = { players: t.players, owners: Array.isArray(m.you) ? m.you.map((x) => Math.floor(+x)) : [] }; if (first) welcome(); return true; }
    if (!on) return ['scene', 'hang', 'out', 'act', 'dress', 'note', 'pay', 'call', 'offer'].includes(m.t);
    if (m.t === 'scene') { quiet(); place = 'scene'; net.wire(null); ctx.clear(); ctx.story.play((Array.isArray(m.ids) ? m.ids : []).filter((x) => Object.hasOwn(SCENES, x)), wait); }
    else if (m.t === 'act') ctx.story.heard(m);
    else if (m.t === 'hang') { if (!PLACES[m.spec?.li]) return true; quiet(); place = 'hang'; net.looks(m.spec); if (!m.stay || !ctx.busy()) ctx.clear(); ctx.hang.visit(m.spec, !!m.stay); }
    else if (m.t === 'call') call = { text: text(m.text, 90), t: NOTICE };
    else if (m.t === 'note') { hud.say(Math.max(0, Math.min(3, +m.seat || 0)), text(m.text, 90), /^#[0-9a-f]{6}$/.test(m.color) ? m.color : undefined, Math.min(5, +m.time || 2)); if (m.cheer) audio.cheer(true); }
    else if (m.t === 'pay') earn(+m.seat, Math.max(-100, Math.min(1e5, Math.floor(+m.n) || 0)), Math.max(0, Math.min(1e5, Math.floor(+m.q) || 0)));
    else if (m.t === 'dress') { const i = Math.floor(+m.i), p = table.players[i], c = p && net.clean([m])[0]; if (c) { Object.assign(p, { name: c.name, look: c.look, upgrades: c.up }); ctx.hang.dress(i, c.name, c.look, c.up); } }
    else if (m.t === 'offer') { quiet(); place = 'offer'; ctx.clear(); ctx.crib.page(); }
    else if (m.t === 'out') { const s = ctx.session(); out = s?.sim?.racers ? readOut(m.out, s.sim.racers, s.looks) : null; if (!out) return true; place = 'results'; const mine = ctx.mine(); for (const p of out.out.pay) { const me = p.racer.human >= 0 && p.racer.human < 4 && mine.players[p.racer.human]; if (!me) continue; const was = C.playerLevel(me); p.sequins = C.sequinsFor(p.total, 'race'); C.earn(me, p.total, p.sequins); me.xp += Math.round(p.total * 0.8) + 40; p.levelUp = C.playerLevel(me) > was ? C.playerLevel(me) : 0; if (out.out.reward) hand(me, out.out.reward); } ctx.persist(); net.wire(null); ctx.shown(out); }
    else return false; return true;
  }
  function earn(i, n, q, words) { const p = ctx.mine().players[i]; if (!p || !n) return; C.earn(p, n, q); ctx.persist(); if (words) hud.say(i, words, '#ffd21f', 5); }
  /** Everybody new here is asked once whether they want to catch up with somebody in the party. */
  function welcome() { sent = JSON.stringify(net.crew()); asks = Array.from({ length: net.prefs.crew }, (_, i) => i); }
  let asks = [];
  /** Between two stops. The card only shows if the wait is long enough to wonder about. */
  function wait() { ctx.state('waiting'); const at = place; setTimeout(() => { if (on && place === at && ctx.stateIs('waiting') && !net.playing()) show(() => [`<section class="card mid"><h2>One moment</h2><p>${esc(table.players[0].name)} is getting the next part ready.</p><div class="stack">${btn('Leave the LAN game', 'leave')}</div></section>`, { leave: net.quit }]); }, 900); }
  /** Once you are standing somewhere you can read it. The hangout goes on behind it. */
  const greet = () => { if (!asks.length || host()) return; const next = () => { const i = asks.shift(); if (i === undefined) return ctx.resume(); ctx.birds.catchUp(i, next, net.prefs.crew); }; ctx.state('paused'); next(); };

  function off() { if (!on) return; on = false; table = null; place = null; next = again = out = null; settling = false; roster = { players: [], owners: [] }; asks = []; quiet(); ctx.story.drop(); ctx.hang.drop(); }
  const api = { get host() { return host(); }, get full() { return roster.players.length >= net.ROOM; }, get here() { return net.prefs.crew; }, seatOf, seat, sync, scene, hang, race, results, offer, want, note, paid, fresh, more, greet, all, tell: net.tell, quit: () => net.quit(), room: () => net.toRoom() };
  return { start, off, tick, slow, fromGuest, fromHost, crowd, changed: () => { if (on) stale = 0.5; }, get link() { return on ? api : null; }, get table() { return on ? table : null; }, get on() { return on; }, get place() { return place; }, set place(p) { place = p; quiet(); } };
}
