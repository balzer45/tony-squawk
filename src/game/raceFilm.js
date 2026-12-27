// Films round a flamingo race: a flight back to the grid and a look at the players before the count, and the winner afterwards. RaceSim holds the count while the first one is on.
import { entrance } from '../hangout/bondHUD.js';
import * as THREE from 'three';
import { clamp, lerp } from '../core/math.js';
import { filmHUD } from '../party/film.js';
import { BRIEF, Line, dots } from '../ui/dots.js';

/** Seconds of the opening (sim.open counts them down), the flight's share of it, and when the winner is shown. */
export const OPENING = 5.2, FLY = 2.4, BOW = 1.1, END = 5.2, WORD = 4.2, REPLY = 5;
/** Somebody you know who has something to say before the start gets a shot of their own. */
const teller = (race) => race.entrants.findIndex((e) => e.cue?.foe) >= 0 ? race.entrants.findIndex((e) => e.cue?.foe) : race.entrants.findIndex((e) => e.cue);
export const openingOf = (race) => OPENING + (teller(race) >= 0 ? WORD : 0);
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }; let seen = '';
/** The same race again, after a restart, goes straight to the count. */
export const opens = (race) => { const key = `${race.code}|${race.title}`, again = key === seen; seen = key; return race.entrants.length > 1 && race.entrants.some((e) => e.human >= 0) && !again; };

export class RaceFilm {
  constructor(ses) { this.ses = ses; this.cam = new THREE.PerspectiveCamera(50, 1, 0.1, 1400); this.last = ''; const S = ses.sim.racers, H = S.filter((r) => r.human >= 0); this.cast = [...H, ...S.filter((r) => r.human < 0).slice(-2)].slice(0, Math.max(2, Math.min(4, H.length))); const k = teller(ses.race), r = S[k]; this.open = openingOf(ses.race); if (r) { this.star = r; this.cue = ses.race.entrants[k].cue; this.cast = this.cast.filter((q) => q !== r); const A = ses.audio, l = this.cue.before; if (l?.say) A?.fetchLine?.(l.say); else if (l?.text && A?.birds?.on && r.bond) A.birds.ahead({ id: r.bond, foe: this.cue.foe }, r.name, l.text); } }
  /** What the bird you know makes of the result, once it is one. */
  get reply() { const s = this.ses.sim, r = this.star, q = this.cue; if (!r || s.phase !== 'done') return null; const me = s.racers.find((o) => o.key === q.key && o.human >= 0) ?? s.ranked.find((o) => o.human >= 0); if (!me) return null; return q.foe ? (me.rank < r.rank ? q.lost : q.won) : me.rank === 1 ? q.cheer : null; }
  /** Says a line once. */
  speak(l, k) { if (this.spoke === k || !l) return; this.spoke = k; const A = this.ses.audio, line = (this.line = new Line(l.text ?? '')), then = (secs) => line.start(secs), old = () => { const m = A.mumble?.(`live/${l.text}`, 'x-side', l.text); if (!m || !A.say?.(m, { who: 'bond', after: true, then })) then(); }; if (l.say || !l.text) { if (!A.say?.(l.say, { who: 'bond', after: true, then })) then(); return; } /* its own words */ if (A.birds?.on && this.star?.bond) A.birds.say({ id: this.star.bond, foe: this.cue?.foe }, this.star.name, l.text, { who: 'bond', otherwise: old, started: then }); else old(); }
  get mode() { const { ses } = this, s = ses.sim; if (!s.films || ses.ctx === 'attract') return ''; if (s.phase === 'countdown' && s.open > 0) return 'open'; return s.phase === 'done' && ses.idle > BOW && this.winner ? (ses.idle > BOW + END && this.reply ? 'reply' : 'end') : ''; }
  get winner() { const s = this.ses.sim, r = s.ranked[0]; return s.racers.length > 1 && r && r.finished && !r.out ? r : null; }
  get stay() { const s = this.ses.sim; return !s.films || !this.winner ? 2.6 : s.endSkip ? 0 : END + (this.reply ? REPLY : 0); }
  /** One picture over the whole window: { x, y, w, h, camera, seat, ... }. */
  pane(aspect) {
    const { ses, cam } = this, s = ses.sim, m = this.mode; let v, p, l, fov = 44, key = m;
    if (m === 'open') {
      const t = this.open - s.open, n = this.cast.length, each = (OPENING - FLY) / n; v = ses.view[s.ranked[0].id]; const T = ses.track.legs ? ses.track.legs[0] : ses.track;
      if (t < FLY) { const u = ease(t / FLY), c = T.sample(lerp(120, 16, u)), g = T.sample(T.L - 14); p = [c.x, c.y + lerp(15, 5.5, u), c.z]; l = [g.x, g.y + 2, g.z]; fov = 52; this.now = null; }
      else if (t > OPENING && this.star) { const q = (t - OPENING) / WORD, r = this.star, far = 5.6 - 1.8 * ease(q); v = ses.view[r.id]; this.now = { r, t: t - OPENING, cue: this.cue }; key = 'star'; this.speak(this.cue.before, 'before'); const turn = 0.5 - 0.25 * q; fov = 38; const a = v.psi + turn, off = aspect > 1.05 ? Math.tan(0.332) * Math.max(1, aspect) * far * 0.4 : 0; p = [v.x + Math.sin(a) * far, v.y + 1.1 + 0.9 * q, v.z + Math.cos(a) * far]; l = [v.x + Math.cos(a) * off, v.y + 2.3, v.z - Math.sin(a) * off]; }
      else { const i = Math.min(n - 1, Math.floor((t - FLY) / each)), q = (t - FLY) / each - i, r = this.cast[i], turn = (i % 2 ? -1 : 1) * (0.42 - 0.22 * q), far = 6.4 - q; v = ses.view[r.id]; this.now = { r, t: q * each }; key = `open${i}`; p = [v.x + Math.sin(v.psi + turn) * far, v.y + 2.7, v.z + Math.cos(v.psi + turn) * far]; l = [v.x, v.y + 2.1, v.z]; }
    } else if (m === 'reply') { const r = this.star, t = ses.idle - BOW - END; v = ses.view[r.id]; this.speak(this.reply, 'after'); const a = v.psi + 0.5 - 0.05 * t, far = 5.8 - Math.min(1.6, t * 0.4); const off = aspect > 1.05 ? Math.tan(0.332) * aspect * far * 0.4 : 0; fov = 38; p = [v.x + Math.sin(a) * far, v.y + 1.7, v.z + Math.cos(a) * far]; l = [v.x + Math.cos(a) * off, v.y + 2.3, v.z - Math.sin(a) * off]; } else { v = ses.view[this.winner.id]; const t = ses.idle - BOW, a = v.psi + 0.4 * Math.sin(0.4 + t * 0.6), far = 8 - Math.min(1.6, t * 0.4); p = [v.x + Math.sin(a) * far, v.y + 3, v.z + Math.cos(a) * far]; l = [v.x, v.y + 2.1, v.z]; }
    const cut = key !== this.last; if (cut) { this.last = key; const A = ses.audio; if (key === 'open') A.fx?.('curtain'); else if (m === 'open' || m === 'reply') A.fx?.('spotlight'); else A.fx?.('applause'); }
    cam.fov = fov * clamp(1.35 / aspect, 1, 1.5); cam.aspect = aspect; cam.up.set(0, 1, 0); cam.position.set(...p); cam.lookAt(...l); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const w = ses.worldOf(v), seat = ses.seats()[0]; return { x: 0, y: 0, w: 1, h: 1, camera: cam, seat, rush: 0, cut, film: true, ...(ses.track.legs ? { scene: w.scene, look: w.look } : {}), before: () => w.focus(v, cam) };
  }
  hud(H) {
    const { ses } = this, s = ses.sim, u = clamp(Math.min(H.w / 1200, H.h / 760), 0.55, 1.4) * (H.size ?? 1), n = this.now; if (this.mode === 'end') { const r = this.winner; return filmHUD(H, { title: `${r.name} wins!`, color: ses.colors[r.id], t: ses.idle - BOW, card: true }, H.w, H.h, u, 'Any button goes on'); }
    if (this.mode === 'reply') return told(H, this.cue, this.star.name, this.reply.text, ses.idle - BOW - END, u, this.line, 'Any button goes on');
    if (n?.cue) return told(H, n.cue, n.r.name, n.cue.before.text, n.t, u, this.line, 'Press any button to skip');
    if (n) return filmHUD(H, { title: n.r.name, sub: n.r.human >= 0 ? `Starts in place ${n.r.rank} of ${s.racers.length}` : 'Out to beat you', color: ses.colors[n.r.id], t: n.t, card: true }, H.w, H.h, u); filmHUD(H, { title: H.title, sub: s.laps > 1 && s.laps < 90 ? `${s.laps} laps` : '', t: this.open - s.open - 0.15 }, H.w, H.h, u);
  }
}
/** The bird you know, with name, title and what they say, in as many rows as that needs. */
function told(H, cue, name, text, t, u, line, skip) { /* dots until it is heard, but never for long: the race does not wait */ const wait = line && !line.ready && t < 2.2; if (wait) text = '';
  const g = H.g, z = 24 * u, bw = Math.min(H.w * 0.86, 820 * u), x = (H.w - bw) / 2; entrance(H, { word: cue.rank, title: cue.title, kind: !cue.foe }, name, 0, 0, H.w, H.h, u, t); H.text('', 0, 0, z); const rows = ['']; for (const w of text.split(' ')) { const r = rows.at(-1); if (r && g.measureText(`${r} ${w}`).width > bw - 48 * u) rows.push(w); else rows[rows.length - 1] = r ? `${r} ${w}` : w; }
  const h = (30 + rows.length * 31) * u, y = H.h * 0.89 - h; g.globalAlpha = 0.95; g.fillStyle = '#1d0b2e'; g.beginPath(); g.roundRect(x, y, bw, h, 18 * u); g.fill(); g.globalAlpha = 1; g.lineWidth = 3 * u; g.strokeStyle = cue.foe ? '#ff5a5a' : '#7ff5c0'; g.stroke(); if (wait && t > BRIEF) dots(g, x + 32 * u, y + 28 * u, z, t); rows.forEach((r, i) => H.text(r, x + 24 * u, y + (36 + i * 31) * u, z, { w: 0.01 })); H.text(skip, H.w - 22 * u, H.h * 0.966, 17 * u, { align: 'right', color: '#e2c4ff' });
}
