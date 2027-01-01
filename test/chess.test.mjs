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
