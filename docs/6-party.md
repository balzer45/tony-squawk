# 6. Party mode

## Chess (phase 1)

Party → Chess opens a shared table for two local players or a bot. Turn computer rivals on in the lobby for bot play. Choose a side against the bot. Select a square twice to cancel, or use Back. Tap, drag or use the menu cursor and confirm. Flip rotates the board. Sunset and Lagoon switch in place.

The table lives in TABLE_GAMES in src/party/games.js. Its turn loop in src/party/chess/ui.js keeps it out of timed cups, board draws and LAN matchmaking. Rules use the vendored chess.js 1.4.0 module. Only bot games start the separate single-threaded Stockfish.js 17.1 lite worker under data/stockfish. Serve both worker files together with application/wasm for the binary. No save or network format changes.

The isolated test/chess.html uses a mock menu without game audio or gamepad polling. Use a fresh test server with WASM support. For the actual menu and sound, test through Party in the game.

## Party games

Twenty minigames for six flamingos (twelve in Beak Ops, ten in five-a-side basketball, forty in the battle royale): one to four players and the rest rivals. **Computer rivals: Off** in the lobby makes it humans only. A minigame opens in Party when your campaign reaches the chapter whose hangout has it (`gameOpen` in `cup.js`); on a LAN the host's campaign decides. Everyone plays as the flamingo from their garage, with its name, colours, gear and dance.

The rules run in Node without a screen, like the racing: `PartySim.js` is the shared engine (run, jump, glide, dash, shove) at 60 steps a second, and each game plugs its own rules and rival brain into it.

| File in `src/party` | Job |
|---|---|
| `PartySim.js` | Shared movement, collisions, ranking, countdown |
| `opsModes.js`, `opsMaps.js`, `opsGuns.js`, `opsStreaks.js` | Beak Ops: modes and twists, maps, guns with attachments and loadouts, killstreaks |
| `opsSet.js`, `opsScenery.js`, `guns.js`, `opsHUD.js`, `loadout.js` | How it looks: guns in hand, each map's own scenery, the models, the overlay, the loadout screen |
| `isle.js`, `royale.js`, `isleSet.js`, `royaleHUD.js` | The battle royale: the island, its rules and rivals, how it looks, its overlay and maps |
| `games.js`, `rollout.js`, `longshot.js`, `ops.js`, `royale.js`, `brawl.js`, `baseball.js`, `hoops.js`, `golf.js`, `decathlon.js`, `fishing.js` | The twenty games |
| `hoops.js`, `hoopsGame.js`, `hoopsTeams.js`, `hoopsSet.js`, `hoopsHUD.js`, `hoopsCam.js`, `hoopsMoves.js`, `hoopsCoach.js`, `hoopsPlays.js`, `hoopsMotion.js`, `hoopsSpace.js`, `hoopsZone.js`, `hoopsOrders.js`, `hoopsPause.js`, `hoopsClock.js`, `hoopsCards.js`, `hoopsPass.js`, `hoopsRefs.js`, `arenaSet.js`, `season.js`, `seasonMenu.js` | Basketball: the ball, the rules, the clubs, how it looks, score and box score, the camera behind the play, what the buttons and the stick do, the coach, the plays and who guards whom, moving without the ball, zones, skills and badges, passing, the referees, the arena, season mode and its screens |
| `tennis.js`, `tennisSet.js`, `tennisHUD.js` | Flamin-Ace: the shots, the scoring and the rivals; the court; the scoreboard |
| `golf.js`, `golfCourse.js`, `golfBall.js`, `golfCaddy.js`, `golfSet.js`, `golfHUD.js` | Golf: the rules, the holes, the ball, the advice and rivals, how it looks, the overlay |
| `decathlon.js`, `decaEvents.js`, `decaSet.js`, `decaHUD.js` | Beakathlon: the running order, the ten events and their rivals, the stadium, the overlay |
| `setups.js` | The choices on the rules cards of basketball and golf, here and on a LAN |
| `arena.js`, `guns.js`, `teams.js`, `opsSet.js`, `opsHUD.js`, `brawlSet.js`, `baseballSet.js`, `hoopsSet.js`, `setkit.js` | Maps, guns and scenery for the big ones |
| `stats.js` | Turns racing parts into party stats |
| `cup.js` | Line-up, points, pay |
| `PartySession.js`, `sets.js`, `PartyHUD.js` | Cameras and birds; arenas; overlays |
| `menu.js` | Lobby, rules card, scores, podium |

## The games

| Game | Goal | Screen | Upgrades that help |
|---|---|---|---|
| Flamin' Floor | Last bird on a floor that falls away | Shared | Speed, jump, gliding, steering |
| Bumpmingo | Dash rivals off a shrinking disc | Shared | Balance, dash, recharge, acceleration |
| Flock 'n' Roll | Race a bubble down a floating road | Split | Speed, grip, steering, brakes, dash |
| Shrimply the Best | Catch falling shrimp, avoid urchins | Shared | Reach, speed, off-road, brakes |
| Beak Ops | First-person shooter: eleven modes, thirteen maps, your own loadouts | Split | Dash, balance, recharge, boost tank, steering, speed |
| Flockdown | Battle royale: forty birds, one island, last flock standing | Split | Speed, gliding, dash, balance, recharge, boost tank, steering |
| Beak Brawl | Melee fight, most knockouts in 100 s | Split | Dash, boost tank, recharge, balance, steering, speed |
| Hot Eggtato | Pass the ticking egg | Shared | Speed, acceleration, steering, recharge |
| Flamin-Go Long | Three long flights through five stages to a target | Split | Gliding, speed, steering, air control, boost tank, recharge, reach, balance, brakes, grip |
| Pinkasso | Cover the most floor | Shared | Speed, reach, off-road, steering |
| Flamingone Fishing | Cast, hook, reel without snapping the line; big and gold fish score most | Shared | Reach, balance, recharge |
| Flamin-Go-Round | Jump two spinning bars | Shared | Jump, gliding, balance, air control |
| Flamingoal | Two teams, three a side with rivals, first to five | Shared | Dash, speed, balance, steering |
| Flamingsketball | Full-court basketball with clubs, quarters, fouls and a box score | Shared | Speed, jump, reach, balance, dash |
| The Beakiful Game | Real soccer, eleven or seven a side, two halves, or a penalty shootout | Shared | Speed, dash (shots), grip and reach (passes, first touch), balance (duels), jump (headers, dives), tank |
| Flootball | College football, eleven a side, four quarters | Shared | Speed, balance (tackles and blocks), dash, reach, jump |
| Flamingolf | Eighteen holes, fewest strokes | Split | Dash (distance), balance (a wider clean zone), off-road, grip, speed, reach, boost tank (power shots) |
| Beakathlon | All ten events, most points | Split | Every upgrade helps somewhere: speed and accel in the sprints, tank and recharge in the 400 and 1500 metres, jump and glide in the jumps, dash and reach in the throws |
| Beaksball | Two teams, two innings, three outs a side | Shared | Speed, dash, steering, reach |
| Flaminking | Hold a moving circle on ice | Shared | Balance, grip, dash, acceleration |
| Flamingo-Go | Hit arrows on the beat | Shared | Balance (wider timing), recharge and boost tank (bigger streaks) |

## The big ones

**Beak Ops.** Real guns, first person, hardcore. Aim down sights, crouch, slide, go prone, reload, peck up close. Health comes back when you stay out of trouble. A radar shows friends always, and enemies when they fire. The first screen sets **Mode**, **Map** and **Twist**; each can be a surprise, and a longer party shuffles all three.

| Mode | How it is won |
|---|---|
| Team Deathmatch | Most kills in five minutes |
| Kill Confirmed | Pick up the plume of whoever you shot; pick up your own side's to deny it |
| Domination | Hold perches A, B and C |
| Hot Nest | Hold one nest alone; it moves every forty seconds |
| Capture the Egg | Bring their egg home while yours is there |
| Blow the Nest | Plant or defuse a bomb, one life a round |
| Free-for-All | Everyone for themselves |
| Gun Game | A new gun with every kill |
| One in the Chamber | One bullet, one kill, four lives |
| Bird Flu | Shotguns against sick birds who spread it by pecking |
| Heavy Bird | One bird has the minigun; take it by taking them down |

*Maps:* The Estate, The Pink Motel, Shrimp Dock, No Man's Land (shelling), Studio Forty-Squawk, Moon Nest (half gravity), The Eye Gallery, Our Lady of the Wading Pool, The Feather Foundry (lava), Stilt Town, The Night Train (mind it), Snowball Fort and The Shoebox. Each is the same for both sides turned half way round.

*Twists:* big heads, moon boots, hardcore, espresso, vampire, lights out, and snipers, shotguns, pistols or rockets only.

*Loadouts:* six per player, kept in the save. Each has a gun (13), a sight, barrel, grip and magazine, a sidearm, something to throw and a set of killstreaks. Every attachment gives something and shows on the gun. D-pad left and right, or T and [, picks one before the match, in the first seconds of a life, or while you wait to return.

*Killstreaks:* kills in one life fill the ladder on the right of the screen. When one is ready a banner names it and shows the button: **L1 or D-pad up, F, or /**. It waits for you, even if you die. Strike: radar, airstrike, gunship goose, carpet bombing. Support: radar, supply drop, sentry gun, team armour. Chaos: jammer, angry gulls, gunship goose, carpet bombing. Crates also fall for anybody, with a rocket launcher, a minigun, armour, double damage or a free streak.

*Dying* lets out a squawk, louder the closer you are, in the bird's own voice. This holds in every minigame.

Hold crouch to go prone. You can keep firing on the way down, so drop shots work; a jump gets you up. Blood and gore has its own switch in Options. Camping is hard on purpose: birds always return to their own nest, away from watched spots, and cannot be hurt for three seconds or until they shoot. Enemy nests warn you, then their guards open fire after four seconds. Killing a bird within five seconds of its return earns no streak and puts you on their radar.

**Flockdown.** Forty birds on an island 2.2 km across: all thirteen Beak Ops maps as towns, 24 hamlets, roads, a snowy peak, a volcano, a desert, a swamp and moon fields. The rules card sets **Teams**: alone, pairs or fours, with players on the same side. A match takes four to seven minutes.

1. *The way in.* A golden goose crosses the island. Cross jumps off, and in the air it opens or folds your wings. They open by themselves near the ground.
2. *Loot.* You start with a beak. Touch chests and glowing things to take them. Two guns fit; with both hands full, Square swaps for the one at your feet. Rarity runs from common to legendary: up to four attachments and 20% more damage. Armour adds 50, up to 100. Cocktails heal 60 (L1, F or /); health does not come back by itself.
3. *Getting about.* A sprint builds up to nearly double speed, faster still on roads, slower in water. Green pads throw you back into the air. The map is on D-pad left and right, T or [.
4. *The haze.* Six rings, each inside the last. The purple outside hurts more every time. The white ring on the map is where to be next. Supply crates fall inside it.
5. *Falling.* In the first two rings you get one second wind and drop back in with a pistol. In a flock, you also return while the ring is still wide and a friend is up.

What stands round the towns (chimneys, crane legs, the cathedral's glass) is listed once in `landmarks.js`; the painter and the walls both read it, so what you see is what is solid. `test/solid.test.mjs` pushes birds into everything on the island and in all Beak Ops maps, and compares every painted surface at body height with the walls.

Rivals choose a town, loot, fight, heal and run from the haze by the same rules, and know their way through every building.

**Flamin-Ace.** Singles and doubles end on a winning score, with no match clock. This includes tour matches and the first-to-five tiebreak on the board. A tiebreak always takes a two-point lead. Five shots on four buttons; press early and hold to charge. `send` works out a flight that lands where it was aimed and always clears the net, so the only ways to lose a ball are to be too late or to aim badly. Harder shots carry more spin (`g` grows with the charge); without it the net would slow every ball to the same speed. Topspin answers slice and the other way round. Good shots fill `heat`: a third buys a hot shot, all of it the Grand Squawk, and either can be blocked by pressing at the last moment. Rallies past seven shots get faster. `foresee` finds where a ball lands and where it is best met: the ring on the floor and the rivals both use it. People are never benched for a computer. Five floors change the bounce.

**Flamin-Go Long.** A flight is about a kilometre and thirty seconds, and each is harder than the last. Stick up dives for speed, stick down climbs. The dash button flaps: three times, and they grow back. Jump folds the wings, and opens them again.

| Stage | What is there |
|---|---|
| The Ring Run | Rings down a winding slope; more in a row, more points |
| Balloon Fair | Balloons to dodge, warm air to climb in |
| The Stone Teeth | Four arches, 15 points each |
| Thunder Alley | Clouds that sting, wind that swings, a golden egg |
| The Target | 20 to 150 points; it moves from the second flight on |

In the air: rings (speed), shrimp (points), feathers (height and all flaps back), a magnet (pulls shrimp), a bubble (one free knock), a chili (four fast seconds) and the egg (doubles the landing). Everyone has their own set, so nobody can take yours. A stage without falling in the sea is worth 10; a whale throws you back for 10 points. `longshot.js` has the rules and the layout, `longshotSet.js` the scenery, `longshotHUD.js` the overlay.

**Choosing.** All menus share `src/ui/picker.js`. A setting with three or more choices opens a list: tick one and it counts at once, the list stays, and Circle, Esc or Done returns to the same button. Two choices flip in place. In `main.js`, `show(draw, id)` remembers the highlight, scroll bar and folds of each screen by its `id`. `test/menu-check.js` walks every list in the running game.

**Sprinting.** In Flamingsketball, Beaksball (fielding and running the bases), Flootball and The Beakiful Game, hold the right trigger, or Q or comma. The bar at your feet is your breath: about three seconds, longer with a bigger boost tank. A click of the left stick keeps you going until you let go of it. Rivals sprint too. A game turns this on with `sprint: { secs, more }`; `PartySim.pace` does the rest, and a tired bird can only fill that breath back up to what is left in its legs (`ceiling` in `sportRotation.js`).

**Beak Brawl.** Light hits chain into three; heavy hits break a guard. Blocking just before a hit lands parries it and leaves the attacker open. Bats, katanas and hammers drop in and wear out. Hearts heal.

**Flamingsketball.** Alone it opens with five a side, four quarters of two minutes and two of sixteen clubs, all on the rules card; a party plays a short three-a-side match. **Play** is quick play; **Season mode** is a button further down.

**A half-court game.** The court has four times the floor of the first one (`FLOOR` in `hoops.js`); the hangouts keep their small one. `hoopsPlays.js` holds eight plays: high screen, horns, staggered screens, give and go, backdoor, post, isolation, swing. Rivals walk the ball up, line up, run one, and only then improvise; a steal or a long rebound is run out as a fast break. Friends of a player do the same for a called play, and set screens for each other when none is called. In defence everybody has their own bird, gets back between it and the hoop, faces the ball, helps from the far side, and trades birds on a good screen.

**Moving without the ball.** After the play, or instead of it, a side with four or more keeps moving (`hoopsMotion.js`): cuts, screens away from the ball, back cuts and give and go, always with somebody filling the empty spot. The holder waits for an open friend for a few seconds. In computer matches about half of all shots come with room, against 38% before.

**Room.** `hoopsSpace.js` hands out places round the ball: top, wings and corners, with a big bird beside the lane. It keeps them apart, uses both sides of the floor, and shifts everybody along when the ball moves, also round a player. Birds bend their way round friends (`roomy`), except to set or use a screen. Throw-ins have places too: one bird comes for the ball, the others spread out or run ahead (`throwPlaces`).

**Man and zone.** `hoopsZone.js` has six ways to guard man to man and five zones: two-three, three-two, one-three-one, one-two-two, and box and one. Rivals play man about six times out of seven and change when they are being beaten. Without the ball, D-pad left opens the list and more taps go through it; D-pad right goes back. The coach's board has the same list. A small green arrow next to your bird points at the one you should be guarding (`dutyOf`), in a zone at whoever is in your part of it.

**Weight.** `heft` in `hoopsGame.js` gives feet a body to carry: the first steps are quick, top speed takes a run-up of a second or two, and stopping or turning costs a step or two. A dribble move on the right stick is the quick way out, and it freezes a defender who leans the wrong way. `crash` handles bodies: the faster they meet, the more both lose, up to a fumble, a foul or a bird on the floor. A set defender or a screen gives little, and friends brush past.

**Its two cameras.** *Behind the play* looks down the court at the hoop under attack, keeps every player at this computer in the picture, and cuts to the other end when the ball changes hands. *From the side* never moves round. The choice belongs to each computer, also on a LAN: `hoopsCam.js` turns the sticks to match before the game sees them, so the rules only know one direction. A direction held through a cut keeps its meaning until the stick moves, at most 0.9 seconds. The cut replaced a swing, which failed the strobe check at 0.96 against a limit of 0.25; the court's quiet lines and flower are there for the same reason.

| | Controller | WASD keys | Arrow keys |
|---|---|---|---|
| Shoot: hold, let go in the green; run at the hoop to dunk | Square | Space | Right Shift |
| Pass | Cross | E | . |
| Jump to block or rebound | Triangle | Space | Right Shift |
| Dribble moves | Right stick | Left Shift and a direction | Enter and a direction |

The rules card and the pause page list the rest.

- **With the ball.** Stick flicks are crossovers, between the legs, behind the back, hesitations, in-and-outs, step backs and spins, bigger with R2. A held stick away from the hoop is a rhythm shot. Driving in, the stick picks a lay-up, scoop, reverse, floater, euro step, hop step or spin. Dunks have a green of their own. L2 backs a defender down for hooks, fades, drop steps and fakes.
- **Passing.** Cross looks before it throws: `wise` in `hoopsPass.js` works out where the friend will be from how they are running, how close a defender can get to each kind of pass, and throws it flat, bounced or high. When nothing is safe, rivals keep the ball. By hand: chest, bounce, wrap, skip, lob, alley-oop, no-look, touch pass, give and go, off the glass, a fake, and by icon. **R1 switches the icons on and off**, or a tap of the guard key. They go away with the pass, or when the ball changes sides, and never throw a lob: `pick` chooses chest, bounce, skip or wrap from the lane, the passer's rating and their badges. Hold R1 and flick the right stick for a no-look pass.
- **Throw-ins.** After a basket or a dead ball you play the bird who gets the ball. Run free and call for it with Cross, or Triangle for a high one; Square makes you another bird. The throw leads you where you are running. Five seconds, or it goes the other way.
- **Defence.** Position decides (`pressure` in `hoops.js`): a contest is a body between the ball and the basket. It starts as a light one at about four feet of daylight (`GUARD`, 3.8 m from bird to bird) and grows with every step closer; beside the shooter it is worth little, behind nothing. Wings up, with the right stick held up or down, add a bit but take 40% off the feet, and a dribble move catches them more easily. Several defenders add up. Of a contest that only arrives after the shot has begun, 72% counts (`LATE`), so an open look stays a fair one. A contest shrinks the green and may spoil good timing. A heavily contested jump shot hardly ever falls (`hopeless`: about two in a hundred), whoever takes it; only Deadeye at Hall of Fame keeps a real chance. **At the rim there is always a chance** (`atRim`: lay-ups, and anything from a step or two away): about a quarter of them fall in computer matches with somebody all over them, against more than four in five when open. Rivals know it and look for a friend first. Somebody on fire draws a second defender (`hot`), which leaves a friend open. A guard close by slows a drive and holds on to it. Against a bird who backs you down, `pullAway` steps aside: whoever is pushing stumbles and often loses the ball, whoever is not has you out of the way. Cut-offs, lunges, charges, double-teams, swapping birds or matchups, blocks, steals, and a foul on purpose. The one who blocks or tips the ball has touched it last: out of bounds it stays with the attack and the shot clock goes on, with at least five seconds, unless it bounced off one of them on the way. Every shot says how early or late it was and how well it was covered.
- **The team.** You play whoever has the ball, or one bird only. L1 calls plays and screens; the D-pad sets how to attack and defend and sends a bird off. Three timeouts each. Everybody has a place on the floor, PG to C, and a tank that lasts the match: the card under each player shows what is left of it as a bar and a whole number, and says **Low** when it runs out. The tired go off at a whistle for a bird of their own place, a rested starter comes back for a close finish, a bird who fouls out is always covered, and only somebody clearly fresher plays out of place. Your own bird is never taken off. A timeout brings a little of the tank back, but the breath never fills past what the legs have left.
- **The feel.** `hoopsFeel.js`: three bursts of speed a possession for hard dribble moves and lunges, which come back with time or when the ball changes sides; a pass leaves with the press, and only a long press makes it a give and go; a flick in the middle of a dribble move comes out right after it; a shot asked for while the pass is in the air goes up on the catch. A card over the player's own card says how the last shot was timed, how closely it was covered and how the rhythm was. A ring at the feet closes on a missed shot and turns green when it is time to jump. **Shot meter** on the rules card and in the options is a bar, a ring round the bird, or off; off makes the perfect moment `BARE` (1.15) times as wide, at one computer only (`s.bare`). On a pad a full takeover waits for a click of the right stick, for 18 seconds. **Shot timing** in the sliders (`strict`) makes every badly timed jump shot of a player a miss on Hall of Fame, and some of them on All-Star and Superstar (`STRICT` in `hoopsSliders.js`); lay-ups always keep their chance.
- **What a bird is.** Everyone has twelve skills and badges from bronze to Hall of Fame, in quick play too (`hoopsCards.js`). Your own flamingo brings those of its newest career, matched by name (`handOut`); without one it is a plain 78 at everything with silver badges. Racing upgrades do not count for it here. Rivals get gear to match (`matching`). On a LAN the card travels with the player and is checked by `cleanCourt`. Everyone also has a rating, hot and cold spots, and one of five takeovers that builds over six tiers.
- **Badges.** `hoopsBadges.js` is the book: forty of them, eight for each of the five groups, every one with what it changes on the court (`edges`), a sentence, how it is earned and what a game adds (`grow`). Levels go from Bronze over Silver, Gold and Hall of Fame to Legend (`TIERED` says how strong each is). `edge` in `hoopsCoach.js` multiplies what a bird wears and keeps it between 0.4 and 2.2; `calm` is how little a wing in the face bothers it; `shine` shows the badge that paid off over the player's card and counts it in `b.used`. `test/badges.test.mjs` checks the lot.
- **Broken ankles.** A sharp dribble move against a defender who is running, leaning the wrong way or answering one move too many makes them stumble, or sit down. Low and patient hardly ever falls.
- **The referee.** Three referees run with the play, point, whistle, fetch a dead ball and hand it over; nobody plays on until they do. *Calls everything*: tip-off, out of bounds, shot clock, half court in eight seconds, backcourt, three seconds, five to inbound, goaltending, charges and blocks, free throws, and out after six fouls. *Street rules* drops most of it.

**The pause menu.** Whoever pauses gets substitutions, coaching (attack, defence, rebounds, cushion, a timeout) and controller select for their own side, and only their controller works the menu (`input.only`). The mouse always works, and so does the keyboard when nobody plays on it. Two people at one keyboard share Esc, so the card asks whom it is for. Everything goes through `order` in `hoopsOrders.js`; a player at another computer sends the same order to the host, which checks that the seat is theirs. Changing sides waits until nothing hangs in the air for that player, and the match counts for the side they finish on. In a career you stay your own flamingo.

**Countdown.** `hoopsClock.js`: a high beep for each of the last five seconds of a quarter, two low knocks for each of the last five on the shot clock. With less time in the quarter than on the shot clock, only the quarter sounds.

**Three in the key.** With *Calls everything* it counts for both sides. With the ball: three seconds in the lane and the other side gets it. Without it: three seconds in the lane with nobody within reach to guard, and the other side shoots one free throw, keeps the ball and has at least 14 seconds on the shot clock. A player gets a warning after two seconds. Computer birds step out in time, nearly always.

Left out on purpose or not yet: changing ends at half-time, spoken commentary. The courts in the hangouts keep the simple buttons.

**Practice court.** The button under Career mode, at one computer, for one to four players. `hoopsGym.js` holds the rules: *Shoot around*, *Against a guard* (one computer defender each; one who wins the ball stops and hands it back) and *Free throws*, ten at a time. It is the same court, birds, cards and difficulty as a match (`gymOf` cuts a `quickMatch` down to the people), so the timing learned here is the timing there. `s.gym` takes the place of clocks, whistles, throw-ins, tired legs, commentary and film: `gymStep` sends the ball back as a pass after every shot, in turns, and a shot asked for while it flies goes up on the catch. The card under each player counts shots, threes, perfect releases and shots in a row; a small map of the court shows the last sixty. Nothing is saved. `test/gym.test.mjs` checks it.

**Season mode.** `season.js` is the league without a screen: thirty-two clubs in two conferences, twelve skills for every bird, 16, 31, 62 or 82 games, playoffs for the best eight of each half, then the draft, contracts, free agents and the next year, for as long as you like. A game is played on the court or worked out possession by possession (about 116 points a side, 51% shooting, 36% on threes over four tested seasons). Trades are weighed by worth, pay under a cap of 60 million, and a deadline. Injuries, training, the system and the line-up are yours to set. Every player at the computer is on the roster with skills from their garage. In a match you played, the score counts as it was; everybody's numbers count as if it had lasted 48 minutes. Leagues with sixteen clubs from before 0.38.0 go on as they were.

**Rosters that make sense.** `hoopsBuilds.js` has nineteen builds, each for the places it can play: floor generals and shot creators, stretch fours and bruisers, rim protectors and post scorers. About one bird in twenty breaks the mould, such as a center who shoots threes. Every club has a coach with one of six systems, hires birds who suit it, and plays it on the court (`deal.plans`). `fitOf` says how well a bird suits a system, which is worth up to two points of strength either way. Clubs keep at least two birds for every place when they trade, draft and sign. A few clubs are built to win now with older birds, a few start over with young ones.

**A match counts like a full game.** Quarters you play and quarters that are worked out have their own lengths. `played` in `season.js` multiplies every number and the score by one over the other: 2 minute quarters count 5 times against 10 minute ones and 6 times against 12, which is the default. The box score also says what it was on the court. In a career, badges still grow more slowly beyond 26 points a game; the statistics are never bent.

**Editing rosters.** `rosterEdit.js` has the rules, `rosterMenu.js` the screens: Edit rosters in the club office, or Edit on any flamingo. Name, place, kind, all twelve skills, badges and their levels, potential, age, pay, contract, injury and club can be set, new flamingos made, and birds swapped whatever they cost. Clubs keep 10 to 14. A player's own flamingo keeps skills set here in `fix`, for that season only.

**Our league is invented.** `hoopsLeague.js` holds 448 flamingos at 32 clubs, and `hoopsTeams.js` the clubs. Names, places, colours, bodies, ages and habits are all made up, and nobody may stand for a real player or team. Seasons and careers started before 0.185.0 keep the flamingos they have, and find their club under its new name.

**Rosters of your own.** A player can bring in a table (CSV, one flamingo a line): Rosters of your own, on the card of Flamingsketball. Only Club and Name have to be there. Position, Overall, Potential, Age, Height (6'7", 79 or 201 cm), Weight, Style, Short, Color, Trim and the twelve skills are read when they are there, under the usual other names too. All twelve skills together decide the overall. A club called like one of ours takes its place, any other takes the next free one, and clubs that are not in the table stay. `rosterFile.js` reads, cleans and writes tables, `rosterFiles.js` is the screen. Each is a file of its own next to the seasons (kind `roster-season`), and can be chosen in quick play, for a new season and for a new career. A league takes its birds and the names of its clubs (`S.looks`) into its own file, and a match takes them along in `deal.built`, so nobody else on a LAN needs the table. Our own league and any edited season can be saved as a table to start from. We never ship, host or upload rosters of real players. `test/hoops-rosters.test.mjs` checks all of it.

**Sides.** `sides.js` is the screen before every full-court match, at one computer and on a LAN: each controller moves to a side or sits out, and picks the whole team or one bird. `deal.seats` and `deal.locks` carry the answer into the match. `locked` in `hoopsCoach.js` keeps control on that bird, whoever has the ball. Without the ball, R1 and a button put you in another bird, also while a friend has it.

**Clubs of your own.** `S.users` lists the clubs that people run and `S.club` the one that acts; `as` does something for another. A flamingo is known by its name and stays with its club. A day ends when every game with people in it is done (`hold`, `workOut`). Between two players a trade is an offer that waits for an answer.

**Career.** `career.js` puts one flamingo into an ordinary league: `S.career` sits next to the clubs, `careerNight` runs after every day, and the club's own coach does everything a season leaves to you (`hands` in `season.js`). Badges grow by playing and can be bought level by level with feathers (`upgradeBadge`). Every kind of player has limits except **Do-it-all**, where every skill can reach 99 and every badge Hall of Fame; it starts as weak as the others and pays the same. Feathers belong to that file alone, skills and badges also count in quick play; the garage does not count on the court there (`modsOf` and `cardFor`). A game is graded against what is expected at your strength (`gradeOf`), and the same sum gives the letter on the screen during a match. Talks are a list in `careerTalks.js`: the first one whose `when` fits happens. The screens are in `careerMenu.js`.

*Badges in a career* (`careerBadges.js`): five shelves with a page for every badge. They grow by playing, by practice, and by paying off in a match you play yourself. Feathers buy the next level, past the limit for half as much again. A crown, one at the end of every season and a few for milestones, lifts a limit for good, and only a crown makes a Legend. Levels on a shelf add up to a mastery that lets its skills go higher.

*Life besides the games* (`careerLife.js`, `careerLifeMenu.js`): people who work for you, a nest, one thing to do every summer, bird of the month, a page for every season, the twelve greatest to pass, and what the flock posts after a game. It sits in `S.career.life`; a sport lends what it needs as `host`. In basketball you also choose how you shoot and what takeover you get (`FORMS` in `hoopsCards.js`, `style` in `career.js`), become captain and change how the club plays, and a retired career can show a new one the way. More to say is in `careerStories.js`. `test/career-life.test.mjs` checks it.

*The coach and the goals* (`career.js`): trust settles by itself at `due`, which is higher when you are better than the others in your place. `gameAims` asks for two numbers that fit your place on the floor and one thing about how you play (`MANNERS`). `careerYears.js` has the talks that come back every year. The football, baseball and soccer careers work the same way (`due`, `tonight` and the list `WISHES` in `sportCareer.js`): three goals a game for your place, at most one of them a thing not to do. On a tour the list is `wishes` in `tourKinds.js`, and `book` there says which were met.

*Street games* (`careerStreet.js`): one of the things to do before a game. At the lot, three against three, first to 11 (`deal.to`, with a 14 second shot clock and legs that last longer, because nobody can come off) and the winner stays on. Five crews come in one night, each better than the last, and the fifth brings your rival. Losing or going home ends the night. Wins pay feathers, fans and a name, over six ranks (`RANKS`): better friends, better pay, and a crown for a badge from the last two. Defence counts for less there. `lotSet.js` draws the court at night in place of the arena (`deal.lot`). It is played at one computer; the state is `S.career.street`. `test/street.test.mjs` checks it.

*The all-star weekend* (`careerStars.js`): halfway through the season good shooters and all-stars are asked to the three-point contest (`racks.js`, the party special Flamin-Swish), and high flyers and all-stars to the dunk contest (`jams.js`, Flam Dunk), on the court or worked out. `SHOWS` in `careerStars.js` has both: who is asked, what it teaches, what a computer makes. Each happens once a year, lasts a few days, and is never forced on anybody. `test/racks.test.mjs` checks both.

**Seasons and careers in Flootball, Beaksball and the Beakiful Game.** All three have the two buttons on their rules card too. One engine serves every sport: `sportKinds.js` says what a sport is (clubs, places, skills, prizes, how a game is worked out and how its numbers read), `sportClubs.js` has 32 schools, 30 towns and 32 soccer clubs, `sportLeague.js` runs the year (calendar, results, playoffs for eight, draft or signing day, contracts, trades under a cap of 60 million, free agents) and `sportCareer.js` the life of one bird, with its talks in `sportTalks.js`. `sportMenu.js` has all the screens. A new sport is one more entry in `SPORTS`.

- A match gets its clubs through `extra.floot.league` or `extra.base.league`; without it nothing changes in quick play. Names and colours come from `sideName`, `sideShort` and `hue` in `teams.js`; `bright` and `deep` keep every club colour readable.
- Soccer (`pitch` in `SPORTS`) counts three points for a win and one for a draw, plays its playoffs as single matches with penalties (`knock`, `pens`, `wonBy`), and every club has a formation of its own (`shapesOf`). Clubs in green wear mint white, because green shirts vanish on the grass.
- Whatever you play counts like a full game in the numbers (`booked`). Files are of the kinds `floot-season`, `floot-career`, `park-season`, `park-career`, `pitch-season` and `pitch-career`, next to those of Flamingsketball.
- In a career you control your own flamingo all game (`solo` on the entrant) or the whole team. In Beaksball everything that does not concern you goes by four times as fast; in Flootball the coach picks the plays.
- A career in any of them has the same life besides the games as the one in Flamingsketball: staff, nest, summers, bird of the month, a page for every season, the greatest, captaincy and a mentor. Specialties have five steps, and every step adds to the skill behind it (`STEPS`, `marksOf` and `plusOf` in `careerLife.js`). `test/career-life-sports.test.mjs` checks all six sports.
- `node --test test/sport-leagues.test.mjs` plays years, careers and whole matches. `test/sport-fit.js` walks through every screen in `?debug` and keeps them for the squeezed text check.

**Tours in Flamin-Ace, Flamingolf and the Beakathlon.** The same two buttons, but every bird plays for itself. `tourKinds.js` says what a tour is (calendar with four big weeks and a last one for the best eight, skills, specialties, how a round goes when nobody plays it, measured with real computer matches), `tour.js` runs the year (world ranking of points that last a year, knockout draws with seeds and qualifying, leaderboards with a cut and playoff holes, heats and finals, birds that age and new ones), `tourCareer.js` one bird's life on it with its talks in `tourTalks.js`, and `tourMenu.js` has the screens. The life besides the games is there too, without the parts that need a club (`alone` in the `host`). Up to eight flamingos of one room enter a season; whoever has no match takes over a rival or watches. Files are `tennis-`, `golf-` and `deca-` with `season` or `career`. `node --test test/tours.test.mjs` plays years, careers and real rounds; `tour()` in `test/sport-fit.js` walks the screens.

**Built clubs.** `cleanClub` makes a club safe to show, `useClubs` puts those of the open season into `CLUBS`, and `S.extra` keeps them in the file. `expand` lets two in between seasons, up to 36, with a draft of birds the others could not protect.

**Files.** Every season is a file of its own (`game/courtFiles.js`, `saves.mjs`): on disk in `tony-squawk-saves/flamingsketball/`, with a copy in the browser. The disk counts, so another browser or a cleaned out one finds everything. A copy of each of the last days played, and of anything deleted, goes into `older/`. When the browser is full, it drops copies that are safe on disk. The season inside an old save slot moves into a file of its own the first time the list is opened.

Matches between rivals come out near real basketball: about 48% from the floor, 33% on threes, 80 to 90% at the line, 15 seconds a possession.

In `hoopsMoves.js` the pad becomes a move and rivals choose from the same moves. In `hoopsCoach.js`, `human` moves from bird to bird while `owner` stays; `PartySession.reseat` follows it for sound, rumble and camera.

**Flamingolf.** Everybody plays at once, each with their own ball. The caddy hands over a club and points the right way; you may change both. Press to start the meter, press for power, press again as it falls back through the green zone. Early and late bend the ball. Putts need two presses, and arrows on the green run downhill. Water and the sea cost a stroke. Holding L2 looks from above. A hole ends at twice par plus two, and when every player is in the rivals finish on the spot.

The holes have windmills, drums, speed strips, hoops, pipes, geysers, ice, low gravity and a crater. `golfCourse.js` describes each in a few lines; the ball, the caddy and the shader that paints the ground all read the same shapes, so an edge is where it looks. On a LAN a press counts from the moment it was made (`ago`), so a delay does not spoil a swing.

**Beakathlon.** The ten events of the real thing in the real order, with the real points tables: 100 metres, long jump, shot put, high jump, 400 metres, 110 metre hurdles, discus, pole vault, javelin, 1500 metres. Everybody goes at once, so nobody waits for a turn. Two buttons do everything: hammer one to run (eight taps a second is full speed, more is a little faster still), press the other to jump, plant or throw. A card with three steps, in the player's own button names, comes before every event, and a line on screen says what to do at each moment. The rules card has all ten, either day, a quick four, or any single event. Among random party games it is one race, one jump and one throw.

It follows the World Athletics Technical Rules for combined events (Rule 39):

| Rule | In the game |
| --- | --- |
| False start | Moving before the gun or within 0.1 s of it brings everybody back. The first one warns the whole field; after that, whoever does it is disqualified from the race |
| Start | Lanes are drawn by lot. "Set" in races up to 400 metres, only "On your marks" in the 1500 |
| Times and distances | Times are rounded up to 0.01 s, distances down to 1 cm |
| Hurdles | Knocking one over is allowed and slows you down. Running through one without jumping is a disqualification |
| Long jump and throws | Three trials. Over the line is a foul, and so is stepping out of the circle |
| Sectors | 34.92° for the shot and discus. A discus into the net or outside the sector, or a javelin that does not land point first, is a foul |
| High jump and pole vault | One bar height for everybody, up 3 cm or 10 cm at a time. Pass a height with the act button. Three misses in a row, at any heights, and you are out |
| Trial clock | One minute to begin a trial |
| Not starting | Whoever never starts an event is out of the competition and placed last |
| Ties | Equal points are a tie |

Shortened for play: no half hour between events, everybody jumps at the same time, and once no player is left in a jump the rivals finish theirs at five times the speed. The 400 metres runs at twice the clock and the 1500 at four times. A press counts from the moment it was made, on a LAN too, and a press on the act button far from the line is ignored.

**Beaksball.** Pitchers pick a spot and a speed; batters swing when the closing ring meets the plate. Fielders throw to a base with one button each. Three balls is a walk. A tie goes to as many as two extra innings.

## Flamingo party

A board game with a button of its own in the party lobby. Everybody rolls and walks, and after every round comes a short minigame. The goose sells golden eggs for shrimp; whoever has the most golden eggs at the end wins, and shrimp break a tie. Two to six birds, 5 to 20 rounds, six boards that each play by a rule of their own. Bonus eggs at the end can be switched off. A party can be put away and carried on later.

| File in `src/board/` | Does |
|---|---|
| `boards.js`, `rules.js` | The boards and every rule, with no screen. The same seed and choices always give the same evening |
| `short.js` | Which minigames fit a round, and the short version of the long ones. Those that are short already go in as they are |
| `table.js` | Who sits there, the line-up of a minigame, places and pay |
| `boardSet.js`, `BoardSession.js`, `boardHUD.js` | Scenery, the show, and what is on screen |
| `menu.js` | The cards before, between and after |

The birds at the table are the only ones in every minigame, with the same looks and, wherever it is not team against team, the same colours (`cast` in `table.js`). Beak Ops, Flockdown and the others are never filled up with extra birds, and nobody fights in the short basketball match, because a stranger would come on for whoever is thrown out. Beak Ops picks one of its twelve full-size maps, never the Shoebox. `test/board.test.mjs` plays every minigame to the end and checks who is in it.

Only minigames the campaign has unlocked come up. Pay is 60, 42, 30, 22, 16 and 12 Shrimp Bucks a round by final place, times the usual factor for the rivals.

**Big boards.** Boards are drawn small in `DEFS` and made `BIG` (2) times as large, with one more space between each two. The scenery is drawn at the old size inside a group with that scale; spaces, stalls and birds keep their own size. The goose picks a nest the birds can get to, so a long board does not mean a long wait for an egg. Parties saved before 0.48.0 are moved to the new spaces (`moved`, `newer`).

**Staying with your bird.** During a turn the big picture stays with whoever is walking. Whatever happens to somebody else, such as a theft, shows in a small window with their name and purse (`look` and `window` in `BoardSession.js`).

**The last two rounds** (`wild` in `rules.js`, parties of five rounds or more): two dice for everybody, two plain spaces out of three turn into something else, three upsets at the start of the round (`UPSETS`), a goose that may panic after any turn, and minigames that pay double.

**Practice.** The card before a minigame has Practice first. It is the real minigame with other luck, it counts for nothing, and it ends when the players pause and choose Play for real.

**Which minigames.** Minigames on the setup card opens the ready-made choices (`PRESETS` in `short.js`) or a list to tick (`chooseGames` in `menu.js`).

## Humans only

With computer rivals off, only the players take part. Flamingoal, Flamingsketball, Beak Ops and Beaksball split them one against one, two against one, or two against two. Survival games end when one bird is left.

A lone player gets the nine games that work without an opponent; games marked `versus` in the code are hidden. Survival games then run until you fall. Pay is × 0.8, and playing alone always pays fourth place with no party bonus, so there is nothing to farm.

## Upgrades

Every one of the five racing upgrades raises at least one of 14 party stats, at every level, and lowers none. A stock bird is 1.0 on all of them. A test checks this, and that a fully upgraded bird beats five stock birds more often than chance in every game.

In the lobby, **Upgrades: Same for everyone** gives all six birds one identical garage instead.

## Points and pay

| Place | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Points | 10 | 7 | 5 | 3 | 2 | 1 |
| Shrimp Bucks | 300 | 220 | 160 | 110 | 80 | 60 |

**How good the computers are.** Chill, Groovy and Wild are skill 0.1, 0.5 and 0.85 (`LEVELS` in `cup.js`). Below 0.3 a computer is a beginner (`ease` in `stats.js`): it thinks slowly, runs at up to a fifth less than full speed, stops to daydream every few seconds, and in the shooters reacts late, aims wide and fires short bursts. In Formula Flamingo they lap Monza in about 119, 102 and 93 seconds on the three levels (`pace` and `gas` in `src/motor/race.js`).

**Beak Ops: computers and teams.** On its own, here or on a LAN, Beak Ops lets you choose how many computers play and which team every player and every computer is on (`opsCrew.js`). There is always somebody to play against. Inside a party the sides are filled evenly.

**Descriptions.** `about.js` says for every minigame what it is about, how it is played and how it is won. The list shows it next to the picture. A new minigame needs an entry; a test checks it.

Ties share the better place. Pay is × 0.8, 1 or 1.3 for Chill, Groovy or Wild rivals, and × 0.8 with rivals off. The top three also share a bonus at the end of a party (600, 350, 200 for five games; more games, bigger bonus). It all goes into the same wallet as the campaign. Rivals' garages match the average of the players'.

Whoever is behind can catch up with somebody in the party, under Your flamingos.

## New in 0.23.0

**Killcams.** Beak Ops and the battle royale show a short replay after you fall, from the shooter's sights, or from an outside camera for grenades and falls. In split screen it plays only in that player's own pane. The last kill of a match is shown to everybody. Cross skips it, and it can be turned off in the options. The code is in `party/killcam.js`.

**Hype scenes and fights.** `party/hoopsDrama.js`. After a poster dunk, an alley-oop, an ankle breaker, a clutch basket or a hot streak the match may stop for a scene of about five seconds, at least 38 seconds apart. It is skipped once every player has pressed Cross. A hard foul can start a fight, at most one in a match and only when a player can be in it: Square jabs, Triangle throws a haymaker, L2 blocks, Circle dodges. A block stops a jab, a haymaker breaks a block, a dodge beats a haymaker and makes the next hit count for more. It ends by knockout or after 20 seconds, and both birds are ejected. The bench replaces them; without a bench, a fan does. The clock stands still, and the play goes on where it was. All of it lives in `s.show`, so a LAN sees the same.

**Basketball.** Every bird has oversized moves: ten dunks, shot follow-throughs, celebrations, sulks and falls (`party/hoopsFlair.js`). The game clock waits until a bird on the court touches the ball.

**Coach's board.** D-pad down opens a small list: call a timeout, or choose who comes on for whom at the next whistle. In a timeout everybody gets the board, and play goes on when all players are ready (`party/hoopsBoard.js`).

**Trade finder.** Season mode, Trades, Trade finder. Say which place, skill and age you want and who may go. It only lists deals the other clubs accept today (`findTrades` in `party/season.js`).

**Party specials.** 23 short minigames (`mini: true`, `MINI_IDS`) were made for this board. They are open from the start, and are also in the party lobby, in LAN rooms and in the friends' houses of every open world. Rules: `minis.js` (running and dodging), `minis2.js` (timing, memory, nerve), `who.js`, `racks.js` and `jams.js` (the three-point and the dunk contest, with a meter from `meter(s, b)`); scenery: `miniSets.js`. Besides the usual hooks they have `sign(s)`, the plate at the top, `badge(s, b)`, words over a bird, `notes(s)`, words over things, and `least`, the fewest birds they need. In the ones marked `mindful` upgrades hardly count.

| Name | id | What you do |
|---|---|---|
| Flamin-Go, Flamin-Stop | `redLight` | Run while the big goose looks away. When she turns round, stand still. If she sees you move, you go back. |
| Sit-Flamin-Go | `nests` | Dance around while the music plays. When it stops, nests pop up, one too few. Get into one. |
| Pink or Sink | `sink` | A color is called. Get onto a tile of that color before all the others drop away. |
| Flamnesia | `path` | The safe way lights up, then goes dark. Cross from memory. Wrong tiles break under you. |
| Flamin-Bowl | `bowl` | You are the pins. Dodge the balls, and hop over the small ones. Last bird standing wins. |
| Flamin-Go Through | `walls` | Walls come at you. Stand where the hole is, or jump the low ones. The wall pushes whoever is in the way over the edge. |
| Snowmingo | `snow` | Your snowball grows as you roll it. Ram the smaller ones to break them. Biggest snowball at the end wins. |
| Flock Together | `herd` | The chicks run away from you. Drive them into the pen of your own color. |
| Flamin-Cargo | `cargo` | Stand in the heap to load up on shrimp, then carry them to your own nest. The more you carry, the slower you are, and a dash knocks it all out of you. |
| Jailbirds | `jail` | Collect the keys in the yard and stay out of the searchlights. Whoever is caught drops half and goes back to the cells. |
| Flaminconga | `trail` | You never stop running, and you leave a line of feathers behind you. Whoever touches a line is out. Hop over one if you must. |
| Flamin-Boing | `bounce` | The whole floor is a trampoline. Hold the jump button to bounce higher, and pop balloons with your beak. |
| Flamin-Bonk | `bonk` | Crabs pop out of the holes. Bonk them with your beak. Gold ones are worth three. Leave the chicks alone. |
| Flamingometry | `count` | Count the shrimp in the parade and ignore everything else. One press is one shrimp. Closest number wins the round. |
| Inflamingo | `pump` | Pump up your rubber flamingo as big as you dare, then tie the knot. If it bursts, you get nothing. |
| Draw, Flamin-Go! | `draw` | Wait for "Flamin-Go!", and nothing else. The first beak to press wins the round. Too early, and you sit it out. |
| Flaminstack | `stack` | A slab slides past. Drop it on your tower. Whatever hangs over falls off, so aim well. The highest tower wins. |
| Flimflamingo | `cups` | One nest hides the golden egg. Keep your eye on it while they shuffle, then stand in front of the right one. Being first there helps. |
| Flamin-Echo | `echo` | Watch the arrows, then press them in the same order. The row gets longer every round. One wrong step ends your round. |
| Flamin-O'Clock | `clock` | The clock starts, then hides. Press at exactly the right second. Closest wins the round. |
| Flamin-Swish | `racks` | The three-point contest: five racks, five balls on each, everybody at once. Let go at the very top. The golden ball counts double, and a clean rack is worth two more. |
| Flam Dunk | `jams` | The dunk contest. Pick a dunk with the stick, take off at the line, let go in the green. Harder dunks score more and forgive less, and one the judges have seen costs seven points. |
| Flamin-Who? | `who` | The Fibbing Parlor, see below. In the board game and in party mixes, the short version: one of you is a fox in disguise. The flock lights all the lamps. When the lights go out, the fox grabs a bird. Then talk it over, and vote by walking to a name. |

**The Fibbing Parlor.** Everybody gets the same secret task, except the faker, who only learns that they are the faker. On the signal everybody acts at once, then the task is read out and everybody talks it over and votes. All but one have to agree. A case has up to three tasks with the same faker; getting past more of them earns the faker more, catching them early earns the table more.

- **Twelve kinds of task:** raise a wing, hold up toes, point, make a face, strike a pose, give a number, hold a button for a guessed time, walk to a corner, write, draw, make a noise, and one secret word among twelve. Rules: `src/party/fake.js`, tasks: `src/party/fakeBank.js`. Writing, drawing and the secret word need a phone for every player; the noise needs people in one room.
- **How you play:** by flamingo (your bird does it, computers can fill in), or for real in the room (you do it yourself, three or more people with phones).
- **Secrets.** On a phone the card is on the phone, and it looks the same for the faker as for everybody else. With one controller among computers the card is on the screen. With several controllers on one screen, everybody first picks a secret arrow; then the screen shows several tasks and, for each player, which arrow stands for which. Only you know which of yours counts.
- **Surprises** can be turned on: two fakers, a blind bird, no talking and others.
- `test/fake.test.mjs` checks that no phone and no screen gives the faker away.

**How Flamin-Who? keeps a secret on one screen.** Everybody presses one of four arrows. Then the screen shows four arrows for every bird, two marked fox and two marked flock. Only you know which of yours you pressed. A player who pressed nothing is never the fox. In the dark all birds look the same and have no names. Computer birds only go by where everybody stood when the lights went out and by who was near.

**Groups.** `src/party/kinds.js` puts every minigame in exactly one of six: Sports, Fights and shoving, Dodge and survive, Grab and gather, Quick beaks, Brain games. The party lobby, the LAN list, the tick list of the board game and the lists behind the doors of the friends' houses all use them. A new minigame needs a place there; a test checks it.

## Flock 'n' Roll

Fifty levels, or a road by chance. Parties and the board game always use a road by chance.

| File | Job |
|---|---|
| `rollLevels.js` | The ten worlds, the fifty levels, what each asks, and how far a save has come |
| `rollout.js` | The road, everything that moves on it, the ball, the points and the computers |
| `rollSet.js` | How it looks |

**Levels.** Five to a world. Each world has a look of its own and brings one new kind of road: rails and slopes, posts and gutters, humps and arrows, jumps, thin roads, ice, hammers, turning bars and swaying roads, falling tiles, wind. Within a world the levels ask for the finish in time (two of them), a number of shrimps, few falls, and a tight clock. Roads get longer, narrower, more twisty and lose their rails. Finishing one opens the next. On a LAN the host's levels count, and everybody's save opens the next one too.

**Stars.** One for doing what the level asks, one for being fast, one for 70% of the shrimps. The save keeps them in `roll`.

**Points.** 500 for getting home (or up to 300 for the distance), 10 for every second left, 40 for a shrimp. A golden one counts as three. A shrimp comes back for the others, but nobody can take the same one twice.

**Staying in the ball.** `fitBall` tries a flamingo in every pose once and makes it just small enough to stay inside the glass. A test has computers finish all fifty levels.

## The commentary booth

Basketball, football and baseball at the ballpark are called by two announcers. Which of the two crews has the game depends on its seed. Options, Commentary: on, on with the words on screen, or off.

| File | Job |
|---|---|
| `tape.js` | The rules put facts on a short tape (`s.tape`): who scored, how, the down, the pitch. It travels over a LAN |
| `boothTalk.js` | All the words, by sport and by moment. `P` says what happened, `C` says why, `hot` is for close endings, `H` is the voice in the hall, `S` the reporter |
| `booth.js` | Reads the tape, picks what matters, keeps the thread, and speaks. Every computer has its own |

A call is put together from clips: a name, then what happened, then a score or a number. Every line comes with the game, and so does every first name a computer bird can have. Names of players are left out. After changing words, run `node tools/voices.mjs`.

### Player size and speed in the four team sports

`sportBuild.js` uses inches for height and full wingspan. Each sport supplies its own positions and converts to its own playing scale. In Flamingsketball the 10-foot rim is 5 game units high, so 24 inches make one unit. A player's listed size takes priority over the position estimate. The standing measurement excludes hats and crests; a running or crouching bird sits lower.

**Height and weight fit the place.** In our basketball league a point guard is 6'0" to 6'4" and 170 to 210 lb, a shooting guard 6'3" to 6'7", a small forward 6'6" to 6'9", a power forward 6'8" to 7'0", and a center 6'10" to 7'2" and 225 to 275 lb. In Flootball the linemen are the tallest and heaviest, tackles more than the center, and running backs are short and solid (`sizeOf` in `flootball.js`).

Speed and first-step acceleration have separate rating curves. Position, carrying the ball, fatigue and sprinting still matter. The rating curves apply to the sports, not to racing or the other party games.

## Beaksball at the ballpark

Nine a side for 1, 3, 6 or 9 innings, chosen on the rules card. A mix of games and the board game use the small backyard version in `baseball.js`.

In the full ballpark, the chaser and relay bird automatically sprint after a loose ball. Runners do it on steals and when sent on for another base. The burst uses stamina and adds up to 22% speed. R2 still dives or holds a runner.

**The arm and the bench.** Every pitch spends a little of the pitcher's tank, and the tank lasts the whole game, so the gas bar in the bug is really what is left in the arm. **R3** calls the freshest arm out of the bullpen, and the note names it with its percentage (`…, P in, 87%`). **L2** at a walk to the plate or a dead ball gives fresh legs where they are needed: the tiredest fielder of your side makes way for the warmest reserve of the same post, never for the bird in your hands. A pitch being called is not a stoppage, so L2 there is still steal and pickoff. Between innings the tiredest fielder goes the same way by himself. A bench bird of the ballpark has to name one exact post (`parkPostOf`), because a shortstop does not stand in for a centre fielder, and the bug says who could come in (`Bench … 84%`, or `Next …` for the bullpen).

| File | Job |
|---|---|
| `parkBall.js` | True distances, pitches, what bat and ball do to each other, and a ball that flies with drag and backspin. No birds in it |
| `park.js` | The game: the count, delivery, computers at bat, fielding, throwing, running, outs, extra innings. `s.news` lists what just happened, for a commentator |
| `parkHUD.js`, `parkSet.js` | The overlay and the stadium |

Computers against computers land near real averages: about .250 to .270 at bat, 3.5 to 4.5 runs and one home run a side in nine innings.

## The Beakiful Game

Soccer by the real rulebook: eleven or seven a side, halves of 2, 3, 4, 6 or 10 minutes, or a penalty shootout. Throw-ins, corners, goal kicks, offside, fouls, cards, free kicks with a wall, penalties, stoppage time. Flamingoal, the small arcade game with three a side, stays as it is under Arcade sports.

**No standing still.** A keeper in a player's hands lets go of the ball after eight seconds, and when the ball has been on one spot for five seconds the nearest computer goes in for it, also when a player is beside it. The numbers are `KEEP` and `STAND` in `pitchMind.js`.

| File | Job |
|---|---|
| `pitch.js` | The match: ball, rules, restarts, keepers, tackles, the camera, the bench |
| `pitchPads.js` | What the buttons do: passes, through balls, crosses, finesse and chip shots, tricks, shielding, tackles, changing birds, L2 for a change |
| `pitchMind.js` | The computers: formations, runs, pressing, marking, choosing a pass or a shot |
| `pitchSet.js`, `pitchHUD.js` | Field, goals with nets, shirts; score, small map, hints, what is left in the legs |

**The bench.** A whole match costs about three quarters of a bird's tank, so the last third is where the bench matters. At half time, and at a stoppage once about a tenth of the match has gone by, the tiredest bird of each side makes way for the warmest stand-in of its own place; never while the ball is live, and never for the bird in a player's hands. **L2** at a stoppage previews it and does nothing else: the shout names both birds with what is left in each (`On: …, 84%` / `For …, 71%`) and waits eight seconds. A second press, at least half a second after the first so a slipped thumb cannot do it, brings the change on; the proposal is forgotten the moment the ball goes live. The players' marks carry the same bar.

`node --test test/soccer.test.mjs` plays whole matches. `test/pitch-look.js` jumps to a corner, a penalty or any other moment in `?debug` and has `thumbs`, a stand-in for a person with slow thumbs.

## Flootball

American football by the 2026 college rulebook. Eleven or seven a side, quarters of 1, 2, 3, 5 or 15 minutes, or overtime only. In a mix of games it is overtime only. It is not in the board game, because it always needs two full teams.

| File | Job |
|---|---|
| `flootRules.js` | The rulebook: downs, clock, scores, kicks, penalties, overtime. No birds in it |
| `flootPlays.js` | Formations, routes, plays, coverages, and what a computer coach calls |
| `flootPads.js` | The controls: stick flicks and holds, the menus at the line, play art, audibles, hot routes, the play cards |
| `flootball.js` | The game on the grass: blocking, throwing, catching, tackling, kicking, and who steers which bird |
| `flootSet.js`, `flootHUD.js` | The stadium; the score, the play cards and the buttons |

**Schools.** `flootTeams.js` has 136 invented schools in eleven invented conferences, each with its own color and its ratings. Names of real schools, conferences or other games never go in.

**Schools of your own.** A player can bring in a table (CSV, one school a line): Schools of your own, on the card of Flootball. Only School has to be there. Nickname, Conference, Short, Color, Overall, Offense and Defense are read when they are there. At least two schools, at most 200. They take the place of ours in quick play, chosen under Schools. `schoolFile.js` reads, cleans and writes tables, and the screen is the one of the basketball rosters (`rosterFiles.js`). Each is a file of its own (kind `school-season`). A match takes its two schools along, so nobody else on a LAN needs the table. Seasons and careers keep their own 32 schools. We never ship, host or upload real schools. `test/floot-schools.test.mjs` checks all of it.

**Kicks.** The free safety stands deep on every kick-off and punt and is yours, so the ball comes to you; without a hand on the stick the bird walks under it by itself. Caught in your own end zone, stand still for two seconds (or press Square) and it takes a knee: a touchback. Once you have left the end zone that is off, as it would be a safety.

**Rules in it.** Four downs, goal to go, turnover on downs. The clock stops for incompletions and changes of possession, and in the last two minutes of a half for first downs and the sideline. A two-minute time-out, three time-outs a half, a 40-second play clock. After two delay penalties in a row the coach calls and snaps the play for that side, until its player presses something. One foot in bounds is a catch. A runner is down as soon as anything but a foot touches the ground. One or two after a touchdown, and the defense can run a try back for two. Safeties, one-point safeties, touchbacks, muffed and blocked kicks, onside kicks, fair catches and the fair-catch kick. Only the bird that fumbled may take the ball forward on fourth down. A half does not end on a foul by the defense.

**Fouls.** False start, offside, delay, motion, holding by either side, pass interference by either side, illegal forward pass, ineligible receiver downfield, grounding, roughing the passer or the kicker, face mask, horse collar, late hit, targeting, kick-catch interference, block in the back. The other side takes whatever is worth more to it, or declines. Fouls by both teams cancel out. No penalty takes more than half the way to the goal line. Targeting sends the bird off, and a substitute comes on.

**Overtime.** Each side gets a series from the 25. From the second round a touchdown has to be followed by a two-point try. From the third round it is only two-point tries.

**Controls.** The layout is the usual one for football games on a PlayStation 5 pad. Receivers 1 to 5, from left to right, are Cross, Circle, Square, Triangle and R1. `readPad` turns a pad or keyboard into that layout, `sense` finds flicks, holds and rolls of the right stick, `atLine` does everything before the snap. On a keyboard T (or [) with a direction is the right stick, E (or .) is L2, Q (or ,) is R2. `test/flootpads.test.mjs` presses all of them.

Where there is no usual way it is our own: the menus behind D-pad left, D-pad right, Triangle and R1 on defense, and the buttons on the play cards. A bench of real reserves sits behind every side, one for each place that side puts on the field (five a side in a game with no league behind it, or the league's own; `prepare` in `sportRotation.js`). **D-pad up** at the line brings the warmest one of the same place on for the bird in your hands, keeping the seat, the controller and the place; the same is **Substitution** in the **R3** list, and Circle still swaps two birds who are on the field.

**At the line.** The menus take the pixels they have: a long name or a long word is cut with an ellipsis, never squeezed, and a bird is named with the place it is playing on that snap (`placeOf`), so a reserve reads as the job he is doing.

**Left out.** Coach's challenges and video review: the referee here sees everything. No injuries.

**Clock in short quarters.** The last two minutes become the last 30% of a quarter, and the two-minute time-out needs quarters of three minutes or more.

## The bench in the four team sports

Flamingsketball, Flootball, Beaksball and The Beakiful Game share the rules of the bench. Flootball, Beaksball and The Beakiful Game keep their whole bench in `src/party/sportRotation.js`; Flamingsketball keeps its own squad and takes the same tank, the same curves and the same labels from that file (`prepare`, `rotate`, `playerLabel`). A label says the name and the place once, and is cut with an ellipsis rather than squeezed (`clipName`).

**One tank.** Apart from the sprint's breath (`wind`), every bird has a tank that lasts the whole match: spent by every step, every pitch and every live play, given back on the bench. `energyOf` is what is left, 0 to 1, and the three field sports never let it fall below a tenth (`load`), so nobody is stranded. What a tired bird loses is small on purpose and never counted twice: `legs` (0.90 to 1.00) on how fast it still runs, `ceiling` (0.68 to 1.00) on how far its breath can fill up again (`PartySim.pace`), `touch` (0.92 to 1.00) on a first touch, a shot, an arm.

| | Flamingsketball | Flootball | Beaksball | The Beakiful Game |
|---|---|---|---|---|
| When a bird comes off | at a whistle or a timeout | at a dead ball, before the snap | a walk to the plate, a dead ball, between innings | at a stoppage, once about a tenth of the match has gone |
| A person brings one on | Substitutions on the pause page, or the coach's board | D-pad up at the line, also Substitution in the R3 list | L2 for fresh legs, R3 for the freshest arm | L2 to preview, L2 again to do it |
| Your own bird | never | never | never | never |

**What a swap keeps.** The controller, the side, the seat, the slot and the place stay where they are; only who is who changes, and the name, the numbers and what is left in the legs travel with the bird. A stand-in is measured once, the first time it plays, so its own frame shapes its reach. A reserve is a stock bird with a little taken off the top (`RESERVE_MODS`), so a starter who comes back is never worse than the bird he replaced. Everybody who got on the field is in the box score once, with the numbers he really made (`sportLeague.booked`).

`test/sport-rotation.test.mjs`, `test/field-rotation.test.mjs`, `test/floot-rotation.test.mjs` and `test/hoops-rotation.test.mjs` play real matches; `test/rotation-lan.test.mjs` does the same over a pretend cable.

## The car games

Two games in `src/motor/`, with their own physics. They share nothing with how a flamingo runs.

| File | Job |
|---|---|
| `venues.js`, `outlines.js`, `track.js` | The tracks, their shape, width, banking and hills, and the quickest line round them |
| `cars.js`, `physics.js` | What a car is made of and what a tuning knob changes; tires, wings, springs, engine, gears, heat, wear |
| `race.js`, `crews.js`, `driver.js` | Rules, flags, pit stops, points; who races; the computer drivers |
| `strategy.js` | The plan before the start: how long tires and fuel last, the first plan, what is wrong with a plan, calling the car in |
| `line.js`, `guide.js`, `brakeSign.js` | The racing line. A speed plan is made for this very car (tuning, tires, wear, fuel, dents, rain), then its present speed is run forward with the foot down: where it would exceed the plan, the brakes have to go on |
| `garage.js`, `garageMenu.js` | Tuning, paint, driving help |
| `road.js`, `hands.js` | What is under each tire (rubber, puddles, grass, gravel, curbs); what the stick, triggers and vibration do |
| `drama.js`, `raceTalk.js`, `raceRadio.js` | The stories of a race, every line that can be said, and the radio that says them |
| `motorSet.js`, `land.js`, `carModel.js`, `cockpit.js`, `motorHUD.js`, `motorSound.js` | What you see and hear |

**Stories and the team radio.** Wrench, your race manager, talks to you in both games. In the stock cars a spotter in the tower tells you who is beside you (only with one player on the screen). `startDrama()` picks a story for every player and up to two about other drivers: a grudge, a bet, an unpaid bill, a rookie's first race, a sick engine, a fuel gamble, a complaint to the stewards. They follow what really happens in the race, and some of them cause something. Nothing is written by a language model: the pieces are in `raceTalk.js`. "Storylines in car races", in the party lobby, on the card of both games and in the LAN room, turns the stories off; the race manager stays. The memory of it is kept outside the simulation, so it does not travel on a LAN.

**The realistic look of the car games.** `src/motor/photo.js` holds all of it, and `motorSet.js` asks `realistic()` once when a race is set up: Options, *Advanced graphics*, *Car games* chooses between Realistic and Classic, from the next race on. Classic keeps the light, the road and the picture from before. A computer that needs the Low preset starts with Classic. What the realistic one does:
- *Light.* A sky as bright as a real one, with barriers, stands, trees and horizon haze around it, is turned into a picture for every roughness (`around`, `Surroundings` in `finish.js`), and everything takes its light and its reflections from it; `dispose` frees those reflection shapes and clears the scene's environment on exit. The sun casts the shadows; contact shade, a silhouette-shaped shadow under the chassis that softens as the car lifts, and a dark patch under every tire hold the car to the road.
- *Cars.* Dual-lobe clearcoat paint with Schlick Fresnel edge roll-off and sun highlights inside `MeshStandardMaterial`, woven carbon with resin sheen and trim/metal/cavity roughness variation, scrubbed tire tread with satin sidewalls, Fresnel polycarbonate glass on stock cars, HDR brake and FIA rain/harvest LEDs that catch selective bloom, and vented brake discs that heat up with `brk` and speed and cool in the wind.
- *Road.* Two reliefs, stones and blades of grass, are made once in the browser (`relief`) at `Q.aniso` (up to 16× on Ultra): slope, lightness and roughness in one picture. The racing line gets darker and polished, rubber marbles gather beside it, grass has mower stripes and gravel traps raked furrows, serrated curbs and lines are scuffed and worn, concrete ovals have slab joints, and in the wet there are puddles. Riding curbs kicks up light dust and plank sparks, and running off-track throws turf or gravel flecks.
- *Props and haze.* Subtle weather-matched distance fog separates distant hills and stands, and pit-wall crew perches, grid boxes, pit garages, ad boards, brake marker boards, tire stacks and TV camera towers are all drawn with instancing.
- *Lens and HUD.* The film curve is ACES, only hot lamps, brake rotors and sun glints cross the bloom threshold, and the corners fall off. Damped speed/braking FOV and high-speed aero/kerb/gearshift shake stay at or below the classic field of view. Timing towers stay clear of the mini-map across 1 to 4 panes, and race-end cards sit in the lower third clear of the winning car.
- *Blur.* On WebGPU the road and scenery stay sharp in motion. The ground beside the camera in the older renderer and fast wheels (across the full spoke sector, including rear wheelspin at launch) blur, each inside its own shader. There is no blur over the finished picture, so cars, signs and rivals stay sharp.
- *Springs.* `ride` moves the body, not the car: the rules never see it.
Nothing here needs a download, and no player sees farther or less than another.

**The bodies of the cars** (`carModel.js`, both looks). Everything is built once, on first use, and shared by every car: `shapesOf(kind)` gives one merged shape for the paint, one for all carbon and black parts, one for the numbers and, for the stock car, one for the glass. A `Fleet` draws a whole field with one instanced mesh of each. Dents, moving wings, a lost nose and the paint schemes happen in the vertex and pixel shader, from a few numbers per car, so no car has a shape of its own. Hard edges are split (`toCreasedNormals`), which is what keeps flat panels free of dark bands. A wheel is a lathe of 18 segments with one shared 256-pixel picture for the rim. Paint stays a `MeshStandardMaterial` (plain in the classic look, with dual-lobe clearcoat Fresnel added in its shader for the realistic look). Only the body and the wheels cast shadows. Sizes, wheel spots and the physics are those of `cars.js` and did not change.

**Wheel tuning** is available under Steering in the Car garage and in the car race pause menu. Formula has balanced, fast circuit, street circuit and wet presets. Stock cars have balanced, speedway, short oval and road course presets. See 2 for force and pedal adjustments.

**The sim rig view** (camera 5) is for a real wheel in front of the screen: the eyes of the driver, without steering wheel, hands or sway, and with a fixed angle of view that each player sets in the Car garage (`field`, 30 to 56 degrees from top to bottom). `VIEWS` in `garage.js` is also the list of views a race can start with.

**Constructors and the championship.** `TEAMS` in `crews.js` has eleven constructors with two drivers each. `gridOf()` seats a field in pairs, players in the constructor from their garage (`car.team`, or null for any), always beside one of its drivers. `makers()` adds up both cars for the second table of the results. The championship is in `champ.js`, without a screen: a driver is a seat (`'3/1'`: constructor 3, second car), so players can come and go without a point getting lost. Every winter `form()` decides anew how good each car is. The screens are in `champMenu.js`; a race goes through the same `kick(job)` as the leagues, with `car.line` saying who sits where. Every championship is a file of its own, of the kind `grand-season`. Somebody you know from the open world may sign for a year (`invite`).

**Cockpits.** `readings()` in `cockpit.js` turns the car into what the dashboard shows. The speed is the car's own speed, in miles for stock cars and kilometers for formula cars.

**Sound.** Each engine is nine short loops from idle to the limiter, with one set under load and one for lifting off, plus air intake, gears and valve clatter. The tires howl close to their limit and shriek past it, so you can hear how much is left. The cars get quieter while somebody talks.

**How hard a race is.** Everything is in `src/motor/level.js`, and every part is set on its own, so quick rivals and a lot of help go together.

- **How fast the rivals are:** a number from 0 to 110 in steps of 5; ten points are about 2 percent of a lap. Left alone, it goes by the party's difficulty: 40 on Chill, 65 on Groovy, 95 on Wild. Zero is about as slow as Chill used to be before 0.78.0.
- **Rivals adapt to you:** off, a little or a lot. By its gap to the nearest player, a rival slows down by up to 10 percent or hurries by up to 3.5, and this changes slowly.
- **What kind of driver are you?** Five sets of help in the Car garage, for each player and each car: Hatchling (brakes and steers along: holding the gas is enough to get round), Fledgling, Flyer (the usual), Ace and Legend (no help at all). Each kind of help can also be set alone: steering, braking, anti-lock brakes, traction control in three steps, gears, pit road and the racing line.

**Driving: Balanced, Arcade or Realistic.** Balanced is the start setting since 0.78.0: the real car and the real grip, but the anti-lock brakes and at least medium traction control stay on, and past an angle of 7 degrees a slide is caught (`caught()` in `cars.js`, `esp` 1.5 in `physics.js`). The handling test drives both classes at 92 percent of planned speed with abrupt inputs. Balanced catches the slides that spin the Realistic car. A separate Formula check covers a clean lap at 80 percent in both modes. `eased()` in `cars.js` gives every car on the track more grip and stronger brakes, tires lose less when overloaded, a slide is caught by itself, and a brush with the wall does not spin the car. Realistic keeps the full model. In both, a tire lets go more gradually than before 0.70.0, a tire picks up dirt off the road and loses up to a tenth of its grip until it is driven clean, the best slip angle is rounder in the rain, and the gas pedal of a formula car is gentler at low speed. Those follow what EA has written about F1 25 and Reiza about Automobilista 2; their code is not public.

**Race strategy.** After the film, and after qualifying, the race waits in `flag: 'plan'` until every player is ready (at most 90 seconds when there are several). `b.book` holds the plan: starting tires, stops with their lap and work, fuel, and what to do under a caution. `firstPlan()` always offers one that works, and `flaw()` says what is wrong with a changed one. On the planned lap `callIn()` asks for the stop; a player who presses the pit button to say no is asked again a lap later. If a teammate takes the shared pit box, the automatic driver waits until the crew is free, even if the car has passed the usual waiting point. With the crew list closed, left and right choose the next tires. Under Engine the list has a fuel saving mode: 7 percent less gas, a fifth less fuel for it.

## Flamingenius

A trivia show about Disney. `quiz.js` has the rules, `quizBank.js` the easier clues, `quizDeep.js` the hard ones about the parks, `quizTough.js` the hard ones about films, songs, people and the parks elsewhere, `jokes.js` what the comic beside the host says (no joke twice before all are told, and a rest after each), `quizPool.js` decides which are used, `quizSet.js` the studio and `quizHUD.js` the board, the clues and the scores.

**The show.** Whoever is in control picks a subject and an amount from 200 to 1,000. The clue is read, then the light comes on and any button buzzes; a press before the light locks that bird out for 0.6 seconds. Whoever buzzed first chooses one of four answers with the arrows or face buttons. Right adds the amount and gives control, wrong takes it away and lets the others try. One clue on the first board and two on the second are Double Flamingos: only the bird that found it plays, for its own wager. For the last clue everybody wagers and answers in secret.

**How hard.** *For everybody* uses the easier bank. *Hard all the way* has only hard ones, on every subject. *Harder and harder*, the start setting, joins the banks: 76 of its columns begin with two easier clues and end with three hard ones, and the other park subjects are hard from top to bottom. *Park experts* uses only the hard bank. A column always runs from easy to hard, so more points always mean a harder clue. The films, songs and people have no hard bank.

**Without a buzzer.** With *Everybody answers* each bird picks an answer to every clue in secret, with 25 seconds after it has been read. Everybody who is right gets the amount, a wrong answer costs nothing, and the birds take turns choosing. Only the last clue is still a wager.

**When to buzz.** Three ticks half a second apart, then the light: on screen as lamps, in every controller as three short jolts and a long one, on Android phones as vibration. iPhones do not let a web page vibrate, so there the phone beeps instead; the button at the bottom of the page turns the beeps on or off. A phone counts the ticks itself, so slow Wi-Fi does not make them stumble. Right, wrong, too early and your turn each feel different.

**Phones.** **Join with phones as buzzers** on the show's card opens a door of its own (port 5198) and shows a QR code and the address. Phones on the same Wi-Fi need only a browser: they load one small page, `phone.html`, over plain http, so there is no warning to click away. They type a name, then buzz, answer, wager and choose clues there. Up to six people in all, controllers included; computers fill the rest. **Players at this computer** can be set to nobody when everyone has a phone. `phones.js` checks what arrives and gives each phone its view of the show; the right answer is never sent before it is revealed. A buzz counts by how quickly it came after that phone's own light, so slow Wi-Fi costs up to 0.4 seconds less than it would. A phone that falls asleep returns to its bird; after 20 seconds away the computer plays it. The door shuts when the show's card is left. It is there for the show on its own, not inside a party of several games or a LAN room. Tested in `test/phones.test.mjs`.

**The voices.** `quizTalk.js` has everything that is said: Rex the host reads every clue and keeps the show going, Pip beside him comments. The lines are recorded with the story voices (docs/8-story.md); `node tools/voices.mjs --only=x-rex,x-pip2` records just these. Until then the show is silent. The light comes on when a clue has had time to be read out. Nobody is called by name, because players name their own birds.

**One controller.** With "Pass the controller" the birds take turns, each with its own clues and the same number of them. Whatever is pressed at this computer counts for the bird whose turn it is. A wrong answer costs nothing except on the last clue.

**More questions.** `quizNew.js` holds clues that came after the recordings, five to a subject, and both trivia games mix them in with the easier bank. `node tools/trivia.mjs <file>` says what a file would add (one on a line: `Category | Question | Answer | wrong | wrong | wrong`, easy ones first), and with `release` behind it adds them, raises the last number of the version, runs the nearest tests and publishes. It takes push rights, leaves out what is in the game already, and puts everything back if a test fails.

**The subjects.** `quizTopics.js` holds one sentence for every subject (`whatIs`): what belongs in it. Dottie (`x-dottie`) reads them before each board, one card at a time (`introduce` and the stage `intro` in `quiz.js`); any player moves on to the next, and **Introduce the subjects** turns them off. Each one is a short film of its own: a great screen comes down behind the birds with a picture for the kind of subject and its name (`quizScreen.js`), and the camera arrives from somewhere else every time (`INTROS` in `film.js`). When Dottie has finished there is a beat of 2.4 seconds (`BEAT`) before the next. With Cinematics off it is a plain card, with the same beat. The sentence also stands under the board for the subject you are on, on the clue, and on the phones. **Subjects, Custom** opens a list with tick boxes (`pickMany` in `ui/picker.js`), in chapters (`SHELVES` in `quizPool.js`); the ticked ones come first, and others fill the board when there are too few.

**Babble.** A line without a recording is squawked letter by letter (`src/audio/babble.js`): vowels get their own shape, consonants are breath or a hum, digits are read out, and the tune goes up for a question. It is worked out on the spot from no recording at all. *Hosts* on the card makes everything babble.

The subject stands big in the middle of the card (`heading` in `quizHUD.js`) and on the phones.

In Mingo Kingdom a phone shows the board (`board()` in `phone.html`): the spaces in reach carry the same numbers as on the big screen, tapping one shows the way there, and Go sets off.

**Room for the bars.** `src/ui/scale.js` fits a shared screen between the bars drawn over it (`barsOf`, `fitBetween`), and `covers` in a game tells the camera how far a card reaches down. `film.js` looks for an angle with a free view of the bird (`freeAngle`).

**More clues.** `quizMore.js` holds more clues for everybody, made from checked lists with `node tools/quiz.mjs <folder> more`.

**No repeats.** No clue comes twice in a game, and clues that are much the same (`akin` in `quizPool.js`: one answer for both, or each gives the other away) are kept apart. A subject of the board game that has run dry takes what the other levels have about it (`spare`), then what is left of the other subjects.

**Correcting or adding clues.** The lists behind `quizBank.js` are plain text, `clue | answer | three wrong answers | page | words on that page`, turned into the bank by `node tools/quiz.mjs <folder>`, or with `deep` or `tough` behind it into the hard one. A fact goes in only after it has been found in a source, and facts that change with the years stay out.

## Mingo Kingdom

A board game with the questions of Flamingenius: `kingdom.js` has the park and the rules, `kingdomSet.js` what it looks like, `kingdomHUD.js` the die, the questions and the pins.

**Castle films.** Arrivals draw from a shuffled deck of 31 films, kept by film id in the host's browser so the deck goes on from one game and one reload to the next wherever storage is allowed. A new deck never opens with the previous finale, and its first five films keep clear of the last five that came. The host sends the film's number with the cut, so every computer watches the same one. The seven-second clock drives the stage position, lens and pose in `castleShots.js` and `cutPose.js`. The lens fits the bird and the high point of the action together, including in portrait views. `castleShows.js` builds each set on demand and restores the board, lights and models on a skip or finish. The cartoon puff affects only the model. Play, pins and scores stay intact.

**A turn.** Roll the die, choose one of the spaces that many steps away (never turning round on the way), and answer the question of its subject. Right wins the pin of that subject, if you do not have it yet, and another roll, up to three questions in one turn. A round arrow means roll again at once. Who has enough pins walks to the castle, without needing an exact roll, and answers one last question to win. A wrong answer there means trying again next turn.

**Choices.** *A quick visit* needs three pins, *A day at the park* six, and *The grand tour* six from the big corner spaces only. The level works as in the show, and every pin makes the next question harder. The subjects are the lands of the parks, or films, songs, people and parks. An answer may take half a minute, a minute or as long as you like. If nobody has won after 14, 30 or 70 rounds, the most pins win. Inside a party it is one pin and under three minutes.

**Who plays.** One bird at a time, so nobody needs to be quick: phones, controllers, halves of the keyboard, one controller passed round, and players on a LAN. A phone shows the roll button, the places to go, the answers and your pins.

**Custom voiced packs.** Drag a `.csv` file onto Mingo Kingdom's rules card (or click **Choose .csv file**; **Download template** opens a native Save dialog in the desktop app or saves a ready-to-edit starter in the browser, with inline status and error feedback inside the box). Each row holds a category, a question and four choices (`Category, Question, Correct Answer, Wrong 1, Wrong 2, Wrong 3`, or `Category, Question, Option A, Option B, Option C, Option D, Answer` with optional `Difficulty` and `Note`). `src/party/customPack.js` auto-sorts the categories across the six coloured lands (one-to-one for six, spread out for fewer, balanced by question count for more), rebuilds the board's signs and pins, and saves the pack in `tony-squawk-saves/custom-packs/` via `/saves/packs`. `src/party/packIO.js` handles desktop/browser CSV open and save without swallowing dialog or permission errors, and VoxForge status polling updates its text in place so it never rebuilds the buttons mid-click. Custom lines are voiced live through VoxForge Studio when it is running, played from pre-baked WAVs made by `node tools/kingdom-pack.mjs <file.csv> --voice=voxforge|qwen` (saved under `data/custom-packs/<slug>/`), or spoken with Flamingo babble when no voice engine is available.

## The wardrobe on the phone

Between two games every phone has a button that opens one list of ready-made looks: about 35 whole outfits, each with a name, plus "Surprise me". One tap and the flamingo is dressed. Everything is free to borrow and only for looks. `closet.js` holds the list (a look with something out of season stays away, and the seasonal ones come first), the computer takes the picture (`render/portrait.js`), and the phone remembers the outfit.

## The facts of Flamin' Liars

`gabFacts.js` has about 300 strange but true facts in fifteen subjects. Each one was compared with an encyclopedia article before it went in; what could not be confirmed was left out. Unheard ones come first, across evenings. Rex reads them: `node tools/voices.mjs --only=x-rex`.

## Murder Most Fowl

A phone game for one to eight: `fowl.js` has the rules, `fowlBank.js` the suspects, weapons and rooms, `fowlDeck.js` picks 800 fixed questions from the trivia banks (dark subjects first), `fowlSet.js` is the great hall, `fowlArt.js` paints the portraits, `fowlHUD.js` the big screen, and the notebook is drawn in `phone.html`.

**An hour of the night.** Everybody answers the same question on their phone. Right pays 300 and a clue that clears a suspect, a weapon or a room; the quickest gets 100 more and a second clue. Whoever was wrong has to come through one of ten rooms, and the others bet on them. A failed room puts out one of three candles, two after the storm at half time. Without a candle a bird is a ghost, answers on, and two right answers bring it back.

**The end.** Everybody names the murderer, the weapon and the room (600 each), and every burning candle pays 200. A clue never clears the ones that are true, and a phone only ever shows its own notes.

**The corridor.** `fowlRun.js`: whoever has more points starts nearer to the door, twelve steps away. Each round shows a heading and three things, and everybody says of each one whether it belongs. Every right answer is a step, and the quickest with all three gets one more. The dark follows, faster every two rounds, and turns whoever it reaches into a ghost. A ghost that catches up with somebody living takes their body, one in a round. Only the living leave: 800 for the first, 500 for anybody else in the same round, and for the rest a little for how far they came.

**The host.** `fowlTalk.js` has what Peregrine Velvet says, the ghost of a great actor who floats beside the stage. While he has not recorded a question yet, Mortimer Crane the butler reads it, and everything else is babbled. What is done to Velvet's voice (a second one beside it, a stone hall, deeper for the grave moments) happens while it plays, in `src/audio/ghost.js`. To record him: `node tools/voices.mjs --only=x-velvet`.

**Music and sounds.** `python3 tools/fowlmusic.py` composes and calculates all of it: six songs, the opening and sixteen effects. It needs numpy and ffmpeg.

## How many rivals

Party mode has a row "How many rivals", none up to a full table of six (`rivalsFor` in `cup.js`). Team games and car races still fill up their sides.

## Films

The setting "Cinematics" turns all of these on or off; on a LAN the hosting computer decides.

- **Openings.** A flight over the arena or down to the grid, then a close look at the players. The count of three starts afterwards.
- **Big moments again.** Goals in Flamingoal, home runs, touchdowns and interceptions, and the best points in tennis come back in slow motion, followed by a close-up. Play goes on for about a second first and then stands still, so nobody misses anything; each game has a limit, and they are never close together.
- **The winner.** A shot of the winner at the end of a game or a race.

Any fresh press skips any of them. `party/reel.js` is the part the rules know about (time stands still, the same on every computer), `party/director.js` holds the cameras and the tape, and `game/raceFilm.js` does the flamingo races. `test/film-look.js` makes sheets of pictures of them.
