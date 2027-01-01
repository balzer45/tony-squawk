// Tony Squawk flamingo bot personalities mapped to Stockfish Skill Level, depth, and movetime.
export const BOT_PERSONALITIES = [
  {
    id: 'hatchling',
    name: 'Pip the Hatchling',
    short: 'Hatchling',
    elo: '~500',
    blurb: 'Still figuring out which leg to stand on. Loves shiny pawns.',
    skill: 1,
    depth: 3,
    movetime: 250,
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
    id: 'fledgling',
    name: 'Coraline',
    short: 'Fledgling',
    elo: '~1050',
    blurb: 'Quick, fearless, and always eyeing a sneaky diagonal.',
    skill: 5,
    depth: 6,
    movetime: 450,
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
    id: 'pro',
    name: 'Captain Shrimpy',
    short: 'Flock Pro',
    elo: '~1650',
    blurb: 'Solid club player. Punishes hanging pieces without blinking.',
    skill: 10,
    depth: 10,
    movetime: 800,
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
    id: 'apex',
    name: 'Grand Mingo',
    short: 'Apex Mingo',
    elo: '~2600+',
    blurb: 'Unblinking Stockfish fury in pink feathers.',
    skill: 18,
    depth: 14,
    movetime: 1400,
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
