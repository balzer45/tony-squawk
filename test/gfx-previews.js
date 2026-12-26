// Takes the small pictures the menus show before you choose something (data/previews). Run it again when a map, a style or a minigame looks different or a new one arrives:
//   1. node tools/previews.mjs          (saves what the page sends, stops by itself when nothing comes for ten minutes)
//   2. open the game with ?debug at about 800 x 500 and run:  const P = await import('/test/gfx-previews.js'); await P.shoot(P.all().filter((k) => k.startsWith('game')))
import { GAMES } from '../src/party/games.js';
import { PartySession } from '../src/party/PartySession.js';
import { lineup, newCup, nextGame } from '../src/party/cup.js';
import { progress } from '../src/party/rollLevels.js';
import { MAP_IDS } from '../src/party/opsMaps.js';
import { PROGRAMMES, listFor } from '../src/party/decathlon.js';
import { BoardSession } from '../src/board/BoardSession.js';
import { newBoardGame } from '../src/board/rules.js';
import { BOARD_IDS } from '../src/board/boards.js';
import { Session } from '../src/game/Session.js';
import { BIOMES, STYLES } from '../src/core/data.js';
import { formatCode } from '../src/track/library.js';
import { newSave } from '../src/game/Save.js';
import * as C from '../src/game/Campaign.js';
import { GRAND_ORDER, STOCK_ORDER } from '../src/motor/venues.js';
import { HUD } from '../src/ui/HUD.js';
import { art } from './gfx-gab.js';
import { gabHUD } from '../src/party/gabHUD.js';

export const EVENTS = ['circuit', 'duel', 'elimination', 'drift', 'rally', 'tour'];
export const all = () => [...Object.keys(GAMES).map((k) => `game-${k}`), ...BOARD_IDS.map((k) => `board-${k}`), ...MAP_IDS.map((k) => `map-${k}`), ...Object.keys(BIOMES).map((k) => `biome-${k}`), ...Object.keys(STYLES).map((k) => `style-${k}`), ...EVENTS.map((k) => `mode-${k}`), ...Object.keys(PROGRAMMES).map((k) => `deca-${k}`), 'golf-front', 'golf-back', 'court-play', 'court-side', ...Array.from({ length: 10 }, (_, i) => `roll-${i}`), ...STOCK_ORDER.map((k) => `stock-${k}`), ...GRAND_ORDER.map((k) => `grand-${k}`)];
/** How many frames after the start each looks its best. */
export const WHEN = { hotTiles: 700, redLight: 330, nests: 480, sink: 300, path: 430, walls: 560, trail: 430, count: 440, pump: 620, draw: 500, stack: 1500, cups: 330, echo: 270, clock: 480, who: 1500, danceOff: 600, golf: 500, decathlon: 700, hoops: 900, baseball: 700, flootball: 560, longShot: 700, fishing: 500, ops: 700, royale: 900, bowl: 700, flockcar: 1500, formula: 1500, quiz: 1500, kingdom: 330 };
export const nothing = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}) });
const kit = (g) => ({ hud: Object.assign(nothing(), { msg: [], w: 1280, h: 800, size: 1 }), audio: nothing(), input: { slots: new Proxy({}, { get: () => ({ rumble: { jolt() {} } }) }), poll() {} }, settings: { ...g.settings, split: 'horizontal' }, post: g.post }), REST = () => Array.from({ length: 4 }, () => ({ mx: 0, my: 0, ax: 0, ay: 0, taps: [] }));
/** A minigame with nobody at the pads: the bird the camera follows plays by itself. */
export function party(g, id, arms) {
  if (GAMES[id].web) { const field = C.makeField(`postcard/${id}`, 5, 3).map((f) => ({ ...C.toEntrant(f, 3, 'postcard'), name: f.name.split(' ')[0] })), s = new PartySession(id, field, { seed: `P${id}`, skill: 0.6, extra: { gab: { len: 'normal', pace: 'normal' } } }, kit(g)); phoned(s.sim); return s; }
  const save = newSave(), cup = newCup(save, { players: 1, level: 2, own: false, arms }, [id], `postcard/${id}`), field = lineup(save, cup), n = nextGame(cup); const s = new PartySession(id, field, { seed: n.seed, skill: n.skill, extra: n.extra }, kit(g)); if (id !== 'danceOff') { s.sim.birds[0].human = -1; s.reseat = () => {}; } return s;
}
/** A phone game caught at its best moment: something to compare on the big screen. Pretend birds draw what computers cannot. */
function phoned(s) {
  const at = { quip: 'vote', lies: 'vote', doodle: 'vote', chain: 'page', tees: 'vote', flock: 'show', nest: 'pitch', acro: 'vote', peck: 'show', fowl: 'title' }[s.id]; let k = 0, n = 0; const words = { nest: ['Nose Taxi', 'Let your nose relax'], chain: ['A flamingo goes to space', 'The moon has a hat'], tees: ['Born to honk', 'Ask me about shrimp', 'One leg is enough'] }[s.id] ?? ['Monday', 'A very small horse', 'Uncle Steve'];
  while (n++ < 60000 && !(s.stage === at && s.span - s.left > 1.2 && (s.id !== 'chain' || s.scene.at === 1))) { s.step([]); s.birds.forEach((b) => { b.events.length = 0; if (!b.ready && b.wait < 0.1) { const t = b.tasks[b.part]; if (!t.bot && s.stage !== 'pitch') s.game.phone(s, b, { n: 1e6 + ++k, k: s.no * 8 + Math.min(7, b.part), do: { write: 'text', draw: 'draw', shirt: 'mark' }[t.can] ?? 'cell', v: t.can === 'shirt' ? (b.id % 3) + 10 * (b.id % 3) + 100 * b.id : 0, x: words[(b.id + b.part) % words.length], d: art(b.id) }); } }); s.marks.length = 0; }
  s.step = () => {};   /* and there it stays, while the camera settles */
}
/** A motor race: one track in its opening film, or the start of a race seen from behind a car that drives itself. */
function motor(g, id, venue, race) { const s = party(g, id, { venue, far: 'laps5', field: id === 'formula' ? 16 : 20, grid: 'middle', sky: 'dry', damage: 1, rules: true }), b = s.sim.birds[0]; b.human = 0; if (race) { s.sim.film = 0.01; s.sim.self = true; } return s; }
function race(code, style, opts = {}, n = 6) { const field = C.makeField('postcard', n, 3); return { code, style, title: '', entrants: field.map((f) => C.toEntrant(f, 3, 'postcard')), opts: { laps: 9, ...opts } }; }
export function make(g, key) {
  const [kind, id] = key.split('-'); if (id === 'flockcar' || id === 'formula') return [motor(g, id, id === 'formula' ? 'spa' : 'charlotte', true), WHEN[id]]; if (kind === 'game') return [party(g, id, id === 'ops' ? { mode: 'tdm', map: 'docks', twist: 'none' } : id === 'decathlon' ? { plan: 'hurdles' } : undefined), WHEN[id] ?? (GAMES[id].web ? 300 : 520)];
  if (kind === 'roll') { const was = progress.save; progress.save = () => ({ roll: { open: 49, stars: [] } }); const s = party(g, 'rollOut', { play: 'levels', level: id * 5 }); progress.save = was; return [s, [430, 620, 640, 560, 640, 640, 700, 700, 800, 760][id]]; }
  if (kind === 'stock' || kind === 'grand') return [motor(g, kind === 'stock' ? 'flockcar' : 'formula', id), 145];
  if (kind === 'map') return [party(g, 'ops', { mode: 'tdm', map: id, twist: 'none' }), 560]; if (kind === 'deca') return [party(g, 'decathlon', { plan: id }), { discus: 330, spear: 330, high: 420, long: 330, vault: 420, one: 760, two: 300, quick: 560 }[id] ?? 640, listFor(id)]; if (kind === 'golf') return [party(g, 'golf', { holes: id }), 420]; if (kind === 'court') return [party(g, 'hoops'), 900];
  if (kind === 'board') { const G = newBoardGame({ seed: 'peek', board: id, rounds: 5, people: [0, 1, 2, 3].map((i) => ({ key: `P${i}`, name: '', human: true })), pool: { solo: [], teams: [], duel: [] } }), s = new BoardSession(G, G, [], C.makeField('postcard', 4, 3).map((f) => C.toEntrant(f, 3, 'postcard').look), kit(g), { mine: () => -1 }); s.preview = id; return [s, 200]; }
  const B = Object.keys(BIOMES), k = Object.keys(STYLES).indexOf(id), M = { circuit: ['boardwalk', 'GRID', 420], duel: ['volcano', 'FACEOFF', 560], elimination: ['frozen', 'LAST', 640], drift: ['concrete', 'SLIDE', 700], rally: ['salt', 'ROAD', 600], tour: ['frozen', 'WORLDS', 500] }[id]; const code = kind === 'biome' ? `${id.toUpperCase()}/POSTCARD` : kind === 'style' ? formatCode({ biome: B[k % 5], seed: 'POSTCARD', layout: id }) : formatCode({ biome: M[0], seed: M[1], layout: BIOMES[M[0]].style, rally: id === 'rally', tour: id === 'tour' }); return [new Session(race(code, kind === 'style' ? id : 'map', kind === 'mode' ? { mode: id === 'tour' ? 'circuit' : id } : {}, id === 'duel' ? 2 : 6), kit(g)), M?.[2] ?? 500];
}
export async function shoot(list, { w = 480, h = 300, to = 'http://127.0.0.1:5190/' } = {}) {
  const g = window.__game, cv = Object.assign(document.createElement('canvas'), { width: w, height: h }), out = []; const c = cv.getContext('2d');
  for (const key of list) {
    try {
      const [s, n] = make(g, key); s.ctx = 'attract'; if (key === 'court-side') s.settings.court = 'side'; let ps; for (let i = 0; i < n; i++) { s.tick(1 / 60, i / 60, REST(), true); if (i % 2 === 0 || i > n - 40) ps = s.panes('horizontal', 1 / 30, innerWidth, innerHeight, REST(), true); }
      g.post.cut(); g.post.dt = 1 / 60; for (let i = 0; i < 3; i++) g.post.render(s.world.scene, ps); const cvs = g.renderer.domElement, r = Math.max(w / cvs.width, h / cvs.height); c.drawImage(cvs, (w - cvs.width * r) / 2, (h - cvs.height * r) / 2, cvs.width * r, cvs.height * r); if (s.sim?.game?.web) { const o = Object.assign(document.createElement('canvas'), { width: w * 2, height: h * 2 }); gabHUD(new HUD(o), s, w * 2, h * 2, 0.79); c.drawImage(o, 0, 0, w, h); }
      const b = await new Promise((ok) => cv.toBlob(ok, 'image/webp', 0.8)); await fetch(to + key, { method: 'POST', mode: 'no-cors', body: b }); s.dispose?.(); out.push(`${key} ${Math.round(b.size / 1024)}k`);
    } catch (e) { out.push(`${key} FAILED ${e.stack?.split('\n').slice(0, 2).join(' ')}`); }
  } return out;
}
