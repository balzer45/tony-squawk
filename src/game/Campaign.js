// Campaign rules: events, rosters, points, unlocks, pay. Pure functions over a plain save object.
import { PLACES } from '../hangout/places.js';
import { formatCode, lapFor } from '../track/library.js';
import { CAMPAIGN, UPGRADES, AI_DATA, COSMETICS, seasonal, farAway, passing, wareOf, wares } from '../core/data.js';
import { PIECES } from '../core/parts.js';
import { inSeason, onNow, yule } from '../core/season.js';
import { makeRng } from '../core/rng.js';
import { clamp, lerp } from '../core/math.js';
import { FULL_GARAGE, HEAT, EASIEST, HARDEST, buildFor, garageValue, levelFor, makeField, modsFor, rivalBudget, toEntrant, upgradeCost, worthOf } from './field.js';
import * as Bonds from './bonds.js';
import { BOSS, CAST } from '../story/cast.js';
import { SLOTS, MAX_PLAYERS, statKeys } from './Save.js';
import { ATLAS, FINAL, SHEETS, sheetOf } from './atlasPlan.js';
import { clears, passed, reward, runOpen } from './atlas.js';

export * from './field.js';
export const LEAGUES = CAMPAIGN.leagues;
/** The boss of a league, always the same bird. */
export const bossOf = (li) => CAST[BOSS[LEAGUES[li].id]];
export const findEvent = (id) => { for (const [li, league] of LEAGUES.entries()) for (const ev of league.events) if (ev.id === id) return { league, li, ev }; const ev = ATLAS.events.find((e) => e.id === id); return ev ? { league: ATLAS, li: Math.min(LEAGUES.length - 1, 5 + sheetOf(id)), ev } : null; };   // the Grand Tour quest is a league beside the others: its rivals are as good as those of the last five chapters, sheet by sheet

// ---------- upgrades and cosmetics
/** A boss keeps up with your garage whatever you buy, and has more on the hotter it gets. Greg has the smallest edge and each boss after him a bigger one. */
export const bossBudget = (li, players, heat) => Math.min(FULL_GARAGE, Math.round(Math.max(rivalBudget(li, players), worthOf(players), AI_DATA.leagues[li].garage * 1.5) * AI_DATA.leagues[li].boss.edge * lerp(0.9, 1.35, heat)));

// ---------- heat: how hard the rivals try, 0 to 1. Win by a distance and they sharpen up; have a bad day and they ease off.
/** Difficulty of the campaign, chosen by the player. 'adaptive' follows save.heat, which moves after every race; the others stay where they are. gear: how much of the usual parts rivals can pay for. */
export const LEVELS = {
  adaptive: { name: 'Adaptive', note: 'Follows how you are doing. Win big and rivals sharpen up, have a bad day and they ease off' },
  mellow: { name: 'Mellow', note: 'For the story and the scenery. Rivals brake early and wander about', heat: -0.75, gear: 0.6 },
  easy: { name: 'Easygoing', note: 'Rivals race, but forgive a mistake or two', heat: -0.25, gear: 0.85 },
  groovy: { name: 'Groovy', note: 'A fair fight from start to finish', heat: 0.35, gear: 1 },
  wild: { name: 'Wild', note: 'Rivals race to win and spend more in the garage', heat: 0.85, gear: 1.1 },
  far: { name: 'Far Out', note: 'The best they have, every race. Bosses never go easy on you', heat: 1.3, gear: 1.2 },
};
export const levelOf = (save) => (LEVELS[save.level] ? save.level : 'adaptive');
export const adapts = (save) => levelOf(save) === 'adaptive';
export const heatOf = (save) => LEVELS[levelOf(save)].heat ?? save.heat ?? HEAT;
/** What adaptive has settled on for now, in words. */
export const moodOf = (save) => { const h = save.heat ?? HEAT; return h < -0.3 ? 'very gentle' : h < 0.1 ? 'gentle' : h < 0.55 ? 'a fair fight' : h < 0.9 ? 'sharp' : 'as good as they get'; };
/** Change the difficulty. What Adaptive had learned is kept for when it is chosen again. It counts from the next race on, also in the middle of a cup. */
export function setLevel(save, id) { if (!LEVELS[id] || id === levelOf(save)) return false; save.level = id; const a = save.active, f = a && findEvent(a.id); if (f) a.budget = budgetNow(save, f.ev, f.li); return true; }
/** A boss is sharper than the field, but on Adaptive every loss to him since you last won makes him a little surer of himself, and easier to catch. */
export const bossHeat = (save, li) => { const r = save.events[LEAGUES[li].events.at(-1).id]; return clamp(heatOf(save) + AI_DATA.leagues[li].boss.sharp - (r?.won || !adapts(save) ? 0 : 0.2 * Math.min(7, r?.runs ?? 0)), -0.9, 1.4); };
/** After a race. margin: how far ahead of the best rival the best player was, in laps; negative when beaten. */
export function heatAfter(heat, { rank, margin, boss = false }) { const d = rank === 1 ? (margin > 0.12 ? 0.14 : margin > 0.04 ? 0.07 : 0.02) : boss ? -0.04 : rank === 2 ? 0 : rank === 3 ? -0.03 : rank < 6 ? -0.1 : -0.16; return clamp(Math.round((heat + d) * 100) / 100, EASIEST, HARDEST); }
export function buyUpgrade(player, stat) {
  const cost = upgradeCost(stat, player.upgrades[stat]);
  if (cost === null || player.bucks < cost) return false;
  player.bucks -= cost; player.upgrades[stat]++; return true;
}
export const playerLevel = (p) => Math.min(CAMPAIGN.maxLevel, Math.floor(Math.sqrt(p.xp / CAMPAIGN.xpPerLevel)) + 1);
export const cosmetic = (slot, id) => wareOf(slot, id) ?? wares(slot)[0];
/** What the wardrobe shows: Christmas things only at Christmas, and what the open world alone has only once it is yours. Whoever has one keeps it. */
/** Two kinds of money. Shrimp bucks pay for upgrades, sequins for everything you wear. What pays the one pays the other: races half as many sequins as bucks, party games and playing about just as many. Selling fish pays bucks only. */
const SHARE = { race: 0.5, party: 1, fun: 1, trade: 0 };
export const sequinsFor = (bucks, how) => Math.round((Math.max(0, bucks) * SHARE[how]) / 5) * 5;
export function earn(p, bucks, sequins = 0) { p.bucks += bucks; p.earned += bucks; p.sequins = (p.sequins ?? 0) + sequins; }
/** What the seasonal shop has today, holidays first: [slot, item]. At Christmas the Christmas things stand there too. */
export const almanac = () => [...onNow().flatMap((o) => Object.entries(COSMETICS.year).flatMap(([slot, L]) => L.filter((c) => c.when === o.id).map((c) => [slot, c]))), ...(yule() ? Object.entries(COSMETICS.yule).flatMap(([slot, L]) => L.filter((c) => c.price).map((c) => [slot, c])) : [])];
export const shelf = (player, slot) => wares(slot).filter((c) => (!seasonal(slot, c.id) && !farAway(slot, c.id) && !passing(slot, c.id)) || (seasonal(slot, c.id) && yule()) || player.owned.includes(`${slot}:${c.id}`));
/** Returns 'equipped' | 'bought' | 'locked' | 'poor' | 'gone' (Christmas is over) | 'secret' (it has to be found). */
export function chooseCosmetic(player, slot, id) {
  const c = cosmetic(slot, id), key = `${slot}:${id}`;
  if ((farAway(slot, id)?.egg || farAway(slot, id)?.quest) && !player.owned.includes(key)) return 'secret'; if (c.price === 0 || player.owned.includes(key)) { player.look[slot] = id; return 'equipped'; }
  if ((seasonal(slot, id) && !yule()) || (passing(slot, id) && !inSeason(passing(slot, id).when))) return 'gone'; if (playerLevel(player) < c.level) return 'locked';
  if (player.sequins < c.price) return 'poor';
  player.sequins -= c.price; player.owned.push(key); player.look[slot] = id; return 'bought';
}

// ---------- progression
export const record = (save, id) => save.events[id] ?? { runs: 0, best: null };
export const leagueOpen = (save, li) => li === 0 || !!record(save, LEAGUES[li - 1].events.at(-1).id).won;
export const cupsPassed = (save, league) => league.events.filter((e) => e.type === 'cup' && record(save, e.id).best && record(save, e.id).best <= CAMPAIGN.unlock.cupPodium).length;
export function eventOpen(save, id) {
  const { league, li, ev } = findEvent(id); if (league === ATLAS) return runOpen(save, ev);
  return leagueOpen(save, li) && (ev.type !== 'boss' || cupsPassed(save, league) >= CAMPAIGN.unlock.cupsForBoss);
}

// ---------- fields
/** How good the computers are in a quick race or on a LAN: { heat, gear: how much of the league's garage they have }. */
export const RIVALS = [{ name: 'Chill', note: 'They take it easy, brake early and wander about', heat: -0.65, gear: 0.4 }, { name: 'Groovy', note: 'A fair fight', heat: 0.3, gear: 1 }, { name: 'Wild', note: 'They race to win', heat: 1, gear: 1.15 }];
export const rivalAt = (level, ai, li, raceKey) => { const R = RIVALS[level] ?? RIVALS[1]; return toEntrant(ai, li, raceKey, rivalBudget(li) * R.gear, R.heat); };
/** A player's cosmetics plus the upgrades they have bought, which show on the bird. */
export const lookOfPlayer = (p) => ({ ...p.look, gear: { ...p.upgrades } });
/** Players at the campaign's own computer are P1 to P4. Visitors on a LAN carry a key of their own, so a cup keeps their points if they leave and come back. */
export const keyOf = (save, i) => save.players[i].key ?? `P${i + 1}`;
export const playerAt = (save, key) => save.players.find((p) => p.key === key) ?? (/^P\d$/.test(key) ? save.players[key[1] - 1] : null);
const isPlayer = (key) => /^(P\d|G:.*)$/.test(key);
export const humanEntrant = (save, i) => ({ court: save.players[i].court ?? null, key: keyOf(save, i), name: save.players[i].name, human: i, kits: save.players[i].kits, cars: save.players[i].cars, mods: modsFor(save.players[i].upgrades), look: lookOfPlayer(save.players[i]) });

const budgetNow = (save, ev, li) => { const us = save.players.slice(0, save.crew); return ev.type === 'boss' || ev.kind === 'duel' ? bossBudget(li, us, duelHeat(save, li, ev)) : Math.round(rivalBudget(li, us) * (LEVELS[levelOf(save)].gear ?? lerp(0.7, 1.15, heatOf(save)))); };
/** Begin (or restart) an event. State lives in save.active so a cup survives closing the game. */
export function startEvent(save, id) {
  const { league, li, ev } = findEvent(id), run = record(save, id).runs + 1;
  // Enough rivals for one player. Each extra player takes a rival's place, even if they join halfway through a cup.
  const count = ev.type === 'boss' || ev.type === 'drift' || ev.kind === 'duel' || ev.kind === 'final' ? 0 : (ev.field ?? league.field) - 1;
  let field = makeField(`${id}/${run}`, count, li);
  if (ev.type === 'boss') { const r = ev.rival; field = [{ key: 'BOSS', name: r.name, arch: r.arch, look: bossOf(li).look, form: 0, share: 1 }]; }
  if (ev.kind === 'duel') field = [CRUMPLE]; if (ev.kind === 'final') field = [CRUMPLE, ...LEAGUES.map((_, i) => ({ key: `A${i}`, name: LEAGUES[i].events.at(-1).rival.name, arch: LEAGUES[i].events.at(-1).rival.arch, look: bossOf(i).look, form: -0.004 * i, share: 1 + 0.02 * (i % 4) })).reverse()];
  // Birds you know turn up too, in the place of a rival. Bosses and the runs of the quest stay among themselves.
  if (count > 2 && !ev.kind) Bonds.runnersFor(save, Array.from({ length: save.crew }, (_, i) => keyOf(save, i)), `${id}/${run}`, 3).forEach((q, i) => { const at = Math.min(i, field.length - 1); field = field.map((f, j) => (j === at ? Bonds.racerOf(q, f.key, `${id}/${run}`) : f)); });
  // The budget is set when an event starts, so anything you buy during a cup is an edge until the next one.
  save.active = { id, run, race: 0, field, budget: budgetNow(save, ev, li), points: {} };
  return save.active;
}

/** Cornelius Crumple, who has a shortcut for everything, races you once on every sheet, and once more with everybody else. */
const CRUMPLE = { key: 'BOSS', name: CAST.crumple.name, arch: 'technical', look: CAST.crumple.look, form: 0, share: 1 };
/** How sharp a boss is; Crumple too forgets a little after every race he has won. */
const duelHeat = (save, li, ev) => { if (ev.kind !== 'duel') return bossHeat(save, li); const r = record(save, ev.id); return clamp(heatOf(save) + 0.12 + 0.03 * sheetOf(ev.id) - (r.won || !adapts(save) ? 0 : 0.2 * Math.min(7, r.runs)), -0.9, 1.4); };
/** Everything the race session needs for the current race of the active event. */
export function currentRace(save) {
  const a = save.active, { league, li, ev } = findEvent(a.id), humans = Array.from({ length: save.crew }, (_, i) => i);
  const spec = ev.type === 'cup' ? ev.races[a.race] : ev, key = `${a.id}/${a.run}/${a.race}`;
  const seed = `${a.id}-${a.race + 1}${a.run > 1 ? `-R${a.run}` : ''}`.toUpperCase();
  const size = ev.type === 'cup' ? league.field : ev.type === 'boss' || ev.kind === 'duel' ? humans.length + 1 : ev.type === 'drift' ? humans.length : ev.field ?? league.field;
  // A full house on a LAN still meets a couple of rivals.
  const room = ev.type === 'drift' ? 0 : ev.type === 'boss' || ev.kind === 'duel' ? 1 : Math.max(ev.type === 'elimination' ? 1 : 2, size - humans.length);
  const now = (x) => { const q = x.bond && Bonds.birdOf(save, x.bond); return q ? { ...x, ...Bonds.racerOf(q, x.key, key) } : x; };   /* title, mood and looks as they are today */
  const ais = a.field.slice(0, room).map((x) => toEntrant(now(x), li, key, a.budget ?? budgetNow(save, ev, li), ev.type === 'boss' || ev.kind === 'duel' ? duelHeat(save, li, ev) : heatOf(save)));
  const us = humans.map((i) => humanEntrant(save, i));
  // Rivals start ahead; you earn the front. The boss lines up alongside.
  return { code: ev.type === 'tour' ? formatCode({ tour: true, seed, wild: 3, via: ev.via }) : formatCode({ biome: spec.biome, seed, rally: ev.type === 'rally', lap: ev.type === 'drift' ? 0 : ev.type === 'rally' ? 180 : Math.max(45, lapFor(seed)) }), entrants: [...ais, ...us],
    opts: { laps: spec.laps ?? 3, mode: { cup: 'circuit', boss: 'duel' }[ev.type] ?? ev.type, timeLimit: ev.seconds ?? 0, target: ev.target ?? 0, ...(ev.kind ? { kind: ev.kind, need: ev.need ?? 0 } : {}) },
    title: ev.name, sub: ev.kind ? asked(ev) : ev.type === 'cup' ? `Race ${a.race + 1} of ${ev.races.length}` : league.name, li };
}

const asked = (ev) => ({ race: 'reach the podium', final: 'reach the podium', stamps: `collect ${ev.need} golden stamps`, doors: 'get through every door', duel: 'beat Crumple' })[ev.kind];

// ---------- results
/** Itemised pay for one racer. mult is the league's pay scale. */
export function payFor(r, { fastest, mult, type, won }) {
  const P = CAMPAIGN.pay, items = [], add = (label, n) => { const v = Math.round((n * mult) / 5) * 5; if (v > 0) items.push({ label, amount: v }); };
  if (type === 'drift') { if (won) add('Target hit', P.driftTrial); }
  else {
    add(`Finished ${r.rank}${['th', 'st', 'nd', 'rd'][r.rank] ?? 'th'}`, type === 'boss' ? (won ? P.boss : 100) : (P.place[r.rank - 1] ?? 40) * (type === 'tour' ? 1.75 : 1));   // a Grand Tour is a long way
    if (type !== 'boss' && P.podium[r.rank - 1]) add('Podium', P.podium[r.rank - 1]);
    if (fastest) add('Fastest lap', P.fastestLap);
    if (!r.stats.wallHits && !r.stats.resets) add('Clean run', P.clean);
    add('Overtakes', Math.min(P.overtakeCap, r.overtakes * P.overtake));
  }
  add('Drifting', Math.min(P.driftCap, r.stats.driftScore / P.driftPer));
  return { items, total: items.reduce((n, x) => n + x.amount, 0) };
}
export const bestLapOf = (r) => (r.lapTimes.length ? Math.min(...r.lapTimes) : null);

export function standings(save) {
  const a = save.active, rows = new Map(), name = new Map(a.field.map((f) => [f.key, f.name]));
  Object.keys(a.points).forEach((k) => { if (k.startsWith('G:')) name.set(k, k.slice(2)); }); save.players.forEach((p, i) => name.set(keyOf(save, i), p.name));
  if (save.crew > 1 && save.team === 'coop') { // constructor points: the squad against rival teams of the same size
    const teams = ['Flamingo Squad', 'Heron Racing', 'Pelican Works', 'Stork & Sons', 'Ibis Motorsport', 'Spoonbill Stable'];
    for (const [k, n] of Object.entries(a.points)) { const t = isPlayer(k) ? 0 : 1 + Math.floor(Number(k.slice(1)) / save.crew), row = rows.get(t) ?? { key: `T${t}`, name: teams[t], points: 0, human: t === 0 }; row.points += n; rows.set(t, row); }
  } else for (const [k, n] of Object.entries(a.points)) rows.set(k, { key: k, name: name.get(k) ?? k, points: n, human: isPlayer(k) });
  return [...rows.values()].sort((x, y) => y.points - x.points || (y.human ? 1 : 0) - (x.human ? 1 : 0));
}

/** What the race did between you and the birds you know, and whether one of the others is somebody to remember now. Returns lines for the results: [name, words, good]. */
export function afterRace(save, sim) {
  if (!Bonds.bondsOn() || sim.mode === 'drift') return []; const out = [], hs = sim.humans();
  for (const r of sim.racers) { const q = r.bond && Bonds.birdOf(save, r.bond); if (!q) continue; const me = (q.foe && hs.find((h) => h.key === q.foe)) || hs[0]; if (!me) continue; const R = Bonds.settled(save, q, me.key, me.rank < r.rank, 'race'); out.push([q.name, q.foe ? `${R.now}, ${q.title}. ${me.rank < r.rank ? (R.due === 'peace' ? 'Beaten, and tired of fighting' : 'Beaten. That is not the end of it') : 'Won, and is getting stronger'}` : R.now, !q.foe]); }
  if (!sim.racers.some((r) => r.bond)) { const h = hs[0], near = sim.ranked.filter((r) => r.human < 0 && Math.abs(r.rank - h.rank) === 1 && r.key !== 'BOSS')[0]; if (near && hs.length && Number.isFinite(near.finishTime) && Math.abs(near.finishTime - h.finishTime) < 1.6) { const q = Bonds.meet(save, Bonds.newId(save), { name: near.name, li: 3, at: 'a race', face: near.name, look: save.active?.field.find((f) => f.key === near.key)?.look }); Bonds.settled(save, q, h.key, h.rank < near.rank, 'race'); q.seen = 1; out.push([q.name, 'That was close. They will remember you', true]); } }
  return out;
}
/** Apply a finished race to the save. Returns what the results screen shows. */
export function finishRace(save, sim) {
  const a = save.active, { league, li, ev } = findEvent(a.id), rec = (save.events[a.id] ??= { runs: 0, best: null });
  const laps = sim.racers.map(bestLapOf).filter((x) => x !== null), fast = Math.min(...laps), hs = sim.humans();
  const top = Math.min(...hs.map((r) => r.rank)), won = ev.type === 'drift' ? !!sim.won : top === 1;
  const pay = hs.map((r) => ({ racer: r, ...payFor(r, { fastest: bestLapOf(r) === fast && sim.mode !== 'drift', mult: league.pay, type: ev.type, won: ev.type === 'boss' ? r.rank === 1 : won }) }));
  const out = { type: ev.type, title: ev.name, won, eventDone: true, bonus: [], unlocked: [], standings: null, pay };
  const quest = league === ATLAS, was = quest && ATLAS.events.map((e) => [e, passed(save, e), eventOpen(save, e.id)]); if (quest) { out.won = clears(ev, sim); out.kind = ev.kind; out.pass = out.won; out.note = out.won ? 'You did it! This run is done' : { stamps: `${sim.got} of ${ev.need} golden stamps. Not enough yet`, doors: 'A door closed in front of you. Try again', duel: 'Crumple was faster this time. Try again' }[ev.kind] ?? 'The podium was just out of reach. Try again'; }
  const wasWon = !!rec.won, wasOpen = LEAGUES.map((_, i) => leagueOpen(save, i)), bossWas = eventOpen(save, league.events.at(-1).id);

  if (ev.type === 'cup') {
    for (const r of sim.ranked) a.points[r.key] = (a.points[r.key] ?? 0) + (CAMPAIGN.points[r.rank - 1] ?? 0);
    out.standings = standings(save); out.eventDone = a.race + 1 >= ev.races.length; out.raceNo = a.race + 1; out.raceCount = ev.races.length;
    a.race++;
    if (out.eventDone) {
      const place = out.standings.findIndex((s) => s.human) + 1; out.place = place; out.won = place === 1;
      out.standings.forEach((s, i) => { if (!s.human || !CAMPAIGN.pay.cup[i]) return; const amount = Math.round(CAMPAIGN.pay.cup[i] * league.pay / 5) * 5; for (const p of pay) if (s.key === 'T0' || p.racer.key === s.key) { p.items.push({ label: `Cup ${i + 1}${['st', 'nd', 'rd'][i]}`, amount }); p.total += amount; } });
      rec.best = Math.min(rec.best ?? 99, place);
    }
  } else { rec.best = Math.min(rec.best ?? 99, ev.type === 'drift' ? (won ? 1 : 99) : top); if (rec.best === 99) rec.best = null; if (quest ? out.won && (top === 1 || !['race', 'final'].includes(ev.kind)) : won) rec.won = true; }

  out.bonds = afterRace(save, sim); if (out.eventDone || ev.type === 'cup') Bonds.nextDay(save);
  for (const p of pay) { const pl = playerAt(save, p.racer.key); if (!pl) continue; const before = playerLevel(pl); p.sequins = sequinsFor(p.total, 'race'); earn(pl, p.total, p.sequins); pl.xp += Math.round(p.total * 0.8) + 40; p.levelUp = playerLevel(pl) > before ? playerLevel(pl) : 0; }
  const best = Math.min(...hs.map((r) => r.finishTime || Infinity)), chase = Math.min(...sim.racers.filter((r) => r.human < 0).map((r) => r.finishTime || Infinity));
  if (ev.type !== 'drift' && Number.isFinite(best) && Number.isFinite(chase) && adapts(save)) save.heat = heatAfter(heatOf(save), { rank: top, margin: sim.mode === 'elimination' ? 0.08 : ((chase - best) / best) * sim.laps, boss: ev.type === 'boss' });
  const code = sim.track.code, mine = Math.min(...hs.map((r) => bestLapOf(r) ?? Infinity));
  if (Number.isFinite(mine) && mine < (save.records[code] ?? Infinity)) { save.records[code] = mine; out.record = true; }
  if (out.eventDone) { rec.runs = a.run; save.active = null; }
  LEAGUES.forEach((l, i) => { if (wasOpen[i] || !leagueOpen(save, i)) return; out.unlocked.push(`${l.name} unlocked`); const n = PLACES[i].games.length - PLACES[i - 1].games.length; if (n > 0) out.unlocked.push(`${n} new minigames unlocked, in the next hangout and in Party`); });
  if (quest) { for (const [e, had, open] of was) { if (e === ev && !had && passed(save, e)) { out.first = true; const R = reward(save, ev); if (R) { out.reward = R; out.unlocked.push(...R.gift.map((g) => `New in the wardrobe: ${wareOf(...g.split(':')).name}`)); if (R.bucks) out.unlocked.push(`Marguerite's treasure: ${R.bucks.toLocaleString('en-US')} Shrimp Bucks and ${R.sequins.toLocaleString('en-US')} sequins`); else out.unlocked.push(`${R.sequins.toLocaleString('en-US')} sequins for a finished sheet`); } } if (!open && eventOpen(save, e.id) && (e.kind === 'duel' || e.kind === 'final' || e.kind === 'race')) out.unlocked.push(e.kind === 'race' ? `The next sheet is open: ${SHEETS[sheetOf(e.id)].name}` : e === FINAL ? 'The great run is open' : `${e.name} is open`); } }
  else if (!bossWas && eventOpen(save, league.events.at(-1).id)) out.unlocked.push(`${league.events.at(-1).name} unlocked`);
  if (league.id === 'apex' && ev.type === 'boss' && won && !save.champion) { save.champion = true; out.unlocked.push('You are the Apex Avian Champion'); }
  if (li === LEAGUES.length - 1 && ev.type === 'boss' && won && !wasWon) out.unlocked.push('Campaign complete: the Long Way Round is finished');
  return out;
}

/** How much more one has earned in a whole career than p. */
export const behind = (p, one) => Math.max(0, Math.round(one.earned - p.earned));
/** Auto catch-up, for whoever asks for it: money to spend until p's career earnings match one's, and the level that goes with them, so the shops are as open. Asking twice gives nothing more. Returns what was given. */
export function lift(p, one) { const grant = behind(p, one); if (!grant) return 0; earn(p, grant, sequinsFor(grant, 'race')); p.xp = Math.max(p.xp, one.xp); return grant; }
export function addPlayer(save) {
  if (save.crew >= MAX_PLAYERS) return false;
  save.players[save.crew++].joined = true;
  return true;
}
/** The last player drops out. Their flamingo and money are kept. */
export const dropPlayer = (save) => { save.crew = Math.max(1, save.crew - 1); };
export { SLOTS, MAX_PLAYERS };
