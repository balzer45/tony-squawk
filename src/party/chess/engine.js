import { validMove } from './rules.js';
export const workerURL = new URL('../../../data/stockfish/stockfish-17.1-lite-single-03e3232.js', import.meta.url);
export function parseInfo(line) {
  const score = /\bscore (cp|mate) (-?\d+)\b/.exec(line);
  if (!line.startsWith('info depth ') || !score) return null;
  return { depth: Number(line.split(' ')[2]), rank: Number(/\bmultipv (\d+)/.exec(line)?.[1] || 1),
    type: score[1], value: Number(score[2]), pv: (line.split(' pv ')[1] || '').split(' ').filter(validMove) };
}
export function formatEval({ type, value }) {
  return type === 'mate' ? (value < 0 ? '-' : '') + 'M' + Math.abs(value) : (value > 0 ? '+' : '') + (value / 100).toFixed(2);
}
const limit = (n, lo, hi) => Number.isInteger(n) ? Math.max(lo, Math.min(n, hi)) : lo;
const aborted = () => new DOMException('Search cancelled', 'AbortError');
export class Engine {
  constructor(worker = new Worker(workerURL)) {
    this.worker = worker; this.queue = [];
    worker.onmessage = e => { for (const line of String(e.data).split(/\r?\n/)) this.read(line.trim()); };
    worker.onerror = () => this.dispose(new Error('Engine failed to load'));
    this.watch(45000);
    worker.postMessage('uci');
  }
  watch(ms) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.dispose(new Error('Engine timed out')), ms);
  }
  search(position, { skill = 10, depth = 10, movetime = 800, multiPV = 1, info } = {}) {
    if (this.closed) return Promise.reject(this.closed);
    if (!/^(startpos|fen [prnbqkPRNBQK1-8/]+ [wb] [KQkq-]+ ([a-h][36]|-) \d+ \d+)( moves( [a-h][1-8][a-h][1-8][qrbn]?)+)?$/.test(position))
      return Promise.reject(new Error('Invalid position'));
    return new Promise((resolve, reject) => {
      this.queue.push({ position, skill, depth, movetime, multiPV, info, resolve, reject });
      this.pump();
    });
  }
  pump() {
    if (!this.ready || this.current || !this.queue.length || this.closed) return;
    const j = this.current = this.queue.shift(), ms = limit(j.movetime, 10, 60000);
    this.watch(ms + 10000);
    for (const command of ['setoption name Skill Level value ' + limit(j.skill, 0, 20),
      'setoption name MultiPV value ' + limit(j.multiPV, 1, 10), 'position ' + j.position,
      'go depth ' + limit(j.depth, 1, 60) + ' movetime ' + ms]) this.worker.postMessage(command);
  }
  read(line) {
    if (this.closed) return;
    if (line === 'uciok') return this.worker.postMessage('isready');
    if (line === 'readyok' && !this.ready) { clearTimeout(this.timer); this.ready = true; this.pump(); return; }
    const j = this.current;
    if (!j) return;
    if (line.startsWith('bestmove ')) {
      clearTimeout(this.timer);
      const move = line.split(' ')[1];
      if (validMove(move)) j.resolve(move); else j.reject(new Error('No engine move'));
      this.current = null; this.pump();
    } else if (!j.stopped && j.info) { const data = parseInfo(line); if (data) j.info(data); }
  }
  cancel() {
    for (const job of this.queue.splice(0)) job.reject(aborted());
    const j = this.current;
    // Drain the old bestmove before starting the next search.
    if (j && !j.stopped) { j.stopped = true; j.reject(aborted()); this.watch(5000); this.worker.postMessage('stop'); }
  }
  dispose(error = aborted()) {
    if (this.closed) return;
    this.closed = error; clearTimeout(this.timer);
    this.current?.reject(error);
    for (const job of this.queue.splice(0)) job.reject(error);
    this.worker.terminate();
  }
}
