import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Match, uci } from '../src/party/chess/rules.js';
import { Engine, workerURL, parseInfo, formatEval } from '../src/party/chess/engine.js';
import { squareAt, boardHTML } from '../src/party/chess/board.js';

function play(m, list) { for (const s of list.split(' ')) assert.ok(m.play(s), s); }
test('coordinates, flip, legal SAN and UCI with history', () => {
  for (let i=0;i<64;i++) assert.equal(squareAt(i,true), squareAt(63-i,false));
  assert.equal((boardHTML(false).match(/data-square/g)||[]).length,64);
  const m = new Match();
  assert.equal(m.legal().length,20);
  for (const bad of ['e2e5','e2e4q','e7e5','b1c3\nquit','e4',null]) assert.equal(m.play(bad),null);
  play(m,'e2e4 e7e5 g1f3');
  assert.equal(m.moves.at(-1).san,'Nf3');
  assert.ok(m.position.endsWith(' moves e2e4 e7e5 g1f3'));
  assert.match(m.game.pgn(),/1\. e4 e5 2\. Nf3/);
});
test('both castles and crossing an attacked square', () => {
  const m = new Match('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  play(m,'e1g1 e8c8');
  assert.deepEqual(m.moves.map(x=>x.san),['O-O','O-O-O']);
  assert.equal(m.game.get('d8').type,'r');
  assert.equal(new Match('k4r2/8/8/8/8/8/8/4K2R w K - 0 1').play('e1g1'),null);
});
test('en passant removes bypassed pawn, expires and respects pins', () => {
  const m = new Match(); play(m,'e2e4 a7a6 e4e5 d7d5 e5d6');
  assert.equal(m.game.get('d5'),undefined);
  const n = new Match(); play(n,'e2e4 a7a6 e4e5 d7d5 h2h3 a6a5');
  assert.equal(n.play('e5d6'),null);
  assert.equal(new Match('k3r3/8/8/3pP3/8/8/8/4K3 w - d6 0 2').play('e5d6'),null);
});
test('promotion requires a piece and supports underpromotion', () => {
  const m = new Match('7k/P7/8/8/8/8/8/4K3 w - - 0 1');
  assert.equal(m.play('a7a8'),null);
  assert.deepEqual(m.legal('a7').map(uci).sort(),['a7a8b','a7a8n','a7a8q','a7a8r']);
  assert.equal(m.play('a7a8n').san,'a8=N'); assert.match(m.result,/insufficient/);
});
test('stalemate, 50 moves, threefold and checkmate end play', () => {
  assert.match(new Match('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').result,/stalemate/);
  const n = new Match('7k/8/8/8/8/8/8/R3K3 w - - 99 51'); play(n,'a1a2'); assert.match(n.result,/50 moves/);
  const m = new Match(); play(m,'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8');
  assert.match(m.result,/repetition/); assert.equal(m.play('e2e4'),null);
  const g = new Match(); play(g,'f2f3 e7e5 g2g4 d8h4'); assert.match(g.result,/Black wins/);
});
test('UCI scores, mate signs and MultiPV', () => {
  const cp = parseInfo('info depth 12 seldepth 17 multipv 2 score cp -84 nodes 219 pv e2e4 d7d5');
  assert.deepEqual(cp,{depth:12,rank:2,type:'cp',value:-84,pv:['e2e4','d7d5']});
  assert.equal(formatEval(cp),'-0.84');
  assert.equal(formatEval(parseInfo('info depth 3 score mate -2 pv a2a1q')),'-M2');
  assert.equal(parseInfo('info string ready'),null);
});
test('handshake, limits, cancellation drain and disposal', async () => {
  const sent=[], w={postMessage:s=>sent.push(s),terminate:()=>sent.push('quit')};
  const engine=new Engine(w), emit=data=>w.onmessage({data});
  const a=engine.search('startpos',{depth:4,skill:22,multiPV:3,movetime:120});
  assert.deepEqual(sent,['uci']); emit('uciok'); emit('readyok');
  assert.deepEqual(sent.slice(1),['isready','setoption name Skill Level value 20','setoption name MultiPV value 3','position startpos','go depth 4 movetime 120']);
  engine.cancel(); await assert.rejects(a,{name:'AbortError'});
  const b=engine.search(new Match().position); assert.equal(sent.at(-1),'stop');
  emit('bestmove a2a3'); emit('bestmove e2e4 ponder e7e5'); assert.equal(await b,'e2e4');
  const c=engine.search('startpos'),d=engine.search('startpos'); engine.dispose();
  await assert.rejects(c); await assert.rejects(d); assert.equal(sent.at(-1),'quit');
});
test('worker ships beside a valid lite WASM with no shared memory requirement', () => {
  const js=readFileSync(workerURL,'utf8'),wasm=readFileSync(new URL(workerURL.href.replace(/js$/,'wasm')));
  assert.ok(!js.includes('SharedArrayBuffer')); assert.ok(WebAssembly.validate(wasm));
  assert.ok(wasm.length < 10*1024*1024);
});

test('real lite worker calculates legal moves with MultiPV on consecutive turns', {timeout:15000}, async () => {
  const { workerFixture } = await import('./chess-worker.mjs');
  const engine = new Engine(workerFixture()), match = new Match();
  try {
    for (let i=0;i<2;i++) {
      const ranks = new Set();
      const best = await engine.search(match.position, { skill:20, depth:5, multiPV:2, info:x=>ranks.add(x.rank) });
      assert.ok(match.play(best)); assert.ok(ranks.has(1) && ranks.has(2));
    }
  } finally { engine.dispose(); }
});

test('material counts the board including en passant and promotions', async () => {
  const { material } = await import('../src/party/chess/board.js');
  const m = new Match(); play(m,'e2e4 a7a6 e4e5 d7d5 e5d6');
  assert.deepEqual(material(m),{lead:1,taken:{w:['P'],b:[]}});
  const p = new Match('7k/P7/8/8/8/8/8/4K3 w - - 0 1'); play(p,'a7a8q');
  assert.equal(material(p).lead,9);
});

test('local table has a rules card and stays out of PartySim and network cups', async () => {
  const { TABLE_GAMES } = await import('../src/party/games.js');
  const { EVERY_ID } = await import('../src/party/cup.js');
  assert.equal(TABLE_GAMES.chess.name,'Chess');
  assert.equal(TABLE_GAMES.chess.how.length,3);
  assert.ok(!EVERY_ID.includes('chess'));
});

test('clock handles presets, increment, low-time warning, pause and flagging', async () => {
  const { Clock, TIME_CONTROLS, formatClock } = await import('../src/party/chess/clocks.js');
  assert.ok(TIME_CONTROLS.length >= 6);
  const free = new Clock('unlimited');
  assert.equal(free.active, false);
  assert.equal(free.format('w'), '∞');
  assert.deepEqual(free.tick(5000), { flagged: null, low: null });

  const c = new Clock('2+1');
  assert.equal(c.format('w'), '2:00');
  assert.deepEqual(c.tick(1000), { flagged: null, low: null }, 'does not run before first move');
  c.press('b'); // White played; clock starts for Black
  assert.equal(c.tick(110500).low, 'b');
  assert.equal(c.tick(1000).low, null, 'low warning fires once per player');
  assert.match(formatClock(c.time.b), /^0:0\d\.\d$/);
  c.press('w'); // Black gets +1s increment
  assert.equal(c.time.b, 9500);
  c.pause();
  assert.deepEqual(c.tick(5000), { flagged: null, low: null });
  c.resume();
  c.press('b');
  assert.equal(c.tick(20000).flagged, 'b');
  assert.equal(c.flagged, 'b');
  assert.equal(c.time.b, 0);
});

test('match undo and finish support takeback, resign, draw and timeout', () => {
  const m = new Match();
  play(m, 'e2e4 e7e5 g1f3');
  assert.equal(m.undo(2).length, 2);
  assert.equal(m.moves.length, 1);
  assert.equal(m.turn, 'b');
  m.finish('White wins on time');
  assert.equal(m.result, 'White wins on time');
  assert.equal(m.legal().length, 0);
  assert.equal(m.play('e7e5'), null);
  m.undo(1);
  assert.equal(m.result, '');
  assert.equal(m.moves.length, 0);
});

test('flamingo pieces render distinct SVGs and SVG capture strips', async () => {
  const { piece, capturesHTML } = await import('../src/party/chess/board.js');
  const seen = new Set();
  for (const type of 'pnbrqk') {
    const w = piece({ color: 'w', type });
    const b = piece({ color: 'b', type });
    assert.match(w, /<svg/);
    assert.match(b, /<svg/);
    assert.notEqual(w, b);
    assert.ok(!seen.has(w), `duplicate piece ${type}`);
    seen.add(w);
  }
  const knight = piece({ color: 'w', type: 'n' });
  assert.match(knight, /<circle/, 'knight flamingo has eye');
  const m = new Match(); play(m, 'e2e4 d7d5 e4d5');
  const html = capturesHTML(m, 'w');
  assert.match(html, /class="cap"/);
  assert.match(html, /\+1/);
});

test('review math: eval bar, win%, accuracy, move classification and summary', async () => {
  const { toWhiteCp, winPercent, evalBarPercent, formatWhiteEval, moveAccuracy, classifyMove, summarizeReview } = await import('../src/party/chess/review.js');
  assert.equal(toWhiteCp({ type: 'cp', value: 120 }, 'w'), 120);
  assert.equal(toWhiteCp({ type: 'cp', value: 120 }, 'b'), -120);
  assert.equal(evalBarPercent({ type: 'mate', value: 2 }, 'w'), 100);
  assert.equal(evalBarPercent({ type: 'mate', value: 2 }, 'b'), 0);
  assert.equal(formatWhiteEval({ type: 'mate', value: -3 }, 'w'), '-M3');
  assert.equal(formatWhiteEval({ type: 'cp', value: 150 }, 'b'), '-1.5');
  assert.ok(winPercent(0) > 49.9 && winPercent(0) < 50.1);
  assert.ok(winPercent(400) > winPercent(0));
  assert.equal(Math.round(moveAccuracy(0)), 100);
  assert.ok(moveAccuracy(25) < moveAccuracy(2));

  assert.equal(classifyMove({ winBefore: 55, winAfter: 55, playedUci: 'e2e4', bestUci: 'e2e4' }).key, 'best');
  assert.equal(classifyMove({ winBefore: 60, winAfter: 60, playedUci: 'e2e4', bestUci: 'e2e4', secondWin: 45 }).key, 'great');
  assert.equal(classifyMove({ winBefore: 55, winAfter: 54, playedUci: 'd2d4', bestUci: 'e2e4' }).key, 'excellent');
  assert.equal(classifyMove({ winBefore: 55, winAfter: 52, playedUci: 'c2c4', bestUci: 'e2e4' }).key, 'good');
  assert.equal(classifyMove({ winBefore: 55, winAfter: 48, playedUci: 'h2h3', bestUci: 'e2e4' }).key, 'inaccuracy');
  assert.equal(classifyMove({ winBefore: 55, winAfter: 40, playedUci: 'g2g4', bestUci: 'e2e4' }).key, 'mistake');
  assert.equal(classifyMove({ winBefore: 70, winAfter: 50, playedUci: 'a2a3', bestUci: 'e2e4' }).key, 'miss');
  assert.equal(classifyMove({ winBefore: 60, winAfter: 25, playedUci: 'f2f3', bestUci: 'e2e4' }).key, 'blunder');

  const sum = summarizeReview([
    { color: 'w', key: 'best', acc: 100 },
    { color: 'w', key: 'mistake', acc: 60 },
    { color: 'b', key: 'blunder', acc: 20 },
  ]);
  assert.equal(sum.w.accuracy, 80);
  assert.equal(sum.w.counts.mistake, 1);
  assert.equal(sum.b.accuracy, 20);
  assert.equal(sum.b.counts.blunder, 1);
});

test('reviewMatch sweeps positions with engine and arrowSVG computes coordinates', async () => {
  const { reviewMatch } = await import('../src/party/chess/review.js');
  const { arrowSVG } = await import('../src/party/chess/board.js');
  const svg = arrowSVG('e2', 'e4', false, '#ca3431');
  assert.match(svg, /class="hintArrow"/);
  assert.match(svg, /#ca3431/);
  assert.equal(arrowSVG('e2', 'e2', false), '');

  const m = new Match();
  play(m, 'e2e4 e7e5');
  const replies = [
    { best: 'e2e4', score: { type: 'cp', value: 30 } },
    { best: 'e7e5', score: { type: 'cp', value: -20 } },
    { best: 'g1f3', score: { type: 'cp', value: 25 } },
  ];
  let idx = 0;
  const stub = {
    async search(_pos, opts) {
      const r = replies[idx++];
      opts.info?.({ depth: 8, rank: 1, type: r.score.type, value: r.score.value, pv: [r.best] });
      return r.best;
    },
  };
  const prog = [];
  const res = await reviewMatch(m, stub, { onProgress: (d, t) => prog.push([d, t]) });
  assert.equal(res.entries.length, 2);
  assert.deepEqual(prog, [[1, 3], [2, 3], [3, 3]]);
  assert.equal(res.entries[0].key, 'best');
});

test('openings lookup returns deepest ECO match and handles deviations', async () => {
  const { lookupOpening } = await import('../src/party/chess/openings.js');
  assert.equal(lookupOpening([]), null);
  assert.equal(lookupOpening(['e2e4']).eco, 'B00');
  assert.equal(lookupOpening(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4']).name, 'Italian Game');
  assert.equal(lookupOpening(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5']).name, 'Giuoco Piano');
  assert.equal(lookupOpening(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4']).name, 'Ruy Lopez · Morphy Defense');
  assert.equal(lookupOpening(['a2a3']), null);
});

test('flamingo bot personalities match Lichess 8 Stockfish levels', async () => {
  const { BOT_PERSONALITIES, botLine } = await import('../src/party/chess/bots.js');
  assert.equal(BOT_PERSONALITIES.length, 8);
  const ids = new Set();
  for (let i = 0; i < BOT_PERSONALITIES.length; i++) {
    const b = BOT_PERSONALITIES[i];
    assert.equal(b.level, i + 1);
    assert.ok(!ids.has(b.id)); ids.add(b.id);
    assert.ok(b.skill >= 0 && b.skill <= 20);
    assert.ok(b.depth >= 1 && b.movetime >= 100);
    assert.ok(botLine(b, 'start').length > 0);
    assert.ok(botLine(b, 'check').length > 0);
  }
});

test('every tactical puzzle has a valid FEN, legal solution, and mate puzzles checkmate', async () => {
  const { PUZZLES } = await import('../src/party/chess/puzzles.js');
  assert.ok(PUZZLES.length >= 10);
  const ids = new Set();
  for (const p of PUZZLES) {
    assert.ok(!ids.has(p.id), `duplicate puzzle ${p.id}`); ids.add(p.id);
    const m = new Match(p.fen);
    assert.equal(m.result, '', `${p.id} starts already ended`);
    for (const mv of p.moves) {
      assert.ok(m.play(mv), `${p.id} illegal move ${mv}`);
    }
    if (p.theme.includes('Mate')) {
      assert.match(m.result, /checkmate/i, `${p.id} expected checkmate, got "${m.result}"`);
    }
  }
});

test('Lichess defaults, time control classification, coordinates toggle and 3D piece shading', async () => {
  const { classifyTimeControl } = await import('../src/party/chess/clocks.js');
  const { DEFAULT_PREFS } = await import('../src/party/chess/ui.js');
  const { piece } = await import('../src/party/chess/board.js');
  assert.equal(classifyTimeControl(0, 0), 'Unlimited');
  assert.equal(classifyTimeControl(60000, 0), 'Bullet');
  assert.equal(classifyTimeControl(180000, 2000), 'Blitz');
  assert.equal(classifyTimeControl(300000, 3000), 'Blitz');
  assert.equal(classifyTimeControl(600000, 0), 'Rapid');
  assert.equal(classifyTimeControl(1800000, 0), 'Classical');
  assert.deepEqual(DEFAULT_PREFS, {
    is3d: true,
    coords: true,
    showLegal: true,
    showLast: true,
    autoQueen: false,
    sound: true,
    confirm: true,
    side: 'r',
  });
  assert.equal((boardHTML(false, { coords: false }).match(/<b>/g) || []).length, 0);
  assert.match(piece({ color: 'w', type: 'n' }), /linearGradient/);
  assert.match(piece({ color: 'b', type: 'q' }), /linearGradient/);
});
