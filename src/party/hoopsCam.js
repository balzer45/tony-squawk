// The view from behind the play: low, looking down the court at the hoop the side with the ball attacks. When the ball changes hands it cuts to the other end,
// a little wide at first. A fast half-turn would sweep the bright crowd across the whole picture and flicker.
// Only a matter of how this computer shows the match. The sticks are turned to match right here, so the rules, the rivals and a LAN never notice.
import { clamp, damp } from '../core/math.js';
import { FLOOR } from './hoops.js';
import { COURT } from './hoopsGame.js';

export const VIEWS = { play: 'Behind the play', side: 'From the side' }, nextView = (v) => (v === 'side' ? 'play' : 'side');
const QUARTER = Math.PI / 2, FOV = 46, { HX } = FLOOR;

/** Whose attack the camera follows. A loose ball or a shot in the air changes nothing. */
export function attack(s, was) { const o = s.ball; return s.free ? s.birds[s.free.by].team : s.inb ? s.inb.team : s.tip ? was : o.by >= 0 ? s.birds[o.by].team : was; }

/** mine: tells which birds are played at this computer right now. They always stay in the picture. */
export function playCam(s, ours) {
  const me = ours(), home = me.length ? s.birds[me[0]].team : 0, C = { team: home, shown: -1, wait: 0, back: 15.2, x: 0, z: 0 }, held = [], yawOf = (team) => QUARTER * COURT.hoops[team].dx;
  return {
    /** Where the camera looks. */
    get yaw() { return yawOf(C.team); },
    /** view: the birds as drawn, which on a LAN is a little ahead of what the host last said. */
    aim(dt, view, aspect) {
      const o = s.ball, h = o.by >= 0 ? view[o.by] : o, to = attack(s, C.team); if (to === C.team) C.wait = 0; else if ((C.wait += dt) > (s.inb || s.free ? 0 : 0.3)) { C.team = to; C.wait = 0; }
      const yaw = yawOf(C.team), dx = Math.sin(yaw), mine = ours().map((i) => view[i]), mid = mine.length ? mine.reduce((n, b) => n + b.z, 0) / mine.length : h.z, tx = clamp(h.x, -HX - 2, HX + 2) - dx * Math.max(0, h.x * dx - HX + 5) * 0.6, tz = s.inb ? clamp(h.z * 0.78, -13, 13) : clamp(h.z * 0.5 + mid * 0.25, -11, 11), cut = C.shown !== C.team;
      if (cut) { C.shown = C.team; C.x = tx; C.z = tz; } C.x = damp(C.x, tx, 3.6, dt); C.z = damp(C.z, tz, 3.5, dt);
      const wide = Math.tan((FOV * Math.PI) / 360) * aspect * 0.84; for (let k = cut ? 3 : 1; k; k--) {
        const near = (3.6 + C.back * 0.36 - 1.5) * 1.16 + 1.4; let need = 15.2; for (const b of mine) need = Math.max(need, Math.max(near, Math.abs(b.z - C.z) / wide) - (b.x - C.x) * dx);
        const far = clamp(need, 15.2, 40); C.back = cut ? far + (k === 1 ? 3 : 0) : damp(C.back, far, far > C.back ? 9 : 2, dt);
      }
      return { cut: C.team ? 'left' : 'right', p: [C.x - dx * C.back, 3.6 + C.back * 0.36, C.z], l: [C.x + dx * 8, 2.2, C.z * 0.7], fov: FOV };
    },
    /** Turns the sticks of the players here, so up is always towards the hoop on screen. Whoever holds a direction while the view changes ends keeps running that way for a moment. */
    sticks(players, seats, dt) {
      const now = yawOf(C.team), out = [...players]; for (const i of seats) {
        const p = players[i]; if (!p) continue; const m = Math.hypot(p.mx ?? 0, p.my ?? 0), dir = Math.atan2(p.mx ?? 0, p.my ?? 0), H = (held[i] ??= { yaw: now, dir, t: 0 });
        if (H.yaw === now) { H.dir = dir; H.t = 0; } else if (m < 0.3 || (H.t += dt) > 0.9 || Math.cos(dir - H.dir) < 0.76) { H.yaw = now; H.dir = dir; H.t = 0; }
        out[i] = turned(p, H.yaw);
      } return out;
    },
    /** The yaw a player's stick counts from at this moment. */
    of: (i) => held[i]?.yaw ?? yawOf(C.team),
  };
}
/** One player's sticks as the shared side view would have wanted them. */
export function turned(p, yaw) { const S = Math.sin(yaw), C = Math.cos(yaw), r = (x = 0, y = 0) => [C * x - S * y, S * x + C * y], [mx, my] = r(p.mx, p.my), [ax, ay] = r(p.ax, p.ay); return { ...p, mx, my, ax, ay }; }
