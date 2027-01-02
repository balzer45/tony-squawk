// LAN games: opening and joining a room, choosing what to play, and carrying a match between computers. wire.js does the talking during a match.
import { pauseCamera } from '../motor/cameraMenu.js';
import { pauseWheel } from '../motor/wheelMenu.js';
import { cinema } from '../core/cinema.js';
import { FLOCKS } from '../party/royale.js';
import { crewFor, crewWord, openCrew } from '../party/opsCrew.js';
import { createDials } from '../party/dialMenu.js';
import { GRADES, GRADE_IDS, brains, cleanDials, gradeName, worth } from '../party/hoopsSliders.js';
import { quickMatch } from '../party/season.js';
import { armsOf, clubOfSetup, packOf, setupOf, setupPick, setupRows, sheetHTML } from '../party/setups.js';
import { PACK_PICK_COUNT, getPack, needsCategoryPick } from '../party/customPack.js';
import { optRow } from '../ui/picker.js';
import { AI_DATA, BIOMES } from '../core/data.js';
import { randomSeedName } from '../core/rng.js';
import { cleanForm } from '../core/form.js';
import { AIDriver } from '../sim/AIDriver.js';
import { lendRoad, packRoad, parseCode, roadMark } from '../track/library.js';
import { GAMES } from '../party/games.js';
import { grouped } from '../party/kinds.js';
import { MODES, TWISTS } from '../party/opsModes.js';
import { MAPS } from '../party/opsMaps.js';
import { createLoadouts } from '../party/loadout.js';
import { createCarGarage } from '../motor/garageMenu.js';
import { ownTune } from '../audio/tunes.js';
import * as S from '../story/story.js';
import { joinIn, settleUp } from '../party/oldFriends.js';
import { ALL_IDS, LEVELS, armsNow, finishGame, gameOf, gameOpen, here, lineup, needWord, nextGame, shutWord, tooFew } from '../party/cup.js';
import { controlsTable, flockRows, levelRows, opsPick } from '../party/menu.js';
import { tally } from '../party/PartyHUD.js';
import { rollDone } from '../party/rollLevels.js';
import { FIELD } from '../party/PartySim.js';
import { GuestWire, HostWire } from './wire.js';
import { cleanCrew, distinct, numbered, squads, text } from './crew.js';
import { createPace, waitWord } from './pace.js';
import { createCamp } from './camp.js';
import { createClub } from './club.js';
import { sportOf } from '../party/sportKinds.js';
import { tourOf } from '../party/tourKinds.js';
import { createNight } from './party.js';
import { MOST } from '../board/rules.js';
import { createSides, firstSides, seatBirds, sidesReady, turnSide } from '../party/sides.js';
import { clip } from '../story/spoken.js';
import { DEAL } from '../party/hoopsGame.js';
import { order } from '../party/hoopsOrders.js';
import { iconTip } from '../ui/phone.js';
import { canFull } from '../ui/fullscreen.js';

export const LAN_VERSION = 138, ROOM = 8;                   // everybody runs the same rules; ROOM: flamingos with a person behind them
const local = /^(localhost|127\.0\.0\.1|\[::1\]|.*\.localhost)$/.test(location.hostname);
const lanIp = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|.*\.local$)/.test(location.hostname);
const cloudHosted = !local && !lanIp;
const urlRoom = (new URLSearchParams(location.search).get('room') || '').trim().toUpperCase();
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const makeRoomCode = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
const isRoomCode = (s) => /^[A-Za-z0-9]{4,12}$/.test(s) && !/[.:]/.test(s);
let cloudCfgCache = null;
async function getCloudConfig() {
  if (cloudCfgCache) return cloudCfgCache;
  let url = '', webUrl = '';
  try { url = localStorage.getItem('tony-cloud-url') || ''; } catch {}
  try {
    const r = await fetch('data/cloud.json', { cache: 'no-store' });
    if (r.ok) { const d = await r.json(); if (!url) url = d?.url || ''; webUrl = d?.webUrl || ''; }
  } catch {}
  const wsBase = (url || 'https://tony-squawk-cloud.tony-squawk.workers.dev').trim().replace(/\/+$/, '').replace(/^https:/i, 'wss:').replace(/^http:/i, 'ws:');
  cloudCfgCache = { wsBase, webUrl: (webUrl || '').trim().replace(/\/+$/, '') };
  return cloudCfgCache;
}
async function getCloudWsBase() { return (await getCloudConfig()).wsBase; }

export function createLan(ctx) {
  const { show, pickOne, hide, btn, item, esc, money, glitter, C, quick, settings, savePrefs, hud, audio, kit, padText } = ctx, SLOTS = Object.keys(ctx.slots);
  const P = (settings.lan = { play: 'race', crew: 1, level: 1, own: false, cards: true, address: '', ...settings.lan }); const O = (P.ops = { mode: 'tdm', map: 'any', twist: 'none', ...P.ops }), loadouts = createLoadouts(ctx), garage = createCarGarage(ctx), R = (P.royale = { flock: 1, ...P.royale });
  const peers = new Map(); let role = null, ws = null, me = 0, room = null, door = null, wire = null, spec = null, ready = null, note = '', wins = new Map(), shown = null, games = 0, halted = false;
  /** How long the host waits for others: PATIENCE at most for a match, less between two stops. After BORED seconds it may start without them. A computer that is really gone is noticed by the server (lan-server.mjs) after 20. */
  const PATIENCE = 60, STOP = 20, BORED = 8, pace = createPace((id, n) => say(id, { t: 'ping', n })); let slow = [], bored = false;
  setInterval(() => { if (role === 'host') for (const [id, q] of peers) if (q.hello) pace.probe(id); }, 3000);
  const nameOf = (id) => peers.get(id)?.crew[0]?.name ?? 'somebody', slowLine = () => (slow.length ? `<p class="good">Waiting for ${esc(waitWord(slow))} to catch up…</p>` : '');
  /** Everybody sees who is being waited for. */
  const tellSlow = (L, tired = false) => { if (L.join() === slow.join() && tired === bored) return; slow = L; bored = tired; say('*', { t: 'hold', names: L }); if (ctx.stateIs('waiting') && ctx.screen() === 'lan-hold') ctx.redraw(); camp.slow(L); };
  /** Between two stops: goes on as soon as everybody has seen what came before. */
  function settle(then) {
    const all = [...peers].filter(([, q]) => q.hello).map(([id]) => id), from = performance.now(); if (role !== 'host' || !all.length) return then(); all.forEach((id) => pace.reset(id));
    const look = () => { if (role !== 'host') return; const t = (performance.now() - from) / 1000, late = all.filter((id) => peers.has(id) && !pace.level(id)); if (late.length && t < STOP) { if (t > 0.6) tellSlow(late.map(nameOf)); return setTimeout(look, 50); } tellSlow([]); then(); }; look();
  }
  const opt = (n, v, k, two) => optRow(n, v, k, undefined, two);
  /** A choice in the room. Everybody hears about it at once, and the list stays open. p: what pickOne needs. */
  const tune = (p, back = lobby) => pickOne({ ...p, set: (v) => { p.set(v); savePrefs(); update(); }, back });
  /** How many of you sit at this computer. free: the places left in the room, this computer's own included. */
  const crewPick = (free, then) => pickOne({ title: 'Players at this computer', rows: () => ctx.crewRows(4).map((r) => (r[0] > free() ? [...r.slice(0, 3), { off: 'The room is full' }] : r)), now: () => P.crew, set: (n) => { P.crew = n; savePrefs(); ctx.seat(n); ctx.crew(n); then?.(); }, back: role ? lobby : front });
  const crew = () => ctx.save().players.slice(0, P.crew).map((p) => ({ name: p.name, look: p.look, up: p.upgrades, kits: p.kits, cars: p.cars, court: p.court, xp: p.xp, earned: p.earned }));
  const seats = () => distinct([...crewOf(0), ...[...peers].flatMap(([id]) => crewOf(id))]), crewOf = (id) => (id ? peers.get(id).crew : cleanCrew(crew(), SLOTS)).map((p, seat) => ({ ...p, peer: id, seat }));
  const say = (to, m) => ws?.readyState === 1 && ws.send(`${to}|${JSON.stringify(m)}`), tell = (m) => ws?.readyState === 1 && ws.send(JSON.stringify(m));


  // ---------- in and out
  let autoJoined = false;
  function open() {
    ctx.ensureSave(); ctx.cards(); if (role) return lobby();
    if (urlRoom && !autoJoined) { autoJoined = true; P.address = urlRoom; front(); join(urlRoom); return; }
    front();
  }
  function front(msg = '') {
    ctx.state('menu'); ctx.crew(P.crew);
    const heading = lanIp ? 'LAN game' : 'Online/LAN game';
    const blurb = lanIp ? 'Play with other computers in the same house. Each one gets its own full screen, and can bring up to four players of its own.' : 'Play online with friends on any device (Wi-Fi or cellular) using a 4-letter room code, or on local Wi-Fi. Each device gets its own full screen.';
    const joinLabel = cloudHosted ? "Room code shown on the host's screen" : 'Room code (online) or host IP:port (local LAN)';
    const joinPlaceholder = cloudHosted ? 'ABCD' : 'ABCD or 192.168.1.20:5188';
    show(() => [`<section class="card mid tall"><h2>${heading}</h2><p>${blurb}</p>${msg ? `<p class="good">${esc(msg)}</p>` : ''}<div class="stack">
      ${opt('Players at this computer', P.crew, 'crew')}<p class="pads">${padText()}</p>${iconTip(canFull)}${btn('Controllers', 'seats')}${btn('Who is playing here', 'birds')}${cloudHosted ? btn('Host online room', 'hostCloud', undefined, 'main') : local ? `${btn('Host online room', 'hostCloud', undefined, 'main')}${btn('Host local LAN game', 'host', undefined, 'alt')}` : btn('Join the game', 'here', undefined, 'main')}</div>
      ${!lanIp ? `<h3>Join a game</h3><label>${joinLabel}<div class="row"><input id="address" value="${esc(P.address)}" maxlength="60" placeholder="${joinPlaceholder}" spellcheck="false" autocomplete="off">${btn('Join', 'join', undefined, 'fit alt')}</div></label>` : ''}<p class="note"></p><div class="stack" style="margin-top:14px">${btn('Back', 'back')}</div></section>`,
    { crew: () => { P.address = document.querySelector('#address')?.value.trim() ?? P.address; crewPick(() => 4); }, seats: () => ctx.seats(front), birds: () => ctx.birds.seats(P.crew, () => front()), host, hostCloud, here: () => join(location.host, true), join: () => { P.address = document.querySelector('#address').value.trim(); savePrefs(); join(P.address); }, back: ctx.menu }], 'lan-front');
  }
  async function host() {
    try {
      const r = await fetch('/lan/open', { method: 'POST', headers: { 'x-tony-squawk': 'lan' } }), d = await r.json().catch(() => ({})); if (!r.ok) return ctx.toast(d.error ?? 'The game was updated while it was open. Open Tony Squawk again from its icon, then host.');
      door = d; peers.clear(); wins = new Map(); ws = new WebSocket(`ws://${location.host}/lan/host?${d.token}`); role = 'host'; me = 0; pace.clear(); slow = []; note = ''; const S = ws; S.onmessage = (e) => fromGuest(e.data); S.onclose = () => { if (ws === S) over('The LAN game has closed.'); }; S.onopen = lobby; S.onerror = () => {};
    } catch { ctx.toast('Could not host. Close the game, start it again and retry.'); }
  }
  async function hostCloud() {
    try {
      ctx.toast('Opening online room…');
      const code = makeRoomCode(), cfg = await getCloudConfig(), base = cfg.wsBase;
      const inviteBase = cloudHosted ? `${location.origin}${location.pathname}` : (cfg.webUrl ? `${cfg.webUrl}/` : `${location.origin}${location.pathname}`);
      const link = `${inviteBase}?room=${code}`;
      door = { cloud: true, code, link, addresses: [], port: '' };
      peers.clear(); wins = new Map(); ws = new WebSocket(`${base}/room/${code}/host?max=${ROOM - 1}`); role = 'host'; me = 0; pace.clear(); slow = []; note = '';
      const S = ws; S.onmessage = (e) => fromGuest(e.data); S.onclose = () => { if (ws === S) over('The online room has closed.'); }; S.onopen = lobby; S.onerror = () => {};
    } catch { ctx.toast('Could not open online room. Check your connection and retry.'); }
  }
  /** exact: the page itself came from there, so the address is right as it is. */
  async function join(address, exact) {
    const raw = String(address || '').trim();
    const a = raw.replace(/^\w+:\/\//, '').replace(/\/.*$/, '');
    if (!a) return ctx.toast(cloudHosted ? "Type the 4-letter room code from the host's screen first." : "Type the room code or address from the host's screen first.");
    let wsUrl;
    const cloudRoom = !exact && isRoomCode(a);
    if (cloudRoom) {
      const base = await getCloudWsBase();
      wsUrl = `${base}/room/${a.toUpperCase()}/join`;
    } else {
      const at = exact || /:\d+$/.test(a) ? a : `${a}:5188`;
      wsUrl = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${at}/join`;
    }
    let S;
    try { S = new WebSocket(wsUrl); } catch { return ctx.toast('That code or address does not look right.'); }
    ctx.toast(cloudRoom ? `Joining room ${a.toUpperCase()}…` : 'Looking for the game…'); let met = false; ws = S; S.onopen = () => { met = true; role = 'guest'; room = null; tell({ t: 'hi', v: LAN_VERSION, crew: crew() }); lobby(); };
    S.onmessage = (e) => { const L = window.__game?.lag; if (L) setTimeout(fromHost, L(), e.data); else fromHost(e.data); }; S.onclose = () => { if (ws !== S) return; if (met) over(note || 'The host has closed the game.'); else { ws = null; ctx.toast(cloudRoom ? `No open room found for "${a.toUpperCase()}". Double-check the code with the host.` : 'No game found there. Check the address, and that both computers are on the same network.'); } };
  }
  function leave() { const S = ws, was = role, wasCloud = !!door?.cloud, home = camp.on; camp.off(); if (night.on) { night.off(); ctx.clear(); ctx.lineup(crew().map((p) => ({ ...p.look, gear: { ...p.up } }))); } if (home) ctx.clear(); ws = null; role = null; wire = null; room = null; door = null; asking = null; slow = []; sides.close(); club.off(); peers.clear(); pace.clear(); if (was === 'host' && !wasCloud) fetch('/lan/close', { method: 'POST', headers: { 'x-tony-squawk': 'lan' } }).catch(() => {}); S?.close(); }
  function over(msg) { const home = camp.on; leave(); note = ''; hide(); if (home) ctx.lineup(crew().map((p) => ({ ...p.look, gear: { ...p.up } }))); front(msg); }
  const quit = () => over('');

  // ---------- the host listens
  function fromGuest(raw) {
    if (raw[0] === '{') { const m = JSON.parse(raw); if (m.came) peers.set(m.came, { crew: [], hello: false }); if (m.left && peers.delete(m.left)) { pace.drop(m.left); gone(m.left); night.gone(m.left); update(); camp.crowd(); club.crowd(); reseat(); } return; }
    const i = raw.indexOf('|'), id = +raw.slice(0, i), q = peers.get(id); let m; try { m = JSON.parse(raw.slice(i + 1)); } catch { return; } if (!q || !m) return;
    if (m.t === 'side') { const p = asking?.V.folk[m.i | 0]; if (p?.owner[0] === id && m.p && typeof m.p === 'object') asking.turn(m.i | 0, m.p.side !== undefined ? { side: +m.p.side } : m.p.lock !== undefined ? { lock: !!m.p.lock } : { ready: !!m.p.ready }); return; }
    if (m.t === 'pong') return pace.heard(id, m.n); if (m.t === 'in' && ready && q.ready !== spec?.g) return;   /* still about the match before */
    if (m.t === 'in') return wire?.heard?.(id, Math.floor(+m.n) || 0, m.p, m.s); if (m.t === 'ready') { if (strayed(id, q, m)) return; q.ready = m.g; if (ready && m.g === spec?.g) pace.reset(id); return go(); } if (m.t === 'act' || m.t === 'want') return camp.fromGuest(id, m); if (m.t === 'pick' || m.t === 'seen') return night.fromGuest(id, m); if (m.t === 'coach') { const s = wire?.push && ctx.session()?.sim; if (s?.coach && s.phase === 'play' && wire.seats[m.seat - 4]?.peer === id) order(s, m.seat, m.m); return; } if (m.t === 'order') return club.order(id, m); if (m.t === 'idea') return club.idea(seats().find((p) => p.peer === id)?.name, m);
    if (m.t === 'hi' && m.v !== LAN_VERSION) { say(id, { t: 'no', why: 'That computer has a different version of the game. Open the host\'s address in a browser instead.' }); return ws.send(`x${id}|`); }
    if (m.t === 'hi' || (m.t === 'crew' && q.hello)) { const space = ROOM - seats().length + q.crew.length; q.crew = cleanCrew(m.crew, SLOTS).slice(0, Math.max(0, space)); q.hello = true; if (!q.crew.length) { say(id, { t: 'no', why: 'The room is full.' }); return ws.send(`x${id}|`); } const fresh = m.t === 'hi'; update(); camp.crowd(); club.crowd(); reseat(); if (fresh) night.joined(id); }
  }
  /** Did that computer end up with a different road? Then everybody there would be in the wrong place, so it gets this one to build again. */
  function strayed(id, q, m) { if (!ready || spec?.kind !== 'race' || m.g !== spec.g || !m.road || m.road === roadMark(ctx.session().track)) return false; if (q.lent !== spec.g) { q.lent = spec.g; say(id, { t: 'start', spec: { ...strip(spec, id), road: packRoad(ctx.session().track) } }); } return true; }
  const list = () => seats().map((p) => ({ name: p.name, peer: p.peer, seat: p.seat, pc: p.peer ? [...peers].filter(([, q]) => q.hello).findIndex(([id]) => id === p.peer) + 2 : 1, wins: wins.get(`${p.peer}/${p.seat}`) ?? 0 }));
  function update() { const m = { t: 'room', list: list(), play: club.office || title(), playing: !!wire || camp.on || night.on, camp: camp.on, club: club.on }; for (const [id, q] of peers) if (q.hello) say(id, { ...m, you: id }); if (!wire && !camp.on && !night.on && inRoom()) lobby(); }
  /** Is the room itself on screen? Somebody in a list, the loadouts or the controller screen is left in peace: they see the news when they come back. */
  const inRoom = () => ctx.stateIs('menu') && ctx.screen() === 'lan-room';
  /** Somebody's computer dropped out. A rival brain takes their birds over, or they leave a race that has none. */
  function gone(id) {
    if (!wire?.push) return; if (camp.place === 'hang') return hud.say(0, 'A computer has left the game', '#ffd21f'); const s = ctx.session().sim, birds = s.racers ?? s.birds; wire.gone(id); wire.seats.forEach((q, i) => { if (q.peer !== id) return; const b = birds.find((x) => x.human === 4 + i); if (!b) return; b.human = -1; if (s.racers) { if (spec.humansOnly) { if (!b.finished && !b.out) { b.out = b.left = true; b.outAt = b.finishTime = s.time; } } else b.ai = new AIDriver(AI_DATA.archetypes.technical, AI_DATA.leagues[spec.li], 'sub'); } }); hud.say(0, 'A computer has left the game', '#ffd21f');
  }

  // ---------- the room
  const title = () => (P.play === 'campaign' ? 'Campaign' : P.play === 'board' ? night.title() : P.play === 'race' ? `Race: ${ctx.modes[quick.mode]}${quick.mode === 'tour' ? '' : ctx.cutOn(quick) ? ', the shortcut road' : `, ${quick.biome === 'any' ? 'any map' : BIOMES[quick.biome].name}`}` : P.play === 'ops' ? `Beak Ops: ${MODES[O.mode]?.name ?? 'any mode'}, ${MAPS[O.map]?.name ?? 'any map'}` : P.play === 'royale' ? `${GAMES.royale.name}: ${FLOCKS[R.flock].toLowerCase()}` : GAMES[P.play].name);
  /** How many birds the chosen mode and map take. Left to chance, the usual twelve in two teams. */
  const squadNow = () => { const G = GAMES.ops.variant({ mode: MODES[O.mode] ? O.mode : 'tdm', map: MAPS[O.map] ? O.map : 'estate' }); return { most: G.squad, teams: G.teams }; };
  const cap = () => (P.play === 'board' ? MOST : P.play === 'race' || P.play === 'campaign' ? ROOM : GAMES[P.play].squad || (P.play === 'hoops' && setupOf(P, 'hoops').size === 5) ? ROOM : FIELD);
  /** Somebody here changed: the others hear about it. */
  const dressed = () => { if (role !== 'host') tell({ t: 'crew', crew: crew() }); lobby(); if (role === 'host') update(); };
  function lobby() {
    if (role === 'host' && GAMES[P.play] && !gameOpen(ctx.save() ?? null, P.play)) P.play = 'race';   // the host's campaign decides which minigames are open
    ctx.state('menu'); ctx.crew(P.crew); ctx.lineup(crew().map((p) => ({ ...p.look, gear: { ...p.up } }))); const names = role === 'host' ? list() : room?.list ?? [];
    const who = names.map((p) => `<tr class="${p.peer === me ? 'me' : ''}"><td>${esc(p.name)}</td><td>${p.peer === me ? 'This computer' : p.peer ? `Computer ${p.pc}` : 'Host'}</td><td>${p.wins ? `${p.wins} win${p.wins > 1 ? 's' : ''}` : ''}</td>${role === 'host' && p.peer && p.seat === 0 ? `<td>${btn('Remove', 'kick', p.peer, 'fit')}</td>` : role === 'host' ? '<td></td>' : ''}</tr>`).join('');
    const ours = `${opt('Players at this computer', P.crew, 'crew')}<p class="pads">${padText()}</p>${btn('Controllers', 'seats')}${btn('Who is playing here', 'birds')}`, H = role === 'host', full = H && names.length > cap(), alone = H && !peers.size;
    const hostBanner = !H ? '' : door?.cloud ? `<p>Share this room code with friends on any device (Wi-Fi or cellular):</p><p class="big address">${esc(door.code)}</p><div class="stack" style="margin-bottom:8px">${btn('Copy invite link', 'copyLink', undefined, 'alt')}</div><p class="hint">Or send them this link: <b>${esc(door.link)}</b></p>` : `<p>On the other computers, open a browser and go to:</p>${door.addresses.map((a) => `<p class="big address">https://${a}:${door.port}</p>`).join('') || '<p class="good">This computer is not on a network yet. Connect to Wi-Fi, then host again.</p>'}<p>Their browser will warn that the page is not private, because your computer made its own certificate. Choose Advanced, then continue. If they have the game already, they can pick LAN game and type <b>${esc(door.addresses[0] ?? '')}:${door.port}</b> instead, with no warning.</p>`;
    show(() => [`<section class="card mid tall"><h2>${door?.cloud ? 'Online room' : 'LAN game'}</h2>${H ? hostBanner : `<p>${room ? (room.camp ? 'The campaign is under way. You join in at the next stop.' : room.playing ? 'A game is on. You are in the next one.' : `Next up: <b>${esc(room.club ? 'Flamingsketball, the league' : room.play)}</b>. Waiting for the host to start.`) : 'Saying hello…'}</p>`}
      ${!H && !window.isSecureContext ? `<p class="good">Controllers do not work at this address. <a href="https://${esc(location.host)}/">Use the secure one</a> to turn them on.</p>` : ''}
      <h3>Players</h3><div class="scroll"><table>${who}</table></div><div class="stack">${ours}${H ? `<h3>Next game</h3>${opt('Play', title(), 'play')}${P.play === 'race' ? btn('Change the race', 'race') : ''}${P.play === 'board' ? night.rows(names.length) : ''}${P.play === 'ops' ? `${opt('Mode', MODES[O.mode]?.name ?? 'Surprise us', 'mode')}${opt('Map', MAPS[O.map]?.name ?? 'Surprise us', 'map')}${opt('Twist', TWISTS[O.twist]?.name ?? 'Surprise us', 'twist')}${opt('Computers and teams', LEVELS[P.level].off ? 'Off' : crewWord(crewFor(O.crew, names.length, squadNow().most, squadNow().teams), squadNow().teams), 'mates')}` : ''}${P.play === 'royale' ? opt('Teams', FLOCKS[R.flock], 'flock') : ''}${setupRows(P, P.play, names.length)}${GAMES[P.play]?.motor || P.play === 'board' ? opt('Storylines in car races', settings.stories === false ? 'Off' : 'On', 'stories', true) : ''}${P.play === 'hoops' ? (courtOff() ? '' : btn('Sliders', 'dials', undefined, 'alt')) : ''}${P.play === 'hoops' || sportOf(P.play) || tourOf(P.play) ? btn('Season mode', 'season', undefined, 'alt') + btn('Career mode', 'career', undefined, 'alt') : ''}${P.play === 'formula' ? btn('Championship: drivers and constructors', 'season', undefined, 'alt') : ''}${P.play === 'campaign' ? `<p>${campaignNote()}</p>` : `${P.play === 'hoops' ? '' : opt('Computer rivals', LEVELS[P.level].name, 'level')}${P.play === 'hoops' ? opt('Skills and badges', P.cards ? 'From each career' : 'Same for everyone', 'own', true) : opt('Upgrades', P.own ? "Everyone's own" : 'Same for everyone', 'own', true)}`}${full ? `<p class="good">${esc(title())} takes up to ${cap()} players.</p>` : ''}${btn(alone ? 'Start without anyone else' : 'Start', 'start', undefined, alone ? '' : 'main')}` : `${club.on ? btn('Look around the club', 'club', undefined, 'main') : ''}`}${btn('Looks and names', 'create')}${btn('Beak Ops loadouts', 'kits')}${btn('Car garage', 'cars')}${btn('Graphics', 'gfx')}${ctx.cloudMenu ? btn(ctx.cloud?.getSession()?.username ? `Cloud sync (${esc(ctx.cloud.getSession().username)})` : 'Cloud sync (login)', 'cloud') : ''}${btn(H ? (door?.cloud ? 'Close the room' : 'Close the LAN game') : 'Leave', 'leave')}</div><p class="note"></p></section>`,
    { copyLink: () => { if (!door?.link) return; navigator.clipboard?.writeText(door.link).then(() => ctx.toast('Invite link copied!'), () => ctx.toast(door.link)); }, stories: () => { settings.stories = settings.stories === false; savePrefs(); lobby(); }, mates: () => openCrew(ctx, { O, now: () => ({ names: list().map((p) => p.name), ...squadNow(), off: !!LEVELS[P.level].off }), save: savePrefs, back: lobby }), dials: () => dials.open(lobby), season: () => club.open('season', P.play), career: () => club.open('career', P.play), club: club.look, crew: () => crewPick(() => ROOM - (H ? list() : room?.list ?? []).length + P.crew, () => { if (H) update(); else tell({ t: 'crew', crew: crew() }); }), seats: () => ctx.seats(lobby), kick: (id) => ws.send(`x${id}|`), create: () => ctx.create(P.crew, dressed), birds: () => ctx.birds.seats(P.crew, dressed), gfx: () => ctx.opt('gfxall'), cloud: () => ctx.cloudMenu(false, dressed),
      ...Object.fromEntries(['mode', 'map', 'twist'].map((k) => [k, () => tune(opsPick(O, k, () => (O.mode === 'any' ? 'tdm' : O.mode)))])), cars: () => garage.open(0, P.crew, () => { if (role !== 'host') tell({ t: 'crew', crew: crew() }); lobby(); }, P.play === 'formula' ? 'grand' : 'stock'), kits: () => loadouts.open(0, P.crew, () => { if (role !== 'host') tell({ t: 'crew', crew: crew() }); lobby(); }),
      deal: (k) => tune(setupPick(P, P.play, k, names.length)), flock: () => tune({ title: 'Teams', rows: flockRows, now: () => R.flock, set: (v) => { R.flock = v; } }), race: raceMenu, ...night.turns(tune, names.length), level: () => tune({ title: 'Computer rivals', rows: () => levelRows(), now: () => P.level, set: (v) => { P.level = v; } }),
      play: () => tune({ title: 'What are we playing?', rows: () => [['campaign', 'Campaign', `Your story, up to ${ROOM} players`], ['race', 'Race', `Any map, any style, up to ${ROOM} players`], ['board', 'Flamingo party', `The board game, up to ${MOST} players`], ...grouped(ALL_IDS).flatMap(([, group, L]) => L.map((id) => [id, GAMES[id].name, `Up to ${GAMES[id].squad || id === 'hoops' ? ROOM : FIELD} players`, { off: gameOpen(ctx.save() ?? null, id) ? '' : shutWord(id), see: `game:${id}`, group }]))], now: () => P.play, set: (id) => { P.play = id; } }), own: () => { if (P.play === 'hoops') P.cards = !P.cards; else P.own = !P.own; savePrefs(); lobby(); }, start: () => { if (full) return ctx.toast(`${title()} takes up to ${cap()} players.`); if (GAMES[P.play]?.mini && tooFew(P.play, names.length, P.level)) return ctx.toast(`${title()}: ${needWord(P.play).toLowerCase()}.`); if (P.play === 'kingdom' && needsCategoryPick(getPack(setupOf(P, 'kingdom').set), setupOf(P, 'kingdom').cats)) { ctx.toast(`Pick ${PACK_PICK_COUNT} categories before starting`); return tune(setupPick(P, 'kingdom', 'cats', names.length)); } P.play === 'campaign' ? camp.start() : P.play === 'board' ? (club.off(), night.start()) : start(); }, leave: () => { leave(); front(); } }], 'lan-room');
  }
  function raceMenu() {
    const turn = (k, title, rows) => () => tune({ title, rows, now: () => quick[k], set: (v) => { quick[k] = v; } }, raceMenu), modes = ctx.modesFor({ players: Math.max(2, seats().length), bots: !LEVELS[P.level].off }).filter((m) => m !== 'duel'); if (!modes.includes(quick.mode)) quick.mode = 'circuit';
    show(() => [`<section class="card mid tall"><h2>The race</h2><div class="stack">${opt('Event', ctx.modes[quick.mode], 'mode')}${quick.mode === 'tour' ? `<p>${ctx.modeNotes.tour}. Every run has a new route.</p>` : `${['drift', 'rally'].includes(quick.mode) ? '' : opt('Shortcut road', ctx.cutOn(quick) ? 'On' : 'Off', 'cut', true)}${ctx.cutOn(quick) ? '' : opt('Biome', quick.biome === 'any' ? 'Surprise us' : BIOMES[quick.biome].name, 'biome')}`}${opt('Rivals and upgrades', C.LEAGUES[quick.league].name, 'league')}${quick.mode === 'tour' ? '' : `${opt('Laps', quick.laps, 'laps')}${quick.mode === 'drift' || ctx.cutOn(quick) ? '' : opt('Lap length', ctx.lapWord({ ...quick, classic: false }), 'lap')}`}${btn('Done', 'back', undefined, 'main')}</div></section>`,
      { mode: turn('mode', 'Event', () => modes.map((m) => [m, ctx.modes[m], ctx.modeNotes[m], { see: `mode:${m}` }])), biome: turn('biome', 'Biome', () => ctx.biomeRows('Surprise us', 'A different map every race')), league: turn('league', 'Rivals and upgrades', ctx.leagueRows), laps: turn('laps', 'Laps', ctx.lapRows), lap: turn('lap', 'Lap length', ctx.lapLengths), cut: () => { quick.cut = ctx.cutOn(quick) ? null : ctx.SHORTCUT; savePrefs(); raceMenu(); }, back: lobby }], 'lan-race');
  }

  /** Whose campaign it is, and what everybody gets out of it. */
  const campaignNote = () => { const s = ctx.save(), t = S.nextStep(s); return `This plays the campaign on this computer. ${s.story || Object.keys(s.events).length ? `Next: ${esc(t.title)}. ` : ''}Everybody brings their own flamingo, upgrades and money, and keeps what they earn. Whoever has less can choose to catch up. Their own campaigns stay as they are.`; };

  /** Everybody in the room as an entrant: seats 0 to 3 sit at the host's computer, 4 and up elsewhere. */
  function people() { let n = 0; return seats().map((p, i) => ({ key: `P${i + 1}`, name: p.name, human: p.peer ? 4 + n++ : p.seat, owner: [p.peer, p.seat], kits: p.kits, cars: p.cars, court: p.court, up: p.up, look: { ...p.look, gear: p.up }, mods: C.modsFor(p.up) })); }
  // ---------- starting: the host writes the recipe, everybody builds it, and nobody moves until all are ready
  function start() {
    club.off();
    const all = seats(), off = LEVELS[P.level].off; let spec; const seed = randomSeedName(), us = people(), used = new Set(us.map((e) => e.name));
    if (P.play === 'race') {
      const q = { ...quick, seed, classic: false, tame: false, via: null, bots: !off, players: all.length }; if (!ctx.modesFor(q).includes(q.mode) || q.mode === 'duel') q.mode = 'circuit'; const code = ctx.codeOf(q), li = q.league, even = ctx.standard(li), trial = C.LEAGUES[li].events.find((e) => e.type === 'drift');
      const bots = off || q.mode === 'drift' ? 0 : Math.max(0, (q.mode === 'elimination' ? 6 : 8) - all.length), field = C.makeField(code, bots, li, { avoid: [...used] }).map((f) => C.rivalAt(P.level, f, li, code));
      spec = { kind: 'race', code, title: parseCode(code).seed, li, humansOnly: off, opts: { laps: q.laps, mode: q.mode, timeLimit: trial.seconds, target: trial.target }, entrants: [...field, ...us.map((e) => (P.own ? e : { ...e, mods: even }))] };
    } else if (P.play === 'hoops') return courtSides(seed); else spec = partySpec(P.play, us, { level: P.level, own: P.own, arms: armsOf(P, P.play), seed });
    run(spec);
  }
  /** The sides screen, on every computer at once. The host keeps the list; the others send what they pressed. make() writes the list for whoever is here now, so it can be written again when somebody comes or goes. */
  const sides = createSides({ show, esc, btn, audio, kit, toast: ctx.toast, grab: ctx.grab }); let asking = null; const who = (p) => `${p.owner[0]}/${p.owner[1]}`, keptSides = new Map();
  function askSides({ make, start: begin, back }) {
    const V = make(); for (const p of V.folk) p.pc = p.owner[0] ? `Computer ${list().find((q) => q.peer === p.owner[0])?.pc ?? 2}` : 'Host'; asking = { V, make, begin, back }; ctx.state('menu');
    const spread = () => { say('*', { t: 'sides', V }); sides.draw(V); }, go = () => { asking = null; for (const p of V.folk) keptSides.set(who(p), { side: p.side, lock: p.lock }); sides.close(); begin(V.folk); };
    asking.turn = (i, patch) => { if (!turnSide(V, i, patch)) return false; if (sidesReady(V)) go(); else spread(); return true; };
    sides.open(V, { boss: true, mine: mineAt, change: asking.turn, start: go, back: () => { asking = null; sides.close(); say('*', { t: 'sides', V: null }); back(); } }); say('*', { t: 'sides', V });
  }
  const mineAt = (p) => (p.owner[0] === me ? p.owner[1] : -1);
  /** Somebody came or left while the others were choosing. */
  const reseat = () => { if (!asking) return; const was = new Map(asking.V.folk.map((p) => [who(p), p])), { make, begin, back } = asking; askSides({ begin, back, start: begin, make: () => { const V = make(); for (const p of V.folk) { const o = was.get(who(p)); if (o) Object.assign(p, { side: o.side, lock: o.lock, ready: o.ready }); } return V; } }); };
  /** Basketball has a difficulty and sliders of its own, for a quick match and for the seasons. The host's count. */
  const court = () => cleanDials(setupOf(P, 'hoops')), dials = createDials({ show, btn, pickOne: ctx.pickOne, esc, now: court, set: (o) => { Object.assign(setupOf(P, 'hoops'), { level: o.level, base: o.base, dials: o.dials }); savePrefs(); } });
  const courtLevel = { name: () => gradeName(court()), rows: () => GRADE_IDS.map((g) => [g, GRADES[g][0], GRADES[g][1]]), now: () => court().level, set: (v) => { const o = setupOf(P, 'hoops'); o.level = v; delete o.dials; savePrefs(); }, sliders: (back) => dials.open(back), dials: () => court().dials, worth: () => worth(court()) };
  const courtOff = () => setupOf(P, 'hoops').cast === 'none' && people().length > 1, hoopsLevel = () => (courtOff() ? LEVELS.findIndex((l) => l.off) : courtLevel.worth());
  /** Birds of today's league round the players of this room. */
  const fromLeague = (us, picks, seed) => { const o = setupOf(P, 'hoops'), D = court().dials, M = quickMatch({ seed, clubs: [o.home, o.away], humans: us.map((e) => (P.cards ? e : { ...e, court: null })), picks, level: brains(D), stars: o.cast === 'stars', size: o.size, secs: o.mins * 60, calls: o.calls, control: o.control, dials: D, pack: packOf(o) }); return { kind: 'party', id: 'hoops', extra: { deal: M.deal }, seed: `${seed}/0`, skill: brains(D), level: hoopsLevel(), entrants: M.birds }; };
  function courtSides(seed) {
    const arms = armsOf(P, 'hoops'), D = { ...DEAL, ...GAMES.hoops.variant({ deal: null }).deal, size: arms.size, clubs: [arms.home, arms.away] };
    askSides({ back: lobby, make: () => { const us = people(), first = firstSides(us.length, false, D.size), off = courtOff(); return { clubs: D.clubs.map((c) => { const L = clubOfSetup(setupOf(P, 'hoops'), c); return { name: L.name, color: L.color, sub: '' }; }), folk: us.map((e, i) => { const k = keptSides.get(e.owner.join('/')); return { name: e.name, owner: e.owner, side: k?.side ?? first[i], lock: !!k?.lock, ready: false, birds: [e.name, e.name] }; }), max: D.size, idle: us.length > 1, both: off && us.length > 1 }; },
      start(folk) { const all = people(), at = (e) => folk.find((p) => who(p) === e.owner.join('/')), us = all.filter((e) => at(e)?.side >= 0); if (!us.length) return lobby(); if (['league', 'stars'].includes(setupOf(P, 'hoops').cast)) { spec = fromLeague(us, us.map((e) => ({ side: at(e).side, lock: at(e).lock })), seed); return run(spec); } spec = partySpec('hoops', us, { level: hoopsLevel(), own: P.cards, arms, seed }); spec.extra = { ...spec.extra, deal: { ...spec.extra.deal, ...seatBirds(spec.entrants, Object.fromEntries(us.map((e) => [e.key, at(e)])), D.size) } }; run(spec); } });
  }
  /** One minigame for these players, rivals and extras included. */
  function partySpec(id, us, { level, own, arms, seed = randomSeedName(), keyFor = (e) => (e.owner && !e.owner[0] ? C.keyOf(ctx.mine(), e.owner[1]) : null) }) {
    const off = LEVELS[level].off, avg = us.reduce((s, e) => s + C.garageValue(e.up), 0) / us.length, cup = { seed, rules: { players: us.length, level, own, arms, stories: settings.stories !== false }, games: [id], at: 0, budget: avg, field: C.makeField(`party/${seed}`, off ? 0 : Math.max(+!!(GAMES[id].squad || arms?.size === 5), FIELD - us.length), 2, { avoid: us.map((e) => e.name) }), points: {}, wins: {} };
    const now = gameOf(cup), all = lineup(null, cup, us), pair = now.squad && now.teams !== false; const entrants = pair && !all.some((e) => e.corner !== undefined) ? squads(all, now.squad / 2) : all, saga = now.motor || now.web ? null : joinIn(ctx.mine(), cup, entrants, keyFor); return { kind: 'party', id, extra: { ...nextGame(cup).extra, ...(saga ? { saga } : {}) }, seed: `${seed}/0`, skill: LEVELS[level].skill, level, ...(cup.guest ? { guest: cup.guest } : {}), entrants };
  }
  /** Hand the recipe out, build it here too, and wait for everybody. */
  function run(s) {
    if (asking) { asking = null; sides.close(); } spec = s; spec.g = ++games; if (s.kind === 'race') s.opts = { ...s.opts, films: cinema.on }; else s.extra = { ...s.extra, films: cinema.on }; spec.entrants = numbered(spec.entrants).map((e) => ({ ...e, boss: e.human })); ready = { from: performance.now() }; for (const [id, q] of peers) if (q.hello) { q.ready = 0; say(id, { t: 'start', spec: strip(spec, id) }); } build(spec); hold();
  }
  /** The recipe as one guest needs it: its own birds in seats 0 to 3, everybody else elsewhere, and no rival brains. */
  const strip = (s, id) => { let k = 0; return { ...s, entrants: s.entrants.map(({ ai, ...e }) => ({ ...e, human: !e.owner ? -1 : e.owner[0] === id ? e.owner[1] : 4 + k++ })) }; };
  function build(s) {
    if (s.road) lendRoad(s.code, s.road); const race = s.kind === 'race' ? { ...s, title: s.title } : null; ctx.clear(); ctx.begin(race ?? { id: s.id, entrants: s.entrants, opts: { seed: s.seed, skill: s.skill, extra: s.extra } }, !!race); const ses = ctx.session(); shown = null;
    if (role === 'host') { wire = new HostWire(ses, s.entrants.filter((e) => e.owner?.[0]).map((e) => ({ peer: e.owner[0], seat: e.owner[1] })), (m) => say('*', m)); } else wire = new GuestWire(ses, me, tell); ses.wire = wire; ses.trial = !!s.trial;
  }
  const gameNow = () => ctx.session().sim.game;
  function hold() { ctx.state('waiting'); show(() => [`<section class="card mid"><h2>${esc(spec.kind === 'race' ? 'Get ready' : gameNow().title ?? gameNow().name)}</h2><p>${spec.kind === 'race' ? 'Loading the track on every computer…' : esc(gameNow().blurb)}</p>${slowLine()}${role === 'host' && bored ? `<div class="stack">${btn('Keep waiting', 'wait', undefined, 'main')}${btn('Start without them', 'skip')}</div>` : ''}${spec.kind === 'race' ? '' : controlsTable(spec.id, kit.input.families(), gameNow())}</section>`, { wait: () => {}, skip: () => go(true) }], 'lan-hold'); if (role === 'host') go(); }
  /** Everyone waits until the slowest computer has loaded, has nothing left to catch up with, and long enough to read the controls. A computer that stays busy for a whole minute is left behind, or sooner if the host says so. */
  function go(skip = false) {
    if (!ready || role !== 'host' || !wire) return; clearTimeout(ready.t); const t = performance.now() - ready.from, late = skip ? [] : [...new Set(wire.seats.map((q) => q.peer))].filter((id) => peers.has(id) && (peers.get(id).ready !== spec.g || !pace.level(id)));
    if (t > 2500 || !late.length) tellSlow(late.map(nameOf), t > BORED * 1000 && late.length > 0);
    if (!skip && ((late.length && t < PATIENCE * 1000) || t < (spec.kind === 'party' ? 5000 : 800))) { ready.t = setTimeout(go, 100); return; } ready = null; tellSlow([]); say('*', { t: 'go' }); play(); update();
  }
  function play() { hide(); document.activeElement?.blur(); hud.msg = []; const tune = audio.nextSong(spec.kind === 'race' ? BIOMES[ctx.session().track.biome].song : spec.id === 'ops' || spec.id === 'royale' ? 'thrash' : null, spec.kind === 'race' ? ctx.session().world.style : ownTune(spec.id), spec.kind === 'race' ? ctx.session().track.biome : null, spec.kind === 'race' ? null : () => ownTune(spec.id)); audio.still = spec.id === 'danceOff'; hud.tune(settings.sound && spec.kind === 'race' ? tune : null); ctx.state('race'); if (spec.camp === 'race') ctx.radio(); }

  // ---------- the guest listens
  function fromHost(raw) {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'ping') return tell({ t: 'pong', n: m.n }); if (m.t === 'hold') { slow = (Array.isArray(m.names) ? m.names : []).slice(0, 8).map((n) => text(n, 14)); if (ctx.stateIs('waiting') && ctx.screen() === 'lan-hold') ctx.redraw(); return camp.slow(slow); }
    if (m.t === 'f') return wire?.guest && wire.heard(m); if (m.t === 'no') { note = text(m.why, 200); return; }
    if (m.t === 'room') { me = m.you; room = m; if (!m.club) club.shut(); if (!wire && !camp.on && inRoom()) lobby(); return; }
    if (m.t === 'sides') { if (m.V && !wire && ctx.stateIs('menu')) { if (sides.state) sides.draw(m.V); else sides.open(m.V, { boss: false, mine: mineAt, back: null, change: (i, p) => { tell({ t: 'side', i, p }); return true; } }); } else if (sides.state) { sides.close(); club.on ? club.look() : lobby(); } return; }
    if (m.t === 'club') return club.heard(m); if (night.fromHost(m)) return; if (camp.fromHost(m)) return;
    if (m.t === 'start') { sides.close(); spec = m.spec; if (spec.camp) camp.place = spec.camp === 'race' ? 'race' : 'game'; looks(spec); build(spec); hold(); const g = spec.g, road = spec.kind === 'race' ? roadMark(ctx.session().track) : 0, there = () => tell({ t: 'ready', g, road }); requestAnimationFrame(() => requestAnimationFrame(there)); /* covers a window that is behind another one */ setTimeout(there, 3000); return; }
    if (m.t === 'go' && wire) return play();
    if (m.t === 'pause' && (wire || night.on)) { if (camp.place === 'hang') { if (m.on ? !ctx.stateIs('race') : !halted) return; halted = m.on; } if (m.on) { ctx.state('paused'); show(() => ['<section class="card"><h2>Paused</h2><p>The host has paused the game.</p></section>', {}]); } else { hide(); ctx.state('race'); } return; }
    if (m.t === 'stop') { wire = null; night.off(); camp.off(); ctx.clear(); lobby(); }
  }
  const looks = (s) => s.entrants.forEach((e) => { e.look.form = cleanForm(e.look.form); });
  /** The host ends a campaign for now and brings everybody back to the room. */
  function toRoom() { club.off(); say('*', { t: 'stop' }); wire = null; ctx.persist(); night.off(); camp.off(); ctx.clear(); lobby(); update(); }

  // ---------- during and after
  /** The Resume button, and the pause button pressed again. */
  const goOn = () => { if (role === 'host') say('*', { t: 'pause', on: false }); ctx.resume(); };
  function paused(msg = '') {
    const H = role === 'host'; if (H) say('*', { t: 'pause', on: true }); if (night.on && !wire) return night.paused(msg, H);
    show(() => [`<section class="card tall"><h2>${H ? 'Paused for everyone' : 'The game goes on!'}</h2>${ctx.coach.by ? `<p>Paused by <b>${esc(ctx.coach.by)}</b></p>` : ''}${msg ? `<p>${esc(msg)}</p>` : ''}<div class="stack">${H && spec.trial ? btn('Play for real', 'real', undefined, 'main') : ''}${btn('Resume', 'resume', undefined, 'main')}${ctx.coach.rows()}${ctx.session()?.motor && ctx.session().humans.length ? btn('Camera','camera') + btn('Wheel tuning','wheelTune') : ''}${btn('Set up controllers', 'seats')}${H && spec.camp ? `${spec.camp === 'race' ? btn('Restart race', 'redo') : ''}${btn('Leave, everybody back to the hangout', 'home')}` : ''}${H ? btn(spec.camp ? 'End the campaign for today' : 'End this game', 'stop') : btn('Leave', 'leave')}</div>${spec.kind === 'party' ? controlsTable(spec.id, kit.input.families(), gameNow()) : ''}<details><summary>Options</summary>${ctx.optionList()}</details><p class="pads">${padText()}</p></section>`,
      { camera: () => pauseCamera(ctx, () => paused(msg)), wheelTune: () => pauseWheel(ctx, () => paused(msg)), ...ctx.coach.on(() => paused(msg)), resume: goOn, real: () => { wire = null; night.match(); }, seats: () => ctx.seats(() => { ctx.state('paused'); paused(msg); }), redo: () => ctx.launch(), home: () => (spec.camp === 'arcade' ? ctx.hang.back() : spec.camp === 'crib' ? ctx.crib.leave() : ctx.campaign('board')), stop: toRoom, leave: quit, opt: ctx.opt }], 'pause');
  }
  function finished() {
    const s = ctx.session().sim, H = role === 'host', race = spec.kind === 'race'; ctx.state('results'); audio.still = false; let roll = null, known = ''; if (spec.night) { wire = null; return night.finished(s, spec.entrants, spec.trial); } let rows;
    if (race) rows = s.ranked.map((r) => ({ rank: r.rank, name: r.name, human: r.human, id: r.id, word: s.mode === 'drift' ? `${Math.round(r.stats.driftScore)} points` : r.left ? 'Left' : r.out ? 'Knocked out' : ctx.fmt(r.finishTime) }));
    else { const cup = { rules: { level: spec.level }, games: [spec.id], at: 0, points: {}, wins: {} }, f = finishGame(ctx.save(), cup, s, spec.entrants), D = rollDone(ctx.save(), s); if (H && spec.guest) known = settleUp(ctx.mine(), { guest: spec.guest, games: [spec.id], points: {} }, s, spec.entrants); if (D && H && !spec.camp) { roll = D; if (D.passed && D.level.n < 49) setupOf(P, 'rollOut').level = D.level.n + 1; savePrefs(); } ctx.persist(); const G = s.game; rows = f.rows.map((r) => ({ rank: r.rank, name: r.name, human: r.human, id: r.bird.id, paid: r.paid, word: G.survival ? (r.bird.out ? `${r.bird.outAt.toFixed(1)} s` : 'Survived') : tally(s, r.bird) })); }
    const top = rows.filter((r) => r.rank === 1); if (H) { for (const r of top) { const o = (spec.entrants.find((e) => e.human >= 0 && e.human === r.human) ?? spec.entrants[r.id]).owner; if (o) wins.set(o.join('/'), (wins.get(o.join('/')) ?? 0) + 1); } } audio.cheer(top.some((r) => here(r.human))); const look = (r) => ({ look: spec.entrants[r.id].look }); ctx.podium(rows.map(look), race ? spec : null);
    shown = { rows: rows.filter((r) => rows.length < 20 || r.rank <= 10 || r.human >= 0), head: s.game?.final ? s.game.final(s) : top.length > 3 ? (top.some((r) => here(r.human)) ? 'Your team wins!' : 'The other team wins') : `${top.map((r) => r.name).join(' and ')} win${top.length > 1 ? '' : 's'}!` }; wire = null; const R = spec.season && H ? club.season.result(s) : null; if (H) update(); const C2 = spec.camp; if (C2) camp.place = 'results';
    show(() => [`<section class="card ${s.game?.motor ? 'wide' : 'mid'} tall"><h2>${esc(R?.title ?? shown.head)}</h2>${[...(R?.lines ?? []), ...(known ? [known] : [])].map((t) => `<p>${esc(t)}</p>`).join('')}<div class="stack" style="margin-bottom:14px">${C2 ? `${btn(C2 === 'arcade' ? `Back to ${esc(spec.back)}` : 'Continue', 'on', undefined, 'main')}${C2 === 'arcade' ? btn('Play again', 'more', undefined, 'alt') : ''}` : spec.season ? btn(R?.back ?? (club.on ? 'Back to the club' : 'Back to the room'), 'club', undefined, 'main') : `${H ? btn(roll?.passed && roll.level.n < 49 ? 'Next level' : 'Play again', 'again', undefined, 'main') : ''}${btn(H ? 'Choose the next game' : 'Back to the room', 'room', undefined, H ? 'alt' : 'main')}`}</div><div class="scroll"><table><tr><th>Pos</th><th>Flamingo</th><th>${race && s.mode !== 'drift' ? 'Time' : 'Result'}</th></tr>${shown.rows.map((r) => `<tr class="${here(r.human) ? 'me' : ''}"><td>${r.rank}</td><td>${esc(r.name)}${r.human >= 4 ? ' <small>(LAN)</small>' : ''}</td><td>${esc(r.word)}</td></tr>`).join('')}</table></div>${shown.rows.filter((r) => here(r.human) && r.paid).map((r) => `<p class="purse"><span>${esc(r.name)}</span><b>+${money(r.paid)}</b>${r.sequins ? `<b class="sequins">+${glitter(r.sequins)}</b>` : ''}</p>`).join('')}${race ? '' : sheetHTML(s, esc)}</section>`, { again: start, club: () => (H ? club.season.office() : club.on ? club.look() : lobby()), room: lobby, on: () => camp.link?.want('on'), more: () => camp.link?.want('again') }]);
  }
  const net = { ROOM, slots: SLOTS, peers, prefs: P, role: () => role, me: () => me, crew, say, tell, run, settle, strip, partySpec, update, quit, toRoom, looks, clean: (list) => cleanCrew(list, SLOTS), playing: () => !!wire, wire: (w) => { wire = w; },
    all: (m) => say('*', m) };
  const camp = createCamp(ctx, net), night = createNight(ctx, Object.assign(net, { controls: (id) => `<h3>Controls</h3>${controlsTable(id, kit.input.families())}`, listen: ctx.listen, pickOne: ctx.pickOne, people, lobby: () => lobby(), unwire: () => { wire = null; }, won: (o) => { if (o) wins.set(o.join('/'), (wins.get(o.join('/')) ?? 0) + 1); } })), club = createClub(ctx, Object.assign(net, { court: courtLevel, seats, people, lobby, askSides, keptSide: (e) => keptSides.get(e.owner.join('/')) }));
  /** The host's window went out of sight, so nothing moves in the hangout until it is back. Races and minigames pause by themselves. */
  document.addEventListener('visibilitychange', () => { if (camp.on && role === 'host' && camp.place === 'hang') say('*', { t: 'pause', on: document.hidden }); });
  return { camp, night, quit, open, paused, resume: goOn, finished, /** How a player at a guest's computer reaches the host, or null. */ get guest() { return role === 'guest' && wire ? tell : null; }, get role() { return role; }, get wire() { return wire; }, get spec() { return spec; }, inputs: (players) => (wire?.inputs ? wire.inputs(players) : players), /** A page that came from somebody's LAN game or a room invite link goes straight to its front door. */ get visiting() { return lanIp || !!urlRoom; }, start, lobby, prefs: P, join, host, hostCloud };
}
