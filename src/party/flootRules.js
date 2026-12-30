// The rulebook of Flootball: downs, the clock, scores, kicks, penalties and overtime, the way the colleges play in 2026. No birds here.
// A place is `at`: yards from the own goal line of the team that had the ball at the snap, 0 to 100. Below 0 and above 100 are the end zones.
import { clamp } from '../core/math.js';

export const HASH = 6.67, KICK = 35, BACK = 25, PUNT_BACK = 20, TRY = 97;
/** What every foul costs. from: prev, the line before the snap; spot, where it happened; end, where the play ended; dead, before the snap. first: a first down for the attack; loss: the down is gone as well; out: sent off. */
export const FOULS = {
  falseStart: { name: 'False start', yards: 5, from: 'dead' }, delay: { name: 'Delay of game', yards: 5, from: 'dead' }, encroach: { name: 'Offside, unabated to the quarterback', yards: 5, from: 'dead' }, offside: { name: 'Offside', yards: 5, from: 'prev' },
  motion: { name: 'Illegal motion', yards: 5, from: 'prev' }, holding: { name: 'Holding', yards: 10, from: 'prev' }, defHold: { name: 'Defensive holding', yards: 10, from: 'prev', first: true },
  dpi: { name: 'Defensive pass interference', yards: 15, from: 'dpi', first: true }, opi: { name: 'Offensive pass interference', yards: 10, from: 'prev' }, downfield: { name: 'Ineligible receiver downfield', yards: 5, from: 'prev' },
  forward: { name: 'Illegal forward pass', yards: 5, from: 'spot', loss: true }, grounding: { name: 'Intentional grounding', yards: 0, from: 'spot', loss: true }, touching: { name: 'Illegal touching', yards: 5, from: 'prev', loss: true },
  rough: { name: 'Roughing the passer', yards: 15, from: 'end', first: true }, roughKick: { name: 'Roughing the kicker', yards: 15, from: 'prev', first: true }, runInto: { name: 'Running into the kicker', yards: 5, from: 'prev' },
  mask: { name: 'Face mask', yards: 15, from: 'end', first: true }, horse: { name: 'Horse-collar tackle', yards: 15, from: 'end', first: true }, late: { name: 'Late hit', yards: 15, from: 'end', first: true }, targeting: { name: 'Targeting', yards: 15, from: 'end', first: true, out: true },
  catchHit: { name: 'Kick-catch interference', yards: 15, from: 'spot', first: true }, clip: { name: 'Block in the back', yards: 10, from: 'spot' },
};
const ORD = ['', '1st', '2nd', '3rd', '4th'];
export const other = (t) => 1 - t;

/** secs: a quarter; first: who kicks off; only: 'ot' for overtime alone. */
export function newGame({ secs = 120, first = 0, only = '' } = {}) {
  const R = { secs, q: 1, clock: secs, run: false, goals: [0, 0], off: first, at: KICK, down: 1, line: 100, mode: 'kick', outs: [3, 3], opened: other(first), ot: null, over: false, untimed: false, extra: false, warned: false, plays: 0, drives: 0, side: 0, quarters: [[0, 0]], fair: false, gain: 0 };
  if (only === 'ot') { R.q = 4; R.clock = 0; overtime(R, first, []); } return R;
}
/** The last two minutes of a half, in proportion when quarters are short. */
export const lateBy = (R) => Math.min(120, R.secs * 0.3);
export const late = (R) => (R.q === 2 || R.q === 4) && !R.ot && R.clock <= lateBy(R);
export const toGo = (R) => Math.max(0, R.line - R.at);
export const downWord = (R) => ({ try: 'Extra point', two: 'Two-point try', kick: 'Kick-off', free: 'Free kick after a safety', fair: 'Fair-catch kick' })[R.mode] ?? `${ORD[R.down]} and ${R.line >= 100 ? 'goal' : toGo(R) < 0.8 ? 'inches' : Math.round(toGo(R))}`;
export const spotWord = (at) => (Math.round(at) === 50 ? 'the 50' : at < 50 ? `the own ${Math.max(1, Math.round(at))}` : `the other side's ${Math.max(1, Math.round(100 - at))}`);
export const quarterWord = (R) => (R.ot ? `Overtime${R.ot.n > 1 ? ` ${R.ot.n}` : ''}` : `${ORD[R.q]} quarter`);
export const winner = (R) => (R.goals[0] === R.goals[1] ? -1 : R.goals[0] > R.goals[1] ? 0 : 1);

const fresh = (R) => { R.down = 1; R.line = R.at >= 90 ? 100 : R.at + 10; };
/** First and ten for a team, `at` in its own yards. */
export function drive(R, team, at) { Object.assign(R, { off: team, at: clamp(at, 0.5, 99.5), mode: 'play', run: false }); R.drives++; fresh(R); }
export function kickOff(R, team, free = false) { Object.assign(R, { off: team, at: free ? 20 : KICK, down: 1, line: 100, mode: free ? 'free' : 'kick', run: false }); }
function score(R, t, n, say, text) { R.goals[t] += n; (R.quarters[R.ot ? 4 : R.q - 1] ??= [0, 0])[t] += n; say.push({ score: t, n, text }); }
export function tick(R, dt) { if (!R.over && R.run && !R.ot && R.mode === 'play') R.clock = Math.max(0, R.clock - dt); }
export function timeOut(R, t) { if (R.outs[t] <= 0) return false; R.outs[t]--; R.run = false; return true; }

/** What a play did.
 *  P: { kind: run | pass | kick | punt | goal, by: who has the ball at the end (null: nobody), last: who had it last, at, inc: nobody caught it, out: over the side, good, missed: a kick at the posts, blocked,
 *       push: who sent it into the end zone, back: the kick died untouched in the end zone, outKick, fair, pick, fumbled: { team, bird, at, got }, spike, kneel, fouls: [{ type, by, at, bird, late: after the ball changed hands }] }
 *  Returns what the referee says: [{ text, score?, flag?, turn?, first?, stop? }]. R is ready for the next snap. */
/** Preview a single-team live-ball foul so a human captain can choose Accept or Decline. Returns null when there are no fouls or offsetting fouls. */
export function previewFoul(R, P) {
  const fouls = (P.fouls ?? []).filter((f) => FOULS[f.type].from !== 'dead');
  if (!fouls.length || (fouls.some((f) => f.by === 0) && fouls.some((f) => f.by === 1))) return null;
  const foul = [...fouls].sort((a, b) => cost(b) - cost(a))[0], hurt = other(foul.by);
  const yes = copy(R), no = copy(R), a = [], b = [];
  punish(yes, foul, P, a); result(no, P, b);
  const autoTake = value(yes, hurt) >= value(no, hurt) || (foul.type === 'targeting' && !P.inc && P.by === hurt);
  return { foul, hurt, yes, no, sayYes: a, sayNo: b, autoTake };
}

export function settle(R, P, { take: forced } = {}) {
  const say = [], fouls = (P.fouls ?? []).filter((f) => FOULS[f.type].from !== 'dead'), clock = R.clock, was = { off: R.off, mode: R.mode }; R.plays++; R.fair = false; R.gain = 0;
  if (!fouls.length) result(R, P, say);
  else if (fouls.some((f) => f.by === 0) && fouls.some((f) => f.by === 1)) { say.push({ flag: true, text: 'Fouls by both teams cancel out. Play it again' }); R.run = false; if (R.clock <= 0 && !R.ot) R.untimed = true; }
  else {
    // The team that was fouled takes whatever is worth more to it (or the user's explicit accept/decline choice).
    const foul = [...fouls].sort((a, b) => cost(b) - cost(a))[0], hurt = other(foul.by), yes = copy(R), no = copy(R), a = [], b = []; punish(yes, foul, P, a); result(no, P, b);
    const take = forced !== undefined ? !!forced : (value(yes, hurt) >= value(no, hurt) || (foul.type === 'targeting' && !P.inc && P.by === hurt));
    Object.assign(R, take ? yes : no); say.push({ flag: true, foul: foul.type, by: foul.by, bird: foul.bird, taken: take, text: `${FOULS[foul.type].name}${take ? '' : ', declined'}` }, ...(take ? a : b)); if (take && R.clock <= 0 && !R.ot && foul.by !== was.off && was.mode === 'play') R.untimed = true;
  }
  if (!R.over && !R.ot && R.mode !== 'try' && R.mode !== 'two') {
    if (!R.warned && (R.q === 2 || R.q === 4) && R.secs >= 180 && R.clock <= 120 && R.clock > 0 && clock > 0) { R.warned = true; R.run = false; say.push({ text: 'Two-minute time-out', stop: true }); }
    // A half never ends on a foul by the defense, and a fair catch as time runs out may still be kicked.
    if (R.clock <= 0) { if (R.untimed || (R.fair && (R.q === 2 || R.q === 4) && R.at + 48 >= 100)) { if (R.fair && !R.untimed) R.mode = 'fair'; R.extra = true; R.untimed = false; say.push({ text: 'One more play, with no time on the clock' }); } else quarterEnd(R, say); } else R.extra = false;
  }
  return say;
}
const copy = (R) => JSON.parse(JSON.stringify(R)), cost = (f) => FOULS[f.type].yards + (FOULS[f.type].first ? 10 : 0) + (FOULS[f.type].loss ? 8 : 0);
/** Expected points, roughly: good enough to decide on a penalty. */
export function value(R, team) {
  const lead = R.goals[team] - R.goals[other(team)]; if (R.over) return lead + (lead > 0 ? 20 : lead < 0 ? -20 : 0);
  const p = R.mode === 'try' || R.mode === 'two' ? 0.95 + (R.at - 85) * 0.02 : R.mode === 'kick' || R.mode === 'free' ? -0.9 : (R.at - 18) * 0.062 - [0, 0, 0.45, 1.15, 2.3][R.down] - clamp(toGo(R) - 5, -5, 20) * 0.09; return lead + (R.off === team ? p : -p);
}
/** Never more than half the way to the goal line. */
function walk(R, yards) { R.at = yards < 0 ? R.at - Math.min(-yards, R.at / 2) : R.at + Math.min(yards, (100 - R.at) / 2); }
/** Before the snap: five yards and the same down again. */
export function deadFoul(R, type, by, bird) { const F = FOULS[type], say = [{ flag: true, foul: type, by, bird, text: F.name, taken: true }]; walk(R, by === R.off ? -F.yards : F.yards); if (R.mode === 'play' && by !== R.off && R.at >= R.line - 1e-6) { fresh(R); say.push({ text: 'First down', first: true }); } R.run = false; return say; }

function punish(R, foul, P, say) {
  const F = FOULS[foul.type], mine = foul.by === R.off; R.run = false;
  // After the ball changed hands, a foul goes with the team that has it then.
  if (foul.late && P.by === other(R.off)) { drive(R, P.by, clamp(100 - (F.from === 'spot' ? foul.at : P.at), 1, 99)); walk(R, foul.by === P.by ? -F.yards : F.yards); return fresh(R); }
  if (R.mode === 'kick' || R.mode === 'free') return walk(R, mine ? -F.yards : F.yards);
  if (F.from === 'dpi') R.at = R.mode === 'two' || R.mode === 'try' ? 100 - (100 - R.at) / 2 : foul.at >= 98 && R.at >= 83 ? 98 : R.at + clamp(foul.at - R.at, 0, F.yards);   // fifteen yards, or the spot if that is nearer
  else {
    const base = F.from === 'spot' ? foul.at : F.from === 'end' && !P.inc && P.by === R.off && P.at > R.at ? P.at : R.at;
    if (mine && (foul.at ?? 1) <= 0 && ['grounding', 'holding', 'forward'].includes(foul.type)) { score(R, other(R.off), 2, say, 'Safety!'); if (R.ot) return endSeries(R, say); return kickOff(R, R.off, true); }   // in the own end zone
    R.at = clamp(base, 0.5, 99.5); walk(R, mine ? -F.yards : F.yards);
  }
  if (R.mode === 'two' || R.mode === 'try') return; if (!mine && (F.first || R.at >= R.line - 1e-6)) { fresh(R); say.push({ text: 'First down', first: true }); } else if (F.loss) { if (R.down >= 4) turnOver(R, say, 'Turnover on downs'); else R.down++; }
}
function turnOver(R, say, text) { say.push({ text, turn: true }); if (R.ot) return endSeries(R, say); drive(R, other(R.off), 100 - R.at); }

/** The play itself, fouls aside. */
function result(R, P, say) {
  const A = R.off, D = other(A), kick = ['kick', 'punt'].includes(P.kind); let at = P.at;
  if (R.mode === 'try' || R.mode === 'two') { // One play. The defense can take it all the way back for two.
    if (P.good) score(R, A, 1, say, 'The extra point is good'); else if (!P.inc && P.by === A && at >= 100) score(R, A, 2, say, 'Two points!'); else if (!P.inc && P.by === D && at <= 0) score(R, D, 2, say, 'The defense takes it back for two!'); else if (!P.inc && P.by === D && at >= 100 && P.push === D) score(R, A, 1, say, 'One-point safety!'); else say.push({ text: 'No good' });
    R.run = false; return R.ot ? endSeries(R, say) : kickOff(R, A);
  }
  if (P.good) { score(R, A, 3, say, 'It is good! Three points'); R.run = false; return R.ot ? endSeries(R, say) : kickOff(R, A); }
  if (P.missed) { say.push({ text: 'No good', turn: true }); return R.ot ? endSeries(R, say) : drive(R, D, Math.max(PUNT_BACK, 100 - R.at)); }
  if (kick && P.outKick) { if (P.kind === 'punt') drive(R, D, clamp(100 - at, 1, 99)); else drive(R, D, Math.max(100 - (R.at + 30), 100 - at)); say.push({ text: `Out of bounds. Ball at ${spotWord(R.at)}`, turn: true }); return; }
  if (kick && P.back) { drive(R, D, P.kind === 'punt' ? PUNT_BACK : BACK); say.push({ text: 'Touchback', turn: true }); return; }
  if (kick && P.fair) { const y = 100 - at; drive(R, D, y <= 0 ? (P.kind === 'punt' ? PUNT_BACK : BACK) : P.kind === 'kick' && y < BACK ? BACK : clamp(y, 1, 99)); R.fair = true; say.push({ text: `Fair catch. Ball at ${spotWord(R.at)}`, turn: true }); return; }
  if (P.inc) { R.run = false; say.push({ text: P.spike ? 'Spiked. The clock stops' : 'Incomplete' }); return next(R, R.at, say); }
  if (P.by === null || P.by === undefined) { // Loose over the side, or through an end zone.
    if (at <= 0) return P.push === D ? touchback(R, A, say) : safety(R, A, say); if (at >= 100) return P.push === D ? safety(R, D, say) : touchback(R, D, say); P = { ...P, by: P.last ?? A, out: true }; if (P.fumbled?.team === A && P.by === A) at = Math.min(at, P.fumbled.at);
  }
  // On fourth down only the bird that fumbled may take the ball forward for its team.
  const f = P.fumbled; if (f && f.team === A && P.by === A && f.got !== f.bird && at > f.at && R.down === 4 && !kick) { at = f.at; say.push({ text: 'Fourth-down fumble: back to where it came loose' }); }
  if (P.by === A && at >= 100 && !kick) return touchdown(R, A, say); if (P.by === D && at <= 0) return touchdown(R, D, say);
  if (P.by === A && at <= 0) return P.push === D ? touchback(R, A, say) : safety(R, A, say); if (P.by === D && at >= 100) return P.push === D ? safety(R, D, say) : touchback(R, D, say);
  if (P.by === D || kick) { // The other side has it, or the kicking team won its own kick, which it cannot take further.
    if (R.ot) { say.push({ text: P.pick ? 'Intercepted!' : 'Turnover!', turn: true }); return endSeries(R, say); } drive(R, P.by, P.by === D ? 100 - at : at); say.push({ text: P.by === A ? 'The kicking team has it!' : `${kick ? '' : P.pick ? 'Intercepted! ' : 'Turnover! '}Ball at ${spotWord(R.at)}`, turn: true }); return;
  }
  R.run = !R.ot && !(P.out && late(R)); if (P.kneel) say.push({ text: 'Takes a knee' }); next(R, at, say);
}
function next(R, at, say) {
  const got = (R.gain = at - R.at); if (R.down >= 4 && at < R.line - 0.02) { R.at = clamp(at, 0.3, 99.7); return turnOver(R, say, 'Turnover on downs'); }
  R.at = clamp(at, 0.3, 99.7); if (R.at >= R.line - 0.02) { fresh(R); say.push({ text: 'First down', first: true, gain: got }); if (late(R)) R.run = false; return; }
  R.down++; if (!say.length) say.push({ text: got > 0.5 ? `Gain of ${Math.round(got)}` : got < -0.5 ? `Loss of ${Math.round(-got)}` : 'No gain', gain: got });
}
function touchback(R, t, say) { say.push({ text: 'Touchback', turn: t !== R.off }); if (R.ot) return endSeries(R, say); drive(R, t, PUNT_BACK); }
function safety(R, t, say) { score(R, other(t), 2, say, 'Safety!'); if (R.ot) return endSeries(R, say); kickOff(R, t, true); }
function touchdown(R, t, say) {
  score(R, t, 6, say, 'TOUCHDOWN!'); R.run = false; const lead = R.goals[t] - R.goals[other(t)];
  // No try when it cannot change who wins.
  if (R.ot ? t !== R.off || (R.ot.k === 1 && lead > 0) : R.q === 4 && R.clock <= 0 && Math.abs(lead) > 2) { R.over = true; return; }
  Object.assign(R, { off: t, mode: R.ot?.n >= 2 ? 'two' : 'try', at: TRY, line: 100, down: 1 });
}
/** After a touchdown: a kick for one, or a play for two. In overtime from the second round on it has to be two. */
export function chooseTry(R, two) { if (R.mode === 'try' || R.mode === 'two') R.mode = two || R.ot?.n >= 2 ? 'two' : 'try'; }

function quarterEnd(R, say) {
  R.extra = false; if (R.q === 1 || R.q === 3) { R.q++; R.clock = R.secs; R.side = 1 - R.side; R.quarters.push([0, 0]); R.warned = false; say.push({ text: `End of the ${ORD[R.q - 1]} quarter`, stop: true }); return; }
  if (R.q === 2) { Object.assign(R, { q: 3, clock: R.secs, outs: [3, 3], warned: false, side: 0 }); R.quarters.push([0, 0]); say.push({ text: 'Half-time', stop: true, half: true }); return kickOff(R, R.opened); }
  if (R.goals[0] !== R.goals[1]) R.over = true; else overtime(R, R.plays % 2, say);
}
/** The clock ran out between plays. */
export function timeUp(R) { const say = []; if (R.clock <= 0 && !R.extra && !R.over && !R.ot && R.mode !== 'try' && R.mode !== 'two') quarterEnd(R, say); return say; }

/** Overtime: a turn each from the 25 of the other side. From the third round on it is one two-point try each. */
function overtime(R, first, say) { say.push({ text: 'Overtime!', stop: true }); while (R.quarters.length < 5) R.quarters.push([0, 0]); R.ot = { n: 1, first, k: 0 }; R.outs = [1, 1]; R.side = 0; series(R); }
function series(R) { const O = R.ot, t = O.k ? other(O.first) : O.first; if (O.n >= 3) Object.assign(R, { off: t, mode: 'two', at: TRY, line: 100, down: 1, run: false }); else drive(R, t, 75); }
function endSeries(R, say) {
  const O = R.ot; R.run = false; if (O.k === 0) { O.k = 1; return series(R); } if (R.goals[0] !== R.goals[1]) { R.over = true; return; }
  O.n++; O.k = 0; O.first = other(O.first); if (O.n <= 3) R.outs = [1, 1]; say.push({ text: O.n >= 3 ? `Overtime ${O.n}: one two-point try each` : `Overtime ${O.n}`, stop: true }); series(R);
}
