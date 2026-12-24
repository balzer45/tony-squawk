// Plays every event of one league as a competent driver with typical upgrades, saving and reloading between races.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/game/Campaign.js';
import { newSave, normalise } from '../src/game/Save.js';
import { playRace } from './play-campaign.mjs';
export const playLeague = (li) => test(`league ${li + 1}: every event can be finished and pays out`, () => {
  let s = newSave(); for (let i = 0; i < li; i++) s.events[C.LEAGUES[i].events.at(-1).id] = { runs: 1, best: 1, won: true };
  s.players[0].upgrades = C.buildFor([0, 8000, 30000, 65000, 110000, 170000, 240000, 330000, 440000, 560000][li]);       // affordable by then, measured with play-campaign.mjs
  const log = [];
  for (const ev of C.LEAGUES[li].events) {
    assert.ok(ev.type !== 'boss' || C.eventOpen(s, ev.id), 'boss should be open after three cups'); C.startEvent(s, ev.id); let out, before = s.players[0].earned, r;
    do { r = playRace(s, li < 5 ? 0.84 + li * 0.03 : 0.95 + li * 0.005, ev.type === 'drift' ? 'drifter' : 'technical', ev.type === 'drift' ? { eager: 0.35 } : {}); out = r.out; s = normalise(JSON.parse(JSON.stringify(s))); assert.equal(!!s.active, !out.eventDone); } while (!out.eventDone);
    assert.ok(s.players[0].earned > before); assert.ok(s.events[ev.id].runs === 1);
    log.push(`${ev.type} ${ev.type === 'drift' ? `${Math.round(r.sim.racers[0].stats.driftScore)}/${ev.target}` : ev.type === 'cup' ? out.place : out.pay[0].racer.rank}`);
  }
  console.log(`  ${C.LEAGUES[li].name}: ${log.join(', ')}; earned ${s.players[0].earned}`);
});
