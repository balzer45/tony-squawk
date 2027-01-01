// Different films for a bird that arrives at the castle, one of them by chance. Here: what they are called, which one comes, where the camera stands and how the bird behaves. What there is to see is built in castleShows.js.
import { clamp, lerp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
/** Where the bird stands while everybody watches: out in front of the gate, clear of the others. */
export const STAGE = [0, -6.6];
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
/** A shot: [until which part of the film, camera from, to, looks from, to, angle]. x is mirrored now and then. */
const FACE = [1, [2.3, 2.7, -14.2], [1, 2.9, -13.4], [0, 3, -5], [0, 3.1, -5], 48], WIDE = (until, high = 4.6, fov = 58) => [until, [6.4, 5.4, -15.8], [2.6, 6.8, -15.6], [0, high, -1], [0, high + 0.4, -1], fov];
export const SHOWS = [
  { id: 'fireworks', words: 'The castle lights up the night', shots: [WIDE(0.7, 7, 64), FACE] },
  { id: 'carpet', words: 'The gates open, and out rolls the red carpet', shots: [[0.4, [4.2, 4.6, -11.6], [2.6, 4.2, -12.2], [0, 1.4, -3.4], [0, 1.6, -4.6], 48], [0.7, [-7, 6.6, -15], [-3, 5.4, -15.4], [0, 2.6, -4], [0, 3, -4], 52], FACE] },
  { id: 'dragon', words: 'The castle dragon only breathes confetti', shots: [WIDE(0.72, 5.6, 62), [1, [2.6, 3.4, -15.4], [1.4, 3.5, -14.8], [0, 4.6, -5], [0, 4.6, -5], 54]] },
  { id: 'popup', words: 'The whole castle unfolds like a pop-up book', shots: [[0.68, [5, 4.4, -15.6], [-1.5, 6.4, -15.6], [0, 2.6, -1], [0, 4.6, -1], 56], FACE] },
  { id: 'giant', words: 'Somebody very big wants to say hello', shots: [WIDE(0.62, 6.6, 66), [1, [2, 2.7, -14.8], [0.6, 2.9, -14.4], [0, 5.4, -3], [0, 5.8, -3], 64]] },
  { id: 'lanterns', words: 'A hundred lanterns, one for every wish', shots: [[0.45, [-1.6, 3.4, -12], [0.4, 3.8, -13], [0, 3.4, -5], [0, 4.6, -4], 50], WIDE(0.78, 6.4, 64), FACE] },
  { id: 'balloons', words: 'Up, up and away, for a look at the whole kingdom', shots: [[0.24, [2.6, 3, -14.4], [2, 3.2, -14.2], [0, 3.4, -6.6], [0, 4, -6.6], 50], [0.8, [6.6, 6.4, -15.8], [2.4, 8.6, -15.8], [0, 5.6, -4], [0, 7.2, -4], 62], FACE] },
  { id: 'fountains', words: 'The fountains dance for the guest of honor', shots: [WIDE(0.72, 4.2, 58), FACE] },
  { id: 'rainbow', words: 'A rainbow, straight over the rooftops', shots: [WIDE(0.72, 6, 66), [1, [2, 2.7, -15.2], [0.8, 2.9, -14.8], [0, 5, -4], [0, 5.2, -4], 60]] },
  { id: 'crown', words: 'Even the castle puts on its crown today', shots: [[0.3, [3, 8, -15.4], [2.4, 8.4, -15.4], [0, 13, 0], [0, 10, 0], 60], [0.72, [4.4, 7.8, -14.6], [1.6, 7.2, -14.8], [0, 7.4, 0], [0, 6.4, 0], 54], FACE] },
  { id: 'fanfare', words: "The trumpeters announce a very fancy arrival", shots: [[.34, [-4, .95, -15], [0, 4, -15], [0, 3, -4], [0, 5, -4], 57], [.68, [3, 2, -15], [1, 2, -15], [0, 4, -4], [0, 4, -4], 48], [1, [1, 2, -15], [-4, 3, -14], [0, 4, -4], [0, 2, -4], 46]] },
  { id: 'parade', words: "A tiny main-street parade marches straight through", shots: [[1, [-6, 1, -13], [5, 8, -16], [0, 1, -4], [0, 2, -4], 49]] },
  { id: 'curtain', words: "The whole courtyard turns into a grand stage", shots: [[.5, [0, 4, -13], [0, 4, -16], [0, 3, -4], [0, 3, -4], 52], [1, [0, 4, -16], [0, 1, -14], [0, 3, -4], [0, 2, -4], 52]] },
  { id: 'clock', words: "The castle clock strikes bird o'clock", shots: [[.46, [2, 4, -16], [0, 2, -13], [0, 4, -4], [0, 5, -4], 45], [1, [-2, 3, -16], [1, 2, -14], [0, 4, -4], [0, 2, -4], 55]] },
  { id: 'snowglobe', words: "Someone shakes the whole kingdom like a snow globe", shots: [[1, [-1, 2, -13], [2, 5, -16], [0, 3, -4], [0, 5, -4], 62]] },
  { id: 'aurora', words: "The northern lights drop by for a curtain call", shots: [[1, [2, 2, -14], [-2, 1, -16], [0, 2, -4], [0, 7, -4], 54]] },
  { id: 'fireflies', words: "Every light in the garden flies up to greet you", shots: [[1, [-4, 2.8, -12], [5, 4, -16], [0, 2, -4], [0, 3, -4], 42]] },
  { id: 'stainedglass', words: "The rose window paints the plaza in jewels", shots: [[1, [1, 17, -9], [-3, 1, -15], [0, 1, -4], [0, 3, -4], 45]] },
  { id: 'drawbridge', words: "The drawbridge plays it a little too dramatic", shots: [[.48, [3, .9, -16], [2, 1, -15], [0, 2, -4], [0, 2, -4], 45], [.59, [2, 1, -15], [0, 2, -13], [0, 2, -4], [0, 3, -4], 45], [1, [0, 2, -13], [-1, 2, -14], [0, 3, -4], [0, 2, -4], 45]] },
  { id: 'teacups', words: "The plaza starts spinning like the teacup ride", shots: [[1, [0, 3, -13], [0, 6, -16], [0, 2, -4], [0, 2, -4], 46]] },
  { id: 'cannon', words: "A confetti cannon misreads the dress code", shots: [[.44, [5, 3, -16], [3, 2, -13], [0, 2, -4], [0, 2, -4], 44], [1, [3, 2, -15], [-4, 5, -16], [0, 2, -4], [0, 3, -4], 58]] },
  { id: 'umbrella', words: "A sudden sun-shower brings out the pastel umbrellas", shots: [[1, [-6, 13, -14], [4, 2.7, -15], [0, 4, -4], [0, 2, -4], 56]] },
  { id: 'belltower', words: "Every bell in the spires rings out a victory tune", shots: [[.44, [-2, 1, -16], [0, 5, -16], [0, 2, -4], [0, 5, -4], 55], [1, [0, 5, -16], [3, 2, -14], [0, 5, -4], [0, 2, -4], 55]] },
  { id: 'organ', words: "The castle pipes warm up for a grand finale", shots: [[1, [-2, 1, -13], [1, 2, -16], [0, 3, -4], [0, 5, -4], 56]] },
  { id: 'disco', words: "A secret mirror ball drops from the highest arch", shots: [[.32, [-3, 2, -15], [0, 2, -14], [0, 4, -4], [0, 3, -4], 54], [.66, [3, 4, -15], [-1, 3, -15], [0, 3, -4], [0, 4, -4], 52], [1, [-1, 3, -15], [0, 16, -10], [0, 4, -4], [0, 1, -4], 56]] },
  { id: 'bubbles', words: "A million soap bubbles float out of the moat", shots: [[1, [-4, 3, -15], [4, 4, -16], [0, 2, -4], [0, 4, -4], 50]] },
  { id: 'doves', words: "The castle releases a flock of very confused pigeons", shots: [[.56, [1, 2, -15], [-3, 3, -16], [0, 3, -4], [0, 6, -4], 56], [1, [2, 2, -16], [0, 2, -14], [0, 5, -4], [0, 2, -4], 58]] },
  { id: 'photo', words: "Say cheese—the whole castle flashes for a postcard", shots: [[1, [0, 3, -16], [0, 3, -15], [0, 4, -4], [0, 3, -4], 48]] },
  { id: 'jackbox', words: "The side turret pops like a giant toy box", shots: [[.45, [4, 3, -16], [2, 2, -13], [0, 3, -4], [0, 3, -4], 46], [1, [2, 2, -16], [0, 3, -15], [0, 5, -4], [0, 3, -4], 58]] },
  { id: 'sunrise', words: "Even the moat stays still for the golden sunrise", shots: [[1, [0, .95, -16], [2, 2.6, -13], [0, 6, -4], [0, 2, -4], 52]] },
  { id: 'explode', words: "The castle holds its breath—and you just explode", shots: [[.43, [0, 2, -16], [0, 2, -13], [0, 2, -4], [0, 2, -4], 42], [1, [0, 2, -16], [0, 2, -13], [0, 2, -4], [0, 2, -4], 48]] },
];
/* The number of the next film: a shuffled pack, so that all films come before one comes again, and a new pack never opens with any of the last few.
   The pack, the films already played in it, the one last on and the last five are remembered in the browser, so that a reload, a new game or another
   visit carries straight on; with nowhere to keep them (in tests, or a private window) every game keeps its own, and every game with the same seed runs
   the same films. The pack is drawn from the game's seed and never from s.rng: what a browser happens to remember must not move the questions or the
   rivals. The game's own copy is the one that counts, so a store that refuses a write only costs the remembering, never a film. */
const KEEP = 'tony-squawk-castle-shows', AVOID = 5, RECENT = 5, IDS = SHOWS.map((o) => o.id), AT = new Map(IDS.map((id, i) => [id, i]));
const mine = new WeakMap();   // nowhere to remember it: the pack stays with the game
const sane = (n) => (Number.isInteger(n) && n >= 0 && n < 1e6 ? n : 0);
const known = (L) => [...new Set((Array.isArray(L) ? L : []).filter((id) => typeof id === 'string' && AT.has(id)))];
/** What the browser remembers, or null when there is nowhere to remember anything: { deck (the next one first), seen (played in this pack), last, recent (newest first), n (packs dealt) }. A store with nothing in it, or with rubbish in it, is an empty pack: it is mended as soon as a film is dealt. */
function remembered() {
  let store = null; try { store = globalThis.localStorage; } catch { return null; }   // reaching for it can itself be refused
  if (!store || typeof store.getItem !== 'function') return null;
  let raw = null; try { raw = store.getItem(KEEP); } catch { return null; }
  let o = null; try { o = raw ? JSON.parse(raw) : null; } catch { o = null; }   // no storage, or something else wrote there
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {};
  const deck = known(o.deck);   // a film in the pack has not been played in it, whatever a broken record says
  return { deck, seen: known(o.seen).filter((id) => !deck.includes(id)), last: typeof o.last === 'string' && AT.has(o.last) ? o.last : null, recent: known(o.recent).slice(0, RECENT), n: sane(o.n) };
}
/** Kept in the browser, or false when there is no room for it: the game goes on with its own pack either way. */
function kept(st) {
  try { const store = globalThis.localStorage; if (!store || typeof store.setItem !== 'function') return false; store.setItem(KEEP, JSON.stringify({ v: 1, deck: st.deck, seen: st.seen, last: st.last, recent: st.recent, n: st.n })); return true; } catch { return false; }
}
/** A whole pack in the order they come, from the seed and the number of packs dealt, so that the same game always runs the same films. */
function pack(s, st) {
  const rng = makeRng(`${s.seed ?? 'kingdom'}/castle-shows/${++st.n}`), L = [...IDS]; st.seen = [];
  for (let i = L.length - 1; i > 0; i--) { const j = rng.int(0, i); [L[i], L[j]] = [L[j], L[i]]; }
  const had = new Set([...(st.last ? [st.last] : []), ...st.recent]);   // neither the film just on nor the last few before it comes again too soon
  for (let i = 0; i < Math.min(AVOID, L.length - 1); i++) if (had.has(L[i])) { const j = L.findIndex((q, k) => k >= AVOID && !had.has(q)); if (j < 0) break; [L[i], L[j]] = [L[j], L[i]]; }
  return L;
}
/** Films nobody here has seen yet, when the pack is out and the game has grown since: they come before any film is dealt again. Null when there are none, or when the record remembers too few films to be a pack that is out. */
function unseen(s, st) {
  if (!st.seen.length || st.seen.length * 2 < IDS.length) return null; const fresh = IDS.filter((id) => !st.seen.includes(id)); if (!fresh.length) return null;
  const rng = makeRng(`${s.seed ?? 'kingdom'}/castle-shows/seen/${st.n}`);
  for (let i = fresh.length - 1; i > 0; i--) { const j = rng.int(0, i); [fresh[i], fresh[j]] = [fresh[j], fresh[i]]; } return fresh;
}
/** A film put into the game since the pack was made comes in this pack too, or it would never be seen. Films taken out were dropped as it was read. */
function mended(s, st) {
  const fresh = IDS.filter((id) => !st.deck.includes(id) && !st.seen.includes(id));
  if (!fresh.length) return st.deck; const rng = makeRng(`${s.seed ?? 'kingdom'}/castle-shows/new/${st.n}`);
  for (let i = fresh.length - 1; i > 0; i--) { const j = rng.int(0, i); [fresh[i], fresh[j]] = [fresh[j], fresh[i]]; } return [...st.deck, ...fresh];
}
export function dealShow(s) {
  /* The pack this game holds is the one that counts; the browser's copy is read once, when the game first comes to the castle, and is written back after
     every film. Where there is no room for that copy (a private window, a full store) the game simply goes on with its own. */
  let st = mine.get(s);
  if (!st) { const was = remembered(); st = was ? { ...was, keep: true } : { deck: [], seen: [], last: null, recent: [], n: 0, keep: false }; mine.set(s, st); }
  if (!st.deck.length) st.deck = unseen(s, st) ?? pack(s, st); else st.deck = mended(s, st);
  const id = st.deck.shift();
  st.seen = st.seen.includes(id) ? st.seen : [...st.seen, id]; st.last = id; st.recent = [id, ...st.recent.filter((q) => q !== id)].slice(0, RECENT);
  if (st.keep && !kept(st)) st.keep = false; return AT.get(id);
}
/** The camera, k from 0 to 1 through the film, d is the side it comes from. */
export function showShot(n, k, d = 1) {
  const { shots: L, id } = SHOWS[n]; let from = 0, i = 0; while (i < L.length - 1 && k >= L[i][0]) from = L[i++][0]; const [to, p0, p1, l0, l1, lens] = L[i], u = ease((k - from) / (to - from)), at = (a, b) => [lerp(a[0], b[0], u) * d, lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
  const p = at(p0, p1), l = at(l0, l1), { sin, cos, hypot, atan2, tan, atan, max, min } = Math;
  let roll = 0;
  if (id === 'fireworks') p[1] += .72*sin(Math.PI*k);
  if (id === 'fountains') p[0] *= .68;
  if (id === 'rainbow') p[0] *= .48;
  if (id === 'snowglobe') roll = .045 * sin(18*k) * sin(Math.PI*k);
  if (id === 'disco') { roll = i === 0 ? -.055 : i === 1 ? .055 : 0; p[0] += 3*sin(12*u)*(i === 2 ? u : 0); }
  if (id === 'photo') roll = .04*ease((k-.67)/.15);
  if (id === 'fireflies') p[0] = -5*d*cos(4*k);
  if (id === 'teacups') p[0] = 5*d*sin(11*ease(k/.74));
  if (id === 'fanfare' && i === 2) p[2] += 1.3*u*u;
  if (id === 'cannon' || id === 'jackbox') { p[0] *= d; l[0] = 1.25*(1-ease((k-.48)/.3)); }
  if (id === 'explode' || id === 'cannon' || id === 'jackbox') {
    const t = k - L[0][0];
    if (t >= 0) { const r = Math.exp(-23*t); p[1] += .24*r*sin(t*92); p[0] += .19*r*sin(t*137); }
  }
  // Stay in the open aisle. Aim between the extreme sight lines to the feet and the skyline.
  p[0] = clamp(p[0], -2.65 - .58*max(0,p[1]-2.5), 2.65 + .58*max(0,p[1]-2.5));
  if (id === 'carpet') p[0] *= .27;
  if (id === 'giant') p[0] = Math.abs(p[0]);
  if (id === 'lanterns') p[2] = Math.min(p[2], -15);
  if (id === 'fireworks' && !i) p[2] -= 1.6;
  const { x, y, scale } = actor(n,k), dx = l[0]-p[0], dz = l[2]-p[2], r = hypot(dx,dz);
  let low = Infinity, high = -Infinity;
  function include(a,b,c) {
    const angle = atan2(b-p[1], ((a-p[0])*dx+(c-p[2])*dz)/r);
    low = min(low, angle); high = max(high, angle);
  }
  for (const a of [-1,1]) for (const b of [-.18,4.65]) for (const c of [-1,1]) include(x+a*1.85*scale,y+b*scale,STAGE[1]+c*1.85*scale);
  const top = skyline(id,k);
  if (top) { const [h,z,w] = top; include(-w,h,z); include(w,h,z); }
  const mid = low + .48*(high-low), pad = id === 'snowglobe' || id === 'photo' || id === 'disco' ? .64 : .72;
  const fov = max(lens, 360/Math.PI*atan(tan(mid-low)/pad)), half = fov*Math.PI/360;
  const pitch = clamp(atan2(l[1]-p[1],r), high-atan((pad+.075)*tan(half)), low+atan(pad*tan(half)));
  l[1] = p[1]+r*tan(pitch);
  return { p, l, fov, roll, lensFor: castleLens, cut: (k-from)/(to-from)<.03 };
}
// Widen the frustum, not the angle. Multiplying a wide angle can approach 180 degrees.
function castleLens(fov,aspect) {
  return 360/Math.PI*Math.atan(Math.tan(fov*Math.PI/360)*Math.max(1,1.35/aspect));
}
function skyline(id,k) {
  switch (id) {
    case 'fireworks': return k<.7 && [19,0,7];
    case 'dragon': return [8.4,-6,3];
    case 'popup': return k<.68 && [11,0,2];
    case 'giant': return [17,4,5];
    case 'lanterns': return k<.78 && [13,-4,5];
    case 'balloons': return [6.2+lift(6,k)+7*(1-ease(k/.14)),-6.6,2];
    case 'rainbow': return [12,4,3];
    case 'crown': return [18.6-9*clamp((k-.02)/.42,0,1)**2,-1,2];
    case 'fireflies': return [6.8,-3,2];
    case 'fanfare': case 'curtain': case 'clock': case 'stainedglass': case 'photo': return [7.5,-4,3];
    case 'disco': return [9.5,-4.4,2];
    case 'snowglobe': return [10,0,3];
    case 'aurora': return [5+7*ease(k/.45),-2,6];
    case 'umbrella': return [11,-2,4];
    case 'belltower': case 'organ': case 'jackbox': return [9,-3,4];
    case 'bubbles': return [7,-7,2];
    case 'doves': return [12.6,-4,5];
    case 'sunrise': return [15,3,2];
    case 'explode': return k>=.43 && [6-2*ease((k-.64)/.2),-8,3];
  }
}
/** From when on the bird turns round to everybody and celebrates. */
export const TURN = 0.66;
/** How high the balloons have carried it. */
export const lift = (n, k) => (SHOWS[n].id === 'balloons' ? 5.2 * ease((k - 0.16) / 0.3) * (1 - ease((k - 0.62) / 0.18)) : 0);
/** Which way it looks: at the castle first, then at us. Under the balloons it goes round once. */
export const facingOf = (n, k) => (SHOWS[n].id === 'balloons' ? Math.PI * (1 + 2 * ease((k - 0.2) / 0.5)) : Math.PI * ease((k - TURN + 0.06) / 0.1));

export function actor(n,k) {
  const id = SHOWS[n].id, step = (a,b) => ease((k-a)/(b-a)), arc = (a,b) => Math.sin(Math.PI*clamp((k-a)/(b-a),0,1));
  let x = 0, y = lift(n,k), scale = 1, visible = true, psi = facingOf(n,k);
  switch (id) {
    case 'parade': x = -1.4*(step(.08,.23)-step(.78,.94)); y = .13*Math.abs(Math.sin(38*k)); break;
    case 'snowglobe': y = .45*arc(.72,.91); break;
    case 'fireflies': y = .46*arc(.36,.54); break;
    case 'stainedglass': x = 1.2*(step(.12,.27)-2*step(.34,.5)+step(.58,.73)); y = .55*(arc(.12,.27)+arc(.34,.5)+arc(.58,.73)); break;
    case 'drawbridge': y = 1.65*arc(.48,.68); break;
    case 'clock': y = .78*arc(.62,.77); break;
    case 'teacups': psi = Math.PI+4*Math.PI*step(.16,.72); x = .48*arc(.73,.91); break;
    case 'belltower': y = .48*Math.abs(Math.sin(5*Math.PI*k)); psi += 2*Math.PI*step(.76,.98); break;
    case 'bubbles': y = .64*arc(.2,.36)+.9*arc(.37,.53)+2*(step(.55,.76)-step(.8,.9)); psi = Math.PI; break;
    case 'jackbox': x = -.83*arc(.45,.84); y = .96*arc(.45,.6)+.32*arc(.61,.74); break;
    case 'cannon': psi = Math.PI*step(.44,.6); break;
    case 'photo': psi = Math.PI*step(.25,.63); x = .8*(1-step(.32,.63)); break;
    case 'explode': psi = Math.PI; visible = k<.43 || k>=.76; scale += .15*(step(.05,.37)-step(.76,.83)); y = .47*arc(.76,.87); break;
  }
  return { x, y, scale, visible, psi };
}
