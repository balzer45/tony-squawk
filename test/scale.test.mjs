// Text, menus and previews on every size of screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { SIZES, hudPixels, hudScale, hudSize, menuScale } from '../src/ui/scale.js';
import { fileOf } from '../src/ui/previews.js';
import { GAMES } from '../src/party/games.js';
import { MAP_IDS } from '../src/party/opsMaps.js';
import { opsRows } from '../src/party/menu.js';
import { BOARD_IDS } from '../src/board/boards.js';
import { BIOMES, STYLES } from '../src/core/data.js';
import { SETUPS } from '../src/party/setups.js';

const root = new URL('../', import.meta.url), SCREENS = [[960, 540], [1280, 720], [1366, 768], [1470, 956], [1920, 1080], [2560, 1440], [3440, 1440], [3840, 2160], [390, 844]];
test('menus take about the same share of every big screen, and never outgrow a small one', () => {
  for (const [w, h] of SCREENS) { const z = menuScale(w, h); assert.ok(17 * z >= 11.5, `${w} x ${h}: buttons of ${(17 * z).toFixed(1)} px`); if (h >= 800 && w >= 1280) { const part = (17 * z) / h; assert.ok(part > 0.0175 && part < 0.0225, `${w} x ${h}`); } for (const s of SIZES) assert.ok(menuScale(w, h, s) * 300 <= Math.max(w, 340 * 0.7), `${w} x ${h} at ${s}`); }
  assert.equal(menuScale(1280, 800, 'x'), 1); assert.ok(SIZES.every((s, i) => !i || menuScale(1920, 1080, s) > menuScale(1920, 1080, SIZES[i - 1])));
});
test('what is drawn over the game grows with the screen too', () => {
  assert.equal(hudScale(1280, 720), 1); for (const [w, h] of SCREENS) { const z = hudScale(w, h), k = Math.min(1.4, Math.max(0.55, Math.min(w / z / 1200, h / z / 760))) * z, want = Math.min(w / 1200, h / 760); if (want > 0.55) assert.ok(Math.abs(k - want) < 0.01, `${w} x ${h}: ${k} for ${want}`); } for (const [w, h] of SCREENS) for (const d of [1, 1.5, 2, 3]) { const p = hudPixels(w, h, d); assert.ok(p * p * w * h <= 5120 * 2880 + 1 && p >= Math.min(1, d) && p <= 2); } assert.ok(hudSize(1.4) <= 1.2 && hudSize('?') === 1);
});
test('no menu size is measured in window units that ignore the scale', () => { const css = readFileSync(new URL('index.html', root), 'utf8').split('<style>')[1].split('</style>')[0]; assert.deepEqual(css.match(/\d v[wh]|[\d.]+v[wh]\b/g), ['1vw', '1vh']); });
test('everything you can choose has its picture', () => {
  const see = [...Object.keys(GAMES).map((k) => `game:${k}`), ...BOARD_IDS.map((k) => `board:${k}`), ...MAP_IDS.map((k) => `map:${k}`), ...Object.keys(BIOMES).map((k) => `biome:${k}`), ...Object.keys(STYLES).map((k) => `style:${k}`), ...['circuit', 'duel', 'elimination', 'drift', 'rally', 'tour'].map((k) => `mode:${k}`), 'court:play', 'court:side', ...SETUPS.golf.list().map((r) => r[3].see), ...SETUPS.decathlon.list().map((r) => r[3].see), ...opsRows('map', 'tdm').slice(1).map((r) => r[3].see)];
  for (const s of see) { const f = new URL(fileOf(s), root); assert.ok(existsSync(f), `${s} has no picture. See test/gfx-previews.js`); const n = statSync(f).size; assert.ok(n > 3000 && n < 90000, `${s}: ${n} bytes`); }
  assert.equal(fileOf('song:shuffle'), null); assert.equal(fileOf('split:vertical'), null);
});
