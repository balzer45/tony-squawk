// Lichess-style 8 Stockfish levels (1–8) paired with Tony Squawk flamingo personalities.
export const BOT_PERSONALITIES = [
  {
    id: 'lvl1', level: 1, name: 'Pip the Chick', short: 'Level 1', elo: '~800',
    blurb: 'Brand-new hatchling. Leaves a pawn or two behind while splashing around.',
    skill: 0, depth: 1, movetime: 150,
    lines: {
      start: ['Ooh, are we moving the little guys?', 'I promise I studied once.'],
      capture: ['Yoink!', 'Oooh, shiny!'],
      check: ['Beep boop, watch your king!'],
      drawDecline: ['No way, I am having fun!'],
      win: ['Wait... I won?!'],
      lose: ['Good game! Teach me that fork.'],
    },
  },
  {
    id: 'lvl2', level: 2, name: 'Pebble', short: 'Level 2', elo: '~1100',
    blurb: 'Spots simple captures and plays fast from the shallow end.',
    skill: 3, depth: 3, movetime: 250,
    lines: {
      start: ['Ready to wade in?', 'Try not to blunder!'],
      capture: ['Snatched!', 'Thanks for the snack.'],
      check: ['Careful there, check!'],
      drawDecline: ['Let us keep splashing!'],
      win: ['Flock power!'],
      lose: ['Nice one—rematch?'],
    },
  },
  {
    id: 'lvl3', level: 3, name: 'Coraline', short: 'Level 3', elo: '~1300',
    blurb: 'Quick, fearless, and always eyeing a sneaky diagonal.',
    skill: 6, depth: 5, movetime: 400,
    lines: {
      start: ['Keep your diagonals locked.', 'Ready for a quick splash?'],
      capture: ['Mine now.', 'Snatched off the perch.'],
      check: ['Check! Mind the breeze.'],
      drawDecline: ['Not yet—this lagoon is heating up.'],
      win: ['Clean beak, clean win.'],
      lose: ['Okay, that was sharp. Rematch?'],
    },
  },
  {
    id: 'lvl4', level: 4, name: 'Captain Shrimpy', short: 'Level 4', elo: '~1500',
    blurb: 'Balanced club player. Punishes hanging pieces without blinking.',
    skill: 9, depth: 7, movetime: 600,
    lines: {
      start: ['Let us see a clean opening.', 'No free shrimp today.'],
      capture: ['Tactical error noted.', 'Material is material.'],
      check: ['Check. Tightening the net.'],
      drawDecline: ['Still plenty of play left.'],
      win: ['A textbook flock victory.'],
      lose: ['Well played—you earned that one.'],
    },
  },
  {
    id: 'lvl5', level: 5, name: 'Sunny Plumage', short: 'Level 5', elo: '~1750',
    blurb: 'Loves active pieces, central control, and nasty forks.',
    skill: 12, depth: 9, movetime: 800,
    lines: {
      start: ['Show me your best plan.', 'Center first, always.'],
      capture: ['That square is mine.', 'One step closer.'],
      check: ['Check. Keep it together.'],
      drawDecline: ['I think I have the edge here.'],
      win: ['Smooth endgame.'],
      lose: ['Tough beat—respect.'],
    },
  },
  {
    id: 'lvl6', level: 6, name: 'Duchess Lagoon', short: 'Level 6', elo: '~2000',
    blurb: 'Sharp tactician with a mean attack on the castled king.',
    skill: 15, depth: 11, movetime: 1000,
    lines: {
      start: ['Mind your back rank.', 'A royal game awaits.'],
      capture: ['A costly slip.', 'Thank you kindly.'],
      check: ['Check. Nowhere to hide.'],
      drawDecline: ['The position is still sharp.'],
      win: ['Graceful finish.'],
      lose: ['You outplayed the crown.'],
    },
  },
  {
    id: 'lvl7', level: 7, name: 'Crimson Beak', short: 'Level 7', elo: '~2300',
    blurb: 'Relentless positional grinder. Almost never misses a tactic.',
    skill: 18, depth: 13, movetime: 1250,
    lines: {
      start: ['Stay accurate.', 'Let us test your prep.'],
      capture: ['Precision pays.', 'Another pawn falls.'],
      check: ['Check. Pressure rising.'],
      drawDecline: ['Play it out.'],
      win: ['Converted cleanly.'],
      lose: ['Impressive resistance.'],
    },
  },
  {
    id: 'lvl8', level: 8, name: 'Grand Mingo', short: 'Level 8', elo: '~2700+',
    blurb: 'Full-strength Stockfish fury in pink feathers.',
    skill: 20, depth: 15, movetime: 1600,
    lines: {
      start: ['Try to survive the middlegame.', 'Every tempo counts.'],
      capture: ['Calculated ten plies ago.', 'A small concession.'],
      check: ['Check. Feel the pressure.'],
      drawDecline: ['I decline. Play on.'],
      win: ['Precise. As expected.'],
      lose: ['Impossible... impressive game.'],
    },
  },
];

export function botLine(bot, event, pick = 0) {
  const list = bot?.lines?.[event];
  if (!list?.length) return '';
  return list[Math.abs(pick) % list.length];
}
