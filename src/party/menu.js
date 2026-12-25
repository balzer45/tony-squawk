// Party mode screens: lobby, game picker, rules card, scores and the final podium. main.js owns the page; this file only asks it for things.
import { HANG } from '../hangout/hang.js';
import { TEAM_NAMES } from './teams.js';
import { randomSeedName } from '../core/rng.js';
import { humanEntrant, lookOfPlayer } from '../game/Campaign.js';
import { createSeason } from './seasonMenu.js';
import { LineupStage, PodiumStage } from '../render/Stage.js';
import { ord } from '../ui/HUD.js';
import { GAMES } from './games.js';
import { KINDS, KIND_IDS, grouped } from './kinds.js';
import { STAT_NAMES } from './stats.js';
import { MODES, MODE_IDS, TWISTS, twistsFor } from './opsModes.js';
import { MAPS, MAP_IDS } from './opsMaps.js';
import { createLoadouts } from './loadout.js';
import { FLOCKS, RARE } from './royale.js';
import { ALL_IDS, LEVELS, armsNow, finishGame, gameOf, gameOpen, gamesFor, lengthsFor, lineup, needWord, newCup, nextGame, nextGames, shutWord, tooFew, partsFitted, pickGames, seatPlayers, standings } from './cup.js';
import { PartySession } from './PartySession.js';
import { tally } from './PartyHUD.js';
import { HEADS, padWords } from '../input/pads.js';
import { VIEWS } from './hoopsCam.js';
import { jobWord, levelOf, rollDone } from './rollLevels.js';
import { crewFor, crewWord, openCrew } from './opsCrew.js';
import { armsOf, setupOf, setupPick, setupRows, sheetHTML } from './setups.js';
import { createSides, firstSides, seatBirds, sidesHere } from './sides.js';
import { DEAL } from './hoopsGame.js';
import { CLUBS } from './hoopsTeams.js';
import { optRow } from '../ui/picker.js';
import { createBoard } from '../board/menu.js';

/** What each control is called on a pad and on both halves of the keyboard. */
const KEYS = {
  steerRun: ['Steer. You never stop running', 'Left stick', 'W A S D', 'Arrows'], boing: ['Bounce higher: press as you land', 'Cross', 'Space', 'Right Shift'], bonk: ['Bonk', 'Cross, Square or R2', 'Space or E', 'Right Shift or .'], countUp: ['One more', 'Cross or up', 'Space or W', 'Right Shift or up arrow'], countDown: ['One less', 'Circle or down', 'Left Shift or S', 'Enter or down arrow'],
  pumpUp: ['Pump', 'Cross', 'Space', 'Right Shift'], knot: ['Tie it off', 'Circle or R1', 'Left Shift', 'Enter'], quick: ['Press at the right moment', 'Any button', 'Space, E or Left Shift', 'Right Shift, . or Enter'], dropSlab: ['Drop the slab', 'Cross', 'Space', 'Right Shift'],
  secret: ['Your secret arrow', 'D-pad', 'W A S D', 'Arrows'], grab: ['In the dark, fox only: grab a bird', 'Any button', 'Space, E or Left Shift', 'Right Shift, . or Enter'],
  move: ['Move', 'Left stick', 'W A S D', 'Arrows'], roll: ['Roll', 'Left stick', 'W A S D', 'Arrows'], steer: ['Steer the glide', 'Left stick', 'W A S D', 'Arrows'],
  jump: ['Jump', 'Cross', 'Space', 'Right Shift'], glide: ['Glide', 'Hold Cross', 'Hold Space', 'Hold Right Shift'], launch: ['Launch', 'Cross at the lip', 'Space', 'Right Shift'], soar: ['Steer. Up dives, down climbs', 'Left stick', 'W A S D', 'Arrows'], flap: ['Flap your wings for height', 'Circle or R1', 'Left Shift', 'Enter'], drop: ['Fold your wings and fall. Again opens them', 'Cross', 'Space', 'Right Shift'],
  look: ['Look around', 'Right stick', 'Follows you', 'Follows you'], light: ['Light hit, chains up to three', 'Square or R2', 'E', '.'], heavy: ['Heavy blow, breaks guards', 'Triangle', 'C', 'M'], block: ['Block, or parry at the last instant', 'L2', 'Q', ','], dodge: ['Dodge', 'Circle or R1', 'Left Shift', 'Enter'], dive: ['Jump, then hit to dive', 'Cross', 'Space', 'Right Shift'],
  fieldMove: ['Move, aim a pitch, place yourself at bat', 'Left stick', 'W A S D', 'Arrows'], swing: ['Swing. Hold up for a fly, down for a grounder', 'Cross', 'Space', 'Right Shift'], pitch: ['Pitch: fast, curve, slow', 'Cross, Square, Triangle', 'Space, Left Shift, C', 'Right Shift, Enter, M'], throws: ['Throw to a base', 'Circle 1st, Triangle 2nd, Square 3rd, Cross home', 'Space picks the best base', 'Right Shift picks the best base'], runOn: ['Run for the next base', 'Hold Cross', 'Hold Space', 'Hold Right Shift'],
  sights: ['Aim down sights', 'L2', 'Q', ','], reload: ['Reload', 'Square', 'R', 'Backspace'], streak: ['Call in a killstreak', 'L1 or D-pad up', 'F', '/'], sidearm: ['Sidearm', 'Triangle', 'C', 'M'], grenade: ['Grenade', 'R1', 'G', ']'], nextGun: ['Change loadout', 'D-pad left or right', 'T', '['], crouch: ['Crouch, or slide at a sprint', 'Circle', 'Left Shift', 'Enter'], prone: ['Go prone', 'Hold Circle', 'Hold Left Shift', 'Hold Enter'], peck: ['Peck', 'R3', 'Pad only', 'Pad only'],
  leap: ['Jump. In the air: leave the goose, open or fold your wings', 'Cross', 'Space', 'Right Shift'], pickUp: ['Swap for the gun at your feet, or reload', 'Square', 'R', 'Backspace'], otherGun: ['Your other gun', 'Triangle', 'C', 'M'], snack: ['Eat a shrimp cocktail to heal', 'L1', 'F', '/'], bigMap: ['Open or close the map', 'D-pad left or right', 'T', '['],
  sprint: ['Sprint, while your breath lasts', 'Hold R2', 'Hold Q', 'Hold ,'], jogOn: ['Sprint until you stop', 'Click the left stick', 'Hold Q', 'Hold ,'],
  dash: ['Dash', 'Circle or R1', 'Left Shift', 'Enter'], aim: ['Aim', 'Right stick', 'A D turns', 'Left Right turns'], fire: ['Fire', 'R2', 'E', '.'],
  spot: ['Aim your float', 'Left stick', 'W A S D', 'Arrows'], cast: ['Cast, and hook a bite', 'Cross', 'Space', 'Right Shift'], reel: ['Reel. Let go when it pulls', 'Hold Cross', 'Hold Space', 'Hold Right Shift'],
  stroll: ['Walk', 'Left stick', 'W A S D', 'Arrows'], lookAbout: ['Look around', 'Right stick', 'Follows you', 'Follows you'], use: ['Talk, open, fish', 'Square', 'E', '.'], dance: ['Dance', 'Triangle', 'C', 'M'], fishOff: ['Put the rod away', 'Circle', 'Left Shift', 'Enter'],
  aimGolf: ['Aim', 'Left stick', 'A D', 'Left and right arrows'], swingGolf: ['Swing: start, power, clean hit', 'Cross, Square or R2, three presses', 'Space, three presses', 'Right Shift, three presses'], spinGolf: ['Backspin or topspin, during the swing', 'Left stick down or up', 'S or W', 'Down or up arrow'], clubGolf: ['Change club', 'L1 and R1', 'W and S', 'Up and down arrows'], superGolf: ['Power shot', 'Triangle', 'E', '.'], viewGolf: ['Look from above', 'Hold L2', 'Hold Q', 'Hold ,'], shoot: ['Shoot: hold, let go at the top. Tap for a fake', 'Square', 'Space', 'Right Shift'], passBall: ['Pass, or ask for the ball', 'Cross', 'E', '.'], courtPass: ['On the court: pass, or steal', 'Cross passes, Square steals', 'E', '.'], jumpBall: ['Jump to block or rebound. Steal', 'Triangle jumps, Square steals', 'Space jumps, E steals', 'Right Shift jumps, . steals'], dribble: ['Dribble move past somebody', 'Circle, or flick the right stick', 'Left Shift', 'Enter'], lob: ['Lob for an alley-oop', 'L1', 'F', '/'], guard: ['Guard close. With the ball: shield it', 'Hold L2', 'Hold G', 'Hold ]'], courtDribble: ['On the court: dribble past somebody', 'Circle', 'Left Shift', 'Enter'], charge: ['Without the ball: dash, and knock it loose', 'Circle or R1', 'Left Shift', 'Enter'],
  courtView: ['Change the camera', 'D-pad up', 'V', 'N'],
  nbaShoot: ['Shoot: hold, let go in the green. Dunks have a green too. Tap for a pump fake', 'Square', 'Space', 'Right Shift'], nbaStick: ['Shoot with the stick: pull back and let go, or push up in rhythm', 'Hold the right stick away from the hoop', 'Hold Left Shift and that way', 'Hold Enter and that way'], nbaDribble: ['Dribble moves: crossover, between the legs, behind the back, hesitation, in and out, step back. Roll it for a spin', 'Flick the right stick. With R2 for the big ones', 'Left Shift and a direction', 'Enter and a direction'],
  nbaGather: ['Driving in: lay-up, scoop, reverse, floater, euro step, hop step, spin', 'Hold the right stick. Tap Square to hop, twice to spin', 'Left Shift and a direction', 'Enter and a direction'], nbaPost: ['Back to the hoop, and shield the ball. Hooks, fades and fakes on the stick', 'Hold L2', 'Hold G', 'Hold ]'], nbaFoot: ['In the post: drop step, hop or step back', 'Left stick and tap Square', 'A direction and tap Space', 'A direction and tap Right Shift'],
  nbaIn: ['Throw-in: you are the one getting it. Run free, then call for the ball', 'Cross, or Triangle for a high one. Square: be another bird', 'E, or F for a high one. Space: be another bird', '., or / for a high one. Right Shift: be another bird'],
  nbaPass: ['Pass. Your bird throws it flat, bounced or high, whichever is safest. Hold for a give and go: let go to get it back', 'Cross', 'E', '.'], nbaBounce: ['Bounce pass. Twice: wrap pass. Hold: a friend cuts, let go to throw', 'Circle', 'R', 'Backspace'], nbaLob: ['Lob. Twice: alley-oop. Hold: skip pass', 'Triangle', 'F', '/'], nbaTricks: ['Off the glass to yourself. Fake pass', 'Square and Triangle. Triangle and Circle', 'Space and F. R and F', 'Right Shift and /. Backspace and /'], nbaIcon: ['Pick who gets the pass. Without the ball: pick whom you play, also while a friend has it. Your bird picks the right pass, never a lob, and the icons go away with it', 'R1 for on and off, then the button shown. Hold R1 and flick the right stick: no-look pass', 'Tap G for on and off, then the key shown', 'Tap ] for on and off, then the key shown'],
  nbaPlay: ['Call a play, then pick one', 'L1', 'T', '['], nbaScreen: ['Call for a screen. Let go and your friend rolls', 'Hold L1', 'Hold T', 'Hold ['], nbaRoll: ['During the screen: roll or pop out, other side', 'R1, click the left stick', 'Pad only', 'Pad only'], nbaSteal: ['Steal. Hold: foul on purpose', 'Square', 'E', '.'], nbaBlock: ['Block, rebound', 'Triangle', 'Space', 'Right Shift'], nbaSwap: ['Play the bird nearest the ball', 'Cross', 'R', 'Backspace'],
  nbaHands: ['Wings up: a better contest, but slower feet', 'Hold the right stick up or down', 'Left Shift and W or S', 'Enter and up or down'], nbaGuard: ['Low, between the ball and the hoop. The closer, the harder the shot. Boxes out under the hoop', 'Hold L2', 'Hold G', 'Hold ]'], nbaCut: ['Cut the dribbler off. With R2 alone: lunge', 'L2 and flick the right stick', 'G, Left Shift and a direction', '], Enter and a direction'], nbaCharge: ['Take a charge. In attack without the ball: set a screen', 'Hold Circle', 'Defence: hold F. Attack: hold R', 'Defence: hold /. Attack: hold Backspace'],
  nbaDouble: ['Double-team. Tap, then a friend\'s button: that friend', 'Hold L1', 'Hold T', 'Hold ['], nbaCoach: ['Coach: how to attack, how to defend, man to man or zone. Again for the next, D-pad right goes back', 'D-pad left', 'C', 'M'], nbaTight: ['Coach: rebounds or get back, tight or loose', 'D-pad right', 'Pad only', 'Pad only'], nbaBench: ['Coach\'s board: timeout and substitutions. Up and down pick a row, left and right change it', 'D-pad down', 'In a timeout: W A S D', 'In a timeout: arrows'], nbaRest: ['Timeout, with the ball', 'touchpad', 'Hold C', 'Hold M'],
  decaRun: ['Run: hammer it, as fast as you can', 'Cross', 'Space', 'Right Shift'], decaAct: ['Jump, plant, throw, lean. Pass a height', 'Square, or any trigger', 'E', '.'], decaStick: ['Spin the discus. Steer in the 1500 metres', 'Left stick', 'W A S D', 'Arrows'], decaSkip: ['Ready, or on to the next event', 'Cross', 'Space', 'Right Shift'],
  flootMove: ['Run. On defense your bird follows the play until you steer it', 'Left stick', 'W A S D', 'Arrows'], flootPick: ['Pick a play, snap the ball. On defense: be another bird', 'Stick and Cross', 'W S and Space', 'Up, down and Right Shift'],
  flootThrow: ['Throw to the bird under that button. Tap: lob. Hold: bullet. Steer to lead it. L2, G or ] throws it away', 'Cross, Square, Circle, Triangle, L1', 'Space, R, Left Shift, C, F', 'Right Shift, Backspace, Enter, M, /'], flootRun: ['With the ball: stiff arm, dive or slide, spin, hurdle, pitch back. Right stick: juke', 'Cross, Square, Circle, Triangle, L1', 'Space, R, Left Shift, C, F', 'Right Shift, Backspace, Enter, M, /'],
  flootHit: ['Dive tackle, big hit, jump. The same buttons get you off a blocker', 'Square, Circle, Triangle', 'R, Left Shift, C', 'Backspace, Enter, M'], flootKick: ['Kick: start, power, aim. Under a kick: wave for a fair catch', 'Cross three times. Triangle', 'Space three times. C', 'Right Shift three times. M'],
  arrows: ['Hit an arrow', 'D-pad or face buttons', 'W A S D', 'Arrows'],
};
export const controlsTable = (id, families = ['sony']) => `<div class="scroll"><table><tr><th></th>${families.map((f) => `<th>${families.length > 1 ? HEADS[f] : 'Controller'}</th>`).join('')}<th>WASD keys</th><th>Arrow keys</th></tr>${(id === 'hang' ? HANG : GAMES[id]).keys.map((k) => (k[0] === '#' ? `<tr><th colspan="9">${k.slice(1)}</th></tr>` : `<tr>${[KEYS[k][0], ...families.map((f) => padWords(KEYS[k][1], f)), ...KEYS[k].slice(2)].map((c) => `<td>${c}</td>`).join('')}</tr>`)).join('')}</table></div>`;

/** Rows for pickOne, here and on a LAN. */
export const levelRows = (off = '') => LEVELS.map((l, i) => [i, l.name, ['Gentle rivals, a little less prize money', 'A fair fight', 'They play to win, for a third more prize money', 'Only the people here'][i], { off: l.off ? off : '' }]);
export const flockRows = () => Object.entries(FLOCKS).map(([n, name]) => [+n, name]);
const TITLES = { mode: 'Mode', map: 'Map', twist: 'Twist' };
/** Beak Ops: its modes, maps or twists. mode: the one being played, because not every twist suits every mode. */
export const opsRows = (k, mode) => [['any', 'Surprise me', 'Something different every match'], ...{ mode: MODE_IDS.map((m) => [m, MODES[m].name, MODES[m].blurb]), map: MAP_IDS.map((m) => [m, MAPS[m].name, MAPS[m].blurb, { see: `map:${m}` }]), twist: twistsFor(mode).map((t) => [t, TWISTS[t].name, TWISTS[t].word || 'Play it straight']) }[k]];
/** O: the choices, as stored. A twist that does not suit the mode is dropped. */
const OFF = LEVELS.findIndex((l) => l.off);
export const opsPick = (O, k, mode) => ({ title: TITLES[k], rows: () => opsRows(k, mode()), now: () => O[k], set: (v) => { O[k] = v; if (O.twist !== 'any' && MODES[O.mode] && !twistsFor(O.mode).includes(O.twist)) O.twist = 'none'; } });

export function createParty(ctx) {
  const { show, pickOne, hide, btn, item, esc, money, audio, hud, kit, padText, settings, savePrefs, seats } = ctx;
  const P = (settings.party = { players: 1, level: 1, games: 5, own: true, ...settings.party }); let cup = null, field = null, shown = null, away = null;   // away: playing from a hangout { crew, name, back }
  const opt = (n, v, k, two) => optRow(n, v, k, undefined, two), save = () => ctx.save();
  const O = (P.ops = { mode: 'tdm', map: 'any', twist: 'none', ...P.ops }), loadouts = createLoadouts(ctx), R = (P.royale = { flock: 1, ...P.royale });
  const every = () => gamesFor(P, save()), ofKind = (k) => (KINDS[k] ? every().filter((id) => KINDS[k][2].includes(id)) : every()), pool = () => { const L = ofKind(P.kind); return L.length ? L : every(); }, count = () => { const L = lengthsFor(pool()); return L.find((n) => n >= P.games) ?? L.at(-1); }, fresh = () => pickGames(count(), randomSeedName(), pool());
  const looks = () => Array.from({ length: P.players }, (_, i) => lookOfPlayer(save().players[i]));

  /** What is still shut, and how to open it. */
  const more = () => { const N = nextGames(save()); return N ? `<p class="hint">Playing the campaign opens more minigames. Win ${esc(N.boss)} for the next ${N.games}.</p>` : ''; };
  function lobby() {
    ctx.state('menu'); ctx.crew(P.players); cup = null; const S = ctx.stage(); if (S instanceof LineupStage) S.show(looks()); else ctx.setStage(new LineupStage(looks()));
    const turn = (k, title, rows, now = () => P[k]) => () => pickOne({ title, rows, now, set: (v) => { P[k] = v; savePrefs(); if (k === 'players') { seat(); ctx.crew(v); ctx.stage().show(looks()); } } });
    show(() => [`<section class="card mid tall"><h2>Party</h2><p>${LEVELS[P.level].off ? (P.players > 1 ? `Just the ${['two', 'three', 'four'][P.players - 2]} of you` : 'Just you') : 'Six flamingos'}, ${pool().length === 1 ? 'one minigame' : `${pool().length} minigames`}. You play as your garage bird, and your racing upgrades come with you.</p>${more()}<div class="stack">${btn('Start party', 'go', undefined, 'main')}${btn('Flamingo party: the board game', 'board', undefined, 'alt')}${btn('Play one minigame', 'pick', undefined, 'alt')}
      ${opt('Players', P.players, 'players')}<p class="pads">${padText()}</p>${opt('Computer rivals', LEVELS[P.level].name, 'level')}${opt('Kind of minigames', ofKind(P.kind).length ? KINDS[P.kind]?.[0] ?? 'All kinds' : 'All kinds', 'kind')}${opt('How many', count() === pool().length ? `All ${count()}` : count(), 'games')}${opt('Upgrades', P.own ? 'Your own' : 'Same for everyone', 'own', true)}</div>
      <h3>Your flamingos</h3><div class="stack">${Array.from({ length: P.players }, (_, i) => { const p = save().players[i]; return item(esc(p.name), `${partsFitted(p)} upgrades fitted, ${money(p.bucks)}`, 'Garage', 'garage', i); }).join('')}${btn('Beak Ops loadouts', 'kits')}${btn('Controllers', 'seats')}${btn('Back', 'back')}</div></section>`,
    { kits: () => loadouts.open(0, P.players, lobby), go: () => begin(fresh()), pick, board: () => board.open(), players: turn('players', 'Players', () => ctx.crewRows(4)), kind: turn('kind', 'Kind of minigames', () => [['all', 'All kinds', `${every().length} minigames`], ...KIND_IDS.map((k) => { const n = ofKind(k).length; return [k, KINDS[k][0], `${KINDS[k][1]}. ${n} open`, { off: n ? '' : 'None of these for now' }]; })], () => (KINDS[P.kind] && ofKind(P.kind).length ? P.kind : 'all')), games: turn('games', 'How many', () => lengthsFor(pool()).map((n) => [n, n === pool().length ? n > 1 ? `All ${n}` : 'The only one' : `${n} minigames`, n === pool().length ? 'The whole evening' : '']), count), level: turn('level', 'Computer rivals', () => levelRows()), own: turn('own', 'Upgrades', () => [[true], [false]]), garage: (i) => ctx.garage(+i, P.players, lobby), seats: () => seats(lobby), back: ctx.menu }], 'party');
  }
  const seat = () => { if (!away) seatPlayers(save(), P.players); ctx.persist(); }, crew = () => away?.crew ?? P.players;
  /** A lone player in a hangout still gets rivals in the games that need somebody to beat. */
  const level = (id) => (away && tooFew(id, away.crew, P.level) ? 1 : P.level);
  /** The board game keeps its own cards; this file only lends it the table. */
  const board = createBoard({ ...ctx, prefs: P, keys: controlsTable, levelRows, looks, seat: () => seat(), lobby: () => lobby() });
  function leave() { audio.still = false; if (cup?.season) { cup = null; return season.office(); } if (!away) return lobby(); const { back } = away; away = null; cup = null; back(); }
  /** One game from a hangout's arcade, then straight back. */
  function visit(id, players, name, back) { ctx.cards(); away = { crew: players, name, back }; ctx.crew(players); begin([id]); }
  function open() { away = null; ctx.ensureSave(); ctx.cards(); seat(); lobby(); }
  /** A card with minigames in their groups. The tabs show one group at a time. off(id): why it cannot be played now, or nothing. */
  let tab = 'all';
  function choose({ title, note = '', ids, off = () => '', one, back, state }) {
    const G = grouped(ids), what = (id) => GAMES[id].tag ?? (GAMES[id].teams ? 'Two teams' : typeof GAMES[id].camera === 'string' ? 'Split screen' : 'Shared screen');
    show(() => { const at = G.some((g) => g[0] === tab) ? tab : 'all'; return [`<section class="card wide tall"><h2>${title}</h2>${note}<div class="tabs">${[['all', 'All'], ...G].map(([k, name]) => `<button data-do="tab" data-arg="${k}" aria-pressed="${k === at}">${name}</button>`).join('')}</div>${G.filter((g) => at === 'all' || g[0] === at).map(([k, name, L]) => `<h3>${name}</h3><p class="hint">${KINDS[k][1]}</p><div class="wares">${[...L].sort((a, b) => !!off(a) - !!off(b)).map((id) => { const no = off(id); return item(GAMES[id].name, no || what(id), no ? 'Locked' : 'Play', 'one', id, { off: !!no, see: `game:${id}` }); }).join('')}</div>`).join('')}<div class="stack" style="margin-top:14px">${btn('Back', 'back', undefined, 'main')}</div></section>`,
      { tab: (k) => { tab = k; ctx.redraw(); }, one: (id) => { if (!off(id)) one(id); }, back }]; }, state);
  }
  const pick = () => choose({ title: 'Pick a minigame', note: more(), ids: ALL_IDS, off: (id) => (!gameOpen(save(), id) ? shutWord(id) : tooFew(id, P.players, P.level) ? needWord(id) : ''), one: (id) => begin([id]), back: lobby, state: 'party-games' });
  /** A choice on the rules card. The arena behind the list changes as you choose. p: what pickOne needs. */
  const tune = (p) => pickOne({ ...p, set: (v) => { p.set(v); savePrefs(); begin([...cup.games], null, () => {}); }, back: rules });
  /** was: come back to the party you left for the loadout screen. then: which card to show over the arena. */
  function begin(games, was = null, then = rules) { if (was) { cup = was; return intro(then); } seat(); cup = newCup(save(), { players: crew(), level: level(games[0]), own: away ? true : P.own, arms: games.length === 1 ? armsOf(P, games[0]) : undefined }, games, randomSeedName()); intro(then); }

  /** Flamingsketball asks before every match who plays on which side, and whether you are the whole team or one bird. What you chose comes back next time. */
  const sides = createSides({ show, esc, btn, audio, kit, toast: ctx.toast, grab: ctx.grab }); let kept = [];
  const seated = (e, i, side) => ({ name: e.name, key: e.key, seat: i, side, lock: !!kept[i]?.lock, ready: false, birds: [e.name, e.name] });
  function sideUp() {
    const D = { ...DEAL, ...armsNow(cup)?.deal }, n = crew(), one = cup.games.length === 1, off = LEVELS[cup.rules.level].off, first = firstSides(n, D.sides === 'together', D.size);
    sidesHere(sides, { clubs: D.clubs.map((c) => ({ name: CLUBS[c].name, color: CLUBS[c].color, sub: '' })), folk: Array.from({ length: n }, (_, i) => { const e = humanEntrant(save(), i), was = kept[i]?.side; return seated(e, i, was === undefined || (was < 0 && !one) ? first[i] : was); }), max: D.size, idle: one && n > 1, both: off && n > 1 }, { back: () => rules(), start(V) {
      kept = V.folk.map((p) => ({ side: p.side, lock: p.lock })); const us = V.folk.filter((p) => p.side >= 0); if (us.length < cup.rules.players) { const arms = cup.arms; cup = newCup(save(), { ...cup.rules, players: us.length }, cup.games, cup.seed); cup.arms = arms; }
      field = lineup(save(), cup, us.map((p) => humanEntrant(save(), p.seat))); const A = armsNow(cup); cup.arms[cup.at] = { ...A, deal: { ...A?.deal, ...seatBirds(field, Object.fromEntries(V.folk.map((p) => [p.key, p])), D.size) } };
      const g = nextGame(cup); ctx.setSession(new PartySession(g.id, field, { seed: g.seed, skill: g.skill, extra: g.extra }, kit)); play();
    } });
  }
  /** Rules over a live view of the arena. Nothing moves until someone presses Play. */
  function intro(then = rules) {
    field = lineup(save(), cup); const g = nextGame(cup); ctx.setSession(new PartySession(g.id, field, { seed: g.seed, skill: g.skill, extra: g.extra }, kit)); then();
  }
  /** Season mode, behind its own button on the card of Flamingsketball. Quick play stays the first button. */
  const people = () => Array.from({ length: crew() }, (_, i) => humanEntrant(save(), i)), rivals = { name: () => LEVELS[P.level].off ? LEVELS[1].name : LEVELS[P.level].name, rows: () => levelRows('A season needs other clubs'), now: () => (LEVELS[P.level].off ? 1 : P.level), set: (v) => { P.level = v; savePrefs(); } };
  const season = createSeason({ show, pickOne, btn, item, esc, humans: people, files: ctx.files, adopt: ctx.adopt, toast: ctx.toast, level: rivals, leave: () => begin(['hoops']),
    scene() { ctx.state('menu'); if (!(ctx.stage() instanceof LineupStage)) ctx.setStage(new LineupStage(looks())); },
    kick(job) {
      const hs = people(), V0 = job.sides(hs, (i) => kept[i]), begin = (V) => {
        if (!job.alone || hs.length > 1) kept = V.folk.map((p) => ({ side: p.side, lock: p.lock })); const level = rivals.now(); cup = newCup(save(), { players: crew(), level, own: true }, ['hoops'], randomSeedName()); cup.season = true; const M = job.field(hs, LEVELS[level].skill, V.folk); field = M.birds; cup.arms = { 0: { deal: M.deal } }; tipOff();
      }; if (job.alone && hs.length < 2) begin(V0); else sidesHere(sides, V0, { back: () => season.office(), start: begin });
    } });
  const tipOff = () => { ctx.setSession(new PartySession('hoops', field, { seed: cup.seed, skill: LEVELS[cup.rules.level].skill, extra: cup.arms[0] }, kit)); play(); };
  function matchOver(sim) {
    const R = season.result(sim), pay = shown.rows.filter((r) => r.human >= 0);
    show(() => [`<section class="card mid tall"><h2>${R.title}</h2>${R.lines.map((t) => `<p>${esc(t)}</p>`).join('')}<div class="stack">${btn(R.back ?? 'Back to the club', 'back', undefined, 'main')}</div>${pay.map((r) => `<p class="purse"><span>${esc(r.name)}</span><b>+${money(r.paid)}</b>${r.levelUp ? `<span class="good">Level ${r.levelUp} reached</span>` : ''}</p>`).join('')}${sheetHTML(sim, esc)}</section>`, { back: leave }], 'season-result');
  }
  function rules() {
    ctx.state('menu'); const id = cup.games[cup.at], n = cup.games.length, A = armsNow(cup), G = gameOf(cup), ops = id === 'ops', isle = id === 'royale', one = ops && n === 1;
    show(() => [`<section class="card mid tall"><h2>${ops ? `${G.name}: ${G.title}` : G.name}</h2><p>${n > 1 ? `Game ${cup.at + 1} of ${n}. ` : ''}${G.blurb}</p>${ops && !one ? `<p>${G.place}${A.twist === 'none' ? '' : `. Twist: ${TWISTS[A.twist].name}`}</p>` : ''}<div class="stack">${btn('Play', 'play', undefined, 'main')}${away || one ? opt('Computer rivals', LEVELS[cup.rules.level].name, 'level') : ''}${one ? opt('Computers and teams', LEVELS[cup.rules.level].off ? 'Off' : crewWord(crewFor(O.crew, cup.rules.players, G.squad, G.teams), G.teams), 'mates') : ''}${one ? `${opt('Mode', `${G.title}${O.mode === 'any' ? ', by surprise' : ''}`, 'mode')}${opt('Map', `${G.place}${O.map === 'any' ? ', by surprise' : ''}`, 'map')}${opt('Twist', `${TWISTS[A.twist].name}${O.twist === 'any' ? ', by surprise' : ''}`, 'twist')}` : ''}${isle && n === 1 ? opt('Teams', FLOCKS[A.flock], 'flock') : ''}${n === 1 ? setupRows(P, id, crew()) : ''}${id === 'hoops' && n === 1 && !away ? btn('Season mode', 'season', undefined, 'alt') + btn('Career mode', 'career', undefined, 'alt') : ''}${id === 'hoops' ? opt('Camera', VIEWS[settings.court] ?? VIEWS.play, 'view', true) : ''}${ops ? btn('Loadouts and attachments', 'kits', undefined, 'alt') : ''}</div>${isle ? `<p>Touch chests and anything glowing to pick it up. Brighter colours are better guns: ${RARE.map(([n, c]) => `<b style="color:${c}">${n.toLowerCase()}</b>`).join(', ')}. Health does not come back by itself, so carry shrimp cocktails. If you fall early on, you get one second wind and drop back in.</p>` : ''}${ops ? `<p>Kills in one life earn killstreaks. When one is ready it says so on your screen: press ${kit.input.families().map((f) => padWords('L1', f)).join(' or ')}, or F or / on the keyboard, to call it in.</p>` : ''}
      <h3>Controls</h3>${controlsTable(id, kit.input.families())}<p>${cup.rules.own ? `Upgrades that help here: ${G.helps.map((k) => STAT_NAMES[k]).join(', ')}.` : 'Everyone has the same upgrades.'}</p><p class="pads">${padText()}</p><div class="row" style="margin-top:12px">${btn('Controllers', 'seats')}${btn(away ? `Back to ${esc(away.name)}` : 'Leave', 'back')}</div></section>`,
    { play: () => (id === 'hoops' ? sideUp() : play()), mates: () => openCrew(ctx, { O, now: () => { const X = gameOf(cup); return { names: Array.from({ length: cup.rules.players }, (_, i) => humanEntrant(save(), i).name), most: X.squad, teams: X.teams, off: !!LEVELS[cup.rules.level].off }; }, save: savePrefs, back: () => begin([...cup.games]) }), season: () => season.open('season'), career: () => season.open('career'), view: () => ctx.opt('court'), deal: (k) => tune(setupPick(P, id, k, crew())), flock: () => tune({ title: 'Teams', rows: flockRows, now: () => R.flock, set: (v) => { R.flock = v; } }), seats: () => seats(rules), ...Object.fromEntries(Object.keys(TITLES).map((k) => [k, () => tune(opsPick(O, k, () => armsNow(cup).mode))])), kits: () => loadouts.open(0, crew(), () => { begin([...cup.games], cup); }), back: leave, level: () => tune({ title: 'Computer rivals', rows: () => levelRows(away && tooFew(id, away.crew, OFF) ? 'This one needs somebody to beat' : ''), now: () => level(id), set: (v) => { P.level = v; } }) }], 'rules');
  }
  function play() { hide(); document.activeElement?.blur(); hud.msg = []; const id = cup.games[cup.at], tune = audio.nextSong(id === 'ops' || id === 'royale' ? 'thrash' : null); audio.still = id === 'danceOff'; hud.tune(null); ctx.state('race'); return tune; }
  function paused(note) {
    if (board.on) return board.paused(note); const G = gameOf(cup);
    show(() => [`<section class="card tall"><h2>Paused</h2>${ctx.coach.by ? `<p>By <b>${esc(ctx.coach.by)}</b></p>` : ''}${note ? `<p>${esc(note)}</p>` : ''}<div class="stack">${btn('Resume', 'resume', undefined, 'main')}${ctx.coach.rows()}${btn('Set up controllers', 'seats')}${btn(cup.season ? 'Restart the match' : 'Restart minigame', 'again')}${btn(cup.season ? 'Leave the match, it will not count' : away ? `Back to ${esc(away.name)}` : 'Leave party', 'quit')}</div><h3>${G.title ?? G.name}</h3>${controlsTable(cup.games[cup.at], kit.input.families())}<details><summary>Options</summary>${ctx.optionList()}</details><p class="pads">${padText()}</p></section>`,
    { ...ctx.coach.on(() => paused(note)), resume: ctx.resume, seats: () => seats(() => { ctx.state('paused'); paused(note); }), again: () => (cup.season ? tipOff() : intro()), quit: leave, opt: ctx.opt }], 'pause');
  }

  /** Called once the winner has had their dance. */
  function finished() {
    if (board.on) return board.finished(); const sim = ctx.session().sim; shown = finishGame(save(), cup, sim, field); shown.game = sim.game; shown.sim = sim; shown.roll = cup.games.length === 1 ? rollDone(save(), sim) : null; ctx.persist(); audio.still = false; const best = Math.min(...shown.rows.filter((r) => r.human >= 0).map((r) => r.rank)); audio.cheer(best === 1); ctx.state('results'); if (cup.season) matchOver(sim); else scores();
  }
  function scores() {
    const { rows, table, done, game, sim } = shown, multi = cup.games.length > 1, top = rows.filter((r) => r.rank === 1), solo = rows.length === 1, draw = !solo && top.length === rows.length, title = solo && !game.final ? 'Finished!' : game.final ? esc(game.final(sim)) : sim.clubs && !draw ? `The ${sim.clubs[sim.ranked[0].team].name} win!` : sim.flock > 1 && !draw ? `${sim.ranked.filter((b) => b.rank === 1).map((b) => esc(b.name)).join(', ')} win!` : draw ? 'A draw!' : game.teams ? (rows.every((r) => r.human >= 0) ? `${top.map((r) => esc(r.name)).join(' and ')} win${top.length > 1 ? '' : 's'}!` : top.some((r) => r.human >= 0) ? (rows.some((r) => r.human >= 0 && r.rank !== 1) ? `${TEAM_NAMES[sim.birds.find((b) => b.human === top.find((r) => r.human >= 0).human).team]} team wins!` : 'Your team wins!') : 'Rivals win') : top.length > 1 ? 'A tie at the top!' : `${esc(top[0].name)} wins!`;
    const pay = rows.filter((r) => r.human >= 0).sort((a, b) => a.human - b.human), word = game.survival ? (r) => (r.bird.out ? `${r.bird.outAt.toFixed(1)} s` : 'Survived') : (r) => tally(sim, r.bird);
    const R2 = shown.roll, stars = R2 ? `<p class="big">${R2.passed ? '★'.repeat(R2.stars) + '☆'.repeat(3 - R2.stars) : esc(jobWord(R2.level))}</p>${R2.passed && R2.stars < 3 ? `<p class="hint">One star for finishing, one for ${game.par} seconds or less, one for most of the shrimps.</p>` : ''}` : '';
    show(() => [`<section class="card mid tall"><h2>${title}</h2>${stars}<div class="stack" style="margin-bottom:14px">${multi ? btn(done ? 'Final podium' : 'Next minigame', 'next', undefined, 'main') : `${R2?.passed && R2.level.n < 49 ? btn(`Next: ${esc(levelOf(R2.level.n + 1).name)}`, 'level', undefined, 'main') : ''}${btn(R2 && !R2.passed ? 'Try again' : 'Play again', 'again', undefined, R2?.passed && R2.level.n < 49 ? '' : 'main')}${R2 ? btn('Choose a level', 'levels') : ''}`}<div class="row">${multi || away ? '' : btn('Pick another', 'pick', undefined, 'alt')}${btn(away ? `Back to ${esc(away.name)}` : multi && !done ? 'Leave party' : 'Party lobby', 'back')}</div></div>
      <div class="scroll"><table><tr><th>Pos</th><th>Flamingo</th><th>${game.survival || game.timed ? 'Result' : `Score`}</th>${multi ? '<th>Points</th><th>Total</th>' : ''}</tr>${rows.filter((r) => rows.length < 20 || r.rank <= 10 || !r.extra).map((r) => `<tr class="${r.human >= 0 ? 'me' : ''}"><td>${r.rank}</td><td>${esc(r.name)}</td><td>${word(r)}</td>${multi ? (r.extra ? '<td></td><td></td>' : `<td>+${r.points}</td><td>${table.find((t) => t.key === r.key).points}</td>`) : ''}</tr>`).join('')}</table></div>
      ${pay.map((r) => `<p class="purse"><span>${esc(r.name)}</span><b>+${money(r.paid)}</b>${r.bonus ? `<span>includes ${money(r.bonus)} party bonus</span>` : ''}${r.levelUp ? `<span class="good">Level ${r.levelUp} reached</span>` : ''}</p>`).join('')}${sheetHTML(sim, esc)}</section>`,
    { next: () => (done ? podium() : intro()), again: () => begin([...cup.games]), level: () => { setupOf(P, 'rollOut').level = shown.roll.level.n + 1; savePrefs(); begin(['rollOut']); }, levels: () => { begin(['rollOut']); tune(setupPick(P, 'rollOut', 'level', crew())); }, pick: () => { ctx.setStage(new LineupStage(looks())); ctx.state('menu'); pick(); }, back: leave }]);
  }
  function podium() {
    ctx.state('results'); const t = standings(cup, field), tie = t.length > 1 && t[1].points === t[0].points && t[1].wins === t[0].wins; ctx.setStage(new PodiumStage(t, 'salt', 'liquid')); audio.cheer(t[0].human >= 0);
    show(() => [`<section class="card mid tall"><h2>${t.length === 1 ? 'Party complete!' : tie ? `${esc(t[0].name)} and ${esc(t[1].name)} share it!` : `${esc(t[0].name)} wins the party!`}</h2><div class="stack" style="margin-bottom:14px">${btn('Party again', 'go', undefined, 'main')}<div class="row">${btn('Party lobby', 'lobby')}${btn('Main menu', 'back')}</div></div>
      <div class="scroll"><table><tr><th>Place</th><th>Flamingo</th><th>Wins</th><th>Points</th></tr>${t.map((r, i) => `<tr class="${r.human >= 0 ? 'me' : ''}"><td>${ord(i + 1)}</td><td>${esc(r.name)}</td><td>${r.wins}</td><td>${r.points}</td></tr>`).join('')}</table></div></section>`,
    { go: () => begin(fresh()), lobby, back: ctx.menu }]);
  }
  return { visit, choose, open, lobby, paused, finished, begin, board, rules: P, get cup() { return cup; } };
}
