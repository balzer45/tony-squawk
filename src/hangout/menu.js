// The hangouts are where the campaign lives. This opens them, and handles what needs a card: shops, the pause page and the way to the race board. Money and memories go into the save here.
import { VENUES } from './venues.js';
import { FISH, FISH_IDS, kilos } from '../party/fishing.js';
import { controlsTable } from '../party/menu.js';
import { ACTS, MEDALS, MEDAL_PAY, RUN_PAY, medalOf } from './acts.js';
import { ALL_FEATHERS, FAVOR_PAY, FEATHER_PAY, fishPrice, handOver, landFish, newHang, rows, sellFish } from './hang.js';
import { AGAIN_PAY, JOB_PAY, SHRIMP_PAY } from './things.js';
import { HangSession } from './HangSession.js';
import { basketOf, chatWith, folkOf, grayOf, hailed, progress, replied } from './people.js';
import * as Bonds from '../game/bonds.js';
import { theFolk } from './townsfolk.js';
import { PLACES, SPECIALS } from './places.js';
import { BIOMES, giftOf, wareOf } from '../core/data.js';
import { ALL_EGGS, EGGS, EGG_PAY } from './citySpots.js';
import * as S from '../story/story.js';
import { HANG } from './hang.js';
import { converseWith, createBox } from './typing.js';
import { typed as cleanTyped } from './mind.js';
import { STEPS, factsOf, typeFacts, typeName } from '../game/learned.js';
import { TEMPERS } from '../game/bondTalk.js';
import { SEATS } from '../input/InputManager.js';

export function createHang(ctx) {
  const { btn, show, hide, esc, money, glitter, audio, hud, kit, C, padText } = ctx; let li = 0, spots = null; const save = () => ctx.save(), H = () => (save().hang ??= newHang()), P = () => PLACES[li];
  const link = () => ctx.link(), here = (h) => h >= 0 && h < SEATS;   // link: the LAN campaign, when there is one
  const talk = ctx.talk, boxes = Array.from({ length: SEATS }, () => createBox(talk, { esc })); let warmed = false, cur = null;                                         // the hangout that is going on, on screen or not
  /** Money for player i of the crew, wherever they are sitting. */
  const pay = (i, n, how = 'fun') => { const p = save().players[i], q = C.sequinsFor(n, how); if (!n) return; C.earn(p, n, q); link()?.paid(i, n, q); }, both = (n) => `+${n} SB and sequins`, payAll = (n) => { for (let i = 0; i < save().crew; i++) pay(i, n); };
  const tell = (i, words, color, time, cheer) => { const L = link(); if (L) return L.note(i, words, color, time, cheer); hud.say(i, words, color, time); }, tellAll = (...a) => { for (let i = 0; i < save().crew; i++) tell(i, ...a); };
  /** What the secrets of the open world gave goes to everybody in the crew, whoever joined later too. */
  function gifts(fresh = -1) { const E = [...new Set([...(H().eggs ?? []), ...(fresh < 0 ? [] : [fresh])])], keys = E.map((i) => giftOf(EGGS[i].id)); if (E.length >= EGGS.length) keys.push(giftOf('all')); const L = link(); for (const p of new Set([...save().players.slice(0, save().crew), ...ctx.mine().players.slice(0, L ? L.here : save().crew)])) for (const k of keys) if (!p.owned.includes(k)) p.owned.push(k); }
  /** Everybody walks in. where: null for the entrance, 'board' for the race board, 'stay' for wherever they stood. guest: the recipe from the LAN host. */
  function enter(where = null, guest = null) {
    Bonds.setBonds(guest ? guest.bonds : ctx.bonds());   /* on a LAN the host's choice counts */
    const L = link(); if (L && !guest) L.sync(); const s = save(), id = P().id, p = progress(s, li), n = s.crew, still = where === 'stay' && !!L && ctx.busy(); if (!still) { ctx.crew(L ? L.here : n); hide(); document.activeElement?.blur(); hud.msg = []; hud.tune(null); } H().been[id] = 1; const found = (H().feathers[id] ??= []), done = ((H().done ??= {})[id] ??= []), got = ((H().shrimp ??= {})[id] ??= []), eggs = (H().eggs ??= []); gifts();
    const at = where ? byBoard(n).map((q, i) => (where === 'stay' && spots?.[C.keyOf(s, i)]) || q) : null, todo = S.nextStep(s), who = guest?.entrants ?? Array.from({ length: n }, (_, i) => ({ ...C.humanEntrant(s, i), kits: undefined, at: at?.[i] })), spec = guest ?? { li, bonds: Bonds.bondsMode(), seed: Math.floor(Math.random() * 1e6), entrants: (L ? L.seat(who) : who).map((e) => ({ ...e, boss: e.human })) };
    const ses = (cur = new HangSession(spec.entrants, { place: P(), folk: folkOf(s, li), found, done, got, eggs, chat: (m, b) => (m.bond ? hailed(s, li, { id: m.bond, name: m.name }, b.id, { race: !link() }) : chatWith(s, li, m, b.id)), ...(Bonds.bondsOn() ? { hail: (i, b) => hailed(s, li, { id: `c${i}`, name: theFolk()[i].name }, b.id, { race: !link() }), reply: (id, pick, b) => replied(s, id, pick, b.id, { race: !link() }), rival: (i, b) => Bonds.streetFoe(Bonds.birdOf(s, 'c' + i), b.key), grudge: (i, b, what, luck) => grudge(s, i, b.id, what, luck) } : {}), p, gray: grayOf(s, li), next: todo.act === 'done' ? null : todo.title, seed: spec.seed }, kit));
    ses.keepSettings = ctx.savePrefs; ses.voicesOf = ctx.birdVoices; ses.friends = (i) => { const s = save(); if (!s.players[i]) return []; const key = C.keyOf(s, i); return [...Bonds.foeFor(s, key), ...Bonds.friendsOf(s, key)].map((q) => ({ id: q.id, name: q.name, foe: q.foe === key })); }; ses.purse = (i) => { const p = ctx.mine().players[i]; return `${money(p.bucks)}   ${glitter(p.sequins)}`; }; if (where) ses.hello = 0; ctx.setSession(ses, still); L?.hang(ses, spec, where === 'stay'); if (still) return; audio.quiet(true); if (!where) audio.nextSong(BIOMES[P().biome].song ?? null); ctx.state('race'); ctx.persist(); L?.greet();
  }
  /** What a player typed to a bird, from here or from another computer. text null: never mind. The bird thinks about it, and the talk goes on. */
  function typed(i, words) {
    const ses = cur, s = save(), b = ses?.sim.birds[i], id = b?.talk?.bond?.id, q = id && Bonds.birdOf(s, id); if (!b?.talk?.typing) return; const text = words === null ? '' : cleanTyped(words), T = HANG.typed(ses.sim, b, text); if (!T || !q) return;
    converseWith(talk, s, q, C.keyOf(s, i), s.players[i].name, text, { race: !link(), bucks: s.players[i].bucks }, ses.sim).catch(() => null).then((R) => { if (cur !== ses) return; HANG.answered(ses.sim, b, T, R ?? { ...Bonds.greet(s, q, C.keyOf(s, i)), live: false }); ctx.persist(); });
  }
  /** Once a frame: the box to type in, one for every player at this computer who wants it. */
  function typingNow(dt, players = []) {
    const L = link(), ses = L ? cur : ctx.session(), all = ses === cur && ses?.sim && ctx.playing() ? ses.sim.birds.filter((q) => here(q.human) && q.talk?.typing && ses.talkAt?.[q.id]) : []; talk.tick(dt, all.length > 0); const chatting = ses === cur && ses?.sim && ctx.playing() && ses.sim.birds.some((q) => q.talk?.bond); if (chatting && !warmed) talk.wake(); warmed = !!chatting; boxes.forEach((x, i) => { if (!all.some((b) => b.human === i)) x.hide(); });
    for (const b of all) { const box = boxes[b.human], slot = kit.input.slots[b.human], held = slot?.index >= 0; box.show(b.talk.who.name.split(' ')[0], `${b.id}/${b.talk.bond.id}`, ses.talkAt[b.id], !L || L.host, (t) => { if (!L || L.host) typed(b.id, t); else L.tell({ t: 'want', act: 'typed', who: b.human, text: t }); }, held); box.pad(players[b.human], held ? slot.id : null, dt); }
  }
  /** Somebody of the city was run over or shot at, and may well remember it. */
  function grudge(s, i, who, what, luck) { const id = `c${i}`, q = Bonds.birdOf(s, id) ?? Bonds.meet(s, id, { name: theFolk()[i].name, li, at: P().name }), had = q.foe, R = Bonds.wronged(s, q, C.keyOf(s, who), what, luck); if (R?.turned && !had) tell(who, `${q.name} will never forgive you. You have a nemesis`, '#ff5a5a', 4.5); else if (R && R.was !== R.now && q.seen) tell(who, `${q.name}: ${R.now.toLowerCase()}`, '#ffb09a', 2.4); }
  /** The LAN host opened a hangout: the same one here. */
  function visit(spec, stay) { li = spec.li; enter(stay ? 'stay' : spec.entrants[0]?.at ? 'board' : null, spec); }
  const open = (n) => { li = n; spots = null; enter(); };
  /** Can you be there yet? Its league is open and you have travelled. */
  const reached = (i) => C.leagueOpen(save(), i) && (!i || S.seen(save(), S.arrival(i))), reach = () => PLACES.findLastIndex((_, i) => reached(i));
  /** Everybody lines up at the race board, looking at it. */
  const byBoard = (n) => { const [x, z] = P().spots.board; return Array.from({ length: n }, (_, i) => { const [dx, dz] = rows(n, i, 1.9); return [x - dx, z - (n > 1 ? 1.2 : 0.8) + dz, 0]; }); };
  /** Where the campaign lives: the furthest hangout you have reached. */
  function home(at) { li = reach(); spots = null; enter(at === 'board' ? 'board' : null); }
  /** Someone sat down or left: the same walk about, with whoever is here now. */
  function regroup() { if (link()) keep(); enter('stay'); }
  const out = (then) => { ctx.persist(); audio.quiet(false); audio.home = null; then(); };
  const keep = () => { if (cur) spots = Object.fromEntries(cur.sim.birds.map((b) => [b.key, b.act?.from ?? [b.x, b.z, b.view]])); };
  const drop = () => { cur = null; }, dress = (i, name, look, up) => cur?.redress(i, name, { ...look, gear: up }, C.modsFor(up));

  /** Once a frame: whatever happened out there that the save should know about. A LAN guest only opens what its own players walked up to. */
  function update() {
    const ses = link() ? cur : ctx.session(), L = link(); if (!ses?.open?.length) return; const list = ses.open.splice(0), id = P().id, lead = !L || L.host; let dirty = false, then = null;
    for (const m of list) {
      const b = ses.sim.birds[m.id]; if (!b) continue; const i = m.id, mine = here(b.human);
      if (mine && m.type === 'talked' && m.shop) then = () => ctx.garage(b.human, L ? L.here : save().crew, L ? ctx.settle : () => enter('stay'), m.shop);
      if (mine && m.type === 'open') then = m.spot === 'game' || m.spot === 'venue' ? () => { const V = VENUES[m.venue], go = (g) => { if (L) return L.want('game', { id: g }, b.human); audio.quiet(false); ctx.play(g, save().crew, P().name, back); }; const list = (V) => ctx.specials((g) => { if (L) ctx.resume(); go(g); }, V); if (V) return V.games.length > 1 || !ctx.gameOpen(V.games[0]) ? list(V) : go(V.games[0]); return m.game === SPECIALS ? list() : go(m.game); } : ctx.board;
      if (!lead) { if (m.type === 'egg') { gifts(m.i); dirty = true; } continue; }
      if (m.type === 'landed') { const r = landFish(H(), m.kind, m.kg, basketOf(save(), i)); pay(i, r.pay); tell(i, `${FISH[m.kind].name}, ${kilos(m.kg)}. ${r.first ? `A new one! ${both(r.pay)}. ` : r.best ? 'Your best yet! ' : ''}${r.room ? `Worth ${r.worth} SB` : 'Basket full: sell to Skipper Gill'}`, r.first ? '#ffd21f' : '#7ff5c0', 2.8); dirty = true; }
      else if (m.type === 'bond') { if (m.act?.pay) { const p = save().players[i]; p.bucks = Math.max(0, p.bucks - m.act.pay); link()?.paid(i, -m.act.pay); } if (m.tip) tell(i, `${m.tip[0]}: ${m.tip[1][0].toLowerCase()}${m.tip[1].slice(1)}`, '#ffd21f', 6); if (m.act?.race && !L) then = () => ctx.grudge(m.act.race, back); dirty = true; }
      else if (m.type === 'feather') { payAll(FEATHER_PAY); const all = ses.sim.found.length >= 5; if (all) payAll(ALL_FEATHERS); tellAll(all ? `All five feathers! ${both(FEATHER_PAY + ALL_FEATHERS)} each` : `Lost feather, ${ses.sim.found.length} of 5. ${both(FEATHER_PAY)} each`, '#ffd21f', 2.6, all); if (all) audio.cheer(true); dirty = true; }
      else if (m.type === 'talked') { if (m.key === 'ask') { H().favor[id] = 1; tell(i, `Favor: catch ${an(FISH[ses.sim.folk[m.n].src.favor.fish].name)} in this water`, '#7ff5c0', 3.4); } else if (m.key === 'sell') { const r = sellFish(H(), basketOf(save(), i)); pay(i, r.pay, 'trade'); tell(i, `Sold! +${r.pay} SB`, '#ffd21f', 2.4); if (mine) audio.party?.(b.human, [{ type: 'grab' }]); } else if (m.key === 'done') { H().favor[id] = 2; handOver(H(), ses.sim.folk[m.n].src.favor.fish, basketOf(save(), i)); payAll(FAVOR_PAY); tellAll(`Favor done! ${both(FAVOR_PAY)} each`, '#ffd21f', 2.8, true); audio.cheer(true); } dirty = true; }
      else if (m.type === 'fun') { const F = (H().fun ??= {}), was = medalOf(m.act, F[m.act] ?? 0), now = medalOf(m.act, m.pts), top = m.pts > (F[m.act] ?? 0); let sb = RUN_PAY[now]; for (let q = was + 1; q <= now; q++) sb += MEDAL_PAY[q]; if (top) F[m.act] = m.pts; pay(i, sb); tell(i, `${ACTS[m.act].name}: ${m.pts} points. ${now ? `${MEDALS[now]}! ` : ''}${top && !(now > was) ? 'New best! ' : ''}${both(sb)}`, now ? '#ffd21f' : '#7ff5c0', 4.5); if (now > was && mine) audio.cheer(true); dirty = true; }
      else if (m.type === 'job') { if (m.first) { payAll(JOB_PAY); const all = P().things.length, n = ses.sim.done.length; tellAll(`${m.note ? `${m.note} ` : ''}${m.name}: done! ${both(JOB_PAY)} each${n >= all ? '. That was the last thing to do here!' : ''}`, '#ffd21f', 2.8, n >= all); if (mine) audio.cheer(n >= all); } else { pay(i, AGAIN_PAY); tell(i, `${m.note ?? `${m.name}!`} ${both(AGAIN_PAY)}`, '#7ff5c0', 2); } dirty = true; }
      else if (m.type === 'fine') { const p = save().players[i], n = Math.min(40, Math.floor((p?.bucks ?? 0) * 0.05)); if (n > 0) { p.bucks -= n; link()?.paid(i, -n); } tell(i, m.why === 'nab' ? `The police let you go${n ? ` for ${n} SB` : ''}` : `Patched up${n ? ` for ${n} SB` : ''}`, '#ffb09a', 3); dirty = true; }
      else if (m.type === 'shrimp') { pay(i, SHRIMP_PAY); const n = ses.sim.got.length, all = P().shrimps.length; tell(i, n >= all ? 'Every shrimp in the place!' : `Shrimp ${n} of ${all}. ${both(SHRIMP_PAY)}`, '#ffb09a', 1.3); dirty = true; }
      else if (m.type === 'egg') { gifts(); payAll(EGG_PAY); const n = ses.sim.eggs.length, all = n >= EGGS.length, G = giftOf(EGGS[m.i].id), c = wareOf(...G.split(':')); if (all) payAll(ALL_EGGS); tellAll(`Secret ${n} of ${EGGS.length}: ${EGGS[m.i].name}! "${c.name}" is yours to wear. ${both(EGG_PAY + (all ? ALL_EGGS : 0))}${all ? '. You found them all: The Golden Goose is yours too!' : ''}`, '#ffd21f', 5.5, true); audio.cheer(true); dirty = true; }
      else if (m.type === 'basket') { if (m.n > (H().hoops ?? 0)) { H().hoops = m.n; dirty = true; if (m.n > 2) tell(i, `New best: ${m.n} in a row!`, '#ff9a3d', 2); } }
    }
    if (dirty) { ctx.persist(); L?.fresh(); } if (then && !(L && ctx.busy())) { keep(); then(); }
  }
  /** Back from a party game, where you stood. */
  function back() { enter('stay'); audio.nextSong(BIOMES[P().biome].song ?? null); }
  const an = (name) => (/^(the|Greg)/i.test(name) ? name : `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`);
  /** Every fish there is, and the ones you know. */
  const log = () => `<details><summary>Fish log, ${FISH_IDS.filter((k) => H().fish[k]).length} of ${FISH_IDS.length}</summary><table>${FISH_IDS.map((k) => { const f = H().fish[k], home = PLACES.find((q) => q.id === FISH[k].home); return `<tr><td>${f ? esc(FISH[k].name) : '???'}</td><td>${home ? (S.arrival && C.leagueOpen(save(), PLACES.indexOf(home)) ? esc(home.name) : '???') : 'Any water'}</td><td>${f ? `${f[0]} caught, best ${kilos(f[1])}` : ''}</td><td>${f ? `${fishPrice(k, FISH[k].kg[0])} to ${fishPrice(k, FISH[k].kg[1])} SB` : ''}</td></tr>`; }).join('')}</table></details>`;
  /** Everybody you know, the closest first: how things stand, what they are like and what they remember. */
  function bondBook(back) {
    const s = save(), keys = Array.from({ length: s.crew }, (_, i) => C.keyOf(s, i)), L = Object.values(s.bonds?.birds ?? {}).filter((q) => q.seen || q.foe).sort((a, b) => (b.foe ? 1 : 0) - (a.foe ? 1 : 0) || strongest(b) - strongest(a)), PAST = { ram: 'You ran them over', shot: 'You shot at them', gift: 'You gave them a present', lost: 'You beat them', won: 'They beat you', sorry: 'You said sorry', peace: 'You made peace' };
    const kinds = Object.keys(TEMPERS).map((k) => [k, typeFacts(s.bonds, k)]).filter(([, F]) => F.length);
    show(() => [`<section class="card mid tall"><h2>Friends and nemeses</h2><p>Everybody you talk to, race against or run over remembers it. Be kind, be funny or be rude: every bird takes it differently. A friend may turn up at your races and know something useful. A foe may turn into a nemesis.</p><div class="stack">${btn('Back', 'back', undefined, 'main')}</div>${L.length ? `<div class="bonds">${L.map((q) => { return `<div class="bond${q.foe ? ' foe' : ''}"><h3>${esc(q.name)}${q.foe ? `, ${esc(q.title)}` : ''}</h3>${keys.filter((k) => q.tie[k] !== undefined).map((k) => { const v = Bonds.tieOf(q, k), fill = Bonds.tieFill(v, q.foe === k); return `<p class="tie"><span>${s.crew > 1 ? `${esc(C.playerAt(s, k)?.name ?? k)}: ` : ''}<b>${q.foe === k ? Bonds.rankWord(q) : Bonds.tieWord(v)}</b></span><i class="${fill < 0 ? 'bad' : ''}"><u style="${fill < 0 ? 'right' : 'left'}:50%;width:${Math.abs(fill) * 50}%"></u></i></p>`; }).join('')}<p>${Bonds.moodWord(q)}${q.known.includes('temper') ? `. ${Bonds.temperOf(q).name}` : ''}${q.at ? `. Met in ${esc(q.at)}` : ''}</p>${q.known.includes('weak') ? `<p class="good">${Bonds.WEAK[Bonds.temperOf(q).weak]}</p>` : ''}${factsOf(q).length ? `<p class="small">${factsOf(q).map(esc).join('. ')}.</p>` : ''}${q.mem.length ? `<p class="small">${q.mem.slice(0, 4).map((m) => `${PAST[m.k] ?? ''}${m.n > 1 ? ` (${m.n} times)` : ''}`).filter(Boolean).join('. ')}.</p>` : ''}</div>`; }).join('')}</div>` : '<p>Nobody yet. Walk up to somebody and say hello.</p>'}${kinds.length ? `<h3>What you know about each kind</h3><div class="bonds">${kinds.map(([k, F]) => `<div class="bond"><h3>${typeName(k)}</h3><p>They ${F.join('. They ')}.</p>${F.length < STEPS.length ? '<p class="small">Talk to more of them to learn more.</p>' : ''}</div>`).join('')}</div>` : ''}</section>`, { back }], 'bonds');
  }
  const strongest = (q) => Math.max(0, ...Object.values(q.tie).map(Math.abs));
  function paused(note = '') {
    keep(); const L = link(), n = L ? L.here : save().crew, others = PLACES.map((_, i) => i).filter((i) => i !== li && reached(i)), join = (k) => () => { if (L) L.more(k); else { ctx.joiner(k); regroup(); } ctx.state('paused'); paused(); }, whoIs = () => { const home = () => { ctx.settle(); ctx.state('paused'); paused(note); }; ctx.birds.who(n, { back: home, then: () => { if (L) ctx.settle(); join(n + 1)(); } }); };
    const cs = ctx.cloud?.getSession();
    show(() => [`<section class="card tall"><h2>${esc(P().name)}</h2>${note ? `<p>${esc(note)}</p>` : ''}${L ? '<p>Everybody else plays on while you are here.</p>' : ''}<div class="stack">${btn('Resume', 'resume', undefined, 'main')}${btn('Race board', 'board', undefined, 'alt')}${btn('Codec: the story so far', 'codec', undefined, 'alt')}${Bonds.bondsOn() ? btn('Friends and nemeses', 'bonds', undefined, 'alt') : ''}${n < SEATS && !L?.full ? btn(L ? 'One more player at this computer' : `Player ${n + 1} drops in`, 'add') : ''}${n > 1 ? btn(`Player ${n} drops out`, 'drop') : ''}${others.map((i) => btn(`Go to ${esc(PLACES[i].name)}`, 'go', i)).join('')}${ctx.levelRow()}${btn('Graphics', 'gfx')}${ctx.cloudMenu ? btn(cs?.username ? `Cloud sync (${esc(cs.username)})` : 'Cloud sync', 'cloud') : ''}${btn('Controllers', 'seats')}${L ? `${L.host ? btn('End the campaign for today', 'room') : ''}${btn(L.host ? 'Close the LAN game' : 'Leave the LAN game', 'quit')}` : btn('Main menu', 'quit')}</div><h3>Controls</h3>${controlsTable('hang', kit.input.families())}${ctx.hangOptionList ? `<details open><summary>Open world settings</summary>${ctx.hangOptionList()}</details>` : ''}<details><summary>All options</summary>${ctx.optionList()}</details>${log()}<p class="pads">${padText()}</p></section>`,
      { resume: ctx.resume, opt: ctx.opt, gfx: () => ctx.opt('gfxall'), cloud: () => ctx.cloudMenu?.(), bonds: () => bondBook(() => { ctx.state('paused'); paused(note); }), board: () => ctx.board(), codec: () => ctx.codec(() => { ctx.state('paused'); paused(note); }), level: () => ctx.levelMenu(() => { ctx.state('paused'); paused(note); }), add: whoIs, drop: join(n - 1), room: () => L.room(), quit: () => (L ? L.quit() : out(ctx.menu)), go: (i) => { if (!L) return open(+i); L.want('go', { li: +i }); ctx.resume(); }, seats: () => ctx.seats(() => { ctx.state('paused'); paused(note); }) }], 'pause');
  }
  return { open, home, regroup, visit, back, keep, drop, dress, reached, reach, out, paused, update, typed, typingNow, get at() { return li; } };
}
