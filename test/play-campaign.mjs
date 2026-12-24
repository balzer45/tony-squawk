// Plays the whole campaign with a stand-in driver. skill = [start, end] of its cornering ability.
import { CAMPAIGN, AI_DATA } from '../src/core/data.js';
import { newSave, statKeys, normalise, exportSave, importSave } from '../src/game/Save.js';
import * as C from '../src/game/Campaign.js';
import { AIDriver } from '../src/sim/AIDriver.js';
import { RaceSim } from '../src/sim/RaceSim.js';
import { trackFromCode } from '../src/track/library.js';
export function playRace(save, corner, arch = 'technical', extra = {}) {
  const race = C.currentRace(save), track = trackFromCode(race.code);
  const sim = new RaceSim(track, race.entrants, race.opts);
  const standIns = new Map(sim.humans().map((r) => [r.human, new AIDriver({ ...AI_DATA.archetypes[arch], ...extra }, { corner, pace: 1, reaction: 0.12, wobble: 0.5 }, `stand/${r.human}/${race.code}`)]));
  while (sim.phase !== 'done' && sim.time < 500) { const inp = []; for (const r of sim.humans()) inp[r.human] = standIns.get(r.human).control(r, sim, 1 / 120); sim.step(inp); for (const r of sim.racers) r.events.length = 0; }
  if (sim.phase !== 'done') throw new Error(`${race.code} never ended`);
  return { sim, out: C.finishRace(save, sim) };
}
export function playCampaign([a, b], { everything = false } = {}) {
  let save = newSave(); const log = []; let races = 0, seconds = 0;
  const go = (id, li) => { const ev = C.findEvent(id).ev; C.startEvent(save, id); let out; const ranks = [];
    do { const r = playRace(save, a + (b - a) * (li / (C.LEAGUES.length - 1)), ev.type === 'drift' ? 'drifter' : 'technical', ev.type === 'drift' ? { eager: 0.35 } : {}); out = r.out; races++; seconds += r.sim.time; ranks.push(ev.type === 'drift' ? Math.round(r.sim.racers[0].stats.driftScore) : r.sim.humans()[0].rank); save = normalise(JSON.parse(JSON.stringify(save))); } while (!out.eventDone);
    const p = save.players[0]; for (;;) { const k = [...statKeys].sort((x, y) => (C.upgradeCost(x, p.upgrades[x]) ?? 1e9) - (C.upgradeCost(y, p.upgrades[y]) ?? 1e9))[0]; if (!C.buyUpgrade(p, k)) break; }   // cheapest first
    log.push(`${id.split('-')[1]}:${ranks.join('')}${ev.type === 'cup' ? `(${out.place})` : out.won ? '*' : ''}`); return out; };
  for (const [li, league] of C.LEAGUES.entries()) {
    log.push(`\n   ${league.name}:`);
    const [boss, rest] = [league.events.at(-1), league.events.slice(0, -1)];
    for (const ev of rest) if (everything || ev.type === 'cup') go(ev.id, li);
    let tries = 0; while (!C.eventOpen(save, boss.id) && tries++ < 4) go(league.events[tries % 3].id, li);
    if (!C.eventOpen(save, boss.id)) break;
    tries = 0; while (!go(boss.id, li).won && ++tries < 5); if (tries >= 5) break;
    log.push(`$${save.players[0].earned} fitted ${Object.values(save.players[0].upgrades).reduce((a, b) => a + b)}/${statKeys.length * C.TIERS} worth ${C.garageValue(save.players[0].upgrades)} Lv${C.playerLevel(save.players[0])} heat ${save.heat}`);
  }
  return { save, log: log.join(' '), races, minutes: seconds / 60 };
}
if (process.argv[2]) { const r = playCampaign([+process.argv[2], +process.argv[3]], { everything: process.argv[4] === 'all' }); console.log(`skill ${process.argv[2]}-${process.argv[3]} ${process.argv[4] ?? ''}: champion ${r.save.champion}, ${r.races} races, ${r.minutes.toFixed(0)} min racing${r.log}`); }
