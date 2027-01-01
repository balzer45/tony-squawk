import { Chess } from './vendor/chess.js';
export const uci = m => m.from + m.to + (m.promotion || '');
export const validMove = s => typeof s === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(s);
export class Match {
  constructor(fen) { this.game = new Chess(fen); this.start = this.game.fen(); this.moves = []; this.outcome = ''; }
  get turn() { return this.game.turn(); }
  get fen() { return this.game.fen(); }
  get position() { return 'fen ' + this.start + (this.moves.length ? ' moves ' + this.moves.map(uci).join(' ') : ''); }
  get result() {
    if (this.outcome) return this.outcome;
    const g = this.game;
    if (g.isCheckmate()) return (this.turn === 'w' ? 'Black' : 'White') + ' wins by checkmate';
    if (g.isStalemate()) return 'Draw · stalemate';
    if (g.isThreefoldRepetition()) return 'Draw · repetition';
    if (g.isInsufficientMaterial()) return 'Draw · insufficient material';
    if (g.isDrawByFiftyMoves()) return 'Draw · 50 moves';
    return '';
  }
  legal(square) { return this.result ? [] : this.game.moves({ square, verbose: true }); }
  play(s) {
    if (this.outcome || !validMove(s)) return null;
    const m = this.legal(s.slice(0, 2)).find(move => uci(move) === s);
    if (!m) return null;
    const played = this.game.move(m);
    this.moves.push(played);
    return played;
  }
  finish(text) {
    if (!this.outcome && text) this.outcome = String(text);
    return this.result;
  }
  undo(count = 1) {
    const undone = [];
    for (let i = 0; i < count && this.moves.length; i++) {
      const m = this.game.undo();
      if (!m) break;
      this.moves.pop();
      undone.push(m);
    }
    if (undone.length) this.outcome = '';
    return undone;
  }
}
