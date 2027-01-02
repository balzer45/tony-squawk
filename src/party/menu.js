// Party mode screens: lobby, game picker, rules card, scores and the final podium. main.js owns the page; this file only asks it for things.
import { TABLES, createRosterFiles } from './rosterFiles.js';
import { pauseCamera } from '../motor/cameraMenu.js';
import { pauseWheel } from '../motor/wheelMenu.js';
import { behindWheel, parked } from './careerFoe.js';
import { joinIn, settleUp } from './oldFriends.js';
import { waitWord } from '../net/pace.js';
import { park } from './park.js';
import { HANG } from '../hangout/hang.js';
import { TEAM_NAMES } from './teams.js';
import { randomSeedName } from '../core/rng.js';
import { humanEntrant, lookOfPlayer } from '../game/Campaign.js';
import { createSeason } from './seasonMenu.js';
import { createDials } from './dialMenu.js';
import { GRADES, GRADE_IDS, brains, cleanDials, gradeName, worth } from './hoopsSliders.js';
import { quickMatch } from './season.js';
import { createSport } from './sportMenu.js';
import { sportOf } from './sportKinds.js';
import { createChamp } from '../motor/champMenu.js';
import { createTour } from './tourMenu.js';
import { tourOf } from './tourKinds.js';
import { levelFor } from './sportLeague.js';
import { LineupStage, PodiumStage } from '../render/Stage.js';
import { ord } from '../ui/HUD.js';
import { GAMES, TABLE_GAMES } from './games.js';
import { openChess } from './chess/ui.js';
import { KINDS, KIND_IDS, grouped } from './kinds.js';
import { STAT_NAMES } from './stats.js';
import { MODES, MODE_IDS, TWISTS, twistsFor } from './opsModes.js';
import { MAPS, MAP_IDS } from './opsMaps.js';
import { createLoadouts } from './loadout.js';
import { FLOCKS, RARE } from './royale.js';
import { EVERY_ID, LEVELS, armsNow, finishGame, gameOf, gameOpen, gamesFor, lengthsFor, lineup, needWord, newCup, rivalsFor, nextGame, nextGames, shutWord, tooFew, partsFitted, pickGames, seatPlayers, standings } from './cup.js';
import { PartySession } from './PartySession.js';
import { tally } from './PartyHUD.js';
import { HEADS, padWords } from '../input/pads.js';
import { VIEWS } from './hoopsCam.js';
import { BOOTH, booths } from './booth.js';
import { jobWord, levelOf, rollDone } from './rollLevels.js';
import { crewFor, crewWord, openCrew } from './opsCrew.js';
import { SETUPS, armsOf, setupOf, setupPick, setupRows, sheetHTML, clubOfSetup, packOf } from './setups.js';
import { createSides, firstSides, seatBirds, sidesHere } from './sides.js';
import { DEAL } from './hoopsGame.js';
import { GYM, gymOf } from './hoopsGym.js';
import { optRow } from '../ui/picker.js';
import { createBoard } from '../board/menu.js';
import { createPhones } from './phones.js';


import { qrSVG } from '../ui/qr.js';
import { CROWD } from './gab.js';
import { createCarGarage } from '../motor/garageMenu.js';
import { ownTune } from '../audio/tunes.js';
import { PACK_PICK_COUNT, TEMPLATE_CSV, buildPack, deletePack, getPack, needsCategoryPick, persistPack, selectedCategoriesOf, syncCustomPacks } from './customPack.js';
import { createPackIO, voiceUiState } from './packIO.js';
import { AI_HERE, WEB_AI, askVoice } from '../ai/home.js';

/** What each control is called on a pad and on both halves of the keyboard. */
const KEYS = {
  jamPick: ['Pick a dunk before you take off: a tomahawk, or a direction for the others', 'Left stick', 'W A S D', 'Arrows'], jamGo: ['Take off at the line: hold. Slam it: let go in the green', 'Square or Cross', 'Space or E', 'Right Shift or .'], rackShot: ['Shoot: hold, and let go in the green', 'Square or Cross', 'Space or E', 'Right Shift or .'], steerRun: ['Steer. You never stop running', 'Left stick', 'W A S D', 'Arrows'], boing: ['Bounce higher: press as you land', 'Cross', 'Space', 'Right Shift'], bonk: ['Bonk', 'Cross, Square or R2', 'Space or E', 'Right Shift or .'], countUp: ['One more', 'Cross or up', 'Space or W', 'Right Shift or up arrow'], countDown: ['One less', 'Circle or down', 'Left Shift or S', 'Enter or down arrow'],
  pumpUp: ['Pump', 'Cross', 'Space', 'Right Shift'], knot: ['Tie it off', 'Circle or R1', 'Left Shift', 'Enter'], quick: ['Press at the right moment', 'Any button', 'Space, E or Left Shift', 'Right Shift, . or Enter'], dropSlab: ['Drop the slab', 'Cross', 'Space', 'Right Shift'],
  fakeArrow: ['Your secret arrow, and answers', 'D-pad', 'W A S D', 'Arrows'], fakePress: ['Count, hold, or say you have read it', 'Any button', 'Space, E or Left Shift', 'Right Shift, . or Enter'], fakeVote: ['Choose who to vote for, then vote', 'Left stick, then any button', 'A D, then Space', 'Arrows, then Right Shift'], secret: ['Your secret arrow', 'D-pad', 'W A S D', 'Arrows'], grab: ['In the dark, fox only: grab a bird', 'Any button', 'Space, E or Left Shift', 'Right Shift, . or Enter'],
  move: ['Move', 'Left stick', 'W A S D', 'Arrows'], roll: ['Roll', 'Left stick', 'W A S D', 'Arrows'], steer: ['Steer the glide', 'Left stick', 'W A S D', 'Arrows'],
  jump: ['Jump', 'Cross', 'Space', 'Right Shift'], glide: ['Glide', 'Hold Cross', 'Hold Space', 'Hold Right Shift'], launch: ['Launch', 'Cross at the lip', 'Space', 'Right Shift'], soar: ['Steer. Up dives, down climbs', 'Left stick', 'W A S D', 'Arrows'], flap: ['Flap your wings for height', 'Circle or R1', 'Left Shift', 'Enter'], drop: ['Fold your wings and fall. Again opens them', 'Cross', 'Space', 'Right Shift'],
  look: ['Look around', 'Right stick', 'Follows you', 'Follows you'], light: ['Light hit, chains up to three', 'Square or R2', 'E', '.'], heavy: ['Heavy blow, breaks guards', 'Triangle', 'C', 'M'], block: ['Block, or parry at the last instant', 'L2', 'Q', ','], dodge: ['Dodge', 'Circle or R1', 'Left Shift', 'Enter'], dive: ['Jump, then hit to dive', 'Cross', 'Space', 'Right Shift'],
  fieldMove: ['Move, aim a pitch, place yourself at bat', 'Left stick', 'W A S D', 'Arrows'], swing: ['Swing. Hold up for a fly, down for a grounder', 'Cross', 'Space', 'Right Shift'], pitch: ['Pitch: fast, curve, slow', 'Cross, Square, Triangle', 'Space, Left Shift, C', 'Right Shift, Enter, M'], throws: ['Throw to a base', 'Circle 1st, Triangle 2nd, Square 3rd, Cross home', 'Space picks the best base', 'Right Shift picks the best base'], runOn: ['Run for the next base', 'Hold Cross', 'Hold Space', 'Hold Right Shift'],
  sights: ['Aim down sights', 'L2', 'Q', ','], reload: ['Reload', 'Square', 'R', 'Backspace'], streak: ['Call in a killstreak', 'L1 or D-pad up', 'F', '/'], sidearm: ['Sidearm', 'Triangle', 'C', 'M'], grenade: ['Grenade', 'R1', 'G', ']'], nextGun: ['Change loadout', 'D-pad left or right', 'T', '['], crouch: ['Crouch, or slide at a sprint', 'Circle', 'Left Shift', 'Enter'], prone: ['Go prone', 'Hold Circle', 'Hold Left Shift', 'Hold Enter'], peck: ['Peck', 'R3', 'Pad only', 'Pad only'],
  leap: ['Jump. In the air: leave the goose, open or fold your wings', 'Cross', 'Space', 'Right Shift'], pickUp: ['Swap for the gun at your feet, or reload', 'Square', 'R', 'Backspace'], otherGun: ['Your other gun', 'Triangle', 'C', 'M'], snack: ['Eat a shrimp cocktail to heal', 'L1', 'F', '/'], bigMap: ['Open or close the map', 'D-pad left or right', 'T', '['],
  sprint: ['Sprint, while your breath lasts', 'Hold R2', 'Hold Q', 'Hold ,'], jogOn: ['Sprint until you stop', 'Click the left stick', 'Hold Q', 'Hold ,'],
  dash: ['Dash', 'Circle or R1', 'Left Shift', 'Enter'], aim: ['Aim', 'Right stick', 'A D turns', 'Left Right turns'], fire: ['Fire', 'R2', 'E', '.'],
  spot: ['Aim your float', 'Left stick', 'W A S D', 'Arrows'], cast: ['Cast, and hook a bite', 'Cross', 'Space', 'Right Shift'], reel: ['Reel. Let go when it pulls', 'Hold Cross', 'Hold Space', 'Hold Right Shift'],
  board: ['Get on a ride, open a door, use anything', 'Square', 'E', '.'], hopOff: ['Get off, or stop waiting', 'Circle', 'Left Shift', 'Enter'], frontSeat: ['On a ride: through your own eyes', 'Triangle', 'C', 'M'],
  stroll: ['Walk', 'Left stick', 'W A S D', 'Arrows'], lookAbout: ['Look around', 'Right stick', 'Follows you', 'Follows you'], use: ['Talk, open, fish', 'Square', 'E', '.'], dance: ['Dance', 'Triangle', 'C', 'M'], cityMode: ['Open world: change between race mode and walking mode', 'Hold Triangle', 'Hold C', 'Hold M'], cityMap: ['Open world: map and GPS', 'Share', 'V', 'N'], cityCover: ['Open world, on foot: take or leave cover. Aim to lean out', 'R1', 'G', ']'], cityFight: ['Open world, unarmed: punch/combo, block/parry, weave dodge', 'L1, Hold L2, Circle', 'F, Hold Q, Left Shift', '/, Hold ,, Enter'], cityGun: ['Open world: take out, change or put away a gun', 'D-pad', 'T', '['], cityLob: ['Open world: throw something, with a gun in your wings', 'L1', 'F', '/'], fishOff: ['Put the rod away', 'Circle', 'Left Shift', 'Enter'],
  tnMove: ['Run. While you hit: where the ball goes', 'Left stick', 'W A S D', 'Arrows'], tnTop: ['Topspin. Press early and hold to charge', 'Cross', 'Space', 'Right Shift'], tnSlice: ['Slice: low, and it curves', 'Circle', 'Left Shift', 'Enter'], tnFlat: ['Flat: the fastest', 'Square', 'R', 'Backspace'], tnLob: ['Lob. Pull the stick back for a drop shot', 'Triangle', 'C', 'M'], tnSave: ['Dive for a ball you cannot reach', 'L1, L2 or R2', 'F or Q', '/ or ,'], tnHot: ['Hot shot from a third of the gauge, Grand Squawk when it is full', 'R1', 'G', ']'], tnServe: ['Serve: once to throw the ball up, again at the top', 'Any shot button', 'Any shot key', 'Any shot key'],
  aimGolf: ['Aim', 'Left stick', 'A D', 'Left and right arrows'], swingGolf: ['Swing: start, power, clean hit', 'Cross, Square or R2, three presses', 'Space, three presses', 'Right Shift, three presses'], spinGolf: ['Backspin or topspin, during the swing', 'Left stick down or up', 'S or W', 'Down or up arrow'], clubGolf: ['Change club', 'L1 and R1', 'W and S', 'Up and down arrows'], superGolf: ['Power shot', 'Triangle', 'E', '.'], viewGolf: ['Look from above', 'Hold L2', 'Hold Q', 'Hold ,'], shoot: ['Shoot: hold, let go at the top. Tap for a fake', 'Square', 'Space', 'Right Shift'], passBall: ['Pass, or ask for the ball', 'Cross', 'E', '.'], courtPass: ['On the court: pass, or steal', 'Cross passes, Square steals', 'E', '.'], jumpBall: ['Jump to block or rebound. Steal', 'Triangle jumps, Square steals', 'Space jumps, E steals', 'Right Shift jumps, . steals'], dribble: ['Dribble move past somebody', 'Circle, or flick the right stick', 'Left Shift', 'Enter'], lob: ['Lob for an alley-oop', 'L1', 'F', '/'], guard: ['Guard close. With the ball: shield it', 'Hold L2', 'Hold G', 'Hold ]'], courtDribble: ['On the court: dribble past somebody', 'Circle', 'Left Shift', 'Enter'], charge: ['Without the ball: dash, and knock it loose', 'Circle or R1', 'Left Shift', 'Enter'],
  courtView: ['Change the camera', 'D-pad up', 'V', 'N'],
  nbaShoot: ['Shoot: hold, let go in the green. Dunks have a green too. Tap for a pump fake', 'Square', 'Space', 'Right Shift'], nbaStick: ['Shoot with the stick: pull back and let go, or push up in rhythm', 'Hold the right stick away from the hoop', 'Hold Left Shift and that way', 'Hold Enter and that way'], nbaDribble: ['Dribble moves: crossover, between the legs, behind the back, hesitation, in and out, step back. Roll it for a spin', 'Flick the right stick. With R2 for the big ones', 'Left Shift and a direction', 'Enter and a direction'],
  nbaCatch: ['Catch and shoot: hold it while the pass is still in the air, then let go in the green', 'Square', 'Space', 'Right Shift'], nbaTake: ['Start a takeover once your meter is full. It waits for you a while', 'Click the right stick', 'Starts by itself', 'Starts by itself'],
  nbaQuick: ['Quick catch: get your wings ready while the pass is in the air, then shoot at once', 'Hold L2, then Square', 'Hold G, then Space', 'Hold ], then Right Shift'], nbaPull: ['Pull a shot back into a dribble', 'Tap Square, then flick the right stick sideways', 'Tap Space, then Left Shift and a direction', 'Tap Right Shift, then Enter and a direction'], nbaHip: ['Protect the ball: puts whoever chases you on your hip', 'Tap L2', 'Pad only', 'Pad only'], nbaSlow: ['Slow step: a euro step that takes its time', 'Hold L2 during a euro step', 'Hold G', 'Hold ]'],
  nbaGather: ['Driving in: lay-up, scoop, reverse, floater, euro step, hop step, spin', 'Hold the right stick. Tap Square to hop, twice to spin', 'Left Shift and a direction', 'Enter and a direction'], nbaPost: ['Back to the hoop, and shield the ball. Hooks, fades and fakes on the stick', 'Hold L2', 'Hold G', 'Hold ]'], nbaFoot: ['In the post: drop step, hop or step back', 'Left stick and tap Square', 'A direction and tap Space', 'A direction and tap Right Shift'],
  nbaIn: ['Throw-in: you are the one getting it. Run free, then call for the ball', 'Cross, or Triangle for a high one. Square: be another bird', 'E, or F for a high one. Space: be another bird', '., or / for a high one. Right Shift: be another bird'],
  nbaPass: ['Pass. Your bird throws it flat, bounced or high, whichever is safest. Hold for a give and go: let go to get it back', 'Cross', 'E', '.'], nbaBounce: ['Bounce pass. Twice: wrap pass. Hold: a friend cuts, let go to throw', 'Circle', 'R', 'Backspace'], nbaLob: ['Lob. Twice: alley-oop. Hold: skip pass', 'Triangle', 'F', '/'], nbaTricks: ['Off the glass to yourself. Fake pass', 'Square and Triangle. Triangle and Circle', 'Space and F. R and F', 'Right Shift and /. Backspace and /'], nbaIcon: ['Pick who gets the pass. Without the ball: pick whom you play, also while a friend has it. Your bird picks the right pass, never a lob, and the icons go away with it', 'R1 for on and off, then the button shown. Hold R1 and flick the right stick: no-look pass', 'Tap G for on and off, then the key shown', 'Tap ] for on and off, then the key shown'],
  nbaPlay: ['Call a play, then pick one', 'L1', 'T', '['], nbaScreen: ['Call for a screen. Your friend stands there as long as you hold it, and rolls to the hoop when you let go', 'Hold L1', 'Hold T', 'Hold ['], nbaRoll: ['During the screen: roll or pop out, other side', 'R1, click the left stick', 'Pad only', 'Pad only'], nbaSteal: ['Steal: your wing has to reach the ball, so go while it is off the floor on your side. Hold: foul on purpose', 'Square', 'E', '.'], nbaBlock: ['Block, rebound. Jump when the ring at your feet closes and turns green, and you reach further', 'Triangle', 'Space', 'Right Shift'], nbaSwap: ['Play the bird nearest the ball', 'Cross', 'R', 'Backspace'],
  nbaHands: ['Wings up: a better contest, but slower feet', 'Hold the right stick up or down', 'Left Shift and W or S', 'Enter and up or down'], nbaGuard: ['Low, between the ball and the hoop. The closer, the harder the shot. With a shot in the air: box out, your back into the nearest rival', 'Hold L2', 'Hold G', 'Hold ]'], nbaSwim: ['Boxed out? Swim round to one side', 'Flick the right stick left or right', 'Left Shift and A or D', 'Enter and left or right'], nbaCut: ['Cut the dribbler off. With R2 alone: lunge', 'L2 and flick the right stick', 'G, Left Shift and a direction', '], Enter and a direction'], nbaAway: ['A rival backs you down? Step away while they push, and they stumble. If they do not push, you are out of the way', 'L2 and flick the right stick towards your hoop', 'G, Left Shift and the direction of your hoop', '], Enter and the direction of your hoop'], nbaCharge: ['Take a charge. In attack without the ball: set a screen', 'Hold Circle', 'Defence: hold F. Attack: hold R', 'Defence: hold /. Attack: hold Backspace'],
  nbaDouble: ['Double-team. Tap, then a friend\'s button: that friend', 'Hold L1', 'Hold T', 'Hold ['], nbaCoach: ['Coach: how to attack, how to defend, man to man or zone. Again for the next, D-pad right goes back', 'D-pad left', 'C', 'M'], nbaTight: ['Coach: rebounds or get back, tight or loose', 'D-pad right', 'Pad only', 'Pad only'], nbaBench: ['Coach\'s board: timeout and substitutions. Up and down pick a row, left and right change it', 'D-pad down', 'In a timeout: W A S D', 'In a timeout: arrows'], nbaRest: ['Timeout, with the ball', 'touchpad', 'Hold C', 'Hold M'],
  decaRun: ['Run: hammer it, as fast as you can', 'Cross', 'Space', 'Right Shift'], decaAct: ['Jump, plant, throw, lean. Pass a height', 'Square, or any trigger', 'E', '.'], decaStick: ['Spin the discus. Steer in the 1500 metres', 'Left stick', 'W A S D', 'Arrows'], decaSkip: ['Ready, or on to the next event', 'Cross', 'Space', 'Right Shift'],
  // Beaksball at the ballpark: the layout of MLB The Show on a PlayStation 5 pad.
  pkMark: ['Marker on the ball', 'Left stick', 'W A S D', 'Arrows'], pkSwing: ['Swing: normal, power, contact. Or flick the right stick up, right, left', 'Cross, Square, Circle', 'Space, R, Left Shift', 'Right Shift, Backspace, Enter'], pkBunt: ['Bunt', 'Hold Triangle', 'Hold C', 'Hold M'], pkSit: ['Sit on an inside or an outside pitch, before it is thrown', 'Right stick left or right', 'T and A or D', '[ and left or right'], pkTake: ['Let it go by: do nothing', 'Nothing', 'Nothing', 'Nothing'], pkRun: ['One runner: point at where it is, then its next base', 'Left stick and a base button', 'W A S D and a base key', 'Arrows and a base key'], pkAll: ['Everybody advance, back, stop', 'L1, R1, R2', 'F, G, Q', '/, ], comma'], pkLead: ['Before the pitch: steal, bigger lead, shorter lead', 'L2, L1, R1', 'E, F, G', '., /, ]'], pkPick: ['Choose the pitch', 'Cross, Circle, Triangle, Square, R1', 'Space, Left Shift, C, R, G', 'Right Shift, Enter, M, Backspace, ]'], pkAim: ['Aim it', 'Left stick', 'W A S D', 'Arrows'], pkGo: ['Deliver it, the way the rules card says', 'Cross, or the right stick', 'Space, or T and W A S D', 'Right Shift, or [ and the arrows'], pkBear: ['Bear down: a surer pitch, earned with strikeouts', 'Hold R2', 'Hold Q', 'Hold comma'], pkOff: ['Pickoff throw', 'L2 and a base button', 'E and a base key', '. and a base key'], pkOut: ['Pitch out, or walk the batter on purpose', 'L1 and Cross, L1 and Circle', 'F and Space, F and Left Shift', '/ and Right Shift, / and Enter'], pkNew: ['A new pitcher', 'Click the right stick', 'T alone', '[ alone'], pkMove: ['Run. Let go and the bird goes to the ball by itself', 'Left stick', 'W A S D', 'Arrows'], pkThrow: ['Throw to first, second, third, home', 'Circle, Triangle, Square, Cross', 'Left Shift, C, R, Space', 'Enter, M, Backspace, Right Shift'], pkCut: ['Throw to the cutoff', 'L1', 'F', '/'], pkDive: ['Dive, jump', 'R2, R1', 'Q, G', 'Comma, ]'], pkSwap: ['Another fielder. At a stoppage it brings fresh legs on for the tired one', 'L2', 'E', '.'], pkCheck: ['Have a strike or ball measured. Two a game, kept when you are right', 'Touchpad', 'T alone', '[ alone'],
  // The Beakiful Game: the usual layout of a football game on a PlayStation 5 pad.
  spPass: ['Pass. Hold for a longer one. It goes the way you point', 'Cross', 'Space', 'Right Shift'], spThru: ['Through ball: into the space a friend runs into', 'Triangle', 'C', 'M'], spLob: ['Lob. From the wing: a cross', 'Square', 'R', 'Backspace'], spShot: ['Shoot. The stick picks the corner. In the red it goes over', 'Hold Circle', 'Hold Left Shift', 'Hold Enter'], spFine: ['Curl it round the keeper', 'Hold R1, then shoot', 'Hold G, then shoot', 'Hold ], then shoot'], spChip: ['Chip it over the keeper', 'Hold L1, then shoot', 'Hold F, then shoot', 'Hold /, then shoot'],
  spLobThru: ['High through ball', 'L1 and Triangle', 'F and C', '/ and M'], spFirst: ['First time: press any kick before the ball arrives', 'Any of the four', 'Any of the four', 'Any of the four'], spTrick: ['Tricks: past a rival, sideways, or a turn', 'Flick the right stick', 'T and a direction', '[ and a direction'], spShield: ['Put your body between', 'Hold L2', 'Hold E', 'Hold .'], spRun: ['Send a friend forward', 'L1', 'F', '/'], spSprint: ['Sprint', 'Hold R2', 'Hold Q', 'Hold ,'],
  spContain: ['Stay in front of whoever has it', 'Hold Cross or L2', 'Hold Space or E', 'Hold Right Shift or .'], spTackle: ['Tackle', 'Circle', 'Left Shift', 'Enter'], spSlide: ['Slide', 'Square', 'R', 'Backspace'], spSwitch: ['Another bird', 'L1', 'F', '/'], spFlick: ['The bird over there', 'Flick the right stick', 'T and a direction', '[ and a direction'], spHelp: ['A friend goes after the ball too', 'Hold R1', 'Hold G', 'Hold ]'], spRush: ['Keeper, come out!', 'Hold Triangle', 'Hold C', 'Hold M'],
  spSet: ['Aim. Then any kick', 'Left stick', 'W A S D', 'Arrows'], spDive: ['Keeper: hold the way you want to dive', 'Left stick', 'W or S', 'Up or down'], spMood: ['The whole team further forward, or back', 'D-pad up and down', 'Pad only', 'Pad only'],
  // Flootball: laid out the way most football games do it on a PlayStation 5 pad.
  ffCards: ['Pick the play on that card', 'Square, Cross, Circle', 'R, Space, Left Shift', 'Backspace, Right Shift, Enter'], ffTabs: ['Kind of play. Up and down: more plays', 'L1 and R1', 'F and G', '/ and ]'], ffFlip: ['Flip the play', 'R2, or right stick left or right', 'Q', 'Comma'], ffSnap: ['Snap the ball', 'Cross', 'Space', 'Right Shift'],
  ffHot: ['Hot route: then the receiver, then the route', 'Triangle', 'C', 'M'], ffAudible: ['Audible: call another play', 'Square', 'R', 'Backspace'], ffProt: ['Pass protection', 'Hold L1', 'Hold F', 'Hold /'], ffFake: ['Fake snap', 'R1', 'G', ']'],
  ffOther: ['Another bird', 'Circle', 'Left Shift', 'Enter'], ffMotion: ['Send this bird in motion', 'Hold the left stick left or right', 'A or D', 'Left or right'], ffRight: ['Pass play: slide the protection. Run play: flip the run', 'Right stick left or right', 'T and A or D', '[ and left or right'], ffUntarget: ['Pass play: stop double-teaming their best rusher, or start again', 'Flick the right stick up', 'T and W', '[ and up'],
  ffCov: ['Change the coverage: shade, press, back off, safeties up (L2) or back (R2)', 'Triangle', 'C', 'M'], ffJob: ['Hot route: a new job for this bird', 'Cross', 'Space', 'Right Shift'], ffKeys: ['Defensive keys: guess run or pass', 'R1', 'G', ']'], ffLine: ['Move the defensive line', 'D-pad left', 'T alone, then the list', '[ alone, then the list'],
  ffBackers: ['Move the linebackers', 'D-pad right', 'T alone, then the list', '[ alone, then the list'], ffArt: ['Show the play art', 'Hold R2', 'Hold Q', 'Hold ,'], ffMen: ['Show what everybody is good at', 'Hold L2', 'Hold E', 'Hold .'], ffSub: ['Substitution', 'D-pad up', 'T alone, then the list', '[ alone, then the list'],
  ffZoom: ['Change the camera', 'D-pad down', 'T alone, then the list', '[ alone, then the list'], ffLock: ['Lock yourself to this bird, or let go', 'Click the left stick twice', 'Pad only', 'Pad only'], ffMenu: ['Pre-play menu: all of this in one list', 'Click the right stick', 'Hold T alone', 'Hold [ alone'], ffTime: ['Time-out', 'touchpad', 'T alone, then the list', '[ alone, then the list'],
  ffThrow: ['Throw to receiver 1, 2, 3, 4 or 5', 'Cross, Circle, Square, Triangle, R1', 'Space, Left Shift, R, C, G', 'Right Shift, Enter, Backspace, M, ]'], ffTouch: ['Lob, touch pass or bullet. With the power meter: let go in the blue or on the gold', 'Tap, press or hold that button', 'Tap, press or hold that key', 'Tap, press or hold that key'], ffPump: ['Pump fake', 'Press the receiver twice', 'Press the receiver twice', 'Press the receiver twice'], ffHigh: ['High pass', 'Hold L1 and throw', 'Hold F and throw', 'Hold / and throw'],
  ffPlace: ['Place the pass away from the receiver', 'Hold L2, left stick, throw', 'Hold E, a direction, throw', 'Hold ., a direction, throw'], ffMaker: ['Playmaker: send a receiver somewhere else', 'Hold L2 and flick the right stick', 'Hold E, then T and a direction', 'Hold ., then [ and a direction'], ffScramble: ['Scramble', 'Left stick and R2', 'Direction and Q', 'Direction and ,'], ffPocket: ['Quick steps in the pocket', 'R2 and flick the right stick', 'Q, then T and a direction', 'Comma, then [ and a direction'],
  ffAway: ['Throw it away', 'Hold the right stick in', 'Hold T alone', 'Hold [ alone'], ffSprint: ['Sprint', 'Hold R2', 'Hold Q', 'Hold ,'], ffStiff: ['Stiff arm', 'Cross', 'Space', 'Right Shift'], ffSpin: ['Spin', 'Circle, or roll the right stick', 'Left Shift', 'Enter'],
  ffHurdle: ['Hurdle', 'Triangle', 'C', 'M'], ffDive: ['Dive', 'Hold Square', 'Hold R', 'Hold Backspace'], ffSlide: ['Slide, or give yourself up', 'Tap Square', 'Tap R', 'Tap Backspace'], ffPitch: ['Pitch the ball', 'L1', 'F', '/'],
  ffTuck: ['Protect the ball: fewer fumbles, a little slower', 'Hold R1', 'Hold G', 'Hold ]'], ffJuke: ['Juke', 'Flick the right stick left or right', 'T and A or D', '[ and left or right'], ffTruck: ['Truck', 'Flick the right stick up', 'T and W', '[ and up'], ffStop: ['Stop and go', 'Flick the right stick down', 'T and S', '[ and down'],
  ffReach: ['Reach for the line', 'Hold the right stick up', 'Hold T and W', 'Hold [ and up'], ffShow: ['Celebrate on the way', 'Hold L2, R2 and Cross', 'Hold E, Q and Space', 'Hold ., , and Right Shift'], ffJoy: ['Celebrate after the play', 'Flick the right stick', 'T and a direction', '[ and a direction'], ffHighCatch: ['Attack: go up for the ball. Defense: go for the interception', 'Hold Triangle', 'Hold C', 'Hold M'],
  ffRunCatch: ['Attack: catch and run. Defense: swat', 'Hold Square', 'Hold R', 'Hold Backspace'], ffSafeCatch: ['Attack: possession catch. Defense: play the receiver', 'Hold Cross', 'Hold Space', 'Hold Right Shift'], ffSpec: ['Attack: spectacular catch, together with one of those', 'Hold L1', 'Hold F', 'Hold /'], ffStrafe: ['Strafe, facing the ball', 'Hold L2', 'Hold E', 'Hold .'],
  ffSwap: ['Another bird', 'Circle', 'Left Shift', 'Enter'], ffSafe: ['Safe tackle', 'Cross', 'Space', 'Right Shift'], ffDiveHit: ['Dive tackle', 'Square', 'R', 'Backspace'], ffHit: ['Hit stick: hard, and it can miss', 'Flick the right stick up', 'T and W', '[ and up'],
  ffCut: ['Cut stick: at the legs', 'Flick the right stick down', 'T and S', '[ and down'], ffBull: ['Bull rush a blocker in your way', 'Flick the right stick left or right', 'T and A or D', '[ and left or right'], ffStrip: ['Strip the ball', 'R1', 'G', ']'], ffAssist: ['Defensive assist: your bird finds the way', 'Hold L1', 'Hold F', 'Hold /'],
  ffCross: ['Crossover burst', 'L2 and R2', 'E and Q', '. and ,'], ffChuck: ['Press the receiver near the line', 'Hold Cross and the left stick', 'Hold Space and a direction', 'Hold Right Shift and a direction'], ffFlickTo: ['Switch to the bird in that direction', 'Flick the right stick', 'T and a direction', '[ and a direction'], ffOff: ['Get off the block', 'Cross', 'Space', 'Right Shift'],
  ffRip: ['Rip', 'Flick the right stick up', 'T and W', '[ and up'], ffBullRush: ['Bull rush', 'Flick the right stick down', 'T and S', '[ and down'], ffSwim: ['Club or swim', 'Flick the right stick left or right', 'T and A or D', '[ and left or right'], ffSwat: ['Swat', 'Triangle', 'C', 'M'],
  ffEffort: ['Push harder', 'Hold R2', 'Hold Q', 'Hold ,'], ffBlock: ['Block: run into somebody, then steer the block. R2 drives harder', 'Left stick', 'W A S D', 'Arrows'], ffImpact: ['Impact block', 'Flick the right stick up', 'T and W', '[ and up'], ffCutBlock: ['Cut block. A foul far downfield', 'Flick the right stick down', 'T and S', '[ and down'],
  ffCall: ['Call for the ball', 'Cross', 'Space', 'Right Shift'], ffRelease: ['Get past your guard at the line', 'Flick the right stick. Up or Cross: the safe way', 'T and a direction', '[ and a direction'], ffFire: ['Foot fire at the line, for a better release', 'Hold the right stick', 'Hold T and a direction', 'Hold [ and a direction'], ffCuts: ['Sharper cuts, and see your route', 'Hold L2 and steer', 'Hold E and steer', 'Hold . and steer'],
  ffQuick: ['The sharpest cuts', 'Hold L2 and R2 and steer', 'Hold E and Q and steer', 'Hold . and , and steer'], ffKick: ['Kick: once to stop the dot, then hold and let go, or tap twice', 'Cross', 'Space', 'Right Shift'], ffAim: ['Aim the kick', 'Left stick', 'A or D', 'Left or right'], ffFair: ['Fair catch', 'Triangle', 'C', 'M'],
  carGas: ['Gas. Racing wheel: the pedal. Mouse: left button', 'R2', 'W', 'Up arrow'], carBrake: ['Brake. Racing wheel: the pedal. Mouse: right button', 'L2', 'S', 'Down arrow'], carSteer: ['Steer', 'Left stick', 'A D', 'Left and right arrows'], carUp: ['Gear up. Racing wheel: right paddle. Mouse: scroll up', 'Cross', 'E', '.'], carDown: ['Gear down. Racing wheel: left paddle. Mouse: scroll down', 'Square', 'Q', ','], carBack: ['Look back', 'Hold L1', 'Hold F', 'Hold /'], carCam: ['Change the camera: behind, further back, cockpit, sim rig, hood, roadside', 'Click the right stick', 'V', 'N'], carPit: ['Pit this lap, or not after all. Racing wheel: the left one of the four buttons', 'R1', 'G', ']'], carPanel: ['Pit crew: next line', 'D-pad up or down', 'T', '['], carSet: ['Next tires. With the crew list open: change the line', 'D-pad left or right', 'R', 'Backspace'], carBoost: ['Battery boost', 'Hold Circle', 'Hold Left Shift', 'Hold Enter'], carWing: ['Lay the wings flat on a straight', 'Triangle', 'C', 'M'],
  kingRoll: ['Roll the die', 'Any button', 'Space, E or Left Shift', 'Right Shift, . or Enter'], kingWay: ['Choose where to go', 'Left stick, then any button', 'W A S D, then Space', 'Arrows, then Right Shift'],
  gabPhone: ['Everything: write, draw, choose and vote', 'On your phone', 'On your phone', 'On your phone'],
  quizBuzz: ['Buzz in', 'Any button', 'Space, E or Left Shift', 'Right Shift, . or Enter'], quizAnswer: ['Choose an answer or a wager', 'D-pad or face buttons', 'W A S D', 'Arrows'], quizChoose: ['Pick a clue from the board', 'Left stick or D-pad, then Cross', 'W A S D, then Space', 'Arrows, then Right Shift'],
  arrows: ['Hit an arrow', 'D-pad or face buttons', 'W A S D', 'Arrows'],
};
export const controlsTable = (id, families = ['sony'], as = null) => `<div class="scroll keys"><table><tr><th></th>${families.map((f) => `<th>${families.length > 1 ? HEADS[f] : 'Controller'}</th>`).join('')}<th>WASD keys</th><th>Arrow keys</th></tr>${(id === 'hang' ? HANG : id === 'baseball' ? { keys: [...park.keys, '#In the backyard', ...GAMES[id].keys] } : as?.view ? as : GAMES[id]).keys.map((k) => (k[0] === '#' ? `<tr><th colspan="9">${k.slice(1)}</th></tr>` : `<tr>${[KEYS[k][0], ...families.map((f) => padWords(KEYS[k][1], f)), ...KEYS[k].slice(2)].map((c) => `<td>${c}</td>`).join('')}</tr>`)).join('')}</table></div>`;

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
  const { show, pickOne, hide, btn, item, esc, money, glitter, audio, hud, kit, padText, settings, savePrefs, seats } = ctx;
  const P = (settings.party = { players: 1, level: 1, games: 5, own: true, ...settings.party }); let cup = null, field = null, shown = null, away = null;   // away: playing from a hangout { crew, name, back }
  const opt = (n, v, k, two) => optRow(n, v, k, undefined, two), save = () => ctx.save();
  const O = (P.ops = { mode: 'tdm', map: 'any', twist: 'none', ...P.ops }), loadouts = createLoadouts(ctx), garage = createCarGarage(ctx), R = (P.royale = { flock: 1, ...P.royale });
  const every = () => gamesFor(P, save()), ofKind = (k) => (KINDS[k] ? every().filter((id) => KINDS[k][2].includes(id)) : every()), pool = () => { const L = ofKind(P.kind); return L.length ? L : every(); }, count = () => { const L = lengthsFor(pool()); return L.find((n) => n >= P.games) ?? L.at(-1); }, fresh = () => pickGames(count(), randomSeedName(), pool());
  const looks = () => Array.from({ length: P.players }, (_, i) => lookOfPlayer(save().players[i]));

  // ---------- phones as buzzers and answer sheets for the trivia games. card: which of the two cards that name them is up
  let card = null, stale = false, studioState = null, voiceOk = null, voiceReason = '', voiceSetup = { status: 'idle', step: '', progress: 0, error: '' }, voicePoll = 0, lastVoiceSig = '', lastVoiceBtn = '', panelPointerDown = false, pendingVoiceRedraw = false, packNotice = null; const phones = createPhones({ toast: ctx.toast, dress: tailor, joined: () => audio.bubble(), changed: () => { stale = true; if (card === 'phones') ctx.redraw(); else if (card === 'rules' && document.querySelector('#panel [data-do="join"]')) intro(); } });   // stale: somebody came or went since the birds were lined up
  syncCustomPacks().then(() => { if (card === 'rules' && cup?.games[cup.at] === 'kingdom') ctx.redraw(); });
  const onKingRules = () => card === 'rules' && cup?.games[cup.at] === 'kingdom';
  const redrawKing = () => { if (onKingRules()) ctx.redraw(); };
  const stopVoicePoll = () => { if (voicePoll) { clearInterval(voicePoll); voicePoll = 0; } };
  const voiceBaked = () => { const active = getPack(setupOf(P, 'kingdom').set); return active?.voiceDir && Object.keys(active.clips ?? {}).length ? Object.keys(active.clips).length : 0; };
  /** Updates Mingo Kingdom's VoxForge status without rebuilding #panel mid-click or on unchanged polls. */
  const readVoiceSetup = (o) => ({ status: o?.status ?? 'idle', step: o?.step ?? '', progress: o?.progress ?? 0, error: o?.error ?? '', detail: o?.detail ?? '', logs: Array.isArray(o?.logs) ? o.logs : [], elapsedSec: o?.elapsedSec ?? 0, etaSec: Number.isFinite(o?.etaSec) ? o.etaSec : null });
  const syncVoiceBox = () => {
    if (!onKingRules()) { stopVoicePoll(); return; }
    const ui = voiceUiState({ studioState, voiceOk, voiceReason, voiceSetup, baked: voiceBaked(), web: WEB_AI });
    if (ui.sig === lastVoiceSig) return;
    lastVoiceSig = ui.sig;
    const noteEl = panelEl?.querySelector?.('[data-pack-voice-note]');
    const errEl = panelEl?.querySelector?.('[data-pack-voice-err]');
    const barEl = panelEl?.querySelector?.('[data-pack-voice-bar]');
    if (ui.btnMode === lastVoiceBtn && noteEl) {
      noteEl.textContent = ui.note;
      if (errEl) { errEl.textContent = ui.error; errEl.hidden = !ui.error; }
      if (barEl) {
        barEl.hidden = !ui.showBar;
        const fillEl = barEl.querySelector('[data-pack-voice-fill]');
        const metaEl = barEl.querySelector('[data-pack-voice-meta]');
        const detEl = barEl.querySelector('[data-pack-voice-detail]');
        if (fillEl) { fillEl.style.width = `${ui.indeterminate ? 38 : ui.pct}%`; fillEl.className = `voice-fill${ui.indeterminate ? ' indet' : ''}`; }
        if (metaEl) metaEl.textContent = ui.meta;
        if (detEl) { detEl.textContent = ui.detail; detEl.hidden = !ui.detail; }
      }
      const logWrap = panelEl?.querySelector?.('[data-pack-voice-log-wrap]');
      const logEl = panelEl?.querySelector?.('[data-pack-voice-log]');
      if (logWrap && logEl) {
        logWrap.hidden = !ui.logs.length;
        logEl.textContent = ui.logs.join('\n');
        if (logWrap.open) logEl.scrollTop = logEl.scrollHeight;
      }
      return;
    }
    if (panelPointerDown || packIO.busy()) { pendingVoiceRedraw = true; return; }
    pendingVoiceRedraw = false; lastVoiceBtn = ui.btnMode; redrawKing();
  };
  const pollVoiceSetup = () => {
    if (!onKingRules()) { stopVoicePoll(); return; }
    askVoice({ headers: { 'x-tony-squawk': 'voice' } }, '/voice/setup?verify=1').then((r) => (r.ok ? r.json() : null)).then((o) => {
      if (!o) return;
      voiceSetup = readVoiceSetup(o);
      if (o.state) studioState = o.state;
      if (typeof o.voiceOk === 'boolean') voiceOk = o.voiceOk;
      voiceReason = o.voiceReason ?? '';
      if (o.status === 'ready' || (o.state === 'on' && o.voiceOk === true)) { studioState = 'on'; voiceOk = true; stopVoicePoll(); ctx.toast('Voice AI verified — custom questions will pre-buffer and voice live!'); }
      else if (o.status === 'error' || (o.status === 'idle' && o.state !== 'waking')) stopVoicePoll();
      syncVoiceBox();
    }).catch(() => {});
  };
  const checkStudio = () => {
    if (studioState === 'checking' || (studioState === 'on' && voiceOk === true)) return;
    studioState = 'checking';
    askVoice({ headers: { 'x-tony-squawk': 'voice' } }, '/voice/setup?verify=1').then((r) => (r.ok ? r.json() : { state: 'none', voiceOk: false })).then((o) => {
      studioState = o.state ?? 'none';
      voiceOk = typeof o.voiceOk === 'boolean' ? o.voiceOk : studioState === 'on';
      voiceReason = o.voiceReason ?? '';
      if (o.status) voiceSetup = readVoiceSetup(o);
      if ((['downloading', 'installing', 'starting'].includes(voiceSetup.status) || studioState === 'waking') && !voicePoll) voicePoll = setInterval(pollVoiceSetup, 1000);
      syncVoiceBox();
    }).catch(() => { studioState = 'none'; voiceOk = false; syncVoiceBox(); });
  };
  function startVoiceDownload() {
    voiceSetup = readVoiceSetup({ status: 'downloading', ...(WEB_AI ? { step: 'Starting the download…', progress: 0.02 } : { step: 'Starting VoxForge Studio setup…', progress: 0.04, detail: 'Contacting local game server…', etaSec: 170 }) });
    syncVoiceBox();
    askVoice({ method: 'POST', headers: { 'x-tony-squawk': 'voice', 'content-type': 'application/json' }, body: JSON.stringify({ do: 'install' }) }, '/voice/setup')
      .then((r) => (r.ok ? r.json() : null))
      .then((o) => { if (o) voiceSetup = readVoiceSetup(o); if (!voicePoll) voicePoll = setInterval(pollVoiceSetup, 1000); syncVoiceBox(); })
      .catch(() => { voiceSetup = readVoiceSetup({ status: 'error', error: 'Could not reach the game server to start setup.' }); syncVoiceBox(); });
  }
  function cancelVoiceDownload() {
    stopVoicePoll();
    askVoice({ method: 'POST', headers: { 'x-tony-squawk': 'voice', 'content-type': 'application/json' }, body: JSON.stringify({ do: 'cancel' }) }, '/voice/setup').catch(() => {});
    voiceSetup = readVoiceSetup({});
    syncVoiceBox();
  }
  const panelEl = typeof document !== 'undefined' ? document.getElementById('panel') : null;
  function showPackNotice(text) {
    const msg = String(text ?? '');
    packNotice = msg ? { text: msg, err: /^(Could not|Failed|Error)/i.test(msg) } : null;
    const el = panelEl?.querySelector?.('[data-pack-status]');
    if (el) { el.textContent = msg; el.className = `note ${packNotice?.err ? 'pack-err' : 'pack-ok'}`; el.hidden = !msg; }
    ctx.toast(msg);
  }
  async function importPackText(name, text) {
    const { pack, bad } = buildPack(name, text);
    if (!pack) { showPackNotice(`Could not load CSV: ${bad[0] ? `line ${bad[0][0]}, ${bad[0][1]}` : 'no valid questions'}`); return; }
    await persistPack(pack);
    const ko = setupOf(P, 'kingdom');
    ko.set = pack.id;
    ko.cats = pack.categories.length <= PACK_PICK_COUNT ? [...pack.categories] : [];
    savePrefs(); begin(['kingdom']);
    if (pack.categories.length > PACK_PICK_COUNT) {
      tune(setupPick(P, 'kingdom', 'cats', crew()));
      showPackNotice(`Loaded "${pack.name}" (${pack.count} questions, ${pack.categories.length} categories)${bad.length ? ` — ${bad.length} skipped` : ''}. Pick ${PACK_PICK_COUNT} categories to play.`);
    } else {
      showPackNotice(`Loaded "${pack.name}" (${pack.count} questions, ${pack.categories.length} ${pack.categories.length === 1 ? 'category' : 'categories'})${bad.length ? ` — ${bad.length} skipped` : ''}`);
    }
  }
  if (panelEl && !panelEl.__voicePointerBound) {
    panelEl.__voicePointerBound = true;
    const flushDeferred = () => { panelPointerDown = false; if (pendingVoiceRedraw && !packIO.busy()) { pendingVoiceRedraw = false; syncVoiceBox(); } };
    panelEl.addEventListener('pointerdown', () => { panelPointerDown = true; });
    addEventListener('pointerup', flushDeferred);
    addEventListener('pointercancel', flushDeferred);
  }
  const packIO = createPackIO({ templateCsv: TEMPLATE_CSV, onImport: importPackText, toast: showPackNotice });
  const importPackFile = (file) => packIO.importFile(file);
  const downloadTemplate = () => packIO.downloadTemplate().finally(() => { if (pendingVoiceRedraw && !panelPointerDown) { pendingVoiceRedraw = false; syncVoiceBox(); } });
  const pickPackFile = () => packIO.pickFile().finally(() => { if (pendingVoiceRedraw && !panelPointerDown) { pendingVoiceRedraw = false; syncVoiceBox(); } });
  if (panelEl && !panelEl.__packDropBound) {
    panelEl.__packDropBound = true;
    const dropBox = () => panelEl.querySelector('[data-pack-drop]');
    const onOver = (e) => { const box = dropBox(); if (!box) return; e.preventDefault(); box.classList.add('over'); };
    const onLeave = (e) => { const box = dropBox(); if (box && !box.contains(e.relatedTarget)) box.classList.remove('over'); };
    const onDrop = (e) => { const box = dropBox(); if (!box) return; e.preventDefault(); box.classList.remove('over'); const f = e.dataTransfer?.files?.[0]; if (f) importPackFile(f); };
    addEventListener('dragover', onOver);
    panelEl.addEventListener('dragleave', onLeave);
    addEventListener('drop', onDrop);
  }
  /** Somebody on a phone has changed clothes: their bird on the big screen changes too, and the phone gets a picture of it. */
  async function tailor(p, bird, slot, look, send) { const S = ctx.session(), i = bird ? S?.sim?.birds?.indexOf(bird) ?? -1 : -1; if (i >= 0 && S.looks) S.redress(i, bird.name, look, {}); const f = field?.find((e) => e.phone && e.human === p.seat); if (f) f.look = look; const pic = await ctx.portrait?.(look, slot); if (pic) send(pic); }
  const onAir = () => phones.on && cup?.games.length === 1 && !!gameOf(cup).view;
  /** Who is in the next show: the controllers here, unless this is only the big screen, and then the phones. */
  function guests() { if (!onAir() || !phones.here().length) return null; const web = !!gameOf(cup).web, us = P.screen || web ? [] : Array.from({ length: cup.rules.players }, (_, i) => humanEntrant(save(), i)); return [...us, ...phones.entrants((web ? CROWD : 10) - us.length, us.map((e) => e.name))]; }
  function join() {
    const G = gameOf(cup), web = !!G.web, room = web ? CROWD : 10 - (P.screen ? 0 : cup.rules.players);
    card = 'phones'; if (!phones.on) phones.open(); ctx.state('menu');
    show(() => { const [at, ...more] = phones.at, L = phones.here(), cloudRoom = phones.cloud; return [`<section class="card mid tall"><h2>${cup.games[0] === 'quiz' ? 'Phones as buzzers' : 'Play with phones'}</h2>${at ? `${cloudRoom ? '<p>Scan this with any phone (works on Wi-Fi or cellular) or open the link below.</p>' : '<p>On the same Wi-Fi, scan this or type the address into the phone\'s browser.</p>'}<div class="qr">${qrSVG(at)}</div><p class="big">${esc(cloudRoom ? phones.code : at.replace('http://', ''))}</p>${cloudRoom ? `<p class="hint">${esc(at.replace(/^https?:\/\//, ''))}</p>` : ''}${more.length ? `<p class="hint">If that one does not open: ${more.map((a) => esc(a.replace('http://', ''))).join(' or ')}</p>` : ''}` : `<p>${phones.on ? 'This computer is not on a network. Connect it to the same Wi-Fi as the phones, then open this again.' : 'Opening…'}</p>`}
      <h3>${L.length ? `${L.length} joined` : 'Nobody has joined yet'}</h3>${L.length ? `<p>${L.map((p) => esc(p.name)).join(', ')}</p>` : ''}${L.length > room ? `<p class="hint">${web ? 'Ten can play. Everybody else is the audience, and votes too.' : 'Ten can play. The first to join are in.'}</p>` : web ? `<p class="hint">${G.people && L.length < G.least ? `${G.least - L.length} more needed. ` : ''}Everybody needs a phone, you too. Up to ten play, and more can join as the audience.</p>` : ''}
      <div class="stack">${btn('Done', 'done', undefined, 'main')}${web ? '' : opt('Players at this computer', P.screen ? 'Nobody, everyone has a phone' : 'Play along', 'screen', true)}${btn('Disconnect the phones', 'off')}</div></section>`,
    { done: () => begin([...cup.games]), back: () => begin([...cup.games]), screen: () => { P.screen = !P.screen; savePrefs(); ctx.redraw(); }, off: () => { card = null; phones.close(); begin([...cup.games]); } }]; }, 'phones');
  }

  /** What is still shut, and how to open it. */
  const more = () => { const N = nextGames(save()); return N ? `<p class="hint">Playing the campaign opens more minigames. Win ${esc(N.boss)} for the next ${N.games}.</p>` : ''; };
  function lobby() {
    ctx.state('menu'); ctx.crew(P.players); cup = null; const S = ctx.stage(); if (S instanceof LineupStage) S.show(looks()); else ctx.setStage(new LineupStage(looks()));
    const turn = (k, title, rows, now = () => P[k]) => () => pickOne({ title, rows, now, set: (v) => { P[k] = v; savePrefs(); if (k === 'players') { ctx.crew(v); ctx.stage().show(looks()); } }, back: k === 'players' ? newcomers : undefined });
    show(() => [`<section class="card mid tall"><h2>Party</h2><p>${LEVELS[P.level].off ? (P.players > 1 ? `Just the ${['two', 'three', 'four'][P.players - 2]} of you` : 'Just you') : `${['Two', 'Three', 'Four', 'Five', 'Six'][P.players + rivalsFor(P.players, P.level, P.rivals) - 2]} flamingos`}, ${pool().length === 1 ? 'one minigame' : `${pool().length} minigames`}. You play as your garage bird, and your racing upgrades come with you.</p>${more()}<div class="stack">${btn('Start party', 'go', undefined, 'main')}${btn('Flamingo party: the board game', 'board', undefined, 'alt')}${btn(TABLE_GAMES.chess.name, 'chess', undefined, 'alt')}${btn('Phone party: play with phones', 'phones', undefined, 'alt')}${btn('Play one minigame', 'pick', undefined, 'alt')}
      ${opt('Players', P.players, 'players')}<p class="pads">${padText()}</p>${opt('Computer rivals', LEVELS[P.level].name, 'level')}${opt('How many rivals', rivalWord(), 'rivals')}${opt('Kind of minigames', ofKind(P.kind).length ? KINDS[P.kind]?.[0] ?? 'All kinds' : 'All kinds', 'kind')}${opt('How many', count() === pool().length ? `All ${count()}` : count(), 'games')}${opt('Upgrades', P.own ? 'Your own' : 'Same for everyone', 'own', true)}${opt('Storylines in car races', settings.stories === false ? 'Off' : 'On', 'stories', true)}</div>
      <h3>Your flamingos</h3><div class="stack">${Array.from({ length: P.players }, (_, i) => { const p = save().players[i]; return `<div class="row">${item(esc(p.name), `${partsFitted(p)} upgrades, ${money(p.bucks)}, ${glitter(p.sequins)}`, 'Garage', 'garage', i)}${btn('Change', 'who', i, 'fit')}</div>`; }).join('')}${btn('Beak Ops loadouts', 'kits')}${btn('Controllers', 'seats')}${btn('Back', 'back')}</div></section>`,
    { stories: () => { settings.stories = settings.stories === false; savePrefs(); ctx.redraw(); }, kits: () => loadouts.open(0, P.players, lobby), go: () => begin(fresh()), pick: () => pick(), phones: () => { tab = 'all'; pick(EVERY_ID.filter((id) => GAMES[id].view)); }, board: () => board.open(), chess: () => openChess(ctx, TABLE_GAMES.chess, lobby, !LEVELS[P.level].off), players: turn('players', 'Players', () => ctx.crewRows(4)), kind: turn('kind', 'Kind of minigames', () => [['all', 'All kinds', `${every().length} minigames`], ...KIND_IDS.filter((k) => k !== 'phones').map((k) => { const n = ofKind(k).length; return [k, KINDS[k][0], `${KINDS[k][1]}. ${n} open`, { off: n ? '' : 'None of these for now' }]; })], () => (KINDS[P.kind] && ofKind(P.kind).length ? P.kind : 'all')), games: turn('games', 'How many', () => lengthsFor(pool()).map((n) => [n, n === pool().length ? n > 1 ? `All ${n}` : 'The only one' : `${n} minigames`, n === pool().length ? 'The whole evening' : '']), count), level: turn('level', 'Computer rivals', () => levelRows()), rivals: () => { const p = rivalPick(); pickOne({ ...p, set: (v) => { p.set(v); savePrefs(); } }); }, own: turn('own', 'Upgrades', () => [[true], [false]]), garage: (i) => ctx.garage(+i, P.players, lobby), who: (i) => ctx.birds().who(+i, { n: P.players, back: lobby, then: lobby }), seats: () => seats(lobby), back: ctx.menu }], 'party');
  }
  /** Whoever plays here for the first time says which flamingo they are. */
  function newcomers() { const i = save().players.findIndex((p, k) => k < P.players && !p.joined); if (i < 0) return lobby(); ctx.birds().who(i, { n: P.players, back: () => { save().players[i].joined = true; newcomers(); }, then: newcomers }); }
  const seat = () => { if (!away) seatPlayers(save(), P.players); ctx.persist(); }, crew = () => away?.crew ?? P.players;
  /** A lone player in a hangout still gets rivals in the games that need somebody to beat. */
  /** Flamingsketball by itself has a difficulty of its own. What the rivals are worth in prize money follows it. */
  const court = () => cleanDials(setupOf(P, 'hoops')), worthOf = () => worth(court());
  const level = (id, alone = false) => (alone && id === 'hoops' ? (setupOf(P, 'hoops').cast === 'none' && crew() > 1 ? OFF : worthOf()) : (away && tooFew(id, away.crew, P.level)) || (GAMES[id].web && LEVELS[P.level].off) ? 1 : P.level);
  /** How many computers come along: the list, and what a choice does to the other settings. */
  const fits = () => 6 - crew(), rivalWord = () => { const n = rivalsFor(crew(), P.level, P.rivals); return n ? `${n}${n === fits() ? ', a full table' : ''}` : 'None, humans only'; };
  const rivalPick = (id) => ({ title: 'How many rivals', rows: () => [[0, 'None, humans only', '', { off: id && tooFew(id, crew(), OFF) ? 'This one needs somebody to beat' : '' }], ...Array.from({ length: fits() }, (_, i) => [i + 1, i ? `${i + 1} computers` : '1 computer', i + 1 === fits() ? 'A full table of six' : '', { off: id && tooFew(id, crew(), 1, i + 1) ? 'Not enough for this one' : '' }])], now: () => rivalsFor(crew(), id ? level(id) : P.level, P.rivals), set: (v) => { if (!v) { P.level = OFF; return; } P.rivals = v === fits() ? 0 : v; if (LEVELS[P.level].off) P.level = 1; } });
  const rivalRow = (id) => !GAMES[id].squad && id !== 'ops';
  /** The board game keeps its own cards; this file only lends it the table. */
  const board = createBoard({ ...ctx, prefs: P, keys: controlsTable, levelRows, looks, seat: () => seat(), lobby: () => lobby() });
  function leave() { stopVoicePoll(); packNotice = null; card = null; phones.close(); audio.still = false; if (cup?.season) { const at = cup.season; cup = null; return at.office(); } if (!away) return lobby(); const { back } = away; away = null; cup = null; back(); }
  /** One game from a building of a hangout, then straight back. */
  function visit(id, players, name, back) { ctx.cards(); away = { crew: players, name, back }; ctx.crew(players); begin([id]); }
  function open() { away = null; ctx.ensureSave(); ctx.cards(); seat(); lobby(); }
  /** A card with minigames in their groups. The tabs show one group at a time. off(id): why it cannot be played now, or nothing. */
  let tab = 'all';
  function choose({ title, note = '', ids, off = () => '', one, back, state }) {
    const G = grouped(ids), what = (id) => GAMES[id].tag ?? (GAMES[id].teams ? 'Two teams' : typeof GAMES[id].camera === 'string' ? 'Split screen' : 'Shared screen');
    show(() => { const at = G.some((g) => g[0] === tab) ? tab : 'all'; return [`<section class="card wide tall"><h2>${title}</h2>${note}<div class="tabs">${[['all', 'All'], ...G].map(([k, name]) => `<button data-do="tab" data-arg="${k}" aria-pressed="${k === at}">${name}</button>`).join('')}</div>${G.filter((g) => at === 'all' || g[0] === at).map(([k, name, L]) => `<h3>${name}</h3><p class="hint">${KINDS[k][1]}</p><div class="wares">${[...L].sort((a, b) => !!off(a) - !!off(b)).map((id) => { const no = off(id); return item(GAMES[id].name, no || what(id), no ? 'Locked' : 'Play', 'one', id, { off: !!no, see: `game:${id}` }); }).join('')}</div>`).join('')}<div class="stack" style="margin-top:14px">${btn('Back', 'back', undefined, 'main')}</div></section>`,
      { tab: (k) => { tab = k; ctx.redraw(); }, one: (id) => { if (!off(id)) one(id); }, back }]; }, state);
  }
  const pick = (only) => choose({ title: only ? 'Phone party' : 'Pick a minigame', note: only ? '<p>Pick a game, scan the code with every phone, and play.</p>' : more(), ids: only ?? EVERY_ID, off: (id) => (!gameOpen(save(), id) ? shutWord(id) : !GAMES[id].joins && tooFew(id, P.players, P.level, P.rivals) ? needWord(id) : ''), one: (id) => begin([id]), back: lobby, state: 'party-games' });
  /** A choice on the rules card. The arena behind the list changes as you choose. p: what pickOne needs. */
  const tune = (p) => pickOne({ ...p, set: (v) => { p.set(v); savePrefs(); begin([...cup.games], null, () => {}); }, back: rules });
  /** was: come back to the party you left for the loadout screen. then: which card to show over the arena. */
  function begin(games, was = null, then = rules) { if (was) { cup = was; return intro(then); } seat(); cup = newCup(save(), { players: crew(), level: level(games[0], games.length === 1), rivals: !GAMES[games[0]].web && (!away || !tooFew(games[0], crew(), level(games[0], games.length === 1), P.rivals)) ? P.rivals : undefined, own: away ? true : P.own, stories: settings.stories !== false, arms: games.length === 1 ? armsOf(P, games[0]) : undefined }, games, randomSeedName()); intro(then); }

  /** Flamingsketball asks before every match who plays on which side, and whether you are the whole team or one bird. What you chose comes back next time. */
  const sides = createSides({ show, esc, btn, audio, kit, toast: ctx.toast, grab: ctx.grab }); let kept = [];
  const seated = (e, i, side) => ({ name: e.name, key: e.key, seat: i, side, lock: !!kept[i]?.lock, ready: false, birds: [e.name, e.name] });
  function sideUp() {
    const D = { ...DEAL, ...armsNow(cup)?.deal }, n = crew(), one = cup.games.length === 1, off = LEVELS[cup.rules.level].off, first = firstSides(n, D.sides === 'together', D.size);
    sidesHere(sides, { clubs: D.clubs.map((c) => { const L = clubOfSetup(setupOf(P, 'hoops'), c); return { name: L.name, color: L.color, sub: '' }; }), folk: Array.from({ length: n }, (_, i) => { const e = humanEntrant(save(), i), was = kept[i]?.side; return seated(e, i, was === undefined || (was < 0 && !one) ? first[i] : was); }), max: D.size, idle: one && n > 1, both: off && n > 1 }, { back: () => rules(), start(V) {
      kept = V.folk.map((p) => ({ side: p.side, lock: p.lock })); const us = V.folk.filter((p) => p.side >= 0); if (us.length < cup.rules.players) { const arms = cup.arms; cup = newCup(save(), { ...cup.rules, players: us.length }, cup.games, cup.seed); cup.arms = arms; }
      if (leagueOn()) { fromLeague(us.map((p) => humanEntrant(save(), p.seat)), us); const g = nextGame(cup); ctx.setSession(new PartySession(g.id, field, { seed: g.seed, skill: g.skill, extra: g.extra }, kit)); return play(); }
      field = lineup(save(), cup, us.map((p) => humanEntrant(save(), p.seat))); const A = armsNow(cup); cup.arms[cup.at] = { ...A, deal: { ...A?.deal, ...seatBirds(field, Object.fromEntries(V.folk.map((p) => [p.key, p])), D.size) } };
      const saga = joinIn(save(), cup, field), g = nextGame(cup); ctx.setSession(new PartySession(g.id, field, { seed: g.seed, skill: g.skill, extra: { ...g.extra, ...(saga ? { saga } : {}) } }, kit)); play();
    } });
  }
  /** Quick play with the birds of today's league. A party of several games keeps its own birds from start to finish. */
  const leagueOn = () => cup.games.length === 1 && cup.games[0] === 'hoops' && ['league', 'stars'].includes(setupOf(P, 'hoops').cast) && !LEVELS[cup.rules.level].off;
  function fromLeague(humans, picks) { const o = setupOf(P, 'hoops'), D = court().dials, M = quickMatch({ seed: cup.seed, clubs: [o.home, o.away], humans, picks, level: brains(D), stars: o.cast === 'stars', size: o.size, secs: o.mins * 60, calls: o.calls, control: o.control, dials: D, pack: packOf(o) }); field = M.birds; cup.arms[cup.at] = { ...armsNow(cup), deal: M.deal }; }
  /** The practice court: what to work on, then straight onto the floor. The same difficulty as a match, so the timing learned here is the timing there. */
  function gym() { show(() => [`<section class="card mid"><h2>Practice</h2><p>No clock and no score. Your shots stay on a small map of the court, and the difficulty is the one of your matches.</p><div class="stack">${Object.entries(GYM).map(([k, [n, w]]) => item(n, w, '', 'drill', k)).join('')}${btn('Back', 'back')}</div></section>`, { drill, back: () => begin(['hoops']) }], 'gym'); }
  function drill(what) { const o = setupOf(P, 'hoops'), D = court().dials, hs = people().slice(0, 4), M = gymOf(quickMatch({ seed: cup.seed, clubs: [o.home, o.away], humans: hs, picks: hs.map(() => ({ side: 0, lock: true })), level: LEVELS[cup.rules.level].off ? 0.6 : brains(D), stars: false, size: 5, secs: 120, calls: 'street', control: 'bird', dials: D, pack: packOf(o) }), what); cup = newCup(save(), { players: hs.length, level: worthOf(), own: true }, ['hoops'], randomSeedName()); field = M.birds; cup.arms = { 0: { deal: M.deal } }; const g = nextGame(cup); ctx.setSession(new PartySession(g.id, field, { seed: g.seed, skill: g.skill, extra: g.extra }, kit)); play(); }
  /** Rosters that somebody brought along, for quick play, seasons and careers. */
  const shelfFor = (sport, T, chosen) => createRosterFiles({ show, files: ctx.files, btn, item, esc, toast: ctx.toast, back: () => begin([sport]), chosen(id) { const o = setupOf(P, sport); SETUPS[sport].put(o, 'pack', id); chosen?.(o); savePrefs(); }, gone(id) { const o = setupOf(P, sport); if (o.pack === id) { SETUPS[sport].put(o, 'pack', ''); savePrefs(); } } }, T);
  const tables = { hoops: shelfFor('hoops', TABLES.rosters, (o) => { if (!['league', 'stars'].includes(o.cast)) o.cast = 'league'; }), flootball: shelfFor('flootball', TABLES.schools) };
  const inGym = () => !!ctx.session()?.sim?.gym;
  /** Rules over a live view of the arena. Nothing moves until someone presses Play. */
  function intro(then = rules) {
    card = null; if (phones.on && !onAir()) phones.close(); field = lineup(save(), cup, guests()); if (gameOf(cup).motor && !guests()) behindWheel(save(), field, `${cup.seed}/${cup.at}`); const saga = !gameOf(cup).motor && !guests() && !leagueOn() ? joinIn(save(), cup, field) : null; if (leagueOn()) { const us = Array.from({ length: cup.rules.players }, (_, i) => humanEntrant(save(), i)), side = firstSides(us.length, armsNow(cup)?.deal?.sides === 'together', setupOf(P, 'hoops').size); fromLeague(us, side.map((q) => ({ side: q, lock: false }))); } stale = false; const g = nextGame(cup); ctx.setSession(new PartySession(g.id, field, { seed: g.seed, skill: g.skill, extra: { ...g.extra, ...(saga ? { saga } : {}) } }, kit)); if (onAir()) phones.begin(ctx.session().sim); then();
  }
  /** What the careers need for friends and nemeses: whose story it is, voices, and a stage. */
  const folk = { folk: { save, persist: () => ctx.persist() }, audio, setStage: (s) => ctx.setStage(s), state: (s) => ctx.state(s) };
  /** Season mode, behind its own button on the card of Flamingsketball. Quick play stays the first button. */
  const people = () => Array.from({ length: crew() }, (_, i) => humanEntrant(save(), i)), rivals = { name: () => gradeName(court()), rows: () => GRADE_IDS.map((g) => [g, GRADES[g][0], GRADES[g][1]]), now: () => court().level, set: (v) => { const o = setupOf(P, 'hoops'); o.level = v; delete o.dials; savePrefs(); }, sliders: (back) => dials.open(back) };
  const dials = createDials({ show, btn, pickOne, esc, now: court, set: (o) => { Object.assign(setupOf(P, 'hoops'), { level: o.level, base: o.base, dials: o.dials }); savePrefs(); } });
  const season = createSeason({ ...folk, show, pickOne, btn, item, esc, humans: people, files: ctx.files, adopt: ctx.adopt, toast: ctx.toast, level: rivals, leave: () => begin(['hoops']),
    scene() { ctx.state('menu'); if (!(ctx.stage() instanceof LineupStage)) ctx.setStage(new LineupStage(looks())); },
    kick(job) {
      if (job.contest) { const M = job.field(people()); field = M.birds; cup = newCup(save(), { players: crew(), level: worthOf(), own: true }, [job.contest], randomSeedName()); cup.season = season; cup.skill = 0.6; cup.arms = { 0: M.extra }; return tipOff(); }
      const hs = people(), V0 = job.sides(hs, (i) => kept[i]), begin = (V) => {
        if (!job.alone || hs.length > 1) kept = V.folk.map((p) => ({ side: p.side, lock: p.lock })); const D = court().dials; cup = newCup(save(), { players: crew(), level: worthOf(), own: true }, ['hoops'], randomSeedName()); cup.season = season; const M = job.field(hs, brains(D), V.folk); field = M.birds; M.deal.dials = D; cup.arms = { 0: { deal: M.deal } }; tipOff();
      }; if (job.alone && hs.length < 2) begin(V0); else sidesHere(sides, V0, { back: () => season.office(), start: begin });
    } });
  const tipOff = () => { ctx.setSession(new PartySession(cup.games[0], field, { seed: cup.seed, skill: cup.skill ?? brains(cup.arms[0].deal.dials), extra: cup.arms[0] }, kit)); play(); };
  /** Seasons and careers of the other sports, each made when somebody first opens it. */
  const sports = {}, sportFor = (id) => (sports[id] ??= (id === 'formula' ? createChamp : tourOf(id) ? createTour : createSport)({ ...folk, settings, show, pickOne, btn, item, esc, humans: () => people().map((h) => ({ ...h, level: levelFor(partsFitted(save().players[h.human])) })), files: ctx.files, toast: ctx.toast, leave: () => begin([id]), levels: LEVELS.filter((l) => !l.off).map((l, i) => [i, l.name, '']), level: () => (LEVELS[P.level].off ? 1 : P.level),
    scene() { ctx.state('menu'); if (!(ctx.stage() instanceof LineupStage)) ctx.setStage(new LineupStage(looks())); },
    kick(job) { const hs = people(), V0 = job.direct ? {} : job.sides(hs, (i) => kept[i]), begin = (V) => { if (V.folk && hs.length > 1) kept = V.folk.map((p) => ({ side: p.side, lock: p.lock })); cup = newCup(save(), { players: crew(), level: job.level, own: true }, [job.sport], randomSeedName()); cup.season = sportFor(id); cup.skill = LEVELS[job.level].skill; const M = job.field(hs, cup.skill, V.folk); field = M.birds; cup.arms = { 0: job.extra(M, setupOf(P, id)) }; tipOff(); }; if (job.direct || (job.alone && hs.length < 2)) begin(V0); else sidesHere(sides, V0, { back: () => sportFor(id).office(), start: begin }); },
  }, tourOf(id) ?? sportOf(id)));
  function matchOver(sim) {
    const R = cup.season.result(sim), pay = shown.rows.filter((r) => r.human >= 0);
    show(() => [`<section class="card ${sim.game.motor ? 'wide' : 'mid'} tall"><h2>${esc(R.title)}</h2>${R.lines.map((t) => `<p>${esc(t)}</p>`).join('')}<div class="stack" style="margin-bottom:14px">${btn(R.back ?? 'Back to the club', 'back', undefined, 'main')}</div>${pay.map((r) => `<p class="purse"><span>${esc(r.name)}</span><b>+${money(r.paid)}</b>${r.sequins ? `<b class="sequins">+${glitter(r.sequins)}</b>` : ''}${r.levelUp ? `<span class="good">Level ${r.levelUp} reached</span>` : ''}</p>`).join('')}${sheetHTML(sim, esc)}</section>`, { back: leave }], 'season-result');
  }
  function rules() {
    ctx.state('menu'); const id = cup.games[cup.at], n = cup.games.length; card = 'rules'; const A = armsNow(cup), G = gameOf(cup), ops = id === 'ops', isle = id === 'royale', one = ops && n === 1, kingCustom = id === 'kingdom' && n === 1;
    if (kingCustom && AI_HERE) checkStudio();
    const packBox = () => {
      if (!kingCustom) return '';
      const ko = setupOf(P, 'kingdom'), active = getPack(ko.set), picked = selectedCategoriesOf(active, ko.cats), mustPick = active && active.categories.length > PACK_PICK_COUNT, baked = active?.voiceDir && Object.keys(active.clips ?? {}).length ? Object.keys(active.clips).length : 0;
      const ui = AI_HERE ? voiceUiState({ studioState, voiceOk, voiceReason, voiceSetup, baked, web: WEB_AI }) : null;
      if (ui) { lastVoiceSig = ui.sig; lastVoiceBtn = ui.btnMode; }
      const catSummary = !active ? '' : mustPick ? (picked.length === PACK_PICK_COUNT ? `Playing: ${picked.map((c) => esc(c)).join(', ')}` : `Pick ${PACK_PICK_COUNT} categories to play (${picked.length}/${PACK_PICK_COUNT})`) : active.categories.map((c) => esc(c)).join(', ');
      const voiceBtns = ui ? (ui.busy ? btn('Cancel voice download', 'packVoicesCancel') : ui.needsVoices ? btn(ui.voiceBad ? 'Repair voices' : 'Download voices', 'packVoices', undefined, 'alt') : '') : '';
      const voiceMeta = ui ? `<p class="pack-err" data-pack-voice-err${ui.error ? '' : ' hidden'}>${esc(ui.error)}</p><small data-pack-voice-note>${esc(ui.note)}</small><div class="voice-prog" data-pack-voice-bar${ui.showBar ? '' : ' hidden'}><div class="voice-track"><div class="voice-fill${ui.indeterminate ? ' indet' : ''}" data-pack-voice-fill style="width:${ui.indeterminate ? 38 : ui.pct}%"></div></div><div class="voice-meta" data-pack-voice-meta>${esc(ui.meta)}</div><div class="voice-detail" data-pack-voice-detail${ui.detail ? '' : ' hidden'}>${esc(ui.detail)}</div></div><details class="voice-log" data-pack-voice-log-wrap${ui.logs.length ? '' : ' hidden'}><summary>Live setup log</summary><pre data-pack-voice-log>${esc(ui.logs.join('\n'))}</pre></details>` : '';
      return `<div class="drop-pack" data-pack-drop="1"><b>Custom trivia: drag &amp; drop a .csv here</b><small>Format: Category, Question, Correct Answer, Wrong 1, Wrong 2, Wrong 3. Import as many categories as you want, then pick ${PACK_PICK_COUNT} to play (1 per land).</small><div class="row">${btn('Choose .csv file', 'packPick', undefined, 'alt')}${mustPick ? btn(picked.length === PACK_PICK_COUNT ? `Change ${PACK_PICK_COUNT} categories` : `Pick ${PACK_PICK_COUNT} categories`, 'packCats', undefined, picked.length === PACK_PICK_COUNT ? '' : 'main') : ''}${btn('Download template', 'packTemplate')}${voiceBtns}${active && !active.builtin ? btn('Remove pack', 'packDel', active.id) : ''}</div>${active ? `<p class="pack-ok">Loaded: <b>${esc(active.name)}</b> — ${active.count} questions across ${active.categories.length} ${active.categories.length === 1 ? 'category' : 'categories'} (${catSummary})</p>` : ''}<p class="note ${packNotice?.err ? 'pack-err' : 'pack-ok'}" data-pack-status aria-live="polite"${packNotice?.text ? '' : ' hidden'}>${esc(packNotice?.text ?? '')}</p>${voiceMeta}</div>`;
    };
    const kingNeedsPick = () => kingCustom && needsCategoryPick(getPack(setupOf(P, 'kingdom').set), setupOf(P, 'kingdom').cats);
    const kingWarnVoice = () => { if (!kingCustom || !AI_HERE) return; const ko = setupOf(P, 'kingdom'), active = getPack(ko.set), baked = active?.voiceDir && Object.keys(active.clips ?? {}).length; if (active && !baked && ko.voice !== 'babble' && (studioState === 'none' || (studioState === 'on' && voiceOk === false))) ctx.toast('Voice AI not verified — playing with flamingo babble. Use "Download voices" for AI host.'); };
    show(() => [`<section class="card mid tall"><h2>${ops ? `${G.name}: ${G.title}` : G.name}</h2><p>${n > 1 ? `Game ${cup.at + 1} of ${n}. ` : ''}${G.blurb}</p>${ops && !one ? `<p>${G.place}${A.twist === 'none' ? '' : `. Twist: ${TWISTS[A.twist].name}`}</p>` : ''}<div class="stack">${G.web && !phones.here().length ? btn('Let the phones join', 'join', undefined, 'main') : btn('Play', 'play', undefined, 'main')}${id === 'formula' && n === 1 && !away ? btn('Championship: drivers and constructors', 'season', undefined, 'alt') : ''}${G.view && n === 1 && phones.can && !(G.web && !phones.here().length) ? btn(phones.on ? `Phones: ${phones.here().length || 'nobody'} joined` : id === 'quiz' ? 'Join with phones as buzzers' : 'Join with phones', 'join', undefined, 'alt') : ''}${(away || one) && !G.web && id !== 'hoops' ? opt('Computer rivals', LEVELS[cup.rules.level].name, 'level') + (n === 1 && rivalRow(id) ? opt('How many rivals', cup.field.length || 'None, humans only', 'rivals') : '') : ''}${one ? opt('Computers and teams', LEVELS[cup.rules.level].off ? 'Off' : crewWord(crewFor(O.crew, cup.rules.players, G.squad, G.teams), G.teams), 'mates') : ''}${one ? `${opt('Mode', `${G.title}${O.mode === 'any' ? ', by surprise' : ''}`, 'mode')}${opt('Map', `${G.place}${O.map === 'any' ? ', by surprise' : ''}`, 'map')}${opt('Twist', `${TWISTS[A.twist].name}${O.twist === 'any' ? ', by surprise' : ''}`, 'twist')}` : ''}${isle && n === 1 ? opt('Teams', FLOCKS[A.flock], 'flock') : ''}${n === 1 ? setupRows(P, id, crew(), 'deal') : ''}${packBox()}${id === 'hoops' && n === 1 && !LEVELS[cup.rules.level].off ? btn('Sliders', 'dials', undefined, 'alt') : ''}${(id === 'hoops' || sportOf(id) || tourOf(id)) && n === 1 && !away ? btn('Season mode', 'season', undefined, 'alt') + btn('Career mode', 'career', undefined, 'alt') : ''}${id === 'hoops' && n === 1 && !away ? btn('Practice court', 'gym', undefined, 'alt') + btn('Rosters of your own', 'tables', undefined, 'alt') : ''}${id === 'flootball' && n === 1 && !away ? btn('Schools of your own', 'tables', undefined, 'alt') : ''}${heard() ? opt('Commentary', BOOTH[settings.booth] ?? BOOTH.on, 'booth') : ''}${id === 'hoops' ? opt('Camera', VIEWS[settings.court] ?? VIEWS.play, 'view', true) + opt('Shot meter', { ring: 'A ring round the bird', off: 'Off' }[settings.meter] ?? 'A bar beside the bird', 'shotBar') : ''}${ops ? btn('Loadouts and attachments', 'kits', undefined, 'alt') : ''}${G.motor ? opt('Storylines in car races', settings.stories === false ? 'Off' : 'On', 'stories', true) : ''}${G.motor ? btn('Car garage: setup, paint, driving help', 'cars', undefined, 'alt') : ''}</div>${isle ? `<p>Touch chests and anything glowing to pick it up. Brighter colours are better guns: ${RARE.map(([n, c]) => `<b style="color:${c}">${n.toLowerCase()}</b>`).join(', ')}. Health does not come back by itself, so carry shrimp cocktails. If you fall early on, you get one second wind and drop back in.</p>` : ''}${ops ? `<p>Kills in one life earn killstreaks. When one is ready it says so on your screen: press ${kit.input.families().map((f) => padWords('L1', f)).join(' or ')}, or F or / on the keyboard, to call it in.</p>` : ''}
      ${G.web ? '<h3>How to play</h3><p>Everything happens on your phone: write, draw, choose and vote. The big screen shows the rest.</p>' : `<h3>Controls</h3>${controlsTable(id, kit.input.families(), G)}`}<p>${!G.helps.length ? '' : cup.rules.own ? `Upgrades that help here: ${G.helps.map((k) => STAT_NAMES[k]).join(', ')}.` : 'Everyone has the same upgrades.'}</p>${G.web ? '' : `<p class="pads">${padText()}</p>`}<div class="row" style="margin-top:12px">${G.web ? '' : btn('Controllers', 'seats')}${btn(away ? `Back to ${esc(away.name)}` : 'Leave', 'back')}</div></section>`,
    { play: () => (G.web && !phones.here().length ? (phones.can ? join() : ctx.toast('Phones can only join at the computer the game is installed on')) : kingNeedsPick() ? (ctx.toast(`Pick ${PACK_PICK_COUNT} categories before playing`), tune(setupPick(P, 'kingdom', 'cats', crew()))) : id === 'hoops' ? sideUp() : GAMES[id].joins && field.length < G.least ? ctx.toast(G.people ? 'Needs three phones or more. Computers cannot draw' : `Needs ${{ 2: 'two', 3: 'three' }[G.least] ?? 'four'} birds or more. ${phones.can && G.view ? 'Let phones join, or add' : 'Add'} computer rivals`) : (kingWarnVoice(), onAir() ? phones.settle(() => { if (card === 'rules') play(); }, (L) => ctx.toast(`Waiting for ${waitWord(L)}…`)) : play())), packPick: pickPackFile, packCats: () => tune(setupPick(P, 'kingdom', 'cats', crew())), packTemplate: downloadTemplate, packVoices: startVoiceDownload, packVoicesCancel: cancelVoiceDownload, packDel: async (pid) => { await deletePack(pid); const ko = setupOf(P, 'kingdom'); ko.set = 'park'; ko.cats = []; savePrefs(); begin(['kingdom']); showPackNotice('Removed custom trivia pack'); }, booth: () => ctx.opt('booth'), stories: () => { settings.stories = settings.stories === false; savePrefs(); begin([...cup.games], n > 1 ? Object.assign(cup, { arms: {}, rules: { ...cup.rules, stories: settings.stories } }) : null); }, join, rivals: () => tune(rivalPick(id)), mates: () => openCrew(ctx, { O, now: () => { const X = gameOf(cup); return { names: Array.from({ length: cup.rules.players }, (_, i) => humanEntrant(save(), i).name), most: X.squad, teams: X.teams, off: !!LEVELS[cup.rules.level].off }; }, save: savePrefs, back: () => begin([...cup.games]) }), cars: () => garage.open(0, crew(), () => { begin([...cup.games], cup); }, G.kind), gym, tables: () => tables[id].open(), dials: () => dials.open(() => begin([...cup.games])), season: () => (id === 'hoops' ? season : sportFor(id)).open('season'), career: () => (id === 'hoops' ? season : sportFor(id)).open('career'), view: () => ctx.opt('court'), shotBar: () => ctx.opt('meter'), deal: (k) => tune(setupPick(P, id, k, crew())), flock: () => tune({ title: 'Teams', rows: flockRows, now: () => R.flock, set: (v) => { R.flock = v; } }), seats: () => seats(rules), ...Object.fromEntries(Object.keys(TITLES).map((k) => [k, () => tune(opsPick(O, k, () => armsNow(cup).mode))])), kits: () => loadouts.open(0, crew(), () => { begin([...cup.games], cup); }), back: leave, level: () => tune({ title: 'Computer rivals', rows: () => levelRows(away && tooFew(id, away.crew, OFF) ? 'This one needs somebody to beat' : ''), now: () => level(id), set: (v) => { P.level = v; } }) }], 'rules');
  }
  /** The three ball games have commentators. Names they do not know yet are made first, if this computer makes voices. */
  const heard = () => !!(ctx.session()?.sim?.game && booths(ctx.session().sim));
  function play() { stopVoicePoll(); if (stale && onAir()) intro(() => {}); card = null; hide(); document.activeElement?.blur(); hud.msg = []; const id = cup.games[cup.at], tune = audio.nextSong(id === 'ops' || id === 'royale' ? 'thrash' : null, ownTune(id), null, () => ownTune(id)); audio.still = id === 'danceOff'; hud.tune(null); ctx.state('race'); return tune; }
  function paused(note) {
    if (board.on) return board.paused(note); const G = gameOf(cup);
    show(() => [`<section class="card tall"><h2>Paused</h2>${ctx.coach.by ? `<p>By <b>${esc(ctx.coach.by)}</b></p>` : ''}${note ? `<p>${esc(note)}</p>` : ''}<div class="stack">${btn('Resume', 'resume', undefined, 'main')}${ctx.coach.rows()}${ctx.session()?.motor && ctx.session().humans.length ? btn('Camera','camera') + btn('Wheel tuning','wheelTune') : ''}${btn('Set up controllers', 'seats')}${inGym() ? btn('Practise something else', 'again') : btn(cup.season ? 'Restart the match' : 'Restart minigame', 'again')}${btn(inGym() ? 'Leave practice' : cup.season ? 'Leave the match, it will not count' : away ? `Back to ${esc(away.name)}` : 'Leave party', 'quit')}</div><h3>${G.title ?? G.name}</h3>${controlsTable(cup.games[cup.at], kit.input.families(), G)}<details><summary>Options</summary>${ctx.optionList()}</details><p class="pads">${padText()}</p></section>`,
    { camera: () => pauseCamera(ctx, () => paused(note)), wheelTune: () => pauseWheel(ctx, () => paused(note)), ...ctx.coach.on(() => paused(note)), resume: ctx.resume, seats: () => seats(() => { ctx.state('paused'); paused(note); }), again: () => (inGym() ? gym() : cup.season ? tipOff() : intro()), quit: () => (inGym() ? begin(['hoops']) : leave()), opt: ctx.opt }], 'pause');
  }

  /** Called once the winner has had their dance. */
  function finished() {
    if (board.on) return board.finished(); const sim = ctx.session().sim; shown = finishGame(save(), cup, sim, field); shown.game = sim.game; shown.sim = sim; shown.known = sim.game.motor && !cup.season ? parked(save(), field, sim.birds) : shown.done && !cup.season ? settleUp(save(), cup, sim, field) : ''; shown.roll = cup.games.length === 1 ? rollDone(save(), sim) : null; ctx.persist(); audio.still = false; const best = Math.min(...shown.rows.filter((r) => r.human >= 0).map((r) => r.rank)); audio.cheer(best === 1); ctx.state('results'); if (cup.season) matchOver(sim); else scores();
  }
  function scores() {
    const { rows, table, done, game, sim } = shown, multi = cup.games.length > 1, top = rows.filter((r) => r.rank === 1), solo = rows.length === 1, draw = !solo && top.length === rows.length, title = solo && !game.final ? 'Finished!' : game.final ? esc(game.final(sim)) : sim.clubs && !draw ? `The ${sim.clubs[sim.ranked[0].team].name} win!` : sim.flock > 1 && !draw ? `${sim.ranked.filter((b) => b.rank === 1).map((b) => esc(b.name)).join(', ')} win!` : draw ? 'A draw!' : game.teams ? (rows.every((r) => r.human >= 0) ? `${top.map((r) => esc(r.name)).join(' and ')} win${top.length > 1 ? '' : 's'}!` : top.some((r) => r.human >= 0) ? (rows.some((r) => r.human >= 0 && r.rank !== 1) ? `${TEAM_NAMES[sim.birds.find((b) => b.human === top.find((r) => r.human >= 0).human).team]} team wins!` : 'Your team wins!') : 'Rivals win') : top.length > 1 ? 'A tie at the top!' : `${esc(top[0].name)} wins!`;
    const pay = rows.filter((r) => r.human >= 0 && r.human < 4).sort((a, b) => a.human - b.human), word = game.survival ? (r) => (r.bird.out ? `${r.bird.outAt.toFixed(1)} s` : 'Survived') : (r) => tally(sim, r.bird);
    const R2 = shown.roll, stars = R2 ? `<p class="big">${R2.passed ? '★'.repeat(R2.stars) + '☆'.repeat(3 - R2.stars) : esc(jobWord(R2.level))}</p>${R2.passed && R2.stars < 3 ? `<p class="hint">One star for finishing, one for ${game.par} seconds or less, one for most of the shrimps.</p>` : ''}` : '';
    show(() => [`<section class="card ${game.motor ? 'wide' : 'mid'} tall"><h2>${title}</h2>${stars}${shown.known ? `<p class="good">${esc(shown.known)}</p>` : ''}<div class="stack" style="margin-bottom:14px">${multi ? btn(done ? 'Final podium' : 'Next minigame', 'next', undefined, 'main') : `${R2?.passed && R2.level.n < 49 ? btn(`Next: ${esc(levelOf(R2.level.n + 1).name)}`, 'level', undefined, 'main') : ''}${btn(R2 && !R2.passed ? 'Try again' : 'Play again', 'again', undefined, R2?.passed && R2.level.n < 49 ? '' : 'main')}${R2 ? btn('Choose a level', 'levels') : ''}`}<div class="row">${multi || away ? '' : btn('Pick another', 'pick', undefined, 'alt')}${btn(away ? `Back to ${esc(away.name)}` : multi && !done ? 'Leave party' : 'Party lobby', 'back')}</div></div>
      ${game.motor && !multi ? '' : `<div class="scroll"><table><tr><th>Pos</th><th>Flamingo</th><th>${game.survival || game.timed ? 'Result' : `Score`}</th>${multi ? '<th>Points</th><th>Total</th>' : ''}</tr>${rows.filter((r) => rows.length < 20 || r.rank <= 10 || !r.extra).map((r) => `<tr class="${r.human >= 0 ? 'me' : ''}"><td>${r.rank}</td><td>${esc(r.name)}</td><td>${word(r)}</td>${multi ? (r.extra ? '<td></td><td></td>' : `<td>+${r.points}</td><td>${table.find((t) => t.key === r.key).points}</td>`) : ''}</tr>`).join('')}</table></div>`}
      ${pay.map((r) => `<p class="purse"><span>${esc(r.name)}</span><b>+${money(r.paid)}</b>${r.sequins ? `<b class="sequins">+${glitter(r.sequins)}</b>` : ''}${r.bonus ? `<span>includes ${money(r.bonus)} party bonus</span>` : ''}${r.levelUp ? `<span class="good">Level ${r.levelUp} reached</span>` : ''}</p>`).join('')}${sheetHTML(sim, esc)}</section>`,
    { next: () => (done ? podium() : intro()), again: () => begin([...cup.games]), level: () => { setupOf(P, 'rollOut').level = shown.roll.level.n + 1; savePrefs(); begin(['rollOut']); }, levels: () => { begin(['rollOut']); tune(setupPick(P, 'rollOut', 'level', crew())); }, pick: () => { phones.close(); ctx.setStage(new LineupStage(looks())); ctx.state('menu'); pick(); }, back: leave }]);
  }
  function podium() {
    ctx.state('results'); const t = standings(cup, field), tie = t.length > 1 && t[1].points === t[0].points && t[1].wins === t[0].wins; ctx.setStage(new PodiumStage(t, 'salt', 'liquid')); audio.cheer(t[0].human >= 0);
    show(() => [`<section class="card mid tall"><h2>${t.length === 1 ? 'Party complete!' : tie ? `${esc(t[0].name)} and ${esc(t[1].name)} share it!` : `${esc(t[0].name)} wins the party!`}</h2><div class="stack" style="margin-bottom:14px">${btn('Party again', 'go', undefined, 'main')}<div class="row">${btn('Party lobby', 'lobby')}${btn('Main menu', 'back')}</div></div>
      <div class="scroll"><table><tr><th>Place</th><th>Flamingo</th><th>Wins</th><th>Points</th></tr>${t.map((r, i) => `<tr class="${r.human >= 0 ? 'me' : ''}"><td>${ord(i + 1)}</td><td>${esc(r.name)}</td><td>${r.wins}</td><td>${r.points}</td></tr>`).join('')}</table></div></section>`,
    { go: () => begin(fresh()), lobby, back: ctx.menu }]);
  }
  return { phones, visit, choose, open, lobby, paused, finished, begin, board, rules: P, get cup() { return cup; } };
}
