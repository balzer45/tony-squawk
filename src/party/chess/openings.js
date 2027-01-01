// Compact ECO opening book matched by longest UCI move prefix. Pure JS (no DOM).
export const OPENINGS = [
  ['e2e4', 'B00', "King's Pawn Opening"],
  ['e2e4 e7e5', 'C20', 'Open Game'],
  ['e2e4 e7e5 g1f3', 'C40', "King's Knight Opening"],
  ['e2e4 e7e5 g1f3 b8c6', 'C44', 'Three/Four Knights Setup'],
  ['e2e4 e7e5 g1f3 b8c6 f1b5', 'C60', 'Ruy Lopez'],
  ['e2e4 e7e5 g1f3 b8c6 f1b5 a7a6', 'C65', 'Ruy Lopez · Morphy Defense'],
  ['e2e4 e7e5 g1f3 b8c6 f1b5 g8f6', 'C65', 'Ruy Lopez · Berlin Defense'],
  ['e2e4 e7e5 g1f3 b8c6 f1c4', 'C50', 'Italian Game'],
  ['e2e4 e7e5 g1f3 b8c6 f1c4 f8c5', 'C50', 'Giuoco Piano'],
  ['e2e4 e7e5 g1f3 b8c6 f1c4 g8f6', 'C55', 'Two Knights Defense'],
  ['e2e4 e7e5 g1f3 b8c6 d2d4', 'C45', 'Scotch Game'],
  ['e2e4 e7e5 g1f3 g8f6', 'C42', 'Petroff Defense'],
  ['e2e4 e7e5 g1f3 d7d6', 'C41', 'Philidor Defense'],
  ['e2e4 e7e5 f2f4', 'C30', "King's Gambit"],
  ['e2e4 e7e5 b1c3', 'C25', 'Vienna Game'],
  ['e2e4 e7e5 f1c4', 'C23', "Bishop's Opening"],
  ['e2e4 c7c5', 'B20', 'Sicilian Defense'],
  ['e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4', 'B50', 'Open Sicilian'],
  ['e2e4 c7c5 g1f3 b8c6', 'B30', 'Sicilian · Old Sicilian'],
  ['e2e4 c7c5 g1f3 e7e6', 'B40', 'Sicilian · Kan/Taimanov Setup'],
  ['e2e4 c7c5 c2c3', 'B22', 'Sicilian · Alapin Variation'],
  ['e2e4 c7c5 b1c3', 'B23', 'Closed Sicilian'],
  ['e2e4 e7e6', 'C00', 'French Defense'],
  ['e2e4 e7e6 d2d4 d7d5', 'C01', 'French Defense · Main Line'],
  ['e2e4 e7e6 d2d4 d7d5 e4e5', 'C02', 'French · Advance Variation'],
  ['e2e4 c7c6', 'B10', 'Caro-Kann Defense'],
  ['e2e4 c7c6 d2d4 d7d5', 'B12', 'Caro-Kann · Main Line'],
  ['e2e4 d7d5', 'B01', 'Scandinavian Defense'],
  ['e2e4 d7d6', 'B07', 'Pirc Defense'],
  ['e2e4 g7g6', 'B06', 'Modern Defense'],
  ['e2e4 g8f6', 'B02', 'Alekhine Defense'],
  ['d2d4', 'A40', "Queen's Pawn Opening"],
  ['d2d4 d7d5', 'D00', 'Closed Game'],
  ['d2d4 d7d5 c2c4', 'D06', "Queen's Gambit"],
  ['d2d4 d7d5 c2c4 e7e6', 'D30', "Queen's Gambit Declined"],
  ['d2d4 d7d5 c2c4 d5c4', 'D20', "Queen's Gambit Accepted"],
  ['d2d4 d7d5 c2c4 c7c6', 'D10', 'Slav Defense'],
  ['d2d4 d7d5 g1f3 g8f6 c1f4', 'D02', 'London System'],
  ['d2d4 g8f6', 'A45', 'Indian Game'],
  ['d2d4 g8f6 c2c4 e7e6 b1c3 f8b4', 'E20', 'Nimzo-Indian Defense'],
  ['d2d4 g8f6 c2c4 g7g6', 'E60', "King's Indian Defense"],
  ['d2d4 g8f6 c2c4 e7e6 g1f3 b7b6', 'E12', "Queen's Indian Defense"],
  ['d2d4 g8f6 g1f3 g7g6 c1f4', 'A48', 'London / Torre Indian'],
  ['d2d4 f7f5', 'A80', 'Dutch Defense'],
  ['c2c4', 'A10', 'English Opening'],
  ['c2c4 e7e5', 'A20', 'English · Reversed Sicilian'],
  ['g1f3', 'A04', 'Réti Opening'],
  ['g1f3 d7d5 c2c4', 'A09', 'Réti Gambit'],
  ['b2b3', 'A01', 'Nimzo-Larsen Attack'],
  ['f2f4', 'A02', "Bird's Opening"],
];

/** Return the deepest matching { eco, name, line } for a list of UCI move strings (or Match.moves). */
export function lookupOpening(moves) {
  if (!moves?.length) return null;
  const seq = moves.map((m) => (typeof m === 'string' ? m : m.from + m.to + (m.promotion || ''))).join(' ');
  let best = null;
  for (const [line, eco, name] of OPENINGS) {
    if (seq === line || seq.startsWith(line + ' ')) {
      if (!best || line.length > best.line.length) best = { eco, name, line };
    }
  }
  return best;
}
