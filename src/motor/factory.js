// The factory of every constructor in the championship: money under the cost cap, wind tunnel runs, upgrades, the pool of engine parts, the drivers. No screen here; the screens are in factoryMenu.js.
// The numbers are those of the 2026 rulebook: cost cap 215 million (financial rules, D4.1), what does not count under it (D5.1), overspending (D10.3 and D12.1), wind tunnel by championship place (operational rules, F4.6), parts of the power unit and grid places (sporting rules, B8.2), four drivers a year (B1.7).
// The rivals live by the same rules. S.hq is plain data and goes into the championship's file.
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';

export const CAP = 215, RUNNING = 150, RUNS = 320, TOP = 5, BENCH = 2, MEN = 4;
/** Wind tunnel share by place in the championship, in percent: the better you were, the less you may test. */
export const shareOf = (place) => Math.min(115, 70 + 5 * (place - 1));
/** key: [name, what it does, millions for the first step, wind tunnel runs, what one step brings] */
export const AREAS = {
  floor: ['Floor', 'More grip in the corners', 6, 260, '1.2% more downforce'],
  wings: ['Wings', 'Faster on the straights', 5, 200, '1.2% less drag'],
  weight: ['Weight', 'Quicker away, shorter braking', 6, 0, '3 kg lighter'],
  susp: ['Suspension', 'Tires last longer', 5, 0, '6% less tire wear'],
  life: ['Reliability', 'Engine parts wear slower', 4, 0, '6% less wear'],
  crew: ['Pit crew', 'Faster pit stops', 3, 0, 'About 0.06 seconds a stop'],
};
/** The sealed parts of the power unit: [name, how many a driver may use in a year]. In the first year of new rules everybody gets one more of each. */
export const PARTS = { ice: ['Engine', 3], turbo: ['Turbo', 3], pipes: ['Exhaust', 3], store: ['Battery', 2], brain: ['Control electronics', 2], motor: ['Electric motor', 2] };
export const allowed = (S, el) => PARTS[el][1] + (S.year === 1 ? 1 : 0);
/** Free drivers: [name, number, the worst place in the championship a team may have to get them]. */
export const FREE = [['Wren Okafeather', 33], ['Pip Quillan', 37], ['Rocco Pelicani', 72], ['Ingrid Ternstrom', 64], ['Dodo Marchetti', 99], ['Theo Kestrel', 28], ['Bea Storkwell', 51], ['Sunny Ploverton', 40]];

const lots = (S, what) => makeRng(`${S.seed}/${S.year}/${S.at}/${what}`), zero = (o, v) => Object.fromEntries(Object.keys(o).map((k) => [k, v])), pool = () => Object.fromEntries(Object.keys(PARTS).map((k) => [k, { n: 1, w: 0 }])), r1 = (v) => Math.round(v * 10) / 10;
const factory = () => ({ lv: zero(AREAS, 0), jobs: [], up: 0, bill: 0, runs: 0, box: [pool(), pool()], men: 2, cap: CAP, trim: 0, news: [] });
/** order: the constructors as they finished the year before, best first. */
export function openAll(S, order) { S.hq = { auto: { ups: false, parts: true }, prior: order, mid: null, drop: {}, cut: {}, mate: {}, gone: {}, T: Object.fromEntries(S.grid.map((t) => [t, factory()])) }; for (const t of S.grid) if (!runBy(S, t)) plan(S, t); return S.hq; }
/** Does a player have a say in this constructor? */
export const ours = (S, t) => S.seats.some((id) => parseInt(id, 10) === t), runBy = (S, t) => ours(S, t) && !S.hq.auto.ups;
export const sane = (S) => { const Q = S.hq, num = Number.isFinite; return !!Q && !!Q.auto && Array.isArray(Q.prior) && !!Q.drop && !!Q.cut && !!Q.mate && !!Q.gone && S.grid.every((t) => { const F = Q.T?.[t]; return Q.prior.includes(t) && F && Object.keys(AREAS).every((k) => Number.isInteger(F.lv?.[k])) && Array.isArray(F.jobs) && F.jobs.every((j) => AREAS[j.k]) && [F.up, F.bill, F.runs, F.men, F.cap, F.trim].every(num) && Array.isArray(F.news) && F.box?.length === 2 && F.box.every((b) => Object.keys(PARTS).every((k) => num(b[k]?.n) && num(b[k]?.w))); }); };

// ---------- money and the wind tunnel
export const second = (S) => S.at * 2 >= S.rounds.length;
/** Which place counts for the wind tunnel: last year's until the middle of the year, then this year's. */
export const placeOf = (S, t) => 1 + ((second(S) && S.hq.mid) || S.hq.prior).indexOf(t);
export const runsFor = (S, t) => Math.ceil((RUNS * 3 * shareOf(placeOf(S, t)) * (100 - S.hq.T[t].trim)) / 10000), runsLeft = (S, t) => Math.max(0, runsFor(S, t) - S.hq.T[t].runs);
export const costs = (F) => r1(RUNNING + F.up + F.bill), free = (F) => r1(F.cap - costs(F));
export const priceOf = (F, k) => r1(AREAS[k][2] * (1 + 0.35 * (F.lv[k] + F.jobs.filter((j) => j.k === k).length))), timeFor = (S, F, k) => Math.max(1, Math.round(S.rounds.length / 12)) + (F.lv[k] >= 3 ? 1 : 0);
/** Why this upgrade cannot be ordered, or null. over: how far over the cap it would go, in percent. */
export function hurdle(S, t, k) {
  const F = S.hq.T[t]; if (F.lv[k] >= TOP) return 'Finished'; if (F.jobs.some((j) => j.k === k)) return 'In the works'; if (F.jobs.length >= BENCH) return 'Both workshops are busy'; if (S.at + timeFor(S, F, k) >= S.rounds.length) return 'Too late this year'; if (AREAS[k][3] > runsLeft(S, t)) return 'Not enough wind tunnel runs'; if (overBy(F, priceOf(F, k)) > 5) return 'Far over the cost cap'; return null;
}
export const overBy = (F, more = 0) => ((costs(F) + more) / F.cap - 1) * 100;
export function order(S, t, k) { if (hurdle(S, t, k)) return false; const F = S.hq.T[t]; F.up = r1(F.up + priceOf(F, k)); F.runs += AREAS[k][3]; F.jobs.push({ k, left: timeFor(S, F, k) }); return true; }
/** What the engineers would order next: the cheapest step that helps most, and never faster than the money lasts. */
export function advice(S, t) { const F = S.hq.T[t], part = (S.at + 2) / S.rounds.length, r = lots(S, `wish/${t}`), L = Object.keys(AREAS).filter((k) => !hurdle(S, t, k) && priceOf(F, k) <= free(F) - 4 && F.up + priceOf(F, k) <= (F.cap - RUNNING) * Math.min(1, part + 0.15)); return L.map((k) => [k, ({ floor: 1.5, wings: 1.2, weight: 1.1, susp: 0.9, life: 0.7, crew: 0.7 }[k] / (1 + 0.4 * F.lv[k])) * (0.6 + 0.8 * r.next())]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null; }
function plan(S, t) { for (let i = 0; i < BENCH; i++) { const k = advice(S, t); if (!k || !order(S, t, k)) return; } }

// ---------- engine parts
/** How much of a part one race uses up. A short championship uses them up faster, so that the rule bites the same in five races as in 24. */
export const wearOf = (S, t, el) => (0.98 / Math.ceil(S.rounds.length / allowed(S, el))) * (1 - 0.06 * S.hq.T[t].lv.life);
/** The chance that a part breaks in the next race. */
export const riskOf = (w) => (w <= 0.95 ? 0 : clamp((w - 0.95) * 1.4, 0, 0.6));
/** Grid places for one more of this part: ten the first time a driver goes over, five every time after that. */
export const priceIn = (S, t, k, el) => { const over = S.hq.T[t].box[k][el].n + 1 - allowed(S, el); return over <= 0 ? 0 : over === 1 ? 10 : 5; };
export function fitNew(S, t, k, el) { const p = priceIn(S, t, k, el), B = S.hq.T[t].box[k][el], id = `${t}/${k}`; B.n++; B.w = 0; if (p) S.hq.drop[id] = (S.hq.drop[id] ?? 0) + p; return p; }
function engineers(S, t, who) { const F = S.hq.T[t]; for (const k of [0, 1]) { if (ours(S, t) && !S.hq.auto.parts && S.seats.includes(`${t}/${k}`)) continue; for (const el of Object.keys(PARTS)) if (F.box[k][el].w + wearOf(S, t, el) > (ours(S, t) ? 1 : 1.06)) { const p = fitNew(S, t, k, el); if (p) F.news.push(`${who(`${t}/${k}`)} needs one ${PARTS[el][0].toLowerCase()} more than the rules allow and goes back ${p} places on the grid.`); } } }

// ---------- from race to race
/** After a race. table: the constructors, best first. hurt: { seat: millions of damage }. who: names a seat. */
export function turn(S, table, hurt, who) {
  const Q = S.hq, r = lots(S, 'wear'), end = S.at >= S.rounds.length; Q.drop = {};
  for (const t of S.grid) { const F = Q.T[t]; F.news = []; const bill = r1([0, 1].reduce((n, k) => n + (hurt?.[`${t}/${k}`] ?? r.range(0, 0.7)), 0) * Math.min(1, 10 / S.rounds.length)); F.bill = r1(F.bill + bill); if (bill >= 1) F.news.push(`Repairs cost ${money(bill)}.`);
    for (const k of [0, 1]) for (const el of Object.keys(PARTS)) { const B = F.box[k][el]; B.w = Math.round((B.w + wearOf(S, t, el) * r.range(0.8, 1.2)) * 1000) / 1000; }
    F.jobs = F.jobs.filter((j) => { if (--j.left > 0) return true; F.lv[j.k]++; F.news.push(`New: ${AREAS[j.k][0].toLowerCase()}, step ${F.lv[j.k]}. ${AREAS[j.k][4]}.`); return false; }); }
  if (end) return audit(S); if (second(S) && !Q.mid) { Q.mid = [...table]; for (const t of S.grid) { Q.T[t].runs = 0; if (ours(S, t)) Q.T[t].news.push(`Half the year is over. The wind tunnel now goes by this year's table: ${shareOf(placeOf(S, t))} percent for you.`); } }
  for (const t of S.grid) { if (!runBy(S, t)) plan(S, t); engineers(S, t, who); }
}
/** Year's end: the books are checked. Under two percent over is a small breach, more than that costs points in this year's table. */
function audit(S) { for (const t of S.grid) { const F = S.hq.T[t], o = overBy(F); if (o <= 0) continue; const m = r1(costs(F) - F.cap); if (o < 2) { F.next = { trim: 10, less: m }; F.news.push(`${money(m)} over the cost cap, a minor breach: a tenth fewer wind tunnel runs next year, and ${money(m)} less to spend.`); } else { S.hq.cut[t] = 10 + 5 * Math.floor(o); F.next = { trim: 20, less: m }; F.news.push(`${money(m)} over the cost cap, a material breach: ${S.hq.cut[t]} points taken away from the constructor, a fifth fewer wind tunnel runs next year, and ${money(m)} less to spend.`); } } }
/** The winter: a new car, with half of what was learnt in it, and new books. table: the final order. */
export function newBooks(S, table) { const old = S.hq, mate = Object.fromEntries(Object.entries(old.mate).filter(([id]) => !S.seats.includes(id))); openAll(S, table); S.hq.auto = old.auto; S.hq.mate = mate; for (const t of S.grid) { const F = S.hq.T[t], P = old.T[t]; F.lv = Object.fromEntries(Object.keys(AREAS).map((k) => [k, Math.floor(P.lv[k] / 2)])); F.jobs = []; F.up = F.runs = 0; if (P.next) { F.trim = P.next.trim; F.cap = r1(CAP - P.next.less); } if (!runBy(S, t)) plan(S, t); } }
export const money = (m) => `$${Number.isInteger(m) ? m : m.toFixed(1)}M`;

// ---------- drivers
/** Who is free, how good, and whether they would come. table: the constructors, best first. */
export function market(S, t, table) { const taken = Object.values(S.hq.mate), at = table.indexOf(t) + 1, r = makeRng(`${S.seed}/${S.year}/free`), all = FREE.map(([name, no], i) => { const w = Math.round((r.next() * 0.17 - 0.09) * 1000) / 1000; return { i, name, no, w, need: w > 0.045 ? 3 : w > 0.01 ? 6 : 99 }; }); return all.filter((q) => !taken.includes(q.i)).map((q) => ({ ...q, come: at <= q.need })).sort((a, b) => b.w - a.w); }
export const stars = (w) => clamp(Math.round(3 + w * 25), 1, 5);
/** A new driver for one car. The old one keeps the points they scored; the car keeps its engine parts, as the rules say. */
export function sign(S, id, q, oldName) { const [t] = id.split('/').map(Number), F = S.hq.T[t]; if (F.men >= MEN || S.seats.includes(id) || S.guest?.seat === id) return false; const was = `${id}#${F.men}`; if (S.drivers[id].at.length) { S.drivers[was] = S.drivers[id]; S.hq.gone[was] = oldName; S.drivers[id] = { pts: 0, at: [], out: 0 }; } F.men++; S.hq.mate[id] = q.i; S.names[id] = q.name; S.wit[id] = q.w; return true; }

// ---------- on the road
/** What the race needs to know about a car: [floor, wings, weight, suspension, pit crew, power lost to old parts]. */
export const devOf = (S, id) => { const [t, k] = id.split('/').map(Number), F = S.hq.T[t], L = F.lv, old = Math.max(...['ice', 'turbo', 'pipes', 'motor'].map((el) => F.box[k][el].w)); return [L.floor, L.wings, L.weight, L.susp, L.crew, Math.round(clamp((old - 0.5) / 0.5, 0, 1.3) * 20) / 1000]; };
/** A rough worth of a constructor's upgrades for races that are only worked out: 0 to about 0.1. */
export const worth = (S, t) => { const L = S.hq.T[t].lv; return 0.008 * L.floor + 0.006 * L.wings + 0.004 * L.weight + 0.003 * L.susp + 0.001 * L.crew; };
/** Does something break in the next race? Gives the part of the distance after which it does, or 0. */
export const haltOf = (S, id) => { const [t, k] = id.split('/').map(Number), r = lots(S, `halt/${id}`); let at = 0; for (const el of Object.keys(PARTS)) { const hit = r.next(), when = 0.25 + 0.65 * r.next(); if (hit < riskOf(S.hq.T[t].box[k][el].w + wearOf(S, t, el) * 0.5)) at = Math.round(when * 100) / 100; } return at; };
/** Puts upgrades into the numbers of a car. The championship car starts 15 kg over the minimum weight. */
export function fitted(c, d) { if (!d) return c; const [f, w, k, s, , lost] = d; c.cla *= 1 + 0.012 * f; c.cda *= 1 - 0.012 * w; c.mass += 15 - 3 * k; c.wearLife *= 1 - 0.06 * s; c.power *= 1 - lost; c.peak *= 1 - lost; return c; }
/** The same for a computer driver, who drives a share of what the car can do. */
export const pacedBy = (d) => (d ? 1 + 0.0015 * d[0] + 0.0008 * d[1] + 0.0008 * (d[2] - 5) - d[5] * 0.2 : 1);
/** The grid with its penalties (sporting rules, B2.5): up to 15 places are counted from where a driver qualified, the rest of the field moves up into the gaps, and whoever has more than 15 starts behind all others. */
export function demote(ids, drop) {
  const slot = new Map(), hit = ids.filter((id) => drop[id] > 0 && drop[id] <= 15); for (const id of [...hit].reverse()) { let p = ids.indexOf(id) + drop[id]; while (slot.has(p)) p--; slot.set(p, id); }
  let at = 0; for (const id of ids) if (!(drop[id] > 0)) { while (slot.has(at)) at++; slot.set(at, id); } return [...[...slot].sort((a, b) => a[0] - b[0]).map(([, id]) => id), ...ids.filter((id) => drop[id] > 15)];
}
