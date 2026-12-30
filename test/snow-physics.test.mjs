// Christmas is only something to look at: the same game with the same seed runs exactly the same in and out of the season.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAMES } from '../src/party/games.js';
import { PartySim } from '../src/party/PartySim.js';
import { setSeason } from '../src/core/season.js';

const birds = () => Array.from({ length: 4 }, (_, i) => ({ name: `B${i}`, human: i ? -1 : 0, look: {} })), num = (s) => s.birds.map((b) => [b.x, b.y, b.z, b.vx, b.vz, b.psi, b.speed, b.score, b.rank, b.out]);
const run = (id, on) => { setSeason(on); const s = new PartySim(id, birds(), { seed: 'SNOW' }), log = []; for (let i = 0; i < 1200; i++) { s.step([{ mx: Math.sin(i / 40), my: Math.cos(i / 55), jump: i % 90 < 4, dash: i % 130 < 4, throttle: 1, steer: Math.sin(i / 70) * 0.3 }]); s.marks.length = 0; for (const b of s.birds) b.events.length = 0; if (i % 60 === 0) log.push(num(s)); } return log; };
test('every minigame plays exactly the same with snow and without', () => {
  try { for (const id of Object.keys(GAMES)) assert.deepEqual(run(id, true), run(id, false), id); } finally { setSeason(null); }
});
test('nothing that moves anybody knows what season it is', () => {
  const root = fileURLToPath(new URL('../src/', import.meta.url)), reads = (f, seen = new Set()) => { if (seen.has(f)) return seen; seen.add(f); for (const m of fs.readFileSync(f, 'utf8').matchAll(/(?:from|import) '(\.[^']+)'/g)) reads(path.join(path.dirname(f), m[1]), seen); return seen; };
  for (const f of ['sim/RaceSim.js', 'sim/FlamingoPhysics.js', 'motor/race.js', 'hangout/hang.js', 'hangout/drive.js']) for (const g of reads(path.join(root, f))) assert.doesNotMatch(path.basename(g), /^(yule|yuleSet|flurry|sleigh)\.js$/, `${f} reads ${g}`);
});
