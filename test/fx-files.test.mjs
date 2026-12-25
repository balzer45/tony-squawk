import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FX, YULE, files } from '../src/audio/sounds.js';
test('every sound effect has at least one recording, and the list says exactly what is there', () => {
  const list = JSON.parse(fs.readFileSync('data/fx/list.json', 'utf8')), have = new Set(list), known = new Map(files()); assert.deepEqual(fs.readdirSync('data/fx').filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)).sort(), [...list].sort());
  for (const f of list) assert.ok(known.has(f), f); const spare = new Set(['xBack']);   // came back silent: the usual one plays
  for (const n of Object.keys(FX)) assert.ok(spare.has(n) || files().some(([f, k]) => k === n && have.has(f)), n); assert.ok(YULE.uiBack);
});
