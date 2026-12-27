// The campaign's story, start to finish. Plain data: story.js decides what plays when, SceneStage.js puts it on screen.
// A scene is { set, cast: { who: [x, z, turn] }, lines }. A line is [who, text, options]. {p1} and {buddy} become names: the buddy is player 2, or Pickles when you play alone.
// Options: do: how they hold themselves; cam: 'wide', 'close' or 'two'; if: ['choice key', 'a']; crew: players needed; solo: only when playing alone; fx: something happens on the set; show: what is being talked about, from things.js, in a frame beside the speaker for that line. The radio shows itself.
// { ask, key, a: [button, who answers, what], b: [...] } is a question for everyone at the screen.
import { YULETIDE } from './yuletide.js';
import { ATLAS_SCENES, ATLAS_WHY } from './atlas.js';
import { ROAD, ROAD_CHAPTERS, ROAD_RADIO, ROAD_WHY } from './road.js';

const two = { p1: [-1.5, 0, 0.5], buddy: [-3.2, -0.6, 0.6] }, trio = (who) => ({ ...two, [who]: [1.9, 0, -0.6] }), nana = trio('nana');

export const SCENES = {
  // ================================================================ 1. BACKYARD POND: home
  prologue: { set: 'pond', title: 'Backyard Pond, 1976', cast: nana, lines: [
    ['radio', 'This is WPNK, the voice of the reeds, and I am Al Batross, keeping you company until sunrise.', { cam: 'wide', show: 'radio' }],
    ['radio', 'Everything bright in this world comes from one place: birds running. Run hard, run together, and the color comes up out of the ground. We call it the Groove.', { cam: 'wide', show: 'groove' }],
    ['radio', 'Look after it, night birds. And remember: knees high, beak low, and never look back.', { cam: 'close', look: 'p1', show: 'radio' }],
    ['buddy', '{p1}! There are stakes in the lawn. Orange ones. All the way round the pond!', { cam: 'two', show: 'stakes' }],
    ['nana', 'Those are Everglow\'s. It is in the paper. Everglow Holdings has bought the whole street.', { cam: 'close', show: 'everglow' }],
    ['nana', 'On Friday week they drain our pond, and pour a disco on top.', { cam: 'close', show: 'drain' }],
    ['p1', 'They can\'t. We live here.', { cam: 'close' }],
    ['nana', 'There is one thing they forgot. The champion of the Backyard Pond holds the Pond Key. No key, no sale.', { show: 'key' }],
    ['buddy', 'So who\'s champion?'],
    ['nana', 'Old Greg Heron. Thirty-one years running. And he has already shaken their hand.', { cam: 'close', show: 'greg' }],
    ['p1', 'Then I\'ll beat Greg.', { cam: 'close', do: 'cheer' }],
    ['p3', 'I could bite the bulldozers. I\'m just saying it\'s an option.', { cam: 'close', crew: 3 }],
    ['nana', 'He only races birds who have stood on two cup podiums. So go and stand on two podiums, sweetheart.', { cam: 'two', show: 'podium' }],
  ] },
  'pond.cup1': { set: 'pond', cast: nana, lines: [
    ['buddy', 'A podium! A real one! I cried. I\'m still crying.', { cam: 'two', do: 'cheer' }],
    ['buddy', 'Hey. Why is that bit of the bank gray?', { cam: 'wide', show: 'gray' }],
    ['p1', 'I thought it was mud.'],
    ['buddy', 'I stood in it. Look at my foot. It isn\'t paint, {p1}. The color is just... missing.', { cam: 'close', show: 'gray' }],
    ['nana', 'Keep off it, both of you. And win the next one quickly.', { cam: 'close' }],
  ] },
  'pond.cup2': { set: 'pond', cast: trio('greg'), lines: [
    ['greg', 'Two podiums. Hm. In my day we had to walk to the podium. Uphill.', { cam: 'close' }],
    ['p1', 'You\'re selling our home.', { cam: 'close', show: 'key' }],
    ['greg', 'I am selling a puddle nobody visits. I raced there thirty-one years. Do you know how many came to watch the last one? Four. Two were asleep.', { cam: 'close', do: 'sulk' }],
    ['greg', 'You run like somebody I used to lose to. It is very irritating.'],
    { ask: 'What do you say to Greg?', key: 'greg', a: ['"I\'d have come."', 'greg', '...Would you. Well. Bring that to the start line, then.'], b: ['"Hand over the key."', 'greg', 'Ha! There it is. Come and take it.'] },
    ['buddy', 'So that\'s a yes. Greg\'s racing us for the key!', { cam: 'two', do: 'cheer', show: 'key' }],
  ] },
  'pond.cup3': { set: 'pond', cast: nana, lines: [
    ['buddy', 'Letter from Everglow. "Dear Resident, please enjoy this complimentary balloon."', { cam: 'two', show: 'letter' }],
    ['nana', 'Give me that. The sun with a star in it...', { cam: 'close', show: 'logo' }],
    ['p1', 'You know that sign?'],
    ['nana', 'I saw it once. On the heel of a racing boot. It was a long time ago and it was very hot. Eat your shrimp.', { cam: 'close', do: 'sulk', show: 'boot' }],
  ] },
  'pond.drift': { set: 'pond', cast: nana, lines: [
    ['nana', 'Who taught you to slide like that?', { cam: 'close' }],
    ['p1', 'The radio. He does cornering tips at two in the morning.', { show: 'radio' }],
    ['nana', 'Does he, now. And what does a radio host know about cornering?', { cam: 'close' }],
    ['buddy', 'I just thought he had a lot of free time.', { cam: 'two' }],
  ] },
  'pond.elimination': { set: 'pond', cast: two, lines: [
    ['buddy', 'You outlasted everybody! Mrs. Pondsworth went out first, and you know what she told me?', { cam: 'two', do: 'cheer' }],
    ['buddy', 'She took the money. So did the Reeds, and the Mudlarks. Half the street\'s gone, {p1}. They left their lights on.', { cam: 'close', do: 'sulk', show: 'street' }],
    ['p1', 'Then we leave ours on too. So they can find their way back.', { cam: 'close' }],
  ] },
  'pond.rally': { set: 'marsh', cast: two, lines: [
    ['buddy', 'Is it me, or is that creek running uphill?', { cam: 'wide', show: 'creek' }],
    ['p1', 'And it\'s pink. That\'s our pink.', { cam: 'close' }],
    ['buddy', 'There\'s a pipe. "Property of Everglow. This way to Regional Marsh." Who labels their secret pipe?', { cam: 'two', show: 'pipe' }],
  ] },
  'pond.boss.pre': { set: 'pond', cast: trio('greg'), lines: [
    ['greg', 'They offered me a chair by a window, in the sun. At my age that is a very good offer.', { cam: 'close', show: 'chair' }],
    ['p1', 'You\'d see a parking lot from that window.', { cam: 'close' }],
    ['greg', '...Three laps. If you win, I never have to sit in that chair. So do try, would you?', { cam: 'two' }],
  ] },
  'pond.boss.lost': { set: 'pond', cast: trio('greg'), lines: [
    ['greg', 'Not today, youngster. I still know where the corners are.', { cam: 'close' }],
    ['buddy', 'He goes wide when he\'s tired. Third lap. I saw it.', { cam: 'two' }],
  ] },
  'pond.boss.won': { set: 'pond', title: 'The Pond Key', cast: { ...nana, greg: [3.8, -0.4, -0.7] }, lines: [
    ['greg', 'Thirty-one years. Here. It sticks a little; you have to jiggle it.', { cam: 'close', show: 'key' }],
    ['buddy', 'WE SAVED THE POND!', { cam: 'wide', do: 'cheer', fx: 'burst' }],
    ['p4', 'I have already told everybody it was mostly me.', { cam: 'close', crew: 4 }],
    ['greg', 'You saved the paperwork. They can\'t buy the pond now, so they will simply empty it. Follow the pipe.', { cam: 'close', show: 'pipe' }],
    ['greg', 'And this is yours. You were found in my reeds wrapped in it. Nana told me to burn it. I am a coward, not a monster.', { show: 'bib' }],
    ['p1', 'A race bib. It\'s scorched. Number seven... Nana, whose is this?', { cam: 'close', show: 'bib' }],
    ['nana', 'Win me the marsh, and I will tell you. I need that long to find the words.', { cam: 'close', do: 'sulk' }],
  ] },

  // ================================================================ 2. REGIONAL MARSH: your best friend
  'marsh.arrive': { set: 'marsh', title: 'Regional Marsh', cast: trio('joan'), lines: [
    ['buddy', 'Good news! I got us into the marsh league. No entry fee!', { cam: 'two', do: 'cheer' }],
    ['joan', 'Page two, honey.', { cam: 'close', show: 'contract' }],
    ['buddy', '"In lieu of payment, the undersigned will work in Swampy Joan\'s garage for..." Oh. Ten years.', { cam: 'close', do: 'sulk', show: 'contract' }],
    ['p1', 'You didn\'t read page two?', { cam: 'close' }],
    ['buddy', 'It was your home, {p1}. I\'d have signed anything.', { cam: 'close' }],
    ['p3', 'I read page two. It had a drawing of a wrench on it. I thought it was nice.', { cam: 'close', crew: 3, show: 'contract' }],
    ['joan', 'Touching. Beat me and I tear it up. Lose, and I get the best pair of hands on the water. Two podiums first; I don\'t race tourists.', { cam: 'two', show: 'contract' }],
    ['p1', 'I\'m getting you out of this.', { cam: 'close' }],
  ] },
  'marsh.cup1': { set: 'garage', cast: { p1: [-1.5, 0, 0.5], buddy: [1.6, -0.2, -0.5] }, lines: [
    ['buddy', 'Day nine in Joan\'s garage. I\'ve learned three swear words and how to rebuild a pump.', { cam: 'two', show: 'pump' }],
    ['p1', 'A pump?'],
    ['buddy', 'Dozens of them. They\'re what is sucking the color out of the ground. Joan keeps them running for Everglow.', { cam: 'close', show: 'pump' }],
    ['buddy', 'But she has a photo by her bunk. The marsh, all lit up green and gold. She turns it to the wall before she goes to work.', { cam: 'close', do: 'sulk', show: 'photo' }],
  ] },
  'marsh.cup2': { set: 'marsh', cast: trio('joan'), lines: [
    ['p1', 'You hate those pumps.', { cam: 'close', show: 'pump' }],
    ['joan', 'I got eleven mechanics and forty-one chicks between them. Everglow pays on Fridays. The marsh never paid anybody.', { cam: 'close' }],
    { ask: 'What do you say to Joan?', key: 'joan', a: ['"Then we find another way to feed them."', 'joan', 'We. Huh. Big word for a little bird.'], b: ['"Then you picked the wrong Friday."', 'joan', 'There\'s the teeth! I was starting to think you were all knees.'] },
    ['joan', 'You\'ve got your podiums. Come find me at the concrete when you\'re ready to lose a friend.', { cam: 'two' }],
  ] },
  'marsh.cup3': { set: 'marsh', cast: two, lines: [
    ['buddy', 'Listen.', { cam: 'wide' }],
    ['p1', 'I don\'t hear anything.'],
    ['buddy', 'Exactly. This is the bullfrog choir. Four hundred frogs. They\'ve gone gray, and they\'ve forgotten the song.', { cam: 'close', do: 'sulk', show: 'frogs' }],
    ['p1', 'Hum it to them. Until they remember.', { cam: 'close' }],
  ] },
  'marsh.drift': { set: 'marsh', cast: trio('joan'), lines: [
    ['joan', 'Well, stick me in a jar. You slide like Tony.', { cam: 'close' }],
    ['p1', 'Tony who?', { cam: 'close' }],
    ['joan', 'Tony WHO? Tony SQUAWK, kid! Fastest thing on two legs. Then he burned down the Apex in \'71 and ran off. We don\'t say the name round here.', { cam: 'close', show: 'apex71' }],
    ['buddy', 'You just said it twice.', { cam: 'two' }],
  ] },
  'marsh.elimination': { set: 'marsh', cast: trio('joan'), lines: [
    ['joan', 'Mosquito Hour, and not a bite on you. My crew has a pool going on you, you know.', { cam: 'close' }],
    ['p1', 'What are the odds?'],
    ['joan', 'They\'re all betting on you. My own crew. I put down five bucks myself. Don\'t tell anyone.', { cam: 'close' }],
  ] },
  'marsh.rally': { set: 'marsh', cast: two, lines: [
    ['buddy', 'I counted. Forty pumps, one pipe, all heading south to the National Lagoon.', { cam: 'two', show: 'pumps' }],
    ['p1', 'What\'s in the lagoon?'],
    ['buddy', 'Television.', { cam: 'close', show: 'tv' }],
  ] },
  'marsh.boss.pre': { set: 'marsh', cast: trio('joan'), lines: [
    ['joan', 'Last chance. {buddy} fixed my espresso machine. I\'m not giving that up easy.', { cam: 'close', show: 'espresso' }],
    ['buddy', 'No pressure, {p1}. It\'s only my entire youth.', { cam: 'two' }],
    ['p1', 'Get your coat. You\'re coming home with me.', { cam: 'close' }],
  ] },
  'marsh.boss.lost': { set: 'marsh', cast: trio('joan'), lines: [
    ['joan', 'Contract stands. But I\'ll give you another go. I give everyone another go; it\'s a flaw.', { cam: 'close' }],
    ['buddy', 'She slides early and she slides long. Get inside her on the way out.', { cam: 'two' }],
  ] },
  'marsh.boss.won': { set: 'marsh', title: 'Page two', cast: { ...trio('joan'), nana: [3.9, -0.6, -0.8] }, lines: [
    ['joan', 'Fair and square. Here\'s page two.', { cam: 'close', fx: 'burst', show: 'torn' }],
    ['buddy', 'I\'m free! Can I still come on Tuesdays? I\'m halfway through a carburetor.', { cam: 'two', do: 'cheer' }],
    ['joan', 'Crew! Shut off the pumps! ...Would you look at that. Green. I\'d forgotten the green.', { cam: 'wide', fx: 'color' }],
    ['joan', 'Forty pumps, all feeding one tower: Duke Pelican\'s television station.', { cam: 'close', show: 'tower' }],
    ['joan', 'And kid... that number seven you carry around? That was Tony Squawk\'s. That was his.', { cam: 'close', show: 'bib' }],
    ['p1', 'Nana. You said you\'d tell me.', { cam: 'close' }],
    ['nana', 'I was his mechanic. I built his boots. And that is all I can manage today, sweetheart. Please.', { cam: 'close', do: 'sulk', show: 'tonyboots' }],
  ] },

  // ================================================================ 3. NATIONAL LAGOON: who you are
  'lagoon.arrive': { set: 'studio', title: 'National Lagoon, live on air', cast: trio('duke'), lines: [
    ['duke', 'Welcome back to Duke Pelican Tonight! From a pond you have never heard of: {p1}!', { cam: 'wide', do: 'cheer' }],
    ['p1', 'Hi. The color in your tower belongs to our pond.', { cam: 'close', show: 'tower' }],
    ['duke', 'Straight in! I love it! And what is this in your bag? A burnt number seven? Folks... that is the FIREBUG\'S number.', { cam: 'close', show: 'bib' }],
    ['duke', 'A chick, wrapped in Tony Squawk\'s bib, the very night the Apex burned. Ladies and gentlebirds: the firebug\'s kid!', { cam: 'close', show: 'apex71' }],
    ['buddy', 'They\'re booing. {p1}, walk. Just walk.', { cam: 'two', do: 'sulk' }],
    ['p3', 'Boo yourselves! I\'ve got all night!', { cam: 'close', crew: 3, do: 'cheer' }],
    ['duke', 'See you in the league, Seven! Two podiums and you can have your rebuttal!', { cam: 'wide' }],
  ] },
  'lagoon.nana': { set: 'garage', cast: { p1: [-1.5, 0, 0.5], nana: [1.6, 0, -0.5] }, lines: [
    ['p1', 'Is it true? Am I his?', { cam: 'close' }],
    ['nana', 'You were an egg. Somebody\'s egg, left in the grandstand when it caught fire. We never found out whose.', { cam: 'close', do: 'sulk', show: 'egg' }],
    ['nana', 'He came out of the smoke with you inside his bib. He said "hold this" and he went back in for the others. He never came out again.', { cam: 'close', show: 'wrapped' }],
    ['nana', 'And when they called him a firebug, I kept quiet. Because if I had spoken up, they would have come asking about you.', { cam: 'close' }],
    { ask: 'What do you say to Nana?', key: 'nana', a: ['"You kept me safe."', 'nana', 'I tried to. Oh, come here. Mind my glasses.'], b: ['"You should have told me."', 'nana', 'Yes. I should have. I will be sorry for that a good long while.'] },
    ['p1', 'Then we clear his name.', { cam: 'close' }],
  ] },
  'lagoon.cup1': { set: 'studio', cast: two, lines: [
    ['buddy', 'So, the booing. I had an idea. T-shirts.', { cam: 'two', show: 'shirts' }],
    ['p1', 'They all have a seven on them.', { cam: 'close', show: 'shirts' }],
    ['buddy', 'Sold out by lunch! Turns out a lot of birds never believed it. They were just waiting for somebody to say so first.', { cam: 'close', do: 'cheer', show: 'shirts' }],
  ] },
  'lagoon.cup2': { set: 'studio', cast: trio('duke'), lines: [
    ['duke', 'Seven! Your ratings are obscene. Sign with me. A villain\'s contract, lifetime, with a cape.', { cam: 'close', show: 'cape' }],
    ['p1', 'I want the truth about that night.', { cam: 'close' }],
    ['duke', 'Oh, I have that. Reel nineteen. I had a camera in the last corner.', { cam: 'close', show: 'reel' }],
    ['buddy', 'You have FILM of it? And you never showed anybody?!', { cam: 'two', show: 'reel' }],
    ['duke', 'A very generous sponsor pays me not to. So! A wager. You win, you get the reel. I win, you get the cape. Meet me at the volcano.', { cam: 'close' }],
  ] },
  'lagoon.cup3': { set: 'fire', cast: two, lines: [
    ['p1', 'I\'ve been here before.', { cam: 'wide' }],
    ['buddy', 'You were an egg.', { cam: 'two' }],
    ['p1', 'I remember the heat. And somebody humming. And a voice. "Knees high, beak low..."', { cam: 'close' }],
    ['buddy', 'That\'s off the radio, {p1}.', { cam: 'close', show: 'radio' }],
    ['p1', '...Is it?', { cam: 'close' }],
  ] },
  'lagoon.drift': { set: 'studio', cast: trio('duke'), lines: [
    ['duke', 'Do you know what I was before television? A weather pelican. "Sunny, with a chance of fish." Nobody asked me one question in nine years.', { cam: 'close', do: 'sulk', show: 'weather' }],
    ['p1', 'What would you have said?', { cam: 'close' }],
    ['duke', '...Nobody has ever got as far as that part.', { cam: 'close' }],
  ] },
  'lagoon.elimination': { set: 'studio', cast: two, lines: [
    ['buddy', 'I got into the tower. It isn\'t for television at all. The pictures are just what leaks out.', { cam: 'two', show: 'tower' }],
    ['buddy', 'All that color goes up the mast and gets beamed somewhere cold. Somewhere with a crown on the map.', { cam: 'close', show: 'beam' }],
  ] },
  'lagoon.rally': { set: 'fire', cast: two, lines: [
    ['p1', 'Tanks. Down in the crater. Hundreds of them.', { cam: 'wide', show: 'tanks' }],
    ['buddy', 'They have names on. Reed Creek. Willow Bend. Duckweed Lane. {p1}, these are all places. These were all PLACES.', { cam: 'close', do: 'sulk', show: 'tanks' }],
    ['p1', 'Write them down. Every one. We\'re giving it all back.', { cam: 'close' }],
  ] },
  'lagoon.boss.pre': { set: 'studio', cast: trio('duke'), lines: [
    ['duke', 'Live in five! I had the cape made. It\'s velvet. You\'ll hate how good you look.', { cam: 'close', show: 'cape' }],
    ['p1', 'What\'s on the reel, Duke?', { cam: 'close', show: 'reel' }],
    ['duke', 'The best ten seconds I ever shot. I watch it on my birthday. Now hush, and race me.', { cam: 'close' }],
  ] },
  'lagoon.boss.lost': { set: 'studio', cast: trio('duke'), lines: [
    ['duke', 'And the crowd goes wild! Try the cape on. No? Next week, then; we got a forty share.', { cam: 'close', do: 'cheer', show: 'cape' }],
    ['buddy', 'He\'ll nudge you wide so the camera sees his good side. It\'s the left.', { cam: 'two' }],
  ] },
  'lagoon.boss.won': { set: 'studio', title: 'Reel nineteen', cast: { ...trio('duke'), nana: [3.9, -0.5, -0.8] }, lines: [
    ['duke', 'Fine. FINE. Roll nineteen. On air. All of it. I want everybody to see.', { cam: 'close', show: 'reel' }],
    ['narrator', 'The Apex Avian Final, 1971. Last corner. Tony Squawk leads by half a lap.', { set: 'fire', film: true, stage: { tony: [0, 0, 1.3] }, cam: 'wide' }],
    ['narrator', 'The grandstand goes up in flames. He can see the finish line. He stops. He turns around.', { cam: 'close', look: 'tony' }],
    ['tony', 'Well, hello. You picked a night to hatch. It\'s all right. Knees high, beak low, and never look back.', { cam: 'close', stage: { tony: [-0.6, 0, 0.5], chick: [0.8, 0.6, -0.5] } }],
    ['narrator', 'Behind them somebody holds a burning torch. The film shows only the boots: platforms, with a star on the heel.', { cam: 'wide', show: 'boot' }],
    ['nana', 'Everglow. That\'s the boot. I knew it. I KNEW it.', { back: true, cam: 'close', show: 'boot' }],
    ['p1', 'He was winning. He turned round for me.', { cam: 'close' }],
    ['duke', 'Five years I sat on that. The World Federation can clear his name. Contessa Crane runs it. Take the reel... and take the tower too. I\'m switching it off.', { cam: 'close', fx: 'color', show: 'contessa' }],
  ] },

  // ================================================================ 4. WORLD GRAND PRIX: his name
  'world.arrive': { set: 'ice', title: 'The World Federation', cast: trio('contessa'), lines: [
    ['contessa', 'I have seen your film. It is very moving. It is not a verdict.', { cam: 'close', show: 'reel' }],
    ['p1', 'It shows he was innocent!', { cam: 'close' }],
    ['contessa', 'It shows him leaving. I am familiar with him leaving. He promised me a dance after that race. I stood by the band until they packed up the chairs.', { cam: 'close', do: 'sulk' }],
    ['buddy', 'Oh no. She LOVED him.', { cam: 'two' }],
    ['p4', 'Is it all right if I cry? It freezes, but is it all right?', { cam: 'close', crew: 4, do: 'sulk' }],
    ['contessa', 'In this Federation a verdict is run, not argued. Earn two podiums, then race me. Win, and Tony Squawk\'s name is cleared. Lose, and number seven is retired forever, and you with it.', { cam: 'close', show: 'bib' }],
  ] },
  'world.cup1': { set: 'ice', cast: trio('contessa'), lines: [
    ['contessa', 'You are looking at my records. You may. Every year on the anniversary somebody posts me one. No name. Always the same song.', { cam: 'close', show: 'records' }],
    ['p1', 'What song?', { cam: 'close' }],
    ['contessa', 'The one the band was playing.', { cam: 'close', do: 'sulk' }],
  ] },
  'world.cup2': { set: 'ice', title: 'A visitor', cast: trio('phoenix'), lines: [
    ['phoenix', '{p1}! In the feathers! I\'m Phoenix. I own Everglow. I own, let\'s see... that chair.', { cam: 'close', do: 'cheer', show: 'hq' }],
    ['buddy', '{p1}. Look at his boots.', { cam: 'two', show: 'boot' }],
    ['phoenix', 'I knew you as an egg. Isn\'t that funny? Everyone gets to grow up and be remembered. Come and run for me. I\'ll put your name in lights that never go out.', { cam: 'close' }],
    ['p1', 'You set that fire.', { cam: 'close' }],
    ['phoenix', 'I was cold. You have no idea how cold it g... Ahem. Excuse me. Beat the Contessa, darling. Then come up and see me.', { cam: 'close', do: 'sulk' }],
    ['buddy', 'Did he just flicker?', { cam: 'two' }],
  ] },
  'world.cup3': { set: 'ice', cast: two, lines: [
    ['buddy', 'I steamed the stamps off the Contessa\'s records. She said I could. She didn\'t say I could, but she watched me do it.', { cam: 'two', show: 'records' }],
    ['buddy', 'Every single one has the same postmark. Reedmouth.', { cam: 'close', show: 'stamp' }],
    ['buddy', 'Do you know what\'s in Reedmouth? One chip shop and one radio mast.', { cam: 'close', show: 'reedmouth' }],
    ['p1', 'Whose radio mast?', { cam: 'close' }],
  ] },
  'world.drift': { set: 'ice', cast: trio('contessa'), lines: [
    ['contessa', 'You dance on the ice. Most birds fight it.', { cam: 'close' }],
    ['p1', 'Would you like to? Dance, I mean. The band\'s still here.', { cam: 'close' }],
    ['contessa', '...One. Do not tell the Federation.', { cam: 'two', do: 'cheer' }],
  ] },
  'world.elimination': { set: 'ice', cast: { ...two, joan: [1.8, 0, -0.5], greg: [3.4, -0.5, -0.7] }, lines: [
    ['joan', 'We heard you were freezing your tail off up here. Brought soup.', { cam: 'two' }],
    ['greg', 'I drove. I have not driven since 1958. We went through a hedge.', { cam: 'close' }],
    ['buddy', 'You came all this way to watch?', { cam: 'close' }],
    ['greg', 'Somebody should. It makes a difference, you know, having somebody there.', { cam: 'close' }],
  ] },
  'world.rally': { set: 'ice', cast: two, lines: [
    ['buddy', 'So that\'s where all the beams end up. That big glass ball on top of the mountain.', { cam: 'wide', show: 'mirrorball' }],
    ['p1', 'It\'s beautiful.', { cam: 'close' }],
    ['buddy', 'It\'s our pond, {p1}. It\'s everybody\'s pond.', { cam: 'close' }],
  ] },
  'world.boss.pre': { set: 'ice', cast: trio('contessa'), lines: [
    ['contessa', 'I should tell you that I have never lost on ice. I should also tell you that I hope you are very, very fast.', { cam: 'close' }],
    ['p1', 'He\'d have danced with you.', { cam: 'close' }],
    ['contessa', 'Then make me believe it.', { cam: 'close' }],
  ] },
  'world.boss.lost': { set: 'ice', cast: trio('contessa'), lines: [
    ['contessa', 'The court is adjourned. Not closed. Adjourned. Come back tomorrow.', { cam: 'close' }],
    ['buddy', 'She never wastes an inch. You\'ll have to take the draft and time your nitro.', { cam: 'two' }],
  ] },
  'world.boss.won': { set: 'ice', title: 'The verdict', cast: trio('contessa'), lines: [
    ['contessa', 'In the matter of Tony Squawk: innocent. Write it down. Write it LARGE.', { cam: 'close', do: 'cheer', fx: 'burst' }],
    ['contessa', 'The records. Reedmouth. A bird who talks about cornering all night long. Oh, that impossible, impossible bird.', { cam: 'close', show: 'reedmouth' }],
    ['buddy', '"Knees high, beak low." {p1}. {p1}! THE RADIO!', { cam: 'two', do: 'cheer', show: 'radio' }],
  ] },
  'world.radio': { set: 'radio', title: 'WPNK, Reedmouth, 2 a.m.', cast: { al: [0.4, -0.6, 2.6], p1: [-2.6, 0.8, 0.9], buddy: [-3.9, 0.2, 0.9], nana: [3.4, 0.6, -0.9], contessa: [4.8, 0, -0.9] }, lines: [
    ['al', '...and that was "Moonlight on the Mudflats", for a lady who once waited by a band. This is Al Batross, saying knees high, beak low...', { cam: 'close', turn: 2.6 }],
    ['p1', '...and never look back.', { cam: 'close' }],
    ['al', 'Took you long enough, kid.', { cam: 'close', turn: 0, do: 'cheer' }],
    ['al', 'The legs were finished. And Phoenix found me in the hospital. Said if I ever opened my beak, he would come for the chick. So I stopped being Tony. I got a night job where you could hear me.', { as: 'Tony Squawk', cam: 'close' }],
    ['al', 'I couldn\'t raise you. So I talked. Every single night. I was only ever talking to you.', { as: 'Tony Squawk', cam: 'close' }],
    ['nana', 'You\'re late, Tony.', { cam: 'close' }],
    ['al', 'Traffic, Nana. ...Hello, Contessa. I believe I owe you a dance.', { as: 'Tony Squawk', cam: 'wide' }],
    ['phoenix', 'Good evening, night birds. This is Phoenix, on every channel at once. You have the key, and you have the truth. I have the COLOR. All of it, as of tonight. Come up to the Apex and ask nicely.', { cam: 'wide', fx: 'gray', as: 'Disco Phoenix, on every channel', voice: true, show: 'channels' }],
  ] },

  // ================================================================ 5. APEX: everything
  'apex.arrive': { set: 'pond', gray: 1, title: 'Backyard Pond, tonight', cast: { p1: [-1.3, 0.5, 0.4], buddy: [-2.9, 0, 0.5], al: [1.4, 0.3, -0.5], nana: [2.9, -0.2, -0.6], greg: [-4.6, -1, 0.6], joan: [4.5, -1, -0.7] }, lines: [
    ['p1', 'It\'s all gone. Every bit of it.', { cam: 'wide' }],
    ['al', 'It isn\'t gone. It\'s in the Mirrorball, on top of the Apex. And the Apex champion says what happens to the Mirrorball. That\'s the oldest rule there is.', { cam: 'close', show: 'mirrorball' }],
    ['joan', 'My crew\'ll run your pit.', { cam: 'close' }],
    ['greg', 'I would have liked to see this place full, you know. The way I told you.', { cam: 'close', if: ['greg', 'a'] }],
    ['greg', 'I shall hold the key. I am extremely good at holding the key.', { cam: 'close', show: 'key' }],
    ['al', 'I can\'t run it for you, kid. But I can be in your ear every lap.', { cam: 'close' }],
    ['p1', 'You always were.', { cam: 'close' }],
    ['p3', 'Nobody look at me. I\'ve got something in my eye. It\'s a feather. It\'s my own feather.', { cam: 'close', crew: 3 }],
    ['buddy', 'Two podiums. Then the bird himself. Let\'s go and get our pond back.', { cam: 'wide', do: 'cheer' }],
  ] },
  'apex.cup1': { set: 'apex', cast: { ...two, al: [1.9, 0, -0.6] }, lines: [
    ['p1', 'What was I like? As an egg?', { cam: 'close', show: 'wrapped' }],
    ['al', 'Loud. You hatched mid-stride, looked me dead in the eye, and squawked. I thought, well. That\'s that, then. This one\'s going to be faster than me.', { cam: 'close' }],
    ['buddy', 'Aww. Do me. What do you think I was like?', { cam: 'two' }],
    ['al', 'Hungry.', { cam: 'close' }],
  ] },
  'apex.cup2': { set: 'apex', cast: trio('phoenix'), lines: [
    ['phoenix', 'Do you know what happens to a phoenix, {p1}? We burn out, and we come back, and we remember nothing. Not a name. Not a face.', { cam: 'close', do: 'sulk' }],
    ['phoenix', 'Tony was my best friend. In a few years I would have walked past him in the street. So that night, when I felt the fire going out, I... fed it.', { cam: 'close', show: 'friends' }],
    ['p1', 'There were birds in that grandstand.', { cam: 'close' }],
    ['phoenix', 'I didn\'t look. That\'s the truth of it. I didn\'t look, and I have not stopped looking since. But I am NOT going out. Not while there is one drop of color left in the world.', { cam: 'close' }],
    ['phoenix', 'So. The fire track. You and me, just as it should have been.', { cam: 'two' }],
  ] },
  'apex.cup3': { set: 'apex', cast: { ...two, al: [1.9, 0, -0.6] }, lines: [
    ['al', 'I can\'t look at that track, kid. Five years, and I still smell the smoke.', { cam: 'close', do: 'sulk' }],
    ['p1', 'Then don\'t look. Talk. That\'s how you got me this far.', { cam: 'close' }],
    ['al', '...One more broadcast, then. Under my own name.', { cam: 'close', show: 'radio' }],
  ] },
  'apex.drift': { set: 'apex', cast: { ...two, contessa: [1.7, 0, -0.5], al: [3.2, -0.3, -0.7] }, lines: [
    ['contessa', 'He still cannot dance.', { cam: 'close' }],
    ['al', 'I had a fire fall on me!', { cam: 'close' }],
    ['contessa', 'You could not dance before the fire.', { cam: 'two' }],
  ] },
  'apex.elimination': { set: 'apex', cast: { ...two, duke: [1.8, 0, -0.6] }, lines: [
    ['duke', 'Final\'s going out on every set in the world, free of charge. No sponsor. I\'ve never done that before. I feel sick.', { cam: 'close', show: 'sets' }],
    ['p1', 'Hey, Duke. What would you have said? If anyone had asked?', { cam: 'close' }],
    ['duke', '...That it\'s going to clear up. That\'s all. I just always wanted to tell everybody that it was going to clear up.', { cam: 'close', do: 'cheer' }],
  ] },
  'apex.rally': { set: 'apex', cast: two, lines: [
    ['buddy', 'You can see the whole world from up here. All gray, except for that ball.', { cam: 'wide' }],
    ['buddy', 'Whatever happens on that track: I\'d sign page two again. I want you to know that.', { cam: 'close', show: 'contract' }],
    ['p1', 'I\'d come and get you again.', { cam: 'close' }],
  ] },
  'apex.boss.pre': { set: 'fire', title: 'The fire track', cast: trio('phoenix'), lines: [
    ['phoenix', 'One last offer. Take your pond. All its pretty colors, tonight, gift-wrapped. Just turn round and go home.', { cam: 'close' }],
    ['buddy', 'And everybody else\'s?', { cam: 'two' }],
    ['phoenix', 'Who\'s going to remember them?', { cam: 'close' }],
    { show: 'names', ask: 'What do you tell Phoenix?', key: 'phoenix', a: ['"I wrote them all down."', 'phoenix', 'You... wrote... Nobody has ever... Get on the line. GET ON THE LINE.'], b: ['"Tony turned round. I won\'t."', 'phoenix', 'Ha! No. No, I don\'t suppose you will. On the line, Seven.'] },
    ['radio', 'Good evening, night birds. This is WPNK, live from the Apex. And my name is Tony Squawk.', { cam: 'wide' }],
    ['radio', 'Knees high, kid. Beak low. You know the rest.', { cam: 'close', look: 'p1' }],
  ] },
  'apex.boss.lost': { set: 'fire', cast: trio('phoenix'), lines: [
    ['phoenix', 'Again! Run it again. I haven\'t felt this warm in years.', { cam: 'close' }],
    ['radio', 'Shake it off, kid. He burns hot early and fades late. Save your nitro for the last lap.', { cam: 'close', look: 'p1' }],
  ] },
  'apex.boss.won': { set: 'fire', title: 'Champion', cast: { ...trio('phoenix'), al: [3.8, -0.3, -0.7] }, lines: [
    ['radio', 'Seven takes it! SEVEN TAKES IT! Oh, look at that sky. Look at that SKY!', { cam: 'wide', do: 'cheer', fx: 'burst' }],
    ['p1', 'The champion says what happens to the Mirrorball. Break it. Give it all back.', { cam: 'close', fx: 'color', show: 'mirrorball' }],
    ['phoenix', 'It\'s very cold. Tony? Is that you? I\'m going out. And I won\'t know any of you.', { cam: 'close', do: 'sulk' }],
    ['al', 'Then we\'ll introduce ourselves. Every day, if we have to. You old fool.', { cam: 'close' }],
    { ask: 'What do you tell Phoenix?', key: 'ending', a: ['"We\'ll tell you everything."', 'phoenix', 'Everything? Even the... Yes. Tell me that part as well. So I get it right next time.'], b: ['"You get to start again."', 'phoenix', 'Start again. Hm. I never once thought of it as a present.'] },
    ['narrator', 'The fire goes out, quite gently. Where it stood there is a little warm ash, and in the ash, an egg.', { cam: 'wide', gone: 'phoenix', fx: 'egg' }],
    ['p1', 'Tony. Hold my bib a second. No... actually, I need it.', { cam: 'close' }],
  ] },
  epilogue: { set: 'pond', title: 'Backyard Pond, morning', cast: { p1: [-1.2, 0.6, 0.4], chick: [0.3, 1.3, 0], buddy: [-2.9, 0.1, 0.5], al: [1.9, 0.3, -0.4], nana: [3.3, 0, -0.6], contessa: [4.8, -0.8, -0.7], greg: [-4.4, -0.7, 0.6], joan: [-5.9, -1.3, 0.7], duke: [6.3, -1.4, -0.8] }, lines: [
    ['chick', 'Squawk?', { cam: 'close', do: 'cheer' }],
    ['nana', 'Wrapped in a number seven, in the reeds. I have done this before, you know.', { cam: 'close' }],
    ['nana', 'This time I shall tell the story from the very beginning. Every word. You were right about that.', { cam: 'close', if: ['nana', 'b'] }],
    ['nana', 'You kept me brave, sweetheart. All those years. I never told you that either.', { cam: 'close', if: ['nana', 'a'] }],
    ['joan', 'My crew\'s fixing pipes now. The other way round. Pays better, too.', { cam: 'close', show: 'pipe' }],
    ['greg', 'Look at that bank. There must be three hundred birds. And not one of them asleep.', { cam: 'close', do: 'cheer' }],
    ['buddy', 'So what do we do now? You\'re champion of the whole world.', { cam: 'two' }],
    ['p4', 'I vote for lunch.', { cam: 'close', crew: 4 }],
    ['p1', 'Now? Somebody has to teach this one to run.', { cam: 'close' }],
    ['radio', 'Good morning, day birds. This is WPNK, the voice of the reeds. It\'s going to clear up today. Everything bright in this world comes from one place...', { cam: 'wide' }],
    ['radio', 'Knees high. Beak low. And every once in a while, go on. Look back.', { cam: 'wide', fx: 'burst' }],
  ] },

  // ================================================================ The night {buddy} brought a video game. It always turns up on the night before a big race.
  'crib.in': { set: 'crib', title: 'Your place, late', cast: { p1: [-1.3, 0.2, 0.7], buddy: [1.4, 0.3, -0.7] }, lines: [
    ['buddy', 'Move over. I brought shrimp chips, and I brought THIS.', { cam: 'two', do: 'cheer', show: 'beakops' }],
    ['p1', 'Beak Ops? It isn\'t even out yet.', { cam: 'close', show: 'beakops' }],
    ['buddy', 'It came in the post! No return address. "To {p1}, for the nerves." It plays over the phone line, against real birds.', { cam: 'close', show: 'beakops' }],
    ['p1', 'We\'ve got a race tomorrow.', { cam: 'close' }],
    ['buddy', 'You\'ve been staring at that number seven for an hour. One match. Doctor\'s orders.', { cam: 'close' }],
    ['p3', 'We heard shrimp chips. We were not listening at the door. We were near the door.', { cam: 'wide', crew: 3 }],
  ] },
  'crib.clue': { set: 'crib', cast: { p1: [-1.3, 0.2, 0.7], buddy: [1.4, 0.3, -0.7] }, lines: [
    ['buddy', 'Hang on, go back. Look at the all-time high scores.', { cam: 'two', show: 'scores' }],
    ['p1', 'T, N, Y. T, N, Y. The top ten are all the same bird.', { cam: 'close', show: 'scores' }],
    ['buddy', 'The last one was set this Tuesday. At four in the morning. Who\'s still up at four in the morning?', { cam: 'close' }],
    ['p1', '...Somebody who works nights.', { cam: 'close' }],
  ] },
  'crib.known': { set: 'crib', cast: { p1: [-1.3, 0.2, 0.7], buddy: [1.4, 0.3, -0.7] }, lines: [
    ['buddy', 'Look at the high scores. T, N, Y. All ten of them.', { cam: 'two', show: 'scores' }],
    ['p1', 'He told me he was "resting his legs" on Tuesday.', { cam: 'close' }],
    ['buddy', 'He sent you a video game to calm you down, and then set ten records on it. That\'s the most Tony thing I ever heard.', { cam: 'close', do: 'cheer' }],
  ] },
  'crib.again': { set: 'crib', cast: { p1: [-1.3, 0.2, 0.7], buddy: [1.4, 0.3, -0.7] }, lines: [
    ['buddy', 'I was just passing. With a controller. And snacks. In my pajamas.', { cam: 'two' }],
    ['p1', 'Rematch?', { cam: 'close' }],
    ['buddy', 'REMATCH.', { cam: 'close', do: 'cheer' }],
  ] },
  ...ROAD, ...ATLAS_SCENES,
  ...YULETIDE,
};

/** One chapter per league. hook: why to travel there. done: how it stands once you have won. */
export const CHAPTERS = [
  { title: 'The Pond Key', place: 'the Backyard Pond', hook: 'Your home is being sold.', done: 'The pond is yours. Nobody can sell it now.' },
  { title: 'Page two', place: 'the Regional Marsh', hook: 'Follow the pipe. {buddy} has signed something.', done: '{buddy} is free, and the pumps are off.' },
  { title: 'The firebug\'s kid', place: 'the National Lagoon', hook: 'Somebody on television knows whose number seven that is.', done: 'Everybody has seen the film now.' },
  { title: 'The verdict', place: 'the World Grand Prix', hook: 'Take the film to the one bird who can clear his name.', done: 'Innocent. Written down, and written large.' },
  { title: 'Color', place: 'the Apex', hook: 'Phoenix has all of it. Go and get it back.', done: 'The color is home, and so are you.' },
  ...ROAD_CHAPTERS,
];

/** Why each event matters, in one line, for the campaign screen. */
export const WHY = {
  'pond-cup1': 'A podium here and Greg has to notice you.', 'pond-cup2': 'Two podiums, and Greg must race you for the Pond Key.', 'pond-cup3': 'The street\'s own cup. Win it before the diggers come.', 'pond-drift': 'The radio host swears you can hold a slide all the way round.', 'pond-elim': 'The neighbors are racing for their moving money.', 'pond-rally': 'Follow the creek and see where the color goes.', 'pond-boss': 'Beat Greg, take the Pond Key, stop the sale.',
  'marsh-cup1': 'Every podium brings {buddy} closer to home.', 'marsh-cup2': 'Joan only races birds with two podiums.', 'marsh-cup3': 'The bullfrog choir\'s trophy. The choir has gone quiet.', 'marsh-drift': 'Joan wants to see how you slide.', 'marsh-elim': 'Joan\'s crew is taking bets.', 'marsh-rally': 'Follow the pumps and find out where they lead.', 'marsh-boss': 'Beat Joan and she tears up {buddy}\'s contract.',
  'lagoon-cup1': 'They boo when you walk out. Give them something else to shout.', 'lagoon-cup2': 'Two podiums buys you an answer from Duke.', 'lagoon-cup3': 'One race is on the fire track, where it all happened.', 'lagoon-drift': 'Duke is watching this one himself.', 'lagoon-elim': 'A noisy race: the perfect cover for {buddy} to climb the tower.', 'lagoon-rally': 'Something is stored in the caldera.', 'lagoon-boss': 'Beat Duke and he shows the film of that night.',
  'world-cup1': 'Win the right to be heard.', 'world-cup2': 'Two podiums and the Contessa will hear the case.', 'world-cup3': '{buddy} has an idea about those records.', 'world-drift': 'The Contessa admires a bird who can dance on ice.', 'world-elim': 'You have friends in the stands today.', 'world-rally': 'Follow the beams to the mountain.', 'world-boss': 'Beat the Contessa and Tony\'s name is cleared.',
  'apex-cup1': 'Tony is in your ear. Make him proud.', 'apex-cup2': 'Two podiums, and Phoenix has to face you.', 'apex-cup3': 'The last lap before the last lap.', 'apex-drift': 'The infinite groove. It is what all this is for.', 'apex-elim': 'The whole world is watching, free of charge.', 'apex-rally': 'To the top of the world, and one good look down.', 'apex-boss': 'Win, and the champion decides what happens to all that color.',
  ...ROAD_WHY, ...ATLAS_WHY,
};

/** Al Batross on the radio as a race lines up, a new one each time. After the reveal it is Tony, in your ear. */
export const RADIO = {
  pond: ['It\'s a warm one at the Backyard Pond tonight. Somebody left a light on. I like that.', 'Cornering tip from old Al: brake before you need to, go before you want to.', 'A listener writes, "Al, how do I drift?" Like you mean it, friend.', 'I hear a young bird down there is racing for the Pond Key. No names. Good knees, though.', 'Hold a slide long enough and it pays you back in speed. Life\'s like that. Mostly the other way.', 'Everglow Holdings would like me to read an advert. I would like to play a record instead.', 'You\'re listening to WPNK. If you can hear me from the reeds: chin up, kid.', 'Old Greg Heron goes wide on lap three. I didn\'t say that. This is a music station.'],
  marsh: ['Word from the marsh is that the frogs have stopped singing. Four hundred of them. Think about that.', 'Friends are the ones who sign page two. Remember to read it for them.', 'Tuck in close behind a bird and the air does half the work. It\'s not cheating, it\'s physics.', 'Swampy Joan could rebuild a truck with a spoon. Don\'t get into a shoving match.', 'I knew a mechanic once who built a pair of boots so good, they were nearly worth it.', 'Mud tonight, and then more mud. Keep your weight back and your heart up.', 'If somebody waits up for you, win or lose, you are already doing all right.', 'This next one\'s for {buddy}, working the late shift.'],
  lagoon: ['A lot of booing on the television tonight. That\'s why I prefer radio.', 'I met Tony Squawk once. Talked too much. Decent sort.', 'Funny thing about a crowd: it\'s only ever one brave bird away from changing its mind.', 'If the lava\'s on your left, you\'re going the right way. If it\'s underneath you, you are not.', 'You can\'t choose what they shout. You can choose how fast it goes past.', 'Whoever is selling those number seven shirts: I\'d like a medium.', 'Some nights I nearly say it. And then I play a record.', 'The fire track is just a track, kid. It\'s only heat. Knees high.', 'Duke leans on you in the corners. Let him lean on nothing.'],
  world: ['It\'s snowing in Reedmouth, and it is snowing where you are, so we are practically neighbors.', 'Ice rule number one: small hands, big patience.', 'This record goes out every year to the same lady. She knows. Or she doesn\'t. Lovely song.', 'They tell me the World Federation has a case number for old Tony. About time somebody read it.', 'Save a nitro for the last lap. Always keep one good thing back for the last lap.', 'You\'re a long way from home, kid. The pond says hello.', 'A phoenix, a pelican and a crane walk into a racetrack. I\'m still working on the ending.', 'The Contessa has never lost on ice. Everybody\'s never lost, right up until.'],
  apex: ['Tony here. Feels good to say. All right, kid, first corner\'s tighter than it looks.', 'Nana says eat something. I\'m only passing it on.', 'I led here once by half a lap. Best half a lap I ever threw away.', 'There\'s a big gray world out there with its fingers crossed. No pressure.', '{buddy} is in the pit wearing four number seven shirts. At once.', 'You\'re quicker than I was. I\'ve been waiting nineteen corners to tell you.', 'If you get tired, run for somebody. It weighs less.', 'Don\'t race his fire. Race his fear. He looks back a lot.', 'I\'m not looking at the track, I\'m looking at you. Go on.'],
  ...ROAD_RADIO,
};
