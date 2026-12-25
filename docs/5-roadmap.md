# 5. Roadmap

## Built

| Milestone | Contents | Checked by |
|---|---|---|
| 1. Greybox and handling | Physics, drift, two pads, split screen, seeded tracks | Handling tests; browser run with emulated pads. Frozen in `milestone-1/` |
| 2. World | Five biomes, split routes, hazards, weather, rally | 300 tracks tested for crossings, bends and slopes |
| 3. Rivals and modes | Four archetypes, five modes | Full fields on every biome in every league |
| 4. Campaign | Leagues, economy, upgrades, saves, drop-in co-op | Every league played start to finish; full campaign simulated at three skill levels |
| 5. Presentation | Garage, cosmetics, podium, audio, HUD | Browser run through each screen |
| 6. Styles and crowd | Six art styles, upgrade gear, eight songs, previews, four-player split screen | Browser runs with four emulated pads; strobe check on every biome and style |
| 7. World on Fire | Sixth biome, seventh art style, lava and ash, its own opera | 60 tracks and full rival fields in every league; final boss with four players |
| 8. Tony Squawk | New name, 125 upgrades, 160 cosmetics, rivals that shop with a budget | Three simulated campaigns; every part, trail and dance checked by eye and by test. |
| 9. Party mode | Twelve minigames with rivals, split screen, shared wallet; controller seat swapping | Every game viewed with one to four emulated pads; tested for fairness, endings and upgrades; strobe check. |
| 10. Roads by art style | Seven kinds of road, share codes with a style, original roads kept | Every style on every map for crossings, bends and slopes; rivals race all 42 pairs; three simulated campaigns; drift scores compared with the original roads. |
| 11. Rivals that drift | Rivals plan drifts around boosts; leagues rebalanced | Drift time, payoff and wall hits measured per league and tested; seven simulated campaigns with strong and weak drifters. |
| 12. Humans only | Computer rivals can be switched off in Quick race and Party | Every minigame and race event run with one to four players and no rivals. Automated tests for each |
| 13. Party's big three, and your own bird | Beak Ops, Beak Brawl, Flamingo Baseball; flamingo creator; every kind of controller; Switch-style controller order; Mac, Windows and Linux launchers | Each viewed with emulated pads; strobe check; endings, fairness and rules tested. Windows, Linux and real non-PlayStation pads untested |
| 14. Sights, songs and hardcore Beak Ops | Generated landmarks, passages, launchers and hazards for every biome; nine songs; gore, prone, drop shots, nest guards | Every biome viewed; strobe and frame rate with one and four players; simulated matches compared with the old rules; new tests |
| 15. LAN games | Host and join, one to four players per computer, races and all minigames, guest prediction | Simulated delay and jitter; 4 v 4 split screen and seven guest connections in the browser. Two real computers still to try. |
| 16. The story | Generated rivals, fixed bosses, 57 cutscenes on nine sets, radio, a Beak Ops night, a next-step pointer | Whole story played with two emulated pads; every line shown with four players; 160 simulated campaigns |
| 17. Hangouts and fishing | Five walkable places with chats, shops, favors, feathers and fishing; Gone Fishing in party mode | Every place viewed with one to four pads at 120 fps; tests reach every feather and catch every fish |
| 18. World War Two | Seventh biome and eighth art style: bombs, strafing planes, dogfights, trenches, a big band | Every style on the map viewed; strobe check; 120 fps with four players; tests that rivals dodge, computers agree and trenches stay off the road |
| 19. Beak Ops, the big one | Eleven modes, thirteen maps, ten twists, loadouts, attachments, killstreaks you call in, supply crates, death squawks | Every map, mode and gun viewed; 60 fps or better with four players; every mode played to the end and compared across computers in tests |
| 20. Last Bird Standing | A battle royale on a 2.2 km island: goose drop, loot, haze, second winds, flocks; crisp space style; the hangout hoop over its key | Every region viewed; frame rate with one, two and four players; whole matches with 6 to 40 birds; two windows on LAN; strobe check of the space style |
| 21. Long Shot and sprinting | Five stages, seven pickups and three flights; sprint in the sports and the hangouts | Every stage viewed with one and four players; strobe check of each stage; new tests |
| 22. The campaign on a LAN | Up to eight players in one story: scenes, hangouts, shops, races, party games and crib night | Played in two windows, two and four players each; new tests. Not yet on two real computers |
| 23. Solid walls and graphics settings | Everything on the battle royale's island is solid, roofs no longer throw you aside; High, Medium and Low graphics; crisp black light style; Node.js fetched by the launchers | Birds pushed into every wall and roof in tests; 240 matches compared with the old island; strobe check of black light on five biomes; Windows and Linux launchers not tried on real machines |
| 24. Golf, basketball and triggers | Eighteen holes of Flamingolf; Flamingsketball with clubs, quarters, fouls, box score and replays; Square shoots; DualSense trigger effects | Every hole viewed; one and four players, two windows on a LAN; strobe check of the flights; new tests. The trigger effects have only met a pretend controller |
| 25. Behind the play | A second basketball camera, low and facing the hoop, chosen per computer; seats all round the court | One and four players, two windows on a LAN with different cameras; strobe check of play, cuts and replays; new tests |
| 26. The whole playbook | Right-stick dribbles, driving finishes, the post, every kind of pass, screens and called plays, defence with cut-offs and charges, switching birds, bench, timeouts, energy, badges, hot spots, takeover, and the missing rules | Thirteen new tests of the moves through real buttons; whole matches measured at every level; one and four players and two windows on a LAN; strobe check 0.03 against 0.25 |
| 27. Set plays | A court twice the size, eight plays that rivals line up and run, a defence that gets back and set, weight and collisions, stronger right-stick dribbles, a slower pace | New tests of sets, matchups, weight, bodies and dribbles; whole matches measured at two levels, three and five a side; one and four players and two windows on a LAN; strobe check 0.02 against 0.25 |
| 28. Lists | Every setting with three or more choices opens a list with tick boxes that stays open until you go back; two choices still flip on the spot. Menus remember the highlighted button, and news from the LAN room no longer interrupts another screen | Every list walked row by row with a pretend controller, alone, on a LAN and from the pause page; mouse and Esc; new tests |
| 29. Basketball like the real thing | A court twice as big again in a full arena, three referees, throw-ins where you are the receiver, passes that pick flat, bounced or high, tougher contests, broken ankles, and an optional season mode; minigames open with the campaign's chapters | Eight simulated years; shooting and pace compared with real figures; both cameras, throw-ins and free throws viewed; two windows on a LAN; flicker check; new tests. Not tried with a real controller or on two real computers |
| 30. The long road | Ten upgrade tiers, ten leagues and ten hangouts, a longer story, wilder sliders in the creator, killcams, oversized basketball moves, a coach's board for timeouts and substitutions, season mode on a LAN, and a trade finder | Done, 0.23.0 |
| 31. Hype and fights | Short scenes after the wildest basketball plays, and now and then a playable fight that gets both birds ejected | Done, 0.24.0 |
| 32. Attractions, part one | Something you can only do there, for the first three hangouts: a bullfrog rodeo, a pump cannon and a monster movie | Done, 0.25.0 |
| 33. Attractions, part two | The next three: roll a snowball over a whole town, swing from star to star and ride a comet, and be the ball in a giant pinball machine | Done, 0.26.0 |
| 34. Attractions, part three | Fly the last post past hawks and a zeppelin, and surf a road of light over the city | Done, 0.27.0 |
| 35. Attractions, part four | A storm with a kraken in it, and a dragon ride over the whole map and off its edge | Done, 0.28.0 |
| 36. Bigger hangouts | Each hangout larger than the last, with districts, jobs, rides, shrimps to find and a map | Done, 0.29.0 |
| 37. Voices | Every character speaks, each with their own voice | Done, 0.30.0 |
| 38. The open world | The Edge of the Map as a whole city: race on the streets, walk off them, 1,000 birds with a day of their own | Done, 0.31.0 |
| 39. Trouble in the city | Beak Ops guns, police and a city that reacts to them | Done, 0.32.0 |
| 40. Decathlon | All ten events in an Olympic stadium, everybody at once, two buttons | Done, 0.33.0 |
| 41. Eight more art styles | Pop-Up Book, Arcade Cabinet, Great Wave, Starry Oils, Mirror Ball, Deep Reef, Blueprint, Woolly World: each with its own kind of road, hills, sky, scenery, drive-through section and giant | Every style driven on every biome in the strobe check; road tests for each; no style costs more to draw than Inferno. Not yet tried by hand |
| 42. Grand Tour | Five to seven worlds in one race, each with its own map, art style and road, joined by portals you can see through | Whole tours run in `test/tour.test.mjs`; strobe check across every portal of nine tours; a guest crosses a portal over a simulated Wi-Fi. Not yet tried by hand |
| 43. Soundtrack and lightspeed | Ten long menu pieces and a tune for every art style, all instrumental; seven volume sliders; a warp tunnel with its own sounds between the worlds of a Grand Tour | Jukebox and warp tests; levels measured in the browser; strobe check at twenty portals; a guest goes through a jump over a simulated Wi-Fi. Not yet heard by ear |
| 44. Beakathlon and flamingo names | Hammer to run, the World Athletics rules, single events; punning names for the minigames; a creator that always makes a flamingo, with patterns for back, wings, neck, beak and legs; a button to switch to an update that arrived while the game was open | New tests for each rule and for the creator's limits; events and birds viewed |
| 45. A bigger league | Thirty-two clubs, seasons of up to 82 games, coaching systems, builds that fit each place on the floor, strong and weak clubs, and every season in a file of its own on disk | Seasons of several years simulated; file tests with a lost and a full browser |
| 46. Sides and clubs of your own | A sides screen before every match, a club for every player on the couch or a LAN, offers between players, R1 to change birds while a friend has the ball, and a lock onto your own bird | Two computers through a match day; tests for sides, locks, offers and moves |
| 47. Career mode and built clubs | One flamingo from a beach showcase to the Hall of Fame: feathers, 12 skills, 16 badges in four grades, a coach, contracts, brands, a rival, talks; clubs of your own and league expansion | Four trial careers of nine years each for the pace; two computers in one career match; tests for all rules |
| 48. Flamingo party | A board game with its own button: six boards that each play by a rule of their own, golden eggs, fourteen items, duels, a short minigame after every round, on the couch and on a LAN | Tests of boards, whole evenings, put-away parties, short minigames, sides and pay; parties played through on six boards and between two computers | Done, 0.41.0 |
| 49. Full-length numbers and roster editing | A played season or career match counts like a full game, score included; every flamingo in a season can be edited, moved, swapped or made new | Tests of the multiplying at 10 and 12 minutes, of every edit, and of an edited league over two years | Done, 0.42.0 |
| 50. Moving, guarding and badges | Rivals cut and screen without the ball; man and zone defence with an arrow at the bird to guard; passing icons that switch on and off and pick the pass; double teams on hot birds; smothered shots hardly fall; badges can be upgraded; careers count in quick play; a do-it-all kind of player | Tests, measured computer matches, the new screens viewed, two windows on a LAN. Done, 0.43.0 |
| 51. Room on the floor | Computer birds spread out round the ball and round a player; three in the key counts on defence too, with a free throw | Tests, spacing measured in computer matches, viewed on screen. Done, 0.44.0 |
| 52. The pause menu of the coach | Substitutions, coaching and controller select for whoever paused, also from a guest computer on a LAN; countdown beeps for the quarter and the shot clock | Tests, viewed on screen alone and with two linked windows. Done, 0.45.0 |
| 53. Defence by position | Contests come from standing between the ball and the basket, wings up cost speed, lay-ups always have a chance, blocks go out off the blocker; Quit game on the home menu | Tests, shots measured in computer matches, viewed on screen. Done, 0.46.0 |
| 54. Graphics upgrade | Glow, contact shade, sun shafts, reflections, ground grain, steady shadows, film tone, sharp upscaling; four presets, a page with every setting, and a button that finds the best preset | Tests, speed compared picture by picture with 0.46.0, flicker measured in seven styles, viewed on screen. Done, 0.47.0 |
| 55. Ten more maps | Lost Temple, The Lucky Strip, Cloud Kingdom, Haunted Swamp, The Toy Room, Blossom Valley, The Sunken City, Moon Base, The Clockwork Works, Candy Kingdom: each with its own sights, giants, scenery, hazards and creatures | Computers raced on all ten in every league; every sight viewed; frame rate with four players; flicker check on several roads. Done, 0.59.0 |
| 56. One of a kind | 25 new attractions for the first four hangouts, each found nowhere else; nine more map songs; the soundtrack as an album in the menu | A bird that knows how wins every attraction, one that stands still wins none; all viewed on screen. Done, 0.61.0 |
| 57. One of a kind, part two | 30 new attractions for The Last Camp, The Halfway Motel and Pigeon Post | As before: won by a bird that knows how, not by one that stands still; all viewed on screen. Done, 0.62.0 |
| 58. One of a kind, part three | 30 new attractions for The Rooftops and Lighthouse Point | As before: won by a bird that knows how, not by one that stands still; all viewed on screen. Done, 0.63.0 |
| 59. One of a kind, the open world | 24 new attractions for The Edge of the Map; no attraction stands in two hangouts any more | A test compares all hangouts; every new one won by a bird that knows how, and viewed on screen. Done, 0.64.0 |
| 60. Giants with a home | Every giant race moment belongs to one world; eight new ones for the Salt Flats, the Lucky Strip, the Haunted Swamp and the Moon Base | Every world and lap length laid out; tests that no world shows another's; all eight viewed on screen. Done, 0.65.0 |

## Next

**Real hands.** Two people have been playing on DualSense pads. The newest games have not had that yet.
- Four people, four pads, one evening. Four Bluetooth pads at once is untested.
- Listen to the music, wind and stomps: they have been measured, not heard. Watch deadzone, rumble strength, drift feel, and motion comfort in Full trip.
- Retune `tuning.js` and the league table. Drift targets are the least certain numbers.
- Minigame rules are tuned against computer players only. Watch which ones people ask to play again.
- Done when new players finish a first cup without help and still get beaten in league 4.

**DualSense extras.** The light bar in the player's colour, through the same door as the trigger effects.

**True shortcuts.** Separate roads across the infield, with their own spline and a link at each end. `Track.project` needs a notion of which branch a bird is on.

**Desktop app.** Wrap it so it runs without Node or a browser, which Steam would need.
