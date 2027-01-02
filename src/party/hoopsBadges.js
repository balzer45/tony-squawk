// The book of badges for Flamingsketball: what each one is called, which skills it belongs to, what it does on the court, and how it grows. Plain data, no screen. Every other file reads its badges from here.
//   edges: what it changes in edge() of hoopsCoach.js; 1 is plain, under 1 is for things you want less of
//   grow(t, g): what a game adds. t: the line of a 48-minute game [games, min, pts, reb, ast, stl, blk, tov, fgm, fga, tpm, tpa, ftm, fta], g: the game
const close = (g) => (g.close ?? Math.abs(g.us - g.them)) < 7, two = (t) => t[8] - t[10];
export const BOOK = {
  // ---------- shooting
  deadeye: ['Deadeye', 'shoot', { cover: 0.72 }, 'A wing in your face bothers your shot less', 'Make shots', (t) => t[8] * 2],
  limitless: ['Limitless range', 'shoot', { deep: 1.25 }, 'A wider green on every three', 'Make threes', (t) => t[10] * 5],
  clutch: ['Clutch', 'shoot', { clutch: 1.3 }, 'A wider green in the last 40 seconds of a match', 'Score, above all in close games', (t, g) => t[2] * (close(g) ? 1.2 : 0.4)],
  spotup: ['Spot-up sniper', 'shoot', { catch: 1.2 }, 'A wider green with your feet set, right after a catch', 'Take threes and make them', (t) => t[10] * 4 + t[11] * 0.6],
  shifty: ['Shifty shooter', 'shoot', { dribble: 1.2 }, 'A wider green on jump shots off your own dribble', 'Make shots and keep the ball safe', (t) => t[8] * 2.2 - t[7] * 1.5],
  corner: ['Corner nester', 'shoot', { corner: 1.25 }, 'A wider green on threes from the corners', 'Make threes', (t) => t[10] * 5],
  mini: ['Mini marksman', 'shoot', { tall: 0.68 }, 'Defenders who are bigger than you bother your shot less', 'Make shots, above all from far out', (t) => t[8] + t[10] * 3],
  quickdraw: ['Quick draw', 'shoot', { quick: 1.14 }, 'The ball leaves your wing sooner on jump shots', 'Shoot a lot', (t) => t[9] * 1.1],
  // ---------- at the hoop
  poster: ['Posterizer', 'finish', { dunk: 1.35 }, 'More dunks over somebody, and a wider green on all of them', 'Score inside', (t) => two(t) * 2],
  touch: ['Soft touch', 'finish', { soft: 1.25 }, 'A wider green on everything soft around the hoop', 'Score inside', (t) => two(t) * 1.8],
  bully: ['Bully', 'finish', { push: 1.4 }, 'You move bodies with your back and your shoulder', 'Score inside and get to the line', (t) => two(t) + t[13] * 1.6],
  mixer: ['Lay-up mixer', 'finish', { fancy: 1.28 }, 'A wider green on scoops, reverses, euro steps and step-throughs', 'Score inside', (t) => two(t) * 2],
  floaty: ['Float game', 'finish', { float: 1.3 }, 'A wider green on floaters', 'Score inside without turning the ball over', (t) => two(t) * 2.2 - t[7]],
  aerial: ['Aerial artist', 'finish', { air: 1.4 }, 'Alley-oops and put-backs are harder to stop', 'Score inside and rebound', (t) => two(t) + t[3] * 0.8],
  contact: ['Through the contact', 'finish', { contact: 0.7 }, 'Bodies bother you less right at the hoop', 'Get to the line', (t) => t[13] * 2.6 + two(t) * 0.6],
  poet: ['Post poet', 'finish', { post: 1.25 }, 'A wider green on hooks and fades', 'Score inside the arc', (t) => two(t) * 2],
  // ---------- with the ball
  ankles: ['Ankle assassin', 'make', { break: 1.5 }, 'Defenders stumble and fall more often after your moves', 'Create for yourself and others', (t) => t[4] * 1.2 + t[2] * 0.3 - t[7] * 2],
  handles: ['Handles for days', 'make', { tire: 0.65 }, 'Dribble moves cost less breath and less of a burst', 'Play long minutes without losing the ball', (t) => t[1] * 0.35 - t[7] * 1.5],
  dimer: ['Dimer', 'make', { dime: 1.18, pass: 1.4 }, 'Friends shoot better off your passes', 'Pass to birds who score', (t) => t[4] * 2.4],
  unpluck: ['Unpluckable', 'make', { hold: 1.5 }, 'The ball is hard to steal from you', 'Keep the ball safe', (t) => (t[1] > 15 ? 14 - t[7] * 4 : 0)],
  outlet: ['Break starter', 'make', { outlet: 1.7 }, 'Long passes out of your own half fly faster and safer', 'Rebound and pass', (t) => t[3] * 0.8 + t[4] * 1.4],
  bailout: ['Bail-out artist', 'make', { bail: 1.7 }, 'Good passes out of the air and out of a crowd', 'Pass to birds who score', (t) => t[4] * 2.4],
  launch: ['Launch pad', 'make', { burst: 1.25 }, 'You keep your speed longer after a dribble move', 'Score, and get to the line', (t) => t[2] * 0.5 + t[13] * 0.8],
  needle: ['Needle threader', 'make', { thread: 1.3 }, 'Your passes are picked off less', 'Give assists without turning the ball over', (t) => t[4] * 2.6 - t[7] * 1.2],
  // ---------- defence
  glove: ['Glove', 'guard', { steal: 1.35 }, 'Your wing finds the ball more often', 'Steal the ball', (t) => t[5] * 8],
  reader: ['Interceptor', 'guard', { pick: 1.3 }, 'You reach passes that others only wave at', 'Steal the ball', (t) => t[5] * 7],
  anchor: ['Anchor', 'guard', { block: 1.4 }, 'You block more shots and dunks', 'Block shots', (t) => t[6] * 8],
  menace: ['Challenger', 'guard', { contest: 1.25, cut: 1.1 }, 'Your wing in a shooter\'s face counts for more', 'Steals, blocks and minutes', (t) => (t[5] + t[6]) * 3 + t[1] * 0.12],
  chase: ['Chase-down artist', 'guard', { chase: 1.45 }, 'You block shots and dunks from behind, on the run', 'Block and steal', (t) => t[6] * 6 + t[5] * 2.5],
  dodger: ['Screen dodger', 'guard', { slip: 1.6 }, 'Screens hold you up for less time', 'Play long minutes and steal the ball', (t) => t[1] * 0.2 + t[5] * 3],
  immovable: ['Immovable', 'guard', { brace: 1.45 }, 'Nobody backs you down or runs through your chest', 'Rebound, block and play long minutes', (t) => t[3] * 0.7 + t[6] * 2 + t[1] * 0.1],
  backstop: ['Backstop', 'guard', { rimwall: 1.3 }, 'Shots right at the hoop are harder with you there', 'Block shots and rebound', (t) => t[6] * 6 + t[3] * 0.5],
  // ---------- body and heart
  chaser: ['Rebound chaser', 'body', { board: 1.2 }, 'You reach rebounds from further away', 'Rebound', (t) => t[3] * 1.7],
  wall: ['Brick wall', 'body', { screen: 1.5 }, 'Whoever runs into your screen stays there', 'Rebound and play long minutes', (t) => t[1] * 0.16 + t[3] * 0.7],
  boxout: ['Box-out beast', 'body', { seal: 1.6 }, 'Rivals hardly ever get around your back under the hoop', 'Rebound', (t) => t[3] * 1.7],
  pogo: ['Pogo stick', 'body', { again: 1.6 }, 'After a tip you are up again before anybody else', 'Rebound and block', (t) => t[3] * 1.1 + t[6] * 3],
  engine: ['Diesel engine', 'body', { legs: 0.72 }, 'Your legs last longer', 'Play long minutes', (t) => t[1] * 0.38],
  second: ['Second wind', 'body', { pops: 1.6 }, 'Your bursts of speed come back sooner', 'Play long minutes and score', (t) => t[1] * 0.2 + t[2] * 0.25],
  hotblood: ['Hot blood', 'body', { warm: 1.3 }, 'Good plays fill your takeover meter faster', 'Do a bit of everything', (t) => t[2] * 0.25 + t[3] * 0.4 + t[4] * 0.5 + (t[5] + t[6]) * 1.5],
  lift: ['Floor lifter', 'body', { lift: 1.07 }, 'Everybody on your side shoots a little better while you are on the court', 'Win, and give assists', (t, g) => (g.won ? 9 : 1) + t[4] * 0.8],
};
export const LEVELS = ['Bronze', 'Silver', 'Gold', 'Hall of Fame', 'Legend'];
/** How strong a badge is at each level, next to the numbers above. */
export const TIERED = [0.5, 0.85, 1.2, 1.6, 2];
export const inGroup = (g) => Object.keys(BOOK).filter((id) => BOOK[id][1] === g);
/** What a badge does at a level, as a number for the screens: "18% wider". */
export const worthOf = (id, level) => Math.max(...Object.values(BOOK[id][2]).map((v) => Math.abs(v - 1))) * TIERED[level - 1];
