// The story of the Grand Tour, the side quest after the Long Way Round. Marguerite Wayward tells it herself, and nobody else speaks in it but the player's flamingo and Cornelius Crumple, who sells shortcuts. Their voices were made on a Mac.
// Same shape as script.js. Which scene plays when is in story.js, the runs are in src/game/atlasPlan.js.
const two = { p1: [-1.5, 0, 0.5], buddy: [-3.2, -0.6, 0.6] }, her = { ...two, wayward: [1.9, 0, -0.6] }, him = { ...two, crumple: [1.9, 0, -0.6] }, both = { ...two, crumple: [1.5, 0.1, -0.5], wayward: [3.4, -0.4, -0.7] };

export const ATLAS_SCENES = {
  'atlas.start': { set: 'pond', title: 'The map on the lawn', cast: her, lines: [
    ['wayward', 'Do not move! You are standing on my map.', { cam: 'wide' }],
    ['p1', 'This is a lawn.', { cam: 'close' }],
    ['wayward', 'Darling, it is always both. Marguerite Wayward! I drew the Long Way Round. I am also the voice that tells you to turn left.', { cam: 'close', show: 'longway' }],
    ['wayward', 'If you fold a map, two faraway places touch, and there is a door in the road. In at the desert, out in the snow! A run through those doors is called a Grand Tour.', { cam: 'close' }],
    ['wayward', 'There was to be a great one, in 1971. All twenty-two worlds, and my golden atlas for whoever ran them.', { cam: 'close', show: 'atlas' }],
    ['p1', 'Who won it?', { cam: 'close' }],
    ['wayward', 'Nobody even started. And a world that nobody runs through goes pale, darling. Look at my pages! I could weep.', { cam: 'close', do: 'sulk', show: 'blank' }],
    ['wayward', 'Five sheets of map, and four runs on every one. Would you?', { cam: 'two' }],
    ['p1', 'How long is it?', { cam: 'close' }],
    ['wayward', 'Oh, it is LONG. That is the entire point of it!', { cam: 'close', do: 'cheer' }],
  ] },
  // ---------- the first sheet
  'atlas.1.mid': { set: 'motel', title: 'One horizon, slightly used', cast: her, lines: [
    ['wayward', 'The salt is white again, the blossom is pink again, and I have ink in my ruff. What a morning!', { cam: 'close', do: 'cheer' }],
    ['p1', 'There\'s a hole in it.', { cam: 'close' }],
    ['wayward', 'Where? Oh! That is not a hole. That is a CUT. With scissors! Who would cut a map?', { cam: 'close' }],
    ['p1', 'They left a receipt. "Sold: one horizon, slightly used. C. Crumple."', { cam: 'close', show: 'receipt' }],
    ['wayward', 'Cornelius Crumple. Oh, that dreadful, tidy bird.', { cam: 'close', do: 'sulk' }],
    ['p1', 'You know him?', { cam: 'close' }],
    ['wayward', 'Everybody in the map trade knows him. He sells shortcuts.', { cam: 'two' }],
  ] },
  'atlas.1.duel': { set: 'motel', title: 'Crumple\'s Shortcuts', cast: him, lines: [
    ['crumple', 'Crumple! Of Crumple\'s Shortcuts! Tell me, young traveler: are you tired of DISTANCE?', { cam: 'wide', do: 'cheer' }],
    ['p1', 'No.', { cam: 'close' }],
    ['crumple', 'You will be! The beginning is nice. The end is nice. And what lies in between? The MIDDLE. Hours of it! Nobody likes the middle!', { cam: 'close' }],
    ['p1', 'I like the middle.', { cam: 'close' }],
    ['crumple', 'I take the map, so. I fold it, so. And the start touches the finish! The whole Grand Tour, in a single step. No mud. No weather. No cows.', { cam: 'close', show: 'square' }],
    ['p1', 'Then what\'s it for?', { cam: 'close' }],
    ['crumple', 'It is for having BEEN, my dear! Very well. One race. Win, and you may have your corner back. Lose, and I fold the sheet.', { cam: 'two' }],
  ] },
  'atlas.1.won': { set: 'motel', title: 'Miss Wayward', cast: both, lines: [
    ['crumple', 'One corner. One horizon. Kindly sign here. And here. And initial the sunset.', { cam: 'close', do: 'sulk', show: 'receipt' }],
    ['wayward', 'Cornelius.', { cam: 'close' }],
    ['crumple', 'Miss Wayward.', { cam: 'close' }],
    ['wayward', 'You still press your collar.', { cam: 'close' }],
    ['crumple', 'You still leave the lid off the ink.', { cam: 'close' }],
    ['p1', 'Are you two all right?', { cam: 'close' }],
    ['crumple', 'Perfectly. Good day! I know a very quick way out.', { cam: 'wide' }],
    ['wayward', 'We drew our first map together, darling, he and I. I did the coast. He did all of the straight lines.', { cam: 'close', gone: 'crumple', do: 'sulk' }],
  ] },
  // ---------- the second sheet
  'atlas.2.mid': { set: 'front', title: 'Forty letters', cast: her, lines: [
    ['wayward', 'Listen to this. "Dear Crumple\'s Shortcuts. I went to the sea in one step. It was very nice. I have forgotten it."', { cam: 'close', show: 'post' }],
    ['p1', 'Here\'s one from a bird who climbed a mountain in one step. It says the top was mostly a chair.', { cam: 'close' }],
    ['wayward', 'Forty letters, and every one of them says the same. They arrived. And then nothing happened.', { cam: 'close' }],
    ['p1', 'Nobody tells you about the trip where nothing went wrong.', { cam: 'close' }],
    ['wayward', 'Exactly! All of my best stories are punctures.', { cam: 'two', do: 'cheer' }],
  ] },
  'atlas.2.duel': { set: 'front', title: 'A new product', cast: him, lines: [
    ['crumple', 'New product! I went round with a net, and I collected all of the middle that my customers did not need. One jar. Unopened!', { cam: 'close', do: 'cheer', show: 'jar' }],
    ['p1', 'What\'s in there?', { cam: 'close' }],
    ['crumple', 'A puddle. A wrong turn. Somebody whistling. Quite worthless.', { cam: 'close' }],
    ['p1', 'Then why did you keep it?', { cam: 'close' }],
    ['crumple', 'One does not LITTER. Are we racing, or are we asking questions?', { cam: 'close' }],
    ['p1', 'Both.', { cam: 'two', do: 'cheer' }],
  ] },
  'atlas.2.won': { set: 'front', title: 'Who held the corner', cast: both, lines: [
    ['crumple', 'Take the sheet. Take the jar as well. It rattles.', { cam: 'close', do: 'sulk', show: 'jar' }],
    ['wayward', 'You could have had twenty-two whole worlds, Cornelius. And you went round them with a net!', { cam: 'close' }],
    ['crumple', 'You are a fine one to talk, Miss Wayward. Who put the biggest crease in the world?', { cam: 'close' }],
    ['wayward', 'That was an accident!', { cam: 'close' }],
    ['crumple', 'Was it? I was only ever asked to hold the corner.', { cam: 'close' }],
    ['p1', 'He was there? In 1971?', { cam: 'close', gone: 'crumple' }],
    ['wayward', 'We were going to run it together, the Grand Tour. He had packed sandwiches.', { cam: 'close', do: 'sulk' }],
  ] },
  // ---------- the third sheet
  'atlas.3.mid': { set: 'city', title: 'Never lost', cast: her, lines: [
    ['wayward', 'I was in the grandstand in 1971. I saw the smoke. I grabbed my map, I folded it all wrong, and I ran.', { cam: 'close', do: 'sulk', show: 'apex71' }],
    ['p1', 'Everybody ran that night.', { cam: 'close' }],
    ['wayward', 'Yes. But I came out in the snow, on the far side of the world, and every door behind me had moved. It took me four months to find the way back.', { cam: 'close' }],
    ['p1', 'And Crumple?', { cam: 'close' }],
    ['wayward', 'There was a shop, with his name on it, and a little bell on the door. I stood across the road for an hour. I did not ring it.', { cam: 'close', do: 'sulk' }],
    ['p1', 'That sounds a bit like being lost.', { cam: 'close' }],
    ['wayward', 'I have never been lost, darling. I have only been... elsewhere.', { cam: 'two' }],
  ] },
  'atlas.3.duel': { set: 'city', title: 'Pocket size', cast: him, lines: [
    ['crumple', 'Behold! The whole world, at one to eleven billion. It fits into a waistcoat pocket!', { cam: 'close', do: 'cheer', show: 'square' }],
    ['p1', 'It\'s a stamp.', { cam: 'close' }],
    ['crumple', 'It is EVERYTHING. One tap, and you have been everywhere. I finished it last night, all by myself, with the door locked.', { cam: 'close' }],
    ['p1', 'Did you celebrate?', { cam: 'close' }],
    ['crumple', 'With whom?', { cam: 'close', do: 'sulk' }],
    ['crumple', 'I mean, certainly! There was a biscuit. To your mark, please.', { cam: 'two' }],
  ] },
  'atlas.3.won': { set: 'city', title: 'Something he dropped', cast: her, lines: [
    ['p1', 'He dropped this. It\'s a photograph.', { cam: 'close', show: 'snapshot' }],
    ['wayward', 'Oh. That is us. The two of us with our first map, before the glue was dry.', { cam: 'close' }],
    ['p1', 'There\'s something on the back. "To the edge, together. I will be at the start line."', { cam: 'close' }],
    ['wayward', 'But there was no start line! Everything had burned, and everybody had run. I thought that he had run as well.', { cam: 'close', do: 'sulk' }],
    ['p1', 'Maybe somebody should ask him.', { cam: 'close' }],
    ['wayward', 'Ask him! Yes. How simple. I would sooner drink the ink.', { cam: 'two' }],
  ] },
  // ---------- the fourth sheet
  'atlas.4.mid': { set: 'light', title: 'The bench', cast: her, lines: [
    ['wayward', 'The Grand Tour was going to begin right here, below the lamp. I drew that start line myself, with the good ink.', { cam: 'wide' }],
    ['p1', 'There\'s a bench down there. It\'s worn right through in the middle.', { cam: 'close', show: 'bench' }],
    ['wayward', 'It was a new bench.', { cam: 'close' }],
    ['p1', 'How long do you have to sit on a bench to wear it through?', { cam: 'close' }],
    ['wayward', 'From June until October. If you are tidy about it, and you sit up very straight.', { cam: 'close', do: 'sulk' }],
  ] },
  'atlas.4.duel': { set: 'light', title: 'The old start line', cast: him, lines: [
    ['crumple', 'You found the bench.', { cam: 'close', do: 'sulk' }],
    ['p1', 'You waited for her.', { cam: 'close' }],
    ['crumple', 'From June until October. I had sandwiches. I would like it noted that I replaced them daily.', { cam: 'close' }],
    ['crumple', 'Do you know what there is to see at a start line? Everybody leaving. So I thought: no more long roads. If the end is right beside the beginning, then nobody is ever left at either one.', { cam: 'close' }],
    ['p1', 'She got lost, Mr. Crumple. She came back. She saw your shop, and she was too scared to ring the bell.', { cam: 'close' }],
    ['crumple', 'Miss Wayward is never lost.', { cam: 'close' }],
    ['p1', 'Ask her.', { cam: 'close' }],
    ['crumple', 'To your mark. Please. Before I think about it.', { cam: 'two', do: 'sulk' }],
  ] },
  'atlas.4.won': { set: 'light', title: 'Four months', cast: him, lines: [
    ['crumple', 'How long was she lost?', { cam: 'close' }],
    ['p1', 'Four months.', { cam: 'close' }],
    ['crumple', 'June. July. August. September.', { cam: 'close', do: 'sulk', show: 'bench' }],
    ['p1', 'Yes.', { cam: 'close' }],
    ['crumple', 'I see. I have one sheet left. The last one. I had meant to fold it tonight, and be finished.', { cam: 'close' }],
    ['p1', 'And now?', { cam: 'close' }],
    ['crumple', 'Now I shall have to do it quickly.', { cam: 'wide', do: 'sulk' }],
  ] },
  // ---------- the fifth sheet
  'atlas.5.mid': { set: 'edge', title: 'A very short letter', cast: her, lines: [
    ['wayward', 'How does this sound? "Dear Cornelius. I took a wrong turn." And then I sign it.', { cam: 'close' }],
    ['p1', 'Is that all of it?', { cam: 'close' }],
    ['wayward', 'It is five years long, darling. I have only left out the middle.', { cam: 'close', do: 'sulk' }],
    ['p1', 'I think he\'d like the middle.', { cam: 'close' }],
    ['wayward', 'Hand me the big sheet of paper.', { cam: 'two', do: 'cheer' }],
  ] },
  'atlas.5.duel': { set: 'edge', title: 'One crease', cast: him, lines: [
    ['crumple', 'One crease. That is all it takes. Start. Finish. Done.', { cam: 'close', show: 'square' }],
    ['p1', 'Your wing\'s shaking.', { cam: 'close' }],
    ['crumple', 'It is windy. It is the EDGE!', { cam: 'close' }],
    ['p1', 'You kept the jar. You kept the photograph. You went out and got a NET for a puddle!', { cam: 'close' }],
    ['crumple', 'That was inventory!', { cam: 'close' }],
    ['p1', 'Race me for it. Every world on the sheet. And this time, look at them.', { cam: 'close', do: 'cheer' }],
    ['crumple', 'Look at them. Very well. But I shall not enjoy it.', { cam: 'two' }],
  ] },
  'atlas.5.won': { set: 'edge', title: 'Five years late', cast: both, lines: [
    ['crumple', 'There was a bear, made of wool. It waved. I have sold eleven thousand shortcuts past that bear.', { cam: 'close', do: 'sulk' }],
    ['crumple', 'I cannot fold it. I have tried. It will not go.', { cam: 'close' }],
    ['wayward', 'It never did lie flat, that one.', { cam: 'close' }],
    ['crumple', 'Miss Wayward. You are five years late.', { cam: 'close' }],
    ['wayward', 'I took a wrong turn, Cornelius.', { cam: 'close', do: 'sulk' }],
    ['crumple', 'Only the one?', { cam: 'close' }],
    ['wayward', 'I have written them all down. There are forty pages. With drawings.', { cam: 'close', show: 'forty' }],
    ['crumple', 'Forty pages. Is there a middle?', { cam: 'close' }],
    ['wayward', 'It is nearly ALL middle.', { cam: 'two', do: 'cheer', fx: 'burst' }],
  ] },
  // ---------- the great run
  'atlas.final.pre': { set: 'pond', title: 'The Grand Tour', cast: { p1: [-1.4, 0.4, 0.5], crumple: [1.3, 0.4, -0.4], wayward: [2.9, 0.2, -0.6], buddy: [-3, -0.1, 0.6], greg: [-4.7, -0.9, 0.6], joan: [4.7, -0.7, -0.7], duke: [-6.3, -1.5, 0.7], mae: [6.3, -1.4, -0.8] }, lines: [
    ['wayward', 'Ladies and gentlebirds! Five years late, and not one minute too soon: the GRAND TOUR!', { cam: 'wide', do: 'cheer' }],
    ['crumple', 'I have packed sandwiches.', { cam: 'close' }],
    ['p1', 'No shortcuts?', { cam: 'close' }],
    ['crumple', 'I know eleven on this route alone. I intend to wave at every one of them as we go by.', { cam: 'close' }],
    ['wayward', 'Finish on the podium, darling, and the golden atlas is yours. Knees high, beak forward, and do look at the scenery!', { cam: 'two', show: 'atlas' }],
  ] },
  'atlas.final.won': { set: 'pond', title: 'The golden atlas', cast: both, lines: [
    ['wayward', 'The golden atlas! Every page has been run through, and every page has footprints on it. It is quite ruined. It is PERFECT.', { cam: 'wide', do: 'cheer', show: 'atlas', fx: 'burst' }],
    ['p1', 'What happens to the doors now?', { cam: 'close' }],
    ['wayward', 'They stay! I could iron them out, but then how would anybody get lost?', { cam: 'close' }],
    ['crumple', 'I have closed the shop. The sign says, "Gone the long way".', { cam: 'close' }],
    ['wayward', 'There are twenty-two worlds in that book, and I never drew what comes after the last page. Would you care to hold a corner, Cornelius?', { cam: 'close' }],
    ['crumple', 'I have brought my own pencil.', { cam: 'close', do: 'cheer' }],
    ['wayward', 'Then turn left, please.', { cam: 'close' }],
    ['crumple', 'There is a quicker way, if one simply...', { cam: 'close' }],
    ['wayward', 'Cornelius.', { cam: 'close' }],
    ['crumple', 'Left it is.', { cam: 'two', do: 'cheer' }],
    ['p1', 'They\'re going the wrong way.', { cam: 'close' }],
    ['wayward', 'I HEARD that, darling!', { cam: 'wide', do: 'cheer' }],
  ] },
  'atlas.lost': { set: 'motel', title: 'Been there', cast: him, lines: [
    ['crumple', 'And THAT is how it is done! In, out, finished! I saw nothing whatsoever!', { cam: 'wide', do: 'cheer' }],
    ['p1', 'Again.', { cam: 'close' }],
    ['crumple', 'Again? But you have already BEEN!', { cam: 'close' }],
    ['p1', 'That\'s not what it\'s for.', { cam: 'two' }],
  ] },
};

/** What Marguerite tells the player before a scene: [place, words]. She never says a name the player chose. */
export const ATLAS_BEFORE = {
  'atlas.start': ['Backyard Pond, the morning after supper', 'Good morning, darling! Yes, you, on the sofa. Pemberton has the day off, so I am telling this part. The big race is over, everybody is home, and I have just unrolled my map all over somebody\'s lawn.'],
  'atlas.1.mid': ['The Halfway Motel, by the washing line', 'Two runs on the first sheet! Look at it, drying in the sun. Lovely. Except that a corner of my map is missing.'],
  'atlas.1.duel': ['The Halfway Motel, on the start line', 'There he is, with his little suitcase. Do not buy anything, darling. Not even if it folds.'],
  'atlas.1.won': ['The Halfway Motel, after the race', 'You beat him by the long road, and he knows every short one there is! I may have shouted. I may have thrown a pencil.'],
  'atlas.2.mid': ['The pigeon post, at the Old Front', 'A whole sack of letters has come in at the pigeon post, from Crumple\'s customers. I know that one should not read them. I have read them all.'],
  'atlas.2.duel': ['The Old Front, on the start line', 'He is back, and he has brought a jar. I do not know what is in the jar. I do not care for the way he is holding it.'],
  'atlas.2.won': ['The Old Front, after the race', 'You won again, darling, and through the snow, too! And then he had to go and say the thing about the fold.'],
  'atlas.3.mid': ['Low Town, up on the roofs', 'From up here you can see all of my folds, glowing along the seams. It is a very good place to think. I would rather not, so I have brought you along.'],
  'atlas.3.duel': ['Low Town, on the start line', 'He has a new trick tonight. It is very small, and very neat, and I hate it.'],
  'atlas.3.won': ['Low Town, after the race', 'Three out of three! He left so fast that something fell out of his waistcoat. And it was not the stamp.'],
  'atlas.4.mid': ['Lighthouse Point, at Lou\'s table', 'Lou has lent me his table, because it is the only one here that does not rock. I have been doing sums. I do not enjoy sums.'],
  'atlas.4.duel': ['Lighthouse Point, on the old start line', 'This is where it was all meant to begin. He is standing on the very spot. And he has not opened his suitcase today.'],
  'atlas.4.won': ['Lighthouse Point, after the race', 'You won, and for once he did not say one word about it. He only had a question.'],
  'atlas.5.mid': ['The Edge of the Map', 'We are nearly off the paper out here. And I have written a letter, and torn it up, and written it again. It weighs a great deal, for something so short.'],
  'atlas.5.duel': ['The Edge of the Map, on the start line', 'This is the last sheet. If he folds it, the road closes up like a fan, and nobody will ever run it again. I am behind a rock. Do not look at the rock.'],
  'atlas.5.won': ['The Edge of the Map, after the race', 'All right. All right! I am coming out from behind the rock. How do I look? Do not answer that.'],
  'atlas.final.pre': ['Backyard Pond, on the start line', 'Look at them all! Everybody you ever raced, all on one line. Seven worlds, and the finish is right back here, by the pond. I drew it with a very steady wing.'],
  'atlas.final.won': ['Backyard Pond, that evening', 'Twenty-two worlds, and every single one of them in color. I had prepared a speech. It seems to have got wet.'],
  'atlas.lost': ['At the finish line, just behind him', 'He won that one. It happens, darling. But he took the quick way, and now he has nothing to talk about.'],
};
/** And after it, where there is something to add. */
export const ATLAS_AFTER = {
  'atlas.start': 'You will find my map on the race board, darling, on a page of its own. Every sheet has four runs. Take your time. I certainly did.',
  'atlas.1.won': 'The first sheet is finished, and it lies flat! The next one is the weather: snow, storms, and one very old war. I drew it in a bad mood.',
  'atlas.2.won': 'Two sheets are flat. The next one is the night: neon, rooftops, and the far side of the moon. Bring a light. And do not ask me about the sandwiches.',
  'atlas.3.won': 'Three sheets are flat. The fourth one is everything underneath: a sunken city, the caves, the roots of things. One has to go down there sooner or later. So I am told.',
  'atlas.4.won': 'He said that? "Quickly"? Oh, that stubborn, starched, impossible bird! The last sheet is the edge of the page, darling: toys, and candy, and clouds. Do hurry!',
  'atlas.5.won': 'All five sheets are flat. There is only one thing left, and it is the thing that nobody ever started. The Grand Tour itself, darling. And EVERYBODY wants to run.',
  'atlas.final.won': 'And that was the Grand Tour. You can run any of it again, as often as you like. And you will still hear me in the city, darling. Somebody has to tell you when to turn.',
};

/** A word from Marguerite while the grid lines up, by the kind of run. */
export const GRID = {
  race: ['A Grand Tour, darling! Come home on the podium, and I can ink this page.', 'Look at that road! I drew every bend of it, and I am only sorry about two.', 'When you come out of a door, look around you. It is a whole new world, and I went to a lot of trouble.'],
  stamps: ['Golden stamps today! There are three of them in every world, standing on the road. Collect enough, and bring them home.', 'Anybody in your flock may pick up a stamp, and it counts for all of you. How very civilized!', 'Never mind the podium today, darling. It is the stamps I want!'],
  doors: ['Careful, now! Every door lets only so many runners through, and then it closes. Do not dawdle!', 'Stay near the front, darling. My doors are lovely, but they have no manners.', 'Three will get through the last door. I should like you to be one of them.'],
  duel: ['Only you and Cornelius today. Do not let the waistcoat distract you.', 'He knows every shortcut there is, darling. But YOU know the road.', 'Overtake him on the left. He hates that.'],
  final: ['The Grand Tour, at last! Go, all of you, and see absolutely EVERYTHING!', 'Seven worlds, and the pond at the end of them. Oh, I am going to need a bigger handkerchief.'],
};
export const gridLine = (kind, run) => GRID[kind][(run - 1) % GRID[kind].length];
export const atlasLines = () => [...Object.values(ATLAS_BEFORE).map((b) => b[1]), ...Object.values(ATLAS_AFTER), ...Object.values(GRID).flat()].map((t) => ['x-wayward', t]);

/** Under a run's name on the map. */
export const ATLAS_WHY = {
  'motel-tour': 'Salt and blossom: the first page she ever drew.', 'atlas-1-stamps': 'She posted herself a card from every world. None of them arrived.', 'atlas-1-doors': 'The sun is going down, and the doors go with it.', 'atlas-1-duel': 'Somebody is cutting up the map, and he gives receipts.',
  'front-tour': 'Something has been falling out of the folds. It is all addressed to somebody else.', 'atlas-2-stamps': 'Three stamps in every storm.', 'atlas-2-doors': 'The post goes at five. The doors do not wait for it.', 'atlas-2-duel': 'He has a new product, and it rattles.',
  'city-tour': 'From the roofs you can see the next fold glowing.', 'atlas-3-stamps': 'Gold shows up nicely after dark.', 'atlas-3-doors': 'Six worlds, five doors, and everybody wants to go home.', 'atlas-3-duel': 'The whole world, in a waistcoat pocket.',
  'light-tour': 'Down below the paper, where she never liked to look.', 'atlas-4-stamps': 'What the tide leaves behind.', 'atlas-4-doors': 'Take a deep breath at the first one.', 'atlas-4-duel': 'There is an old bench beside this start line.',
  'edge-tour': 'Toys, candy, clouds. The last page is a strange one.', 'atlas-5-stamps': 'Seven worlds, and it is all in the details.', 'atlas-5-doors': 'The page is closing. Run!', 'atlas-5-duel': 'One crease, and nobody ever runs this road again.',
  'atlas-final': 'The race that nobody ever started. Everybody is coming.',
};
