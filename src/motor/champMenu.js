// The screens of the Formula Flamingo championship: files, the next race, the two tables, the calendar and the winter.
// The rules are in champ.js; party/menu.js and net/club.js put a race on the road.
import { optRow } from '../ui/picker.js';
import { saveCopy } from '../game/courtFiles.js';
import { makeRng, randomSeedName } from '../core/rng.js';
import { rivalLook } from '../game/rivals.js';
import * as Bonds from '../game/bonds.js';
import { parked } from '../party/careerFoe.js';
import { SETUPS } from '../party/setups.js';
import { TEAMS } from './crews.js';
import { wordsOf } from './form.js';
import { cleanCars } from './garage.js';
import { GRAND } from './venues.js';
import * as C from './champ.js';
import { createFactory } from './factoryMenu.js';

const ord = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`, many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, KIND = 'grand-season', WET = { dry: 'Dry', damp: 'Damp road', rain: 'Rain' };
/** ctx: as in party/sportMenu.js. */
export function createChamp(ctx) {
  const { show, pickOne, btn, item, esc } = ctx, F = SETUPS.formula; let S = null, file = '', draft = null, sure = false, said = '', now = null;
  const dot = (t) => `<i class="dot" style="background:${TEAMS[t][1]}"></i> `, opt = (n, v, k, two) => optRow(n, `${v}`, 'set', k, two), back = () => btn('Back', 'back', undefined, 'main'), team = (id) => +id.split('/')[0], name = (id) => esc(C.nameOf(S, id));
  const card = (html, on, id, wide = 'mid') => show(() => [`<section class="card ${wide} tall">${html()}<p class="note"></p></section>`, on], `season-${id}`), keep = () => { const { title, sub } = C.tellOf(S); if (!ctx.files.write(file, KIND, title, sub, S)) ctx.toast('Could not save. Browser storage is full or blocked.'); };
  const table = (heads, rows) => `<div class="scroll"><table>${heads.length ? `<tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr>` : ''}${rows.map(([on, ...cells]) => `<tr class="${on ? 'me' : ''}">${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const seat = () => C.seat(S, ctx.humans().map((h) => h.name), ctx.humans().map((h) => h.cars?.grand?.team ?? null)), us = () => ctx.humans().map((_, i) => S.seats[i]).filter(Boolean), save = () => ctx.folk?.save?.() ?? null;
  /** Somebody you know from elsewhere signs for a year, if there is anybody. */
  const invite = () => { const s = save(); if (!s || S.guest || !Bonds.bondsOn()) return; C.invite(S, Bonds.runnersFor(s, ctx.humans().map((h) => h.key), `champ/${S.seed}/${S.year}`, 2)[0]); }, guest = () => (S.guest && save() ? Bonds.birdOf(save(), S.guest.bond) : null);
  const home = () => (C.over(S) ? winter() : office()), done = () => { keep(); home(); };

  const plant = createFactory({ ...ctx, S: () => S, card, table, keep, us, back: () => home() }), team2 = () => plant.open(), hints = () => plant.teams().flatMap((t) => [...plant.alerts(t), plant.tip(t)]).filter(Boolean), fresh = () => plant.teams().flatMap((t) => S.hq.T[t].news);

  // ---------- files
  async function open() { ctx.scene(); const all = await ctx.files.list(KIND); all.length ? shelf(all) : start(); }
  /** Whether the one you are playing is on this shelf. */
  const here = (all) => !!S && all.some((f) => f.id === file);
  function shelf(all, bin = false) {
    const [top, ...rest] = all, when = (t) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'long' }), row = (f, cls) => item(esc(f.title), `${esc(f.sub)}. Last played ${when(f.updated)}`, bin ? (sure === f.id ? 'Really delete?' : 'Delete') : cls ? 'Continue' : 'Open', bin ? 'del' : 'load', f.id, { cls });
    card(() => `<h2>${bin ? 'Delete a championship' : 'Championships'}</h2><div class="stack">${bin ? all.map((f) => row(f, '')).join('') : `${row(top, 'go')}${btn('New championship', 'fresh', undefined, 'alt')}${here(all) ? btn('Save a copy of where you are now', 'copy') : ''}${rest.map((f) => row(f, '')).join('')}${btn('Delete a championship', 'bin')}`}${btn('Back', 'back')}</div>${bin ? '' : '<p>Everything is saved by itself after every race. A copy keeps this moment, so you can come back to it later.</p>'}<p>${ctx.files.dir ? 'Every championship is a file of its own on this computer.' : 'This page keeps them in the browser. On the computer the game is installed on, they are files on disk.'}</p>`,
      { load, fresh: () => start(true), copy: async () => { const id = await saveCopy(ctx.files, KIND, C.tellOf(S), S); keep(); ctx.toast(id ? 'Copy saved' : 'Could not save. Browser storage is full or blocked.'); if (id) shelf(await ctx.files.list(KIND)); }, bin: () => { sure = false; shelf(all, true); }, back: () => { sure = false; bin ? shelf(all) : ctx.leave(); }, del: async (id) => { if (sure !== id) { sure = id; return shelf(all, true); } sure = false; await ctx.files.drop(id); const left = all.filter((f) => f.id !== id); left.length ? shelf(left) : start(); } }, 'files');
  }
  async function load(id) { const N = C.revive(await ctx.files.load(id)); if (!N) return ctx.toast('That file could not be read. An older copy may be in the folder "older" next to it.'); S = N; file = id; said = ''; seat(); done(); }

  // ---------- a new one
  const rowsOf = (o) => Object.entries(o).map(([k, [n, w]]) => [Number.isInteger(+k) ? +k : k, n, w]), fastRows = () => F.list({ venue: 'spielberg', far: 'laps5', feel: 'sport' }, 'fast');
  const LISTS = { games: ['How many races', () => rowsOf(C.YEARS)], grid: ['Constructors', () => rowsOf(C.GRIDS).sort((a, b) => b[0] - a[0])], far: ['Distance', () => rowsOf(C.FARS)], start: ['You start', () => rowsOf(C.STARTS)], sky: ['Weather', () => rowsOf(C.SKIES)], level: ['Computer rivals', () => ctx.levels], fast: ['How fast the rivals are', fastRows] };
  const word = (k, v) => LISTS[k][1]().find((q) => q[0] === v)?.[1] ?? '', rows = (o, L) => L.map((k) => opt(LISTS[k][0], word(k, o[k]), k)).join(''), tune = (o, k, then) => pickOne({ title: LISTS[k][0], rows: LISTS[k][1], now: () => o[k], set: (v) => { o[k] = v; }, back: then });
  const teamRows = (free) => TEAMS.map((t, i) => [i, t[0], free ? free(i) : `${wordsOf(i)}. Their drivers: ${t[3][0][0]} and ${t[3][1][0]}`, { dot: t[1] }]);
  function start(more = false) {
    const H = ctx.humans(); draft ??= { seed: randomSeedName(), games: 10, grid: 8, far: 'laps5', sky: 'any', start: 'middle', level: ctx.level(), fast: 'party', teams: H.map((h, i) => h.cars?.grand?.team ?? [1, 2, 3, 6][i % 4]) }; H.forEach((_, i) => { draft.teams[i] ??= [1, 2, 3, 6][i % 4]; }); ctx.scene(); const again = () => start(more);
    card(() => `<h2>Championship</h2><p>A whole year of grands prix with two titles to win: one for the best driver, and one for the best constructor, whose two cars score together. 25 points for a win, down to one for tenth. Between the races you run the team: upgrades under a cost cap, wind tunnel time, engine parts and the second driver. The quick race stays as it is.</p><div class="stack">${btn('Start the year', 'go', undefined, 'main')}${H.map((h, i) => optRow(H.length > 1 ? `${esc(h.name)} drives for` : 'You drive for', `${dot(draft.teams[i])}${TEAMS[draft.teams[i]][0]}`, 'team', i)).join('')}${rows(draft, ['games', 'grid', 'far', 'start', 'sky', 'level', 'fast'])}${btn('Back', 'back')}</div><p>Driving, damage and flags are the ones you chose for the quick race. Your car's setup comes from the car garage.</p>`,
      { go: () => { S = C.newChamp(draft, H.map((h) => h.name)); draft = null; invite(); file = C.tellOf(S).id; said = ''; done(); }, set: (k) => tune(draft, k, again), team: (i) => pickOne({ title: H.length > 1 ? `${H[i].name} drives for` : 'You drive for', rows: () => teamRows(), now: () => draft.teams[i], set: (v) => { if (draft.teams.filter((t, j) => t === v && j !== +i && j < H.length).length > 1) return ctx.toast('Both cars of that constructor are taken'); draft.teams[i] = v; }, back: again }), back: () => (more ? open() : ctx.leave()) }, 'new');
  }

  // ---------- between two races
  const standing = () => { if (!S.at) return `${us().map((id) => `<p>${dot(team(id))}${us().length > 1 ? `${name(id)} drives` : 'You drive'} for ${TEAMS[team(id)][0]}, next to ${name(`${team(id)}/${1 - id.split('/')[1]}`)}.</p>`).join('')}`; const D = C.drivers(S), B = C.builders(S), n = us(); return `${n.map((id) => { const i = D.findIndex((d) => d.id === id); return `<p>${dot(team(id))}${n.length > 1 ? `${name(id)}, ` : ''}${TEAMS[team(id)][0]}: ${ord(i + 1)} with ${many(D[i].pts, 'point')}. The constructor is ${ord(B.findIndex((b) => b.team === team(id)) + 1)} with ${B.find((b) => b.team === team(id)).pts}.</p>`; }).join('')}`; };
  const doors = () => `<h3>The championship</h3><div class="wares">${btn('Drivers', 'drivers')}${btn('Constructors', 'builders')}${btn('Calendar and results', 'calendar')}${S.past.length ? btn('Past years', 'past') : ''}${btn('Settings', 'settings')}${btn('Save or load', 'files')}</div><div class="stack" style="margin-top:12px">${btn(ctx.home ?? 'Back to Formula Flamingo', 'back')}</div>`;
  const common = () => ({ team: team2, drivers, builders, calendar, past, settings, files: () => open(), back: ctx.leave });
  function office() {
    ctx.scene(); sure = false; const V = C.venue(S), q = guest(), D = C.drivers(S), B = C.builders(S);
    card(() => `<h2>Year ${S.year}, race ${S.at + 1} of ${S.rounds.length}</h2>${said ? `<p class="good">${esc(said)}</p>` : ''}${standing()}${q ? `<p>${esc(q.name)}${q.foe ? `, ${esc(q.title)},` : ''} drives for ${TEAMS[team(S.guest.seat)][0]} this year.</p>` : ''}<div class="stack">${item(esc(V.name), `${V.real}. ${V.word}. ${WET[C.skyOf(S)]}${V.night ? ', at night' : ''}`, 'Race', 'play', '', { cls: 'go' })}<div class="row">${btn('Work this one out', 'one', undefined, 'alt')}</div>${item(`Your team${plant.teams().length > 1 ? 's' : ''}`, esc([...fresh(), ...hints()].slice(0, 3).join(' ') || 'Upgrades, engine parts, drivers and money.'), hints().length ? 'Have a look' : 'Open', 'team', '')}</div>
      ${S.at ? `<h3>In front</h3>${table(['', 'Driver', 'Points'], D.slice(0, 3).map((d, i) => [d.me, i + 1, `${dot(d.team)}${esc(d.name)}`, d.pts]))}${table(['', 'Constructor', 'Points'], B.slice(0, 3).map((b, i) => [b.me, i + 1, `${dot(b.team)}${TEAMS[b.team][0]}`, b.pts]))}` : ''}${doors()}`,
      { ...common(), play: race, one: () => { const R = C.workOut(S); said = tellRace(R); done(); } }, 'office');
  }
  /** One race in a sentence or two. */
  function tellRace(R) { const mine = us().filter((id) => R.mine[id]).map((id) => `${us().length > 1 ? `${C.nameOf(S, id)} ` : 'You '}${R.mine[id][0] ? `finished ${ord(R.mine[id][0])} for ${many(R.mine[id][1], 'point')}` : 'did not finish'}`); return `${GRAND[R.v].name}: ${C.nameOf(S, R.top[0])} won. ${mine.join('. ')}${mine.length ? '.' : ''}`; }
  function drivers() { const D = C.drivers(S), safe = S.at && C.safe(D, S); card(() => `<h2>Drivers</h2>${safe && !C.over(S) ? `<p class="good">${esc(D[0].name)} can no longer be caught.</p>` : ''}<div class="stack">${back()}</div>${table(['', 'Driver', 'Constructor', 'Wins', 'Podiums', 'Out', 'Points'], D.map((d, i) => [d.me, i + 1, esc(d.name), `${dot(d.team)}${TEAMS[d.team][0]}`, d.wins, d.pods, d.out, `<b>${d.pts}</b>`]))}`, { back: home }, 'table', 'wide'); }
  function builders() { const B = C.builders(S), safe = S.at && C.safe(B, S, true); card(() => `<h2>Constructors</h2><p>The points of both cars together.</p>${safe && !C.over(S) ? `<p class="good">${TEAMS[B[0].team][0]} can no longer be caught.</p>` : ''}<div class="stack">${back()}</div>${table(['', 'Constructor', 'Drivers', 'Wins', 'Podiums', 'Points'], B.map((b, i) => [b.me, i + 1, `${dot(b.team)}${TEAMS[b.team][0]}`, b.who.map(esc).join('<br>'), b.wins, b.pods, `<b>${b.pts}</b>${b.cut ? `<br><span class="small">${b.cut} taken away</span>` : ''}`]))}`, { back: home }, 'table', 'wide'); }
  function calendar() { card(() => `<h2>Calendar and results</h2><div class="stack">${back()}</div>${table(['', 'Track', 'Winner', 'Second', 'Third', us().length > 1 ? 'You all' : 'You'], S.rounds.map((v, i) => { const R = S.log[i]; return [i === S.at, i + 1, `${GRAND[v].name}<br><span class="small">${GRAND[v].real}</span>`, ...(R ? [...R.top.map((id) => `${dot(team(id))}${name(id)}`), us().map((id) => (R.mine[id] ? (R.mine[id][0] ? ord(R.mine[id][0]) : 'Out') : '')).join(', ')] : [i === S.at ? 'Next' : '', '', '', ''])]; }))}`, { back: home }, 'log', 'wide'); }
  function past() { card(() => `<h2>Past years</h2><div class="stack">${back()}</div>${table(['Year', 'Driver', 'Constructor', 'You'], [...S.past].reverse().map((p) => [p.me.some(([, n]) => n === 1), p.year, `${dot(p.by)}${esc(p.name)}, ${p.pts[0]}`, `${dot(p.team)}${TEAMS[p.team][0]}, ${p.pts[1]}`, p.me.map(([n, at]) => `${p.me.length > 1 ? `${esc(n)} ` : ''}${ord(at)}`).join('<br>')]))}`, { back: home }, 'past', 'wide'); }
  /** Who changes the tires, for every player of this computer. */
  const own = (h) => { const P = save()?.players?.[h.human]; return P && (!P.key || !h.key || P.key === h.key || P.name === h.name) ? P : null; }, hand = () => ctx.humans().map((h, i) => [h, i, own(h)]).filter(([, , P]) => P);
  function settings() { card(() => `<h2>Settings</h2><p>They count from the next race on.</p><div class="stack">${rows(S, ['far', 'start', 'sky', 'level', 'fast'])}${hand().map(([h, i, P]) => opt(`${ctx.humans().length > 1 ? `${esc(h.name)}'s tires` : 'Your tires'} are changed by`, P.cars?.pit === 'mash' ? 'You, tapping a button' : 'The crew', `pit${i}`, true)).join('')}${back()}</div>`, { set: (k) => { if (/^pit\d/.test(k)) { const P = own(ctx.humans()[+k.slice(3)]); P.cars = cleanCars(P.cars); P.cars.pit = P.cars.pit === 'mash' ? 'crew' : 'mash'; ctx.folk.persist?.(); return settings(); } tune(S, k, () => { keep(); settings(); }); }, back: home }, 'settings'); }

  // ---------- the winter
  function winter() {
    ctx.scene(); const D = C.drivers(S), B = C.builders(S), H = ctx.humans(); draft = { ...draft, moves: draft?.moves ?? {} }; const M = draft.moves, at = (i) => M[i] ?? team(S.seats[i]), won = us().includes(D[0].id);
    card(() => `<h2>${won ? (us().length > 1 ? `${esc(D[0].name)} is the champion!` : 'You are the champion!') : `Year ${S.year} is over`}</h2>${said ? `<p>${esc(said)}</p>` : ''}<p class="good">Drivers' champion: ${esc(D[0].name)}, ${many(D[0].pts, 'point')}.</p><p class="good">Constructors' champion: ${TEAMS[B[0].team][0]}, ${many(B[0].pts, 'point')}${B[0].me ? '. That is your team!' : '.'}</p>${standing()}<h3>Next year</h3><p>Every constructor builds a new car in the winter, so nobody knows who will be quick. Half of this year's upgrades are still in it.</p>${S.hq && fresh().length ? `<p class="foe">${esc(fresh().join(' '))}</p>` : ''}<div class="stack">${us().map((_, i) => optRow(us().length > 1 ? `${esc(H[i].name)} drives for` : 'You drive for', `${dot(at(i))}${TEAMS[at(i)][0]}`, 'move', i)).join('')}${btn(`Start year ${S.year + 1}`, 'year', undefined, 'main')}</div>${doors()}`,
      { ...common(), move: (i) => pickOne({ title: 'Next year', rows: () => teamRows((t) => { const k = B.findIndex((b) => b.team === t); return `${ord(k + 1)} this year`; }).filter(([t]) => S.grid.includes(t)), now: () => at(i), set: (v) => { if (us().filter((_, j) => j !== +i && at(j) === v).length > 1) return ctx.toast('Both cars of that constructor are taken'); M[i] = v; }, back: winter }), year: () => { C.newYear(S, M); draft = null; said = ''; seat(); invite(); done(); } }, 'winter');
  }

  // ---------- on the road
  function race() {
    seat(); ctx.kick({ sport: 'formula', level: S.level, direct: true, field: (hs, skill) => {
      const L = C.lineOf(S, hs.map((_, i) => i).filter((i) => S.seats[i])), q = guest(); now = { L, birds: L.map((id, i) => { if (i < hs.length) return hs[i]; const known = q && id === S.guest.seat ? { bond: q.id, tag: q.foe ? `${Bonds.rankWord(q)}, ${q.title}` : Bonds.tieWord(Bonds.tieOf(q, hs[0].key)) } : null; return { human: -1, key: id, name: C.nameOf(S, id), mods: {}, look: known ? { ...Bonds.lookOf(q), gear: {} } : rivalLook(makeRng(`${S.seed}/${id}/look`), 4), skill: Math.min(1, C.skillOf(S, id, skill) + (known ? Bonds.formOf(q) : 0)), ...known }; }) }; return { birds: now.birds };
    }, extra: (M, set) => { const X = F.extra({ ...set, venue: S.rounds[S.at], far: S.far, field: now.L.length, grid: S.start, sky: C.skyOf(S), fast: S.fast }); return { ...X, car: { ...X.car, drama: ctx.settings?.stories !== false, line: C.crewed(S, now.L), ...C.readied(S, now.L) } }; } });
  }
  /** What the race brought: lines for the results card. */
  function result(sim) {
    const R = C.booked(S, sim, now.L), B = C.builders(S), D = C.drivers(S), mine = us(), lines = []; if (!R) return { title: 'The race is over', lines, back: 'Back to the championship' }; const W = R.mine[mine[0]] ?? [0, 0];
    for (const id of mine) { const i = D.findIndex((d) => d.id === id), r = R.mine[id] ?? [0, 0]; lines.push(`${mine.length > 1 ? `${C.nameOf(S, id)}: ` : ''}${r[0] ? `${ord(r[0])}, ${many(r[1], 'point')}` : 'Did not finish'}. ${ord(i + 1)} in the championship with ${D[i].pts}.`); }
    const t = team(mine[0]), k = B.findIndex((b) => b.team === t); lines.push(`${TEAMS[t][0]} ${k ? `is ${ord(k + 1)}` : 'leads'} among the constructors with ${many(B[k].pts, 'point')}.`); if (R.fresh[0]) lines.push(`${C.nameOf(S, R.lead[0])} takes over the lead in the championship.`); if (R.fresh[1]) lines.push(`${TEAMS[R.lead[1]][0]} is the new leader among the constructors.`);
    if (S.guest && save() && now.birds.some((e) => e.bond)) { const word = parked(save(), now.birds, sim.birds); if (word) { lines.push(word); ctx.folk.persist?.(); } } said = tellRace(R); keep(); return { won: W[0] === 1, title: C.over(S) && mine.includes(D[0].id) ? 'Champion of the world!' : W[0] ? (W[0] === 1 ? `Victory at ${GRAND[R.v].name}!` : `${ord(W[0])} at ${GRAND[R.v].name}`) : 'Out of the race', back: C.over(S) ? 'To the end of the year' : 'Back to the championship', lines };
  }
  return { open, office: () => home(), result, /** Somebody came or left. */ crowd() { if (S) { seat(); keep(); } }, get league() { return S; } };
}
