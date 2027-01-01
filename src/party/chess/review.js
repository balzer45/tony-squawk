// Post-game analysis, eval bar math, move classification, and CAPS-style Accuracy %. Pure JS (no DOM).
export const BADGES = {
  brilliant: { label: 'Brilliant', mark: '!!', color: '#26c2a3' },
  great:     { label: 'Great',     mark: '!',  color: '#5c8bb0' },
  best:      { label: 'Best',      mark: '★',  color: '#81b64c' },
  excellent: { label: 'Excellent', mark: '✓',  color: '#96bc4b' },
  good:      { label: 'Good',      mark: '',   color: '#96af8b' },
  inaccuracy:{ label: 'Inaccuracy',mark: '?!', color: '#f7c631' },
  mistake:   { label: 'Mistake',   mark: '?',  color: '#e58f2a' },
  miss:      { label: 'Miss',      mark: '×',  color: '#ee6a59' },
  blunder:   { label: 'Blunder',   mark: '??', color: '#ca3431' },
};

const MATE_CP = 10000;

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

/**
 * Classify a single played move given win% before & after (both from the mover's perspective).
 * Optionally accepts bestUci, playedUci, and secondWin (runner-up line's win% for mover).
 */
export function classifyMove({ winBefore, winAfter, playedUci, bestUci, secondWin, isSacrifice = false }) {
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

/** Aggregate per-side accuracy % and badge counts from reviewed ply records. */
export function summarizeReview(entries) {
  const out = {
    w: { accuracy: 100, counts: {}, total: 0 },
    b: { accuracy: 100, counts: {}, total: 0 },
  };
  const sums = { w: 0, b: 0 };
  for (const e of entries) {
    const s = out[e.color];
    if (!s) continue;
    s.total++;
    sums[e.color] += e.acc;
    s.counts[e.key] = (s.counts[e.key] || 0) + 1;
  }
  for (const c of ['w', 'b']) {
    out[c].accuracy = out[c].total ? Math.round((sums[c] / out[c].total) * 10) / 10 : 100;
  }
  return out;
}

/**
 * Sweep every position in a Match with Stockfish and return per-ply review entries + summary.
 * Uses MultiPV 2 so "Great" moves can be detected cleanly.
 */
export async function reviewMatch(match, engine, { depth = 8, movetime = 220, onProgress, isCancelled } = {}) {
  const totalPlies = match.moves.length;
  const positions = ['fen ' + match.start];
  const ucis = [];
  for (const m of match.moves) {
    const u = m.from + m.to + (m.promotion || '');
    ucis.push(u);
    positions.push('fen ' + match.start + ' moves ' + ucis.join(' '));
  }

  const evals = [];
  for (let i = 0; i < positions.length; i++) {
    if (isCancelled?.()) throw new DOMException('Review cancelled', 'AbortError');
    const turn = i % 2 === 0 ? match.start.split(' ')[1] : (match.start.split(' ')[1] === 'w' ? 'b' : 'w');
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
    const whiteBefore = toWhiteCp(before.score, before.turn);
    const whiteAfter = toWhiteCp(after.score, after.turn);
    const winBefore = m.color === 'w' ? winPercent(whiteBefore) : 100 - winPercent(whiteBefore);
    const winAfter = m.color === 'w' ? winPercent(whiteAfter) : 100 - winPercent(whiteAfter);
    const secondWin = before.pv2
      ? (m.color === 'w' ? winPercent(toWhiteCp(before.pv2, before.turn)) : 100 - winPercent(toWhiteCp(before.pv2, before.turn)))
      : undefined;
    const playedUci = m.from + m.to + (m.promotion || '');
    const cls = classifyMove({ winBefore, winAfter, playedUci, bestUci: before.bestMove, secondWin });
    entries.push({
      ply: i + 1,
      san: m.san,
      color: m.color,
      playedUci,
      bestMove: before.bestMove,
      scoreAfter: after.score,
      turnAfter: after.turn,
      winBefore,
      winAfter,
      ...cls,
    });
  }
  return { entries, summary: summarizeReview(entries), evals };
}
