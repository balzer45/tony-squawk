// Dev helper: pictures of the scenes with friends and foes. In the ?debug page: (await import('/test/saga-look.js')).scenes([['danceOff', 5, true], ...], 'before' | 'after'). Each row: the game, which bird of the city, foe or not.
import { HUD } from '../src/ui/HUD.js';
import { PartySession } from '../src/party/PartySession.js';
import * as C from '../src/game/Campaign.js';
import * as B from '../src/game/bonds.js';
import { GAMES } from '../src/party/games.js';
import { makeSaga } from '../src/game/saga.js';
import { theFolk } from '../src/hangout/townsfolk.js';
import { newSave } from '../src/game/Save.js';
const REST = () => Array.from({ length: 4 }, () => ({ mx: 0, my: 0, ax: 0, ay: 0, taps: [] })), mute = () => new Proxy({}, { get: (t, k) => (k === 'then' ? undefined : () => undefined) });
export async function scenes(rows, what = 'before', { cols = 5, w = 384, h = 216 } = {}) {
  const g = window.__game, cv = document.createElement('canvas'), info = []; cv.width = w * cols; cv.height = h * rows.length; const c = cv.getContext('2d');
  for (const [y, [id, bird, foe]] of rows.entries()) {
    const save = newSave(), q = B.meet(save, `c${bird}`, { name: theFolk()[bird].name }), me = C.humanEntrant(save, 0); if (foe) while (!q.foe) B.feel(save, q, me.key, -60); else q.tie[me.key] = 70; B.remember(q, me.key, 'I have a dog called Biscuit', 'ok', true);
    const f = [me, ...C.makeField('film', 5, 3).map((e) => C.toEntrant(e, 3, 'film'))], who = 2; Object.assign(f[who], { name: q.name.split(' ')[0], look: { ...B.lookOf(q), gear: {} }, bond: q.id }); const saga = { ...makeSaga(q, me.key, { me: 'Jeans', game: GAMES[id].name, seed: 'look' }), who, pal: 0 };
    const s = new PartySession(id, f, { seed: 'look', skill: 0.5, extra: { films: true, saga } }, { hud: { msg: [], w: 1600, h: 900, size: 1, say() {} }, audio: mute(), input: { slots: Array.from({ length: 4 }, () => ({ rumble: mute() })), poll() {} }, settings: { ...g.settings }, post: g.post }); s.ctx = 'party'; const D = s.director, t0 = performance.now(); let k = 0;
    if (what === 'after') { s.sim.cine = null; while (s.sim.phase !== 'done' && performance.now() - t0 < 12000) { s.sim.step(REST()); for (const b of s.sim.birds) b.events.length = 0; s.sim.marks.length = 0; } }
    const lead = what === 'before' ? 1.7 : 0, times = (n) => { const X = D.met?.[0]; if (!X) return null; const at = [0.5, 1.25]; let t = lead; for (const b of X.beats) { at.push(t + b.secs * 0.75); t += b.secs; } return (what === 'before' ? at : at.slice(2))[n]; };
    let n = 0; while (n < cols && k < 60 * 60 && performance.now() - t0 < 30000) { s.tick(1 / 60, k++ / 60, REST(), true); const ps = s.panes('horizontal', 1 / 60, innerWidth, innerHeight, REST(), true), M = D.met; if (!M) { if (n) break; continue; } const want = times(n); if (want === undefined) break; if (M[1] < want) continue; g.post.cut(); g.post.dt = 1 / 60; for (let r = 0; r < 2; r++) g.post.render(s.world.scene, ps); const v = g.renderer.domElement; c.drawImage(v, n * w, y * h, w, h); const o = Object.assign(document.createElement('canvas'), { width: 1600, height: 900 }), H = new HUD(o); H.msg = []; D.hud(H, 1600, 900, 1); c.drawImage(o, n * w, y * h, w, h); n++; }
    info.push([id, q.name, q.kind, saga.sig.enter, saga.sig.act, saga.sig.act2, saga.sig.prop, n, s.sim.phase]); s.dispose?.();
  }
  document.querySelector('#sheet')?.remove(); const im = new Image(); im.id = 'sheet'; im.src = cv.toDataURL('image/jpeg', 0.9); im.style.cssText = 'position:fixed;left:0;top:0;width:100vw;z-index:9999'; document.body.append(im); return info;
}
