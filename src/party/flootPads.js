// What the buttons of Flootball do, laid out the way most football games do it on a PlayStation 5 pad: flicks and holds of the right stick, and everything you can change at the line before the snap.
import { clamp, wrapAngle } from '../core/math.js';
import { CATCHERS, FRONT, GUARDS, LINE, PLAYS, ROLES, ROUTES } from './flootPlays.js';
import { YD, SIDE, again, arrange, benchOf, bring, captain, callTime, duties, pilot, roleOf, swap, who } from './flootball.js';
import { energyOf, playerLabel } from './sportRotation.js';
import { toGo } from './flootRules.js';

const hyp = Math.hypot;
/** Receiver 1 to 5, from left to right as they line up. */
export const ICONS = ['jump', 'circle', 'sq', 'tri', 'r1'];
export const TAPS = ['jump', 'sq', 'circle', 'tri', 'l1', 'l2', 'r1', 'r2', 'r3', 'l3', 'du', 'dd', 'dl', 'dr', 'pad'];
/** The pad as this game reads it. On a keyboard T (or [) turns the direction keys into the right stick; held alone it is a click of that stick. E is L2, Q is R2. */
export function readPad(p) {
  const q = { ...p, jump: !!p.jump, sq: !!p.sq, circle: !!p.circle, tri: !!p.tri, l1: !!p.l1 && !p.du, dash: false }; if (!p.keys) return q;
  q.r2 = !!p.l2; q.l2 = !!p.fire; q.alone = false; if (p.next) { q.ax = p.mx; q.ay = p.my; q.mx = q.my = 0; q.alone = !q.ax && !q.ay; } return q;
}
export const newDesk = () => ({ menu: '', bird: -1, i: 0, see: '', lock: false, held: {} });
export const newAdj = (flip = false) => ({ flip, mirror: flip, routes: {}, stems: {}, prot: '', target: true, faked: 0, keys: '', shade: '', press: '', line: '', lb: '', jobs: {} });
/** Presses, flicks, holds and full turns of the stick, worked out once a step for every bird with a player. */
export function sense(s, b, dt) {
  const p = b.inp ?? {}, D = s.desk[b.human], K = D.held; b.flick = b.hold = b.push = ''; b.roll = b.twice = false; const way = (x, y) => (Math.abs(x) > Math.abs(y) ? (x > 0 ? 'r' : 'l') : y > 0 ? 'u' : 'd');
  K.alone = p.alone ? (K.alone ?? 0) + dt : 0; const r3 = !!p.r3 || K.alone > 0.28; for (const k of TAPS) { const on = k === 'r3' ? r3 : !!p[k]; b.tap[k] = on && !b.was[k]; b.was[k] = on; } K.r3 = r3 ? (K.r3 ?? 0) + dt : 0;
  const x = p.ax ?? 0, y = p.ay ?? 0, m = hyp(x, y); if (m > 0.6) { const a = Math.atan2(y, x); if (!K.on) { Object.assign(K, { on: true, t: 0, turn: 0, a, dir: way(x, y) }); b.flick = K.dir; } else { K.t += dt; K.turn += wrapAngle(a - K.a); K.a = a; if (Math.abs(K.turn) > 4.2) { b.roll = true; K.turn = 0; } if (K.t > 0.35) b.hold = way(x, y); } } else if (m < 0.35) K.on = false;
  const w = hyp(p.mx ?? 0, p.my ?? 0); if (w > 0.6) { if (!K.ls) { K.ls = true; b.push = way(p.mx, p.my); } } else if (w < 0.35) K.ls = false; if (b.tap.l3) { if (s.time - (K.l3 ?? -9) < 0.45) { b.twice = true; K.l3 = -9; } else K.l3 = s.time; }
}
/** The bird a side's first player has in hand. */
export const inHand = (s, t) => { const c = captain(s, t); return c ? s.side[t].find((b) => b.human === c.owner) ?? null : t === s.g.off ? s.side[t].find((b) => b.solo && b.human >= 0 && ROLES[b.seat] === 'QB') ?? null : null; };
/** +1 for a bird on the right of the ball as the attack (and the camera) sees it. */
const flank = (s, b) => Math.sign((s.x0 - (b.at?.x ?? b.x)) * s.dir) || 1;

// ---------- the menus at the line. Tokens: L and R are the sticks (the D-pad counts as the right one), the rest are buttons.
export const MENUS = {
  audible: { title: 'Audible' }, hot: { title: 'Hot route: which bird?' }, list: { title: 'Pre-play menu' }, job: { title: 'Hot route: this bird', opts: [['Rd', 'Blitz'], ['Ru', 'Watch the quarterback'], ['Lu', 'Deep zone'], ['Ld', 'Short middle'], ['Ll', 'Left flat'], ['Lr', 'Right flat'], ['icon', 'Man to man on that receiver']] },
  route: { title: 'Hot route', opts: [['Lu', 'Streak'], ['Ld', 'Curl'], ['Ll', 'Left: out or in'], ['Lr', 'Right: out or in'], ['Ru', 'Post'], ['Rd', 'Drag'], ['Ro', 'Outside: corner'], ['Ri', 'Inside: slant'], ['l2', 'Fade'], ['r2', 'Option: breaks away from its defender'], ['r1', 'Smart route, to the marker'], ['l1', 'Hold, with the left stick: deeper or shorter']] },
  back: { title: 'Hot route: the runner', opts: [['Lu', 'Streak'], ['Ld', 'Curl'], ['Ll', 'Left: out or in'], ['Lr', 'Right: out or in'], ['Ru', 'Wheel'], ['Rd', 'Angle'], ['Rl', 'Flat'], ['r2', 'Stay in and block'], ['r1', 'Smart route, to the marker']] },
  prot: { title: 'Pass protection', opts: [['Ll', 'Slide left'], ['Lr', 'Slide right'], ['Ld', 'Pinch in'], ['Lu', 'Keep everybody in']] }, cov: { title: 'Coverage', opts: [['Ru', 'Over the top'], ['Rd', 'Underneath'], ['Rl', 'Inside'], ['Rr', 'Outside'], ['Ld', 'Press'], ['Lu', 'Back off'], ['l2', 'Safeties closer'], ['r2', 'Safeties deeper']] },
  line: { title: 'Defensive line', opts: [['Ll', 'Shift left'], ['Lr', 'Shift right'], ['Lu', 'Spread'], ['Ld', 'Pinch'], ['Rl', 'Crash left'], ['Rr', 'Crash right'], ['Ru', 'Crash out'], ['Rd', 'Crash in']] }, lb: { title: 'Linebackers', opts: [['Ll', 'Shift left'], ['Lr', 'Shift right'], ['Lu', 'Spread'], ['Ld', 'Pinch'], ['Rd', 'Blitz'], ['Ru', 'Drop into cover']] },
  keys: { title: 'Defensive keys: what is coming?', opts: [['Ru', 'Pass'], ['Rd', 'Run up the middle'], ['Rl', 'Run left'], ['Rr', 'Run right']] },
};
export const LISTS = [[['hot', 'Hot route'], ['audible', 'Audible'], ['prot', 'Pass protection'], ['flip', 'Turn the run round'], ['sub', 'Substitution'], ['zoom', 'Camera'], ['time', 'Time-out'], ['plays', 'Back to the plays']], [['cov', 'Coverage'], ['audible', 'Audible'], ['line', 'Defensive line'], ['lb', 'Linebackers'], ['job', 'Hot route: this bird'], ['keys', 'Defensive keys'], ['sub', 'Substitution'], ['zoom', 'Camera'], ['time', 'Time-out']]];
/** Five calls that can be made at the line: the same formation first, so that nobody has to walk far. */
export function audibles(s, t) { const P = s.pick[t], now = P.list[P.i], L = P.list.filter((q) => q !== now && !['timeout', 'back', 'block'].includes(q)); if (t !== s.g.off) return ['man', 'two', 'match3', 'match4', 'blitz', 'press', 'three', 'four'].filter((q) => L.includes(q)).slice(0, 5); const F = PLAYS[now].form, ok = L.filter((q) => PLAYS[q].form && ['run', 'pass'].includes(PLAYS[q].type)); return [...ok.filter((q) => PLAYS[q].form === F), ...ok.filter((q) => PLAYS[q].form !== F)].slice(0, 5); }
/** Which token was given this step, if any. */
function token(b) { if (b.flick) return `R${b.flick}`; for (const [k, d] of [['du', 'u'], ['dd', 'd'], ['dl', 'l'], ['dr', 'r']]) if (b.tap[k]) return `R${d}`; if (b.push) return `L${b.push}`; return ['r1', 'l2', 'r2', ...ICONS].find((k) => b.tap[k]) ?? ''; }
const put = (s, b, dx, dz = 0) => { const a = b.at ?? b; b.at = { x: clamp(a.x - s.dir * dx * YD, -SIDE + 1.5, SIDE - 1.5), z: a.z + s.dir * dz * YD }; };
const right = (s, b) => ((s.x0 - (b.at?.x ?? b.x)) * s.dir) / YD, men = (s, L) => s.side[1 - s.g.off].filter((b) => L.includes(GUARDS[b.seat]) && b.human < 0);

/** What a pick in a menu does. Returns true when the menu is done. */
function choose(s, b, D, k) {
  const A = s.adj, w = k[1], say = (t) => { s.say(b, t, '#7ff5c0'); return true; };
  if (D.menu === 'hot') { const i = ICONS.indexOf(k), e = s.birds[s.icons[i]]; if (!e) return false; D.bird = e.id; D.menu = roleOf(s, e) === 'HB' ? 'back' : 'route'; return false; }
  if (D.menu === 'route' || D.menu === 'back') {
    const e = s.birds[D.bird], r = roleOf(s, e), hb = r === 'HB', side = flank(s, e), out = (w === 'r') === side > 0; let q = ''; if (k[0] === 'L' && b.inp?.l1) { if (w === 'u' || w === 'd') { A.stems[r] = clamp((A.stems[r] ?? 0) + (w === 'u' ? 3 : -3), -6, 9); say(w === 'u' ? 'Deeper' : 'Shorter'); } return false; }
    if (k === 'r1') { const now = A.routes[r] ?? PLAYS[s.pick[s.g.off].list[s.pick[s.g.off].i]].routes[r], d = ROUTES[now]?.(1)[0][1] ?? 0; if (d < 4) A.routes[r] = 'curl'; A.stems[r] = clamp(toGo(s.g) + 1.5 - (d < 4 ? 11.5 : d), -8, 14); return say('To the marker'); } if (k === 'r2' && hb) q = 'block'; else if (k === 'l2' && !hb) q = 'fade'; else if (k === 'r2') q = 'option'; else if (k[0] === 'L' && k.length === 2) q = w === 'u' ? 'go' : w === 'd' ? 'curl' : out ? 'out' : 'dig'; else if (k[0] === 'R') q = hb ? (w === 'u' ? 'wheel' : w === 'd' ? 'angle' : 'flat') : w === 'u' ? 'post' : w === 'd' ? 'drag' : out ? 'corner' : 'slant';
    if (!q) return k === 'circle'; A.routes[r] = q; delete A.stems[r]; return say({ go: 'Streak', dig: 'In', block: 'Block' }[q] ?? q[0].toUpperCase() + q.slice(1));
  }
  if (D.menu === 'audible') { const id = audibles(s, b.team)[ICONS.indexOf(k)]; if (!id) return false; const P = s.pick[b.team]; P.i = P.list.indexOf(id); if (b.team === s.g.off) { const keep = s.adj; s.adj = Object.assign(newAdj(), { keys: keep.keys, shade: keep.shade, press: keep.press, line: keep.line, lb: keep.lb, jobs: keep.jobs, faked: keep.faked }); } arrange(s, b.team); if (b.team === s.g.off) arrange(s, 1 - b.team); return say('Audible!'); }
  if (D.menu === 'prot') { if (k[1] === undefined || !['L', 'R'].includes(k[0]) || k.length > 2) return false; A.prot = { l: 'left', r: 'right', d: 'pinch', u: 'all' }[w]; return say({ left: 'Slide left', right: 'Slide right', pinch: 'Pinch', all: 'Everybody blocks' }[A.prot]); }
  if (D.menu === 'keys' && k[0] === 'R' && k.length === 2) { A.keys = { u: 'pass', d: 'run', l: 'left', r: 'right' }[w]; return say('Keyed'); }
  if (D.menu === 'cov' && (k === 'l2' || k === 'r2')) { A.deep = clamp((A.deep ?? 0) + (k === 'r2' ? 4 : -4), -8, 8); for (const g of men(s, ['FS', 'SS'])) { const at = g.at ?? g; g.at = { x: at.x, z: at.z + s.dir * (k === 'r2' ? 4 : -4) * YD }; } return say(k === 'r2' ? 'Safeties back' : 'Safeties up'); }
  if (D.menu === 'cov' && k.length === 2) { if (k[0] === 'R') { A.shade = { u: 'over', d: 'under', l: 'inside', r: 'outside' }[w]; return say(`Shade ${A.shade}`); } if (w === 'u' || w === 'd') { A.press = w === 'd' ? 'press' : 'back'; for (const g of men(s, ['CB1', 'CB2', 'NB'])) { const z = s.los + s.dir * (w === 'd' ? 1.4 : 8) * YD; g.at = { x: (g.at ?? g).x, z }; } return say(w === 'd' ? 'Press' : 'Back off'); } return false; }
  if (D.menu === 'line' && k.length === 2) { const L = men(s, FRONT); if (k[0] === 'R') { A.line = { l: 'left', r: 'right', u: 'out', d: 'in' }[w]; return say('Crash'); } A.line = { u: 'out', d: 'in' }[w] ?? ''; for (const g of L) put(s, g, w === 'l' ? -1.5 : w === 'r' ? 1.5 : right(s, g) * (w === 'u' ? 0.35 : -0.35)); return say('Line moves'); }
  if (D.menu === 'lb' && k.length === 2) { const L = men(s, ['MLB', 'OLB']); if (k[0] === 'R') { if (w === 'l' || w === 'r') return false; for (const g of L) A.jobs[g.id] = { k: w === 'd' ? 'rush' : 'hook' }; return say(w === 'd' ? 'Linebackers blitz' : 'Linebackers drop'); } for (const g of L) put(s, g, w === 'l' ? -3 : w === 'r' ? 3 : (right(s, g) >= 0 ? 1 : -1) * (w === 'u' ? 2.5 : -Math.min(2, Math.abs(right(s, g)) * 0.6))); return say('Linebackers move'); }
  if (D.menu === 'job') { const i = ICONS.indexOf(k), e = i >= 0 ? s.icons[i] : undefined, J = i >= 0 ? (e === undefined ? null : { k: 'man', e }) : { Rd: { k: 'rush' }, Ru: { k: 'spy' }, Lu: { k: 'deep' }, Ld: { k: 'hook' }, Ll: { k: 'flat', side: -1 }, Lr: { k: 'flat', side: 1 } }[k]; if (!J) return false; A.jobs[b.id] = J; return say('New job'); }
  return false;
}
/** A reserve takes this bird's place; with nobody on the bench, two on the field change places as before. */
function substitute(s, b) {
  if (!b.solo) {
    const row = benchOf(s, b.team, b).find((q) => !q.out && !q.ejected);
    if (row) {
      const out = { name: b.name, position: b.position, energy: energyOf(b) };
      if (bring(s, b.team, b, row)) {
        s.say(b, `${playerLabel(b, b.position, 10)} ${Math.round(energyOf(b) * 100)}% in, ${playerLabel(out, out.position, 10)} ${Math.round(out.energy * 100)}% out`, '#7ff5c0');
        s.tell(b, 'tick'); return;
      }
    }
  }
  let me = b; const att = b.team === s.g.off, names = att ? ROLES : GUARDS; if (att && !CATCHERS.includes(ROLES[b.seat])) me = who(s, b.team, 'HB') ?? s.side[b.team].find((q) => CATCHERS.includes(ROLES[q.seat])); const G = att ? CATCHERS : FRONT.includes(GUARDS[me.seat]) ? FRONT : GUARDS.filter((g) => !FRONT.includes(g)), at = G.indexOf(names[me.seat]);
  for (let n = 1; n < G.length; n++) { const q = s.side[b.team].find((o) => names[o.seat] === G[(at + n) % G.length]); if (!q || q === me || q.human >= 0) continue; const [a, c] = [me, q].map((o) => ({ ...(o.at ?? { x: o.x, z: o.z }) })); [me.seat, q.seat] = [q.seat, me.seat]; me.at = c; q.at = { x: a.x, z: a.z }; me.at = { x: c.x, z: c.z }; s.icons = s.icons.map((i) => (i === me.id ? q.id : i === q.id ? me.id : i)); s.say(b, `${playerLabel(me, me.position, 18)} and ${playerLabel(q, q.position, 18)} change places`, '#7ff5c0'); s.tell(b, 'tick'); return; }
}
function flipRun(s, w) { const P = PLAYS[s.pick[s.g.off].list[s.pick[s.g.off].i]]; if (P.type !== 'run' || P.hole === undefined) return false; const now = Math.sign(P.hole) * (s.adj.flip ? -1 : 1), want = w === 'r' ? 1 : w === 'l' ? -1 : -now; if (now !== want) s.adj.flip = !s.adj.flip; shoutSide(s, want); return true; }
const shoutSide = (s, w) => { const b = inHand(s, s.g.off); if (b) s.say(b, w > 0 ? 'Run right' : 'Run left', '#7ff5c0'); };

/** Everything a player does at the line. Returns 'gone' when the play has been taken back or stopped, true when the buttons and sticks were used up. */
export function atLine(s, b, dt) {
  const D = s.desk[b.human], att = b.team === s.g.off, p = b.inp ?? {}, P = PLAYS[s.pick[s.g.off].list[s.pick[s.g.off].i]], shut = () => { D.menu = ''; D.bird = -1; }; D.see = D.menu ? '' : p.r2 ? 'art' : p.l2 ? 'men' : ''; if (b.tap.r2 && !D.menu) duties(s);
  const act = (k) => { if (k === 'time') return callTime(s, b.team) ? 'gone' : true; if (k === 'plays') { again(s); return 'gone'; } if (k === 'zoom') s.zoom = ((s.zoom ?? 0) + 1) % 3; else if (k === 'sub') substitute(s, b); else if (k === 'flip') flipRun(s, ''); else if (!(k === 'hot' && !(att && P.type === 'pass')) && !(k === 'prot' && P.type !== 'pass')) { D.menu = k; D.i = 0; } return true; };
  if (b.tap.pad) return act('time'); if (s.t < 0.3) return false; const mine = !b.solo || (att && roleOf(s, b) === 'QB'); if (b.solo && !D.menu && !p.l2) { D.see = 'art'; duties(s); }
  if (att && P.type !== 'pass' && ['hot', 'route', 'back', 'prot'].includes(D.menu)) shut();   // somebody else on the team has changed the play to one without routes
  if (D.menu) {
    if (D.menu === 'prot' && !p.l1 && !D.stay) { shut(); return true; } if (b.tap.r3) { shut(); return true; }
    if (D.menu === 'list') { const L = LISTS[att ? 0 : 1], w = b.push || b.flick || (b.tap.du ? 'u' : b.tap.dd ? 'd' : ''); if (w === 'u' || w === 'd') { D.i = (D.i + (w === 'u' ? -1 : 1) + L.length) % L.length; s.tell(b, 'tick'); } if (b.tap.circle) shut(); else if (b.tap.jump) { const k = L[D.i][0]; shut(); D.stay = true; return act(k); } return true; }
    const k = token(b), was = D.menu; if (k) { if (choose(s, b, D, k)) shut(); else if (k === 'circle' && !['hot', 'audible', 'job'].includes(was)) shut(); s.tell(b, 'tick'); } return true;
  }
  D.stay = false; if (!mine) { if (b.tap.dd) return act('zoom'); if (!att) return false; } else { if (b.twice && !b.solo) { if (att && (roleOf(s, b) === 'QB' || LINE.includes(roleOf(s, b)))) { const e = who(s, b.team, 'X'); if (e && e.human < 0) { pilot(s, b, e); b = e; } } D.lock = !D.lock; s.say(b, D.lock ? 'Locked to this bird' : 'No longer locked', '#7fdcff'); return true; }
  if (b.tap.r3) return act('list'); if (b.tap.du) return act('sub'); if (b.tap.dd) return act('zoom'); if (b.tap.sq) return act('audible'); if (b.tap.circle && !b.solo) { swap(s, b, true); return true; } }
  if (att) {
    if (mine && b.tap.tri) return act('hot'); if (mine && b.tap.l1) return act('prot'); if (mine && b.tap.r1) { s.adj.fake = s.time + 0.35; if (s.time - (s.adj.faked || -9) > 2.5) { s.adj.faked = s.time; s.tell(b, 'swing', {}); const r = s.rng; if (r.chance(0.035)) return jumped(s, 1 - b.team, 'encroach'); if (r.chance(0.008)) return jumped(s, b.team, 'falseStart'); } return true; }
    if (mine && b.flick) { if (P.type === 'run' && (b.flick === 'l' || b.flick === 'r')) flipRun(s, b.flick); else if (P.type === 'pass') { if (b.flick === 'u') { s.adj.target = !s.adj.target; s.say(b, s.adj.target ? 'Double-team him' : 'Nobody double-teamed', '#7ff5c0'); } else if (b.flick !== 'd') { s.adj.prot = b.flick === 'l' ? 'left' : 'right'; s.say(b, `Slide ${s.adj.prot}`, '#7ff5c0'); } } return true; }
    // Motion: one bird, sideways, a step off the line.
    const r = roleOf(s, b); if (CATCHERS.includes(r)) { const go = Math.abs(p.mx ?? 0) > 0.4 && !b.at ? Math.sign(p.mx) : 0, back = s.los - s.dir * 1.6 * YD, z = (b.z - back) * s.dir > 0 ? -s.dir * 0.5 : 0; s.move(b, go * -s.dir, go ? z : 0, { run: false }, dt, { max: 0.62, dash: false, jump: false }); s.walks = go ? b.id : -1; b.x = clamp(b.x, -SIDE + 1.6, SIDE - 1.6); } return false;
  }
  if (b.tap.tri) return act('cov'); if (b.tap.jump) return act('job'); if (b.tap.r1) return act('keys'); if (b.tap.dl) return act('line'); if (b.tap.dr) return act('lb'); return false;
}
function jumped(s, t, type) { if (!s.side[t].some((b) => b.owner < 0)) return true; s.pre = { type, by: t, at: 0 }; return true; }

/** The corners of a route in the world, with what was changed at the line. */
export function routeOf(s, b) {
  const P = PLAYS[s.pick[s.g.off].list[s.pick[s.g.off].i]], r = roleOf(s, b), name = s.adj.routes[r] ?? P.routes?.[r]; if (!name || name === 'block' || (s.adj.prot === 'all' && (r === 'HB' || r === 'Y'))) return null; const k = Math.sign((s.x0 - b.x) * s.dir) || 1, more = s.adj.stems[r] ?? 0;
  return { name, side: k, pts: ROUTES[name](k).map(([a, d]) => ({ x: clamp(b.x - s.dir * a * YD, -SIDE + 1.6, SIDE - 1.6), z: b.z + s.dir * (d > 4 ? Math.max(3, d + more) : d) * YD })) };
}
/** How much easier it is for d to get off its block: what the line was told, on both sides. */
export function lineWork(s, d) {
  const A = s.adj, P = s.P, r = d.side0 ?? 0, wide = Math.abs(r) > 3; let k = 1; if (P.kind === 'pass' && !P.gave) { if (A.prot === 'left') k *= r < 0 ? 0.78 : 1.2; if (A.prot === 'right') k *= r > 0 ? 0.78 : 1.2; if (A.prot === 'pinch') k *= wide ? 1.18 : 0.78; if (P.marked === d.id) k *= A.target ? 0.72 : 1; }
  if (A.line === 'left') k *= r < 0 ? 1.2 : 0.9; if (A.line === 'right') k *= r > 0 ? 1.2 : 0.9; if (A.line === 'out') k *= wide ? 1.2 : 0.88; if (A.line === 'in') k *= wide ? 0.88 : 1.2; return k;
}
/** Right or wrong about what was coming: a defender reads it sooner or later. */
export function keyed(A, type, hole) { if (!A.keys) return 1; if (A.keys === 'pass') return type === 'pass' ? 0.5 : 1.7; if (type !== 'run') return 1.7; const w = Math.abs(hole ?? 0) < 2 ? 'run' : hole > 0 ? 'right' : 'left'; return A.keys === w ? 0.35 : A.keys === 'run' ? 0.8 : 1.4; }

// ---------- choosing a play: three cards at a time, for Square, Cross and Circle
const TYPES = [['Runs', (q) => PLAYS[q]?.type === 'run'], ['Passes', (q) => PLAYS[q]?.type === 'pass'], ['Special', (q) => !['run', 'pass'].includes(PLAYS[q]?.type)]], SIDES = [['Man', (q) => ['man', 'press', 'blitz', 'stack'].includes(q)], ['Zone', (q) => ['two', 'three', 'four', 'match3', 'match4', 'six', 'prevent'].includes(q)], ['Special', (q) => ['back', 'block', 'timeout'].includes(q)]];
export function tabsOf(list, attack, extra = []) { const L = list.filter((q) => q !== 'timeout'), alt = [...new Set([...extra, ...L])].filter((q) => q !== L[0] && L.includes(q)); return [{ n: "Coach's picks", L: alt.length ? [alt[0], L[0], ...alt.slice(1, 2)] : [L[0]] }, ...(attack ? TYPES : SIDES).map(([n, f]) => ({ n, L: list.filter(f) }))].filter((t) => t.L.length); }
export const cardsOf = (P) => { const L = P.tabs[P.tab].L.slice(P.page * 3, P.page * 3 + 3); return L.length === 1 ? [null, L[0], null] : [L[0], L[1] ?? null, L[2] ?? null]; };
