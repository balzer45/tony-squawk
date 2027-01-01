// Post-game analysis, eval bar math, move classification, Coach notes, SVG eval graph,
// phase breakdowns, estimated Game Rating, and CAPS-style Accuracy %. Pure JS (no DOM).
import { lookupOpening } from './openings.js';
import { Match } from './rules.js';

export const BADGES = {
  brilliant:  { label: 'Brilliant',  mark: '!!', color: '#26c2a3' },
  great:      { label: 'Great',      mark: '!',  color: '#5c8bb0' },
  best:       { label: 'Best',       mark: '★',  color: '#81b64c' },
  excellent:  { label: 'Excellent',  mark: '✓',  color: '#96bc4b' },
  good:       { label: 'Good',       mark: '',   color: '#96af8b' },
  book:       { label: 'Book',       mark: '📖', color: '#a88865' },
  inaccuracy: { label: 'Inaccuracy', mark: '?!', color: '#f7c631' },
  mistake:    { label: 'Mistake',    mark: '?',  color: '#e58f2a' },
  miss:       { label: 'Miss',       mark: '×',  color: '#ee6a59' },
  blunder:    { label: 'Blunder',    mark: '??', color: '#ca3431' },
};

const MATE_CP = 10000;
const PIECE_VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Convert a UCI score (from side-to-move's view) into White-perspective centipawns. */
export function toWhiteCp(score, turn) {
  if (!score) return 0;
  const raw = score.type === 'mate'
    ? (score.value > 0 ? MATE_CP - Math.min(99, score.value) * 10 : -MATE_CP + Math.min(99, -score.value) * 10)
    : score.value;
  return turn === 'w' ? raw : -raw;
}

/** Chess.com-style logistic win probability (0..100) from centipawns. */
export function winPercent(cp) {
  const clamped = Math.max(-1000, Math.min(1000, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
}

/** Eval bar height percentage (0..100) representing White's advantage. */
export function evalBarPercent(score, turn = 'w') {
  if (!score) return 50;
  if (score.type === 'mate') {
    const whiteWins = turn === 'w' ? score.value > 0 : score.value < 0;
    return whiteWins ? 100 : 0;
  }
  const cp = toWhiteCp(score, turn);
  return Math.max(4, Math.min(96, winPercent(cp)));
}

/** Format a White-perspective eval score for the eval bar badge. */
export function formatWhiteEval(score, turn = 'w') {
  if (!score) return '0.0';
  if (score.type === 'mate') {
    const val = turn === 'w' ? score.value : -score.value;
    return (val < 0 ? '-' : '') + 'M' + Math.abs(val);
  }
  const cp = toWhiteCp(score, turn);
  if (Math.abs(cp) < 5) return '0.0';
  return (cp > 0 ? '+' : '') + (cp / 100).toFixed(1);
}

/** Per-move Accuracy % (0..100) from win-percentage loss (0..100). */
export function moveAccuracy(winLoss) {
  const loss = Math.max(0, winLoss);
  const acc = 103.1668 * Math.exp(-0.04354 * loss) - 3.1669;
  return Math.max(0, Math.min(100, acc));
}

/** Estimate a Chess.com-style Game Rating from accuracy % and baseline rating. */
export function estimateGameRating(accuracy, baseElo = 1500) {
  const acc = Math.max(0, Math.min(100, Number(accuracy) || 0));
  const delta = (acc - 72) * 28;
  return Math.max(200, Math.min(3200, Math.round((baseElo + delta) / 50) * 50));
}

/** Compute non-pawn material on the board for a side ('w' or 'b'). */
function nonPawnMaterial(game, color) {
  return game.board().flat().reduce((sum, p) => {
    if (!p || p.color !== color || p.type === 'p' || p.type === 'k') return sum;
    return sum + PIECE_VAL[p.type];
  }, 0);
}

/** Determine game phase ('opening' | 'middlegame' | 'endgame') at a ply. */
export function gamePhaseAt(game, ply, isBook = false) {
  if (isBook || ply <= 10) return 'opening';
  const wm = nonPawnMaterial(game, 'w');
  const bm = nonPawnMaterial(game, 'b');
  if (wm <= 13 && bm <= 13) return 'endgame';
  return 'middlegame';
}

/**
 * Classify a single played move given win% before & after (both from the mover's perspective).
 * Optionally accepts bestUci, playedUci, secondWin, isBook, and isSacrifice.
 */
export function classifyMove({ winBefore, winAfter, playedUci, bestUci, secondWin, isBook = false, isSacrifice = false }) {
  if (isBook) return { key: 'book', loss: 0, acc: 100 };
  const loss = Math.max(0, winBefore - winAfter);
  const isBest = !!(playedUci && bestUci && playedUci === bestUci);

  if (isBest || loss <= 0.05) {
    if (isSacrifice && winAfter >= 48) return { key: 'brilliant', loss, acc: 100 };
    if (typeof secondWin === 'number' && winBefore - secondWin >= 12) return { key: 'great', loss, acc: 100 };
    return { key: 'best', loss, acc: moveAccuracy(loss) };
  }
  if (loss <= 2) return { key: 'excellent', loss, acc: moveAccuracy(loss) };
  if (loss <= 5) return { key: 'good', loss, acc: moveAccuracy(loss) };
  if (loss <= 10) return { key: 'inaccuracy', loss, acc: moveAccuracy(loss) };
  if (winBefore >= 65 && loss >= 15 && winAfter >= 40) return { key: 'miss', loss, acc: moveAccuracy(loss) };
  if (loss <= 20) return { key: 'mistake', loss, acc: moveAccuracy(loss) };
  return { key: 'blunder', loss, acc: moveAccuracy(loss) };
}

/** Generate concise Chess.com-style Coach commentary for a reviewed move. */
export function coachNote(entry) {
  if (!entry) return '';
  const evalStr = formatWhiteEval(entry.scoreAfter, entry.turnAfter);
  const best = entry.bestMove && entry.bestMove !== entry.playedUci ? entry.bestMove : null;
  switch (entry.key) {
    case 'book':
      return entry.opening ? `Book move in the ${entry.opening.name} (${entry.opening.eco}).` : 'A standard opening book move.';
    case 'brilliant':
      return `${entry.san} is a brilliant sacrifice that keeps the advantage (${evalStr})!`;
    case 'great':
      return `${entry.san} was the only strong move here — great find (${evalStr}).`;
    case 'best':
      return `${entry.san} is the engine's top choice (${evalStr}).`;
    case 'excellent':
      return `${entry.san} is an excellent move (${evalStr}).`;
    case 'good':
      return `${entry.san} is a solid move, though ${best || 'another line'} was slightly stronger.`;
    case 'inaccuracy':
      return `${entry.san} is a slight inaccuracy (${evalStr}).${best ? ` ${best} was sharper.` : ''}`;
    case 'mistake':
      return `${entry.san} is a mistake (${evalStr}).${best ? ` ${best} kept things much better.` : ''}`;
    case 'miss':
      return `${entry.san} missed a big chance.${best ? ` ${best} was winning more cleanly.` : ''}`;
    case 'blunder':
      return `${entry.san} is a blunder that swings the game (${evalStr}).${best ? ` Try ${best} instead.` : ''}`;
    default:
      return `${entry.san} (${evalStr}).`;
  }
}

/** Aggregate per-side accuracy %, estimated rating, phase accuracies, key moments, and badge counts. */
export function summarizeReview(entries, baseElo = 1500) {
  const mkSide = () => ({
    accuracy: 100,
    rating: baseElo,
    counts: {},
    total: 0,
    phases: { opening: null, middlegame: null, endgame: null },
  });
  const out = { w: mkSide(), b: mkSide(), keyMoments: [] };
  const sums = { w: 0, b: 0 };
  const phaseSums = { w: { opening: [0, 0], middlegame: [0, 0], endgame: [0, 0] }, b: { opening: [0, 0], middlegame: [0, 0], endgame: [0, 0] } };

  for (const e of entries) {
    const s = out[e.color];
    if (!s) continue;
    s.total++;
    sums[e.color] += e.acc;
    s.counts[e.key] = (s.counts[e.key] || 0) + 1;
    if (e.phase && phaseSums[e.color][e.phase]) {
      phaseSums[e.color][e.phase][0] += e.acc;
      phaseSums[e.color][e.phase][1]++;
    }
    if (['inaccuracy', 'mistake', 'miss', 'blunder'].includes(e.key)) {
      out.keyMoments.push(e.ply);
    }
  }
  for (const c of ['w', 'b']) {
    out[c].accuracy = out[c].total ? Math.round((sums[c] / out[c].total) * 10) / 10 : 100;
    out[c].rating = estimateGameRating(out[c].accuracy, baseElo);
    for (const ph of ['opening', 'middlegame', 'endgame']) {
      const [sum, cnt] = phaseSums[c][ph];
      out[c].phases[ph] = cnt ? Math.round(sum / cnt) : null;
    }
  }
  return out;
}

/** Build a clickable Chess.com-style SVG evaluation graph (0..100 win% for White over time). */
export function evalGraphSVG(entries, activePly = null) {
  if (!entries?.length) return '';
  const W = 280, H = 56;
  const pts = [[0, H / 2]];
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const whiteWin = e.scoreAfter ? evalBarPercent(e.scoreAfter, e.turnAfter) : 50;
    const x = ((i + 1) / entries.length) * W;
    const y = H - (whiteWin / 100) * H;
    pts.push([x, y]);
  }
  const area = `M0,${H} ` + pts.map(([x, y]) => `L${x.toFixed(1)},${y.toFixed(1)}`).join(' ') + ` L${W},${H} Z`;
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const dots = entries.map((e, i) => {
    if (!['brilliant', 'mistake', 'blunder', 'miss'].includes(e.key)) return '';
    const [x, y] = pts[i + 1];
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="${BADGES[e.key].color}" stroke="#1c122b" stroke-width="0.7"/>`;
  }).join('');
  const head = activePly !== null && activePly >= 0 && activePly <= entries.length
    ? `<line x1="${((activePly / entries.length) * W).toFixed(1)}" y1="0" x2="${((activePly / entries.length) * W).toFixed(1)}" y2="${H}" stroke="#ff8fb1" stroke-width="1.4"/>`
    : '';
  return `<svg class="evalGraph" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Evaluation graph over the game">
    <rect width="${W}" height="${H}" fill="#261a36"/>
    <path d="${area}" fill="#fff4df"/>
    <line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" stroke="#8f7aa6" stroke-width="0.7" stroke-dasharray="3 3"/>
    <path d="${line}" fill="none" stroke="#ff8fb1" stroke-width="1.3"/>
    ${dots}${head}
  </svg>`;
}

/**
 * Sweep every position in a Match with Stockfish and return per-ply review entries + summary.
 * Uses MultiPV 2 so "Great" moves can be detected cleanly.
 */
export async function reviewMatch(match, engine, { depth = 8, movetime = 220, baseElo = 1500, onProgress, isCancelled } = {}) {
  const totalPlies = match.moves.length;
  const positions = ['fen ' + match.start];
  const ucis = [];
  const tempMatch = new Match(match.start);
  const snapshots = [{ turn: tempMatch.turn, material: { w: nonPawnMaterial(tempMatch.game, 'w'), b: nonPawnMaterial(tempMatch.game, 'b') } }];

  for (const m of match.moves) {
    const u = m.from + m.to + (m.promotion || '');
    ucis.push(u);
    tempMatch.play(u);
    positions.push('fen ' + match.start + ' moves ' + ucis.join(' '));
    snapshots.push({
      turn: tempMatch.turn,
      material: { w: nonPawnMaterial(tempMatch.game, 'w'), b: nonPawnMaterial(tempMatch.game, 'b') },
      phaseGame: new Match(tempMatch.fen).game,
    });
  }

  const evals = [];
  for (let i = 0; i < positions.length; i++) {
    if (isCancelled?.()) throw new DOMException('Review cancelled', 'AbortError');
    const turn = snapshots[i].turn;
    const lines = {};
    let bestMove = null;
    if (i < totalPlies || !match.game.isCheckmate()) {
      try {
        bestMove = await engine.search(positions[i], {
          skill: 20, depth, movetime, multiPV: 2,
          info: (d) => { lines[d.rank] = d; },
        });
      } catch (e) {
        if (e?.name === 'AbortError' || isCancelled?.()) throw e;
        bestMove = null;
      }
    }
    const pv1 = lines[1] || null;
    const pv2 = lines[2] || null;
    evals.push({ turn, bestMove, score: pv1 ? { type: pv1.type, value: pv1.value } : null, pv2: pv2 ? { type: pv2.type, value: pv2.value } : null });
    onProgress?.(i + 1, positions.length);
  }

  const entries = [];
  for (let i = 0; i < totalPlies; i++) {
    const m = match.moves[i];
    const before = evals[i];
    const after = evals[i + 1];
    const opening = lookupOpening(match.moves.slice(0, i + 1));
    const isBook = !!(opening && opening.line.split(' ').length >= i + 1);
    const whiteBefore = toWhiteCp(before.score, before.turn);
    const whiteAfter = toWhiteCp(after.score, after.turn);
    const winBefore = m.color === 'w' ? winPercent(whiteBefore) : 100 - winPercent(whiteBefore);
    const winAfter = m.color === 'w' ? winPercent(whiteAfter) : 100 - winPercent(whiteAfter);
    const secondWin = before.pv2
      ? (m.color === 'w' ? winPercent(toWhiteCp(before.pv2, before.turn)) : 100 - winPercent(toWhiteCp(before.pv2, before.turn)))
      : undefined;
    const playedUci = m.from + m.to + (m.promotion || '');
    const matDiffBefore = snapshots[i].material[m.color] - snapshots[i].material[m.color === 'w' ? 'b' : 'w'];
    const matDiffAfter = snapshots[i + 1].material[m.color] - snapshots[i + 1].material[m.color === 'w' ? 'b' : 'w'];
    const isSacrifice = matDiffAfter < matDiffBefore && !m.captured;
    const cls = classifyMove({ winBefore, winAfter, playedUci, bestUci: before.bestMove, secondWin, isBook, isSacrifice });
    const phase = gamePhaseAt(snapshots[i + 1].phaseGame, i + 1, isBook);
    const entry = {
      ply: i + 1,
      san: m.san,
      color: m.color,
      playedUci,
      bestMove: before.bestMove,
      scoreAfter: after.score,
      turnAfter: after.turn,
      winBefore,
      winAfter,
      opening,
      phase,
      ...cls,
    };
    entry.coach = coachNote(entry);
    entries.push(entry);
  }
  return { entries, summary: summarizeReview(entries, baseElo), evals };
}
