// Films round a flamingo race: a flight back to the grid and a look at the players before the count, and the winner afterwards. RaceSim holds the count while the first one is on.
import * as THREE from 'three';
import { clamp, lerp } from '../core/math.js';
import { filmHUD } from '../party/film.js';

/** Seconds of the opening (sim.open counts them down), the flight's share of it, and when the winner is shown. */
export const OPENING = 5.2, FLY = 2.4, BOW = 1.1, END = 5.2;
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }; let seen = '';
/** The same race again, after a restart, goes straight to the count. */
export const opens = (race) => { const key = `${race.code}|${race.title}`, again = key === seen; seen = key; return race.entrants.length > 1 && race.entrants.some((e) => e.human >= 0) && !again; };

export class RaceFilm {
  constructor(ses) { this.ses = ses; this.cam = new THREE.PerspectiveCamera(50, 1, 0.1, 1400); this.last = ''; const S = ses.sim.racers, H = S.filter((r) => r.human >= 0); this.cast = [...H, ...S.filter((r) => r.human < 0).slice(-2)].slice(0, Math.max(2, Math.min(4, H.length))); }
  get mode() { const { ses } = this, s = ses.sim; if (!s.films || ses.ctx === 'attract') return ''; if (s.phase === 'countdown' && s.open > 0) return 'open'; return s.phase === 'done' && ses.idle > BOW && this.winner ? 'end' : ''; }
  get winner() { const s = this.ses.sim, r = s.ranked[0]; return s.racers.length > 1 && r && r.finished && !r.out ? r : null; }
  get stay() { const s = this.ses.sim; return !s.films || !this.winner ? 2.6 : s.endSkip ? 0 : END; }
  /** One picture over the whole window: { x, y, w, h, camera, seat, ... }. */
  pane(aspect) {
    const { ses, cam } = this, s = ses.sim, m = this.mode; let v, p, l, fov = 44, key = m;
    if (m === 'open') {
      const t = OPENING - s.open, n = this.cast.length, each = (OPENING - FLY) / n; v = ses.view[s.ranked[0].id]; const T = ses.track.legs ? ses.track.legs[0] : ses.track;
      if (t < FLY) { const u = ease(t / FLY), c = T.sample(lerp(120, 16, u)), g = T.sample(T.L - 14); p = [c.x, c.y + lerp(15, 5.5, u), c.z]; l = [g.x, g.y + 2, g.z]; fov = 52; this.now = null; }
      else { const i = Math.min(n - 1, Math.floor((t - FLY) / each)), q = (t - FLY) / each - i, r = this.cast[i], turn = (i % 2 ? -1 : 1) * (0.42 - 0.22 * q), far = 6.4 - q; v = ses.view[r.id]; this.now = { r, t: q * each }; key = `open${i}`; p = [v.x + Math.sin(v.psi + turn) * far, v.y + 2.7, v.z + Math.cos(v.psi + turn) * far]; l = [v.x, v.y + 2.1, v.z]; }
    } else { v = ses.view[this.winner.id]; const t = ses.idle - BOW, a = v.psi + 0.4 * Math.sin(0.4 + t * 0.6), far = 8 - Math.min(1.6, t * 0.4); p = [v.x + Math.sin(a) * far, v.y + 3, v.z + Math.cos(a) * far]; l = [v.x, v.y + 2.1, v.z]; }
    const cut = key !== this.last; if (cut) { this.last = key; const A = ses.audio; if (key === 'open') A.fx?.('curtain'); else if (m === 'open') A.fx?.('spotlight'); else A.fx?.('applause'); }
    cam.fov = fov * clamp(1.35 / aspect, 1, 1.5); cam.aspect = aspect; cam.up.set(0, 1, 0); cam.position.set(...p); cam.lookAt(...l); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const w = ses.worldOf(v), seat = ses.seats()[0]; return { x: 0, y: 0, w: 1, h: 1, camera: cam, seat, rush: 0, cut, film: true, ...(ses.track.legs ? { scene: w.scene, look: w.look } : {}), before: () => w.focus(v, cam) };
  }
  hud(H) {
    const { ses } = this, s = ses.sim, u = clamp(Math.min(H.w / 1200, H.h / 760), 0.55, 1.4) * (H.size ?? 1), n = this.now; if (this.mode === 'end') { const r = this.winner; return filmHUD(H, { title: `${r.name} wins!`, color: ses.colors[r.id], t: ses.idle - BOW, card: true }, H.w, H.h, u, 'Any button goes on'); }
    if (n) return filmHUD(H, { title: n.r.name, sub: n.r.human >= 0 ? `Starts in place ${n.r.rank} of ${s.racers.length}` : 'Out to beat you', color: ses.colors[n.r.id], t: n.t, card: true }, H.w, H.h, u); filmHUD(H, { title: H.title, sub: s.laps > 1 && s.laps < 90 ? `${s.laps} laps` : '', t: OPENING - s.open - 0.15 }, H.w, H.h, u);
  }
}
