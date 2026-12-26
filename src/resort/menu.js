// The way into the resort, and its pause page with the map and the quick ways round.
import { SEATS } from '../input/InputManager.js';
import { controlsTable } from '../party/menu.js';
import { ResortSession, drawMap, loadMap, onMap } from './ResortSession.js';
import { RIDES } from './rides.js';
import { LANDS } from './lands.js';
import { K } from './map.js';
import { RESORT, SPOTS, hear, leave, watch } from './resort.js';
import { ACTS } from './popups.js';
import { doorstep } from './rooms.js';
import { yule } from '../core/season.js';
import { SHOWS, SHOW_BY, startShow } from './shows.js';
const HOURS = [['auto', 'Goes round by itself'], ['day', 'Always day'], ['night', 'Always night']];

export function createResort(ctx) {
  const { btn, show, hide, esc, audio, hud, kit, C, padText } = ctx; let map = null, crew = 1;
  const who = () => Array.from({ length: crew }, (_, i) => C.humanEntrant(ctx.save(), i));
  function lobby() { ctx.ensureSave(); ctx.state('menu'); ctx.crew(crew); show(() => [`<section class="card mid"><h2>Flockland Resort</h2><p>Two parks, a town square, three hotels, a railroad and a monorail, laid out at life size for a flamingo. Walk anywhere, ride anything, open any door. Nothing to win and nothing to lose.</p><div class="stack">${btn('Go in', 'go', undefined, 'main')}${ctx.optRow('Players', crew, 'players')}${btn('Controllers', 'seats')}${btn('Back', 'back')}</div><p class="pads">${padText()}</p><p class="pads">The ground plan is made from map data © OpenStreetMap contributors, available under the Open Database License: openstreetmap.org/copyright. The game is not connected with any real resort.</p></section>`, { go: () => go(), players: () => ctx.pickOne({ title: 'Players', rows: ctx.crewRows(SEATS), now: crew, set: (n) => { crew = +n; ctx.seat(crew); ctx.crew(crew); }, back: lobby }), seats: () => ctx.seats(lobby), back: ctx.menu }], 'resort'); }
  async function go(from = 0, at = null, clock, more = {}) {
    ctx.state('loading'); show(() => ['<section class="card mid"><h2>Flockland Resort</h2><p>Opening the gates…</p></section>', {}]); try { map ??= await loadMap(); } catch (e) { ctx.toast('The map did not load. Try again.'); return lobby(); } await new Promise((ok) => setTimeout(ok, 40)); if (!ctx.stateIs('loading')) return;
    ctx.seat(crew); ctx.crew(crew); hide(); document.activeElement?.blur(); hud.msg = []; hud.tune(null); ctx.setSession(new ResortSession(who().map((e, i) => ({ ...e, at: at?.[i] })), { map, from, clock, ...more }, kit)); audio.still = true; ctx.state('race');
  }
  const out = () => { audio.still = false; ctx.menu(); }, ses = () => ctx.session();
  /** Somebody comes or goes: the same walk, with whoever is here now. */
  const regroup = (n) => { const S = ses().sim, at = S.birds.map((b) => { const D = doorstep(S, b); return [...(D ?? [b.x, b.z, b.view]), { hat: b.hat, back: b.back, hold: b.hold }]; }), first = at[0]; crew = n; while (at.length < n) at.push([first[0] + 2 * at.length, first[1], first[2]]); ctx.seat(n); go(0, at, S.time, { hour: S.hour, cue: S.cue }); };
  function paused(note = '') {
    const S = ses().sim; show(() => [`<section class="card mid tall"><h2>Flockland Resort</h2>${note ? `<p>${esc(note)}</p>` : ''}<div class="stack">${btn('Resume', 'resume', undefined, 'main')}</div><canvas class="plan" style="position:static;width:min(100%,46vh);height:auto;border-radius:14px;display:block;margin:12px auto"></canvas><details><summary>Shows and time of day</summary><div class="stack">${ctx.optRow('Time of day', HOURS.find((h) => h[0] === (S.hour ?? 'auto'))[1], 'hour')}${SHOWS.map((o) => ctx.item(esc(o.name), esc(`${o.where}. ${o.what}`), 'Start', 'showtime', o.id)).join('')}</div></details><details><summary>Street shows</summary><div class="stack">${ACTS.filter((o) => !o.season || yule()).map((o) => ctx.item(esc(o.name), esc(`${LANDS[S.map.land(o.x, o.z)]?.[0] ?? 'Out front'}. ${o.what}`), 'Go', 'act', o.id)).join('')}</div></details><details><summary>Take everybody to a place</summary><div class="stack">${SPOTS.map((p, i) => btn(esc(p[0]), 'to', i)).join('')}</div></details><details><summary>Take everybody to a ride</summary><div class="stack">${byLand(S.map).map(([id, L]) => `<h3>${esc(LANDS[id]?.[0] ?? 'Elsewhere')}</h3>${L.map((R) => ctx.item(esc(R.name), esc(R.what), 'Go', 'ride', R.id)).join('')}`).join('')}</div></details><div class="stack" style="margin-top:10px">${crew < SEATS ? btn(`Player ${crew + 1} drops in`, 'add') : ''}${crew > 1 ? btn(`Player ${crew} drops out`, 'drop') : ''}${btn('Controllers', 'seats')}${btn('Main menu', 'quit')}</div><details><summary>Controls</summary>${controlsTable('resort', kit.input.families(), { view: true, keys: RESORT.keys })}</details><details><summary>Options</summary>${ctx.optionList()}</details><p class="pads">Map data © OpenStreetMap contributors, Open Database License</p></section>`,
      { resume: ctx.resume, showtime: (id) => { startShow(S, id); S.birds.forEach((b) => { if (b.ride) leave(S, b); watch(S, b, SHOW_BY[id]); }); ctx.resume(); }, act: (id) => { S.birds.forEach((b) => { if (b.ride) leave(S, b); hear(S, b, id); }); ctx.resume(); }, hour: () => ctx.pickOne({ title: 'Time of day', rows: HOURS, now: S.hour ?? 'auto', set: (v) => { S.hour = v; }, back: () => { ctx.state('paused'); paused(note); } }), to: (i) => { S.birds.forEach((b) => S.game.goTo(S, b, +i)); ctx.resume(); }, ride: (id) => { const R = RIDES.find((r) => r.id === id), [x, z] = R.gates[0]; S.birds.forEach((b, i) => { if (b.ride) leave(S, b); b.wait = null; S.spawnAt(b, x * K + (i % 2 ? 1.6 : -1.6) * (S.birds.length > 1), z * K + (i > 1 ? 1.8 : 0), b.psi); }); ctx.resume(); }, add: () => regroup(crew + 1), drop: () => regroup(crew - 1), opt: ctx.opt, seats: () => ctx.seats(() => { ctx.state('paused'); paused(note); }), quit: out }], 'pause');
    plan(S);
  }
  /** The rides, land by land, in the order you walk past them. */
  const byLand = (M) => { const G = new Map(); for (const R of RIDES) { if (R.id === 'bobB') continue; const [x, z] = R.gates[0], id = M.land(x * K, z * K); if (!G.has(id)) G.set(id, []); G.get(id).push(R); } const order = Object.keys(LANDS); return [...G].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])); };
  /** The part of the map with the parks on it, and where everybody is. */
  function plan(S) { const c = document.querySelector('.plan'); if (!c) return; const P = drawMap(S.map), [x0, z0] = onMap(-480 * K, -425 * K), [x1, z1] = onMap(330 * K, 925 * K), w = x1 - x0, h = z1 - z0; c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(P, x0, z0, w, h, 0, 0, w, h); const dot = (x, z, r, f) => { const [a, b] = onMap(x, z); g.fillStyle = f; g.strokeStyle = '#2a0d3f'; g.lineWidth = 3; g.beginPath(); g.arc(a - x0, b - z0, r, 0, 7); g.fill(); g.stroke(); }; for (const R of RIDES) for (const [x, z] of R.gates) dot(x * K, z * K, 8, '#ff3f97'); for (const b of S.birds) { const D = doorstep(S, b); dot(D?.[0] ?? b.x, D?.[1] ?? b.z, 13, b.color); } }
  return { open: lobby, paused, go, get crew() { return crew; } };
}
