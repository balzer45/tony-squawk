// The joke book of the trivia shows: what Pip, and Tuck in the Fibbing Parlor, put in between the host's lines, and the rule that keeps them from getting on anybody's nerves.
// Nobody hears a joke twice before all the others of its kind have been told, not even in the next game, and after a joke there is a while without one.
const PIP = 'x-pip2', TUCK = 'x-tuck', say = (who, L) => L.map((t) => [who, t]);
export const JOKES = {
  right: say(PIP, ['Ooh, somebody did their homework!', 'Show off.', 'I knew that one too. I did!', 'Fancy feathers and a brain!',
    'Who told you? Was it me? It was not me.', 'I had that on the tip of my beak!', '[sarcastic] Oh, look at you, with your facts.', 'That is the most useless thing anybody has ever known. I love it.', 'Do you live in the park? Blink twice if you live in the park.',
    'My mother would like you. She does not like me.', 'Somebody frame that answer!', '[gasp] A bird of culture!', 'I wrote something else. Let us not talk about it.', 'And they said television makes you stupid!', 'You can sit next to me.',
    'I was going to say that. In about an hour.', '[whisper] How do they do it? Check the lectern for wires.', 'Right! Now do it on one leg. Oh. You are.', 'Put that bird on a stamp!', 'Did you hear that? That was my jaw. On the floor.', 'You scare me a little. In a good way.',
    'If brains were shrimp, I would follow you home.', 'Your parents must be so proud, and so tired.', 'That is going straight into my diary.']),
  wrong: say(PIP, ['Oof!', 'Bold. Wrong, but bold.', 'Even I knew it was not that!', 'That one hurt my feathers.',
    'In another universe, that was correct.', 'I liked it. The truth did not, but I did.', 'So confident! So wrong!', '[sigh] And you looked so sure.', 'Let us all pretend that never happened.', 'It was a beautiful answer to a different question.',
    'You said it nicely, though.', 'Do not look at me. I would have said soup.', 'That answer needs a hug.', 'Somewhere, a duck is laughing at you.', '[whisper] Act natural. Maybe nobody noticed.', 'The good news is, it is only everybody who saw it.',
    'Well, it was an answer. I will give you that.', 'I am writing that one on my mug.', 'My egg could have told you that. And it is an egg.', 'That is what I said on my driving test, too.', 'The buzzer works! The rest, not so much.', '[gasp] The audacity!', 'We do not laugh at people here. I am leaving the room for a minute.', 'So close! On a very, very big map.']),
  late: say(PIP, ['Hello? Anybody home?', 'I aged a year. Did you see it?', 'Take your time. Oh, wait. It is gone.', 'I have seen glaciers with more hustle.', 'Were you waiting for the bus?', '[sigh] And there it goes. The time. All of it.', 'Did somebody press pause?']),
  nobody: say(PIP, ['Crickets! It was:', 'Not one of you? Not even by accident? It was:', '[whisper] It is so quiet, I can hear the snacks. It was:', 'Wow. A whole room full of nothing. It was:', 'Fine, I will tell you, but I am judging you. It was:', 'That is the sound of six empty heads. I love it here. It was:']),
  bigWin: say(PIP, ['Drinks are on you!', '[gasp] So much shrimp! Can I be your friend?', 'Quick, buy something silly!', 'And that, my friends, is why we gamble. Do not gamble.']),
  bigLoss: say(PIP, ['And it is gone. All gone.', 'It is only money. All of your money.', 'You can have my lunch. No, wait. You cannot.', 'I once lost a hat like that. I still think about the hat.']),
  meet: say(PIP, ['Look at those faces. Not a clue between them. I love it!', 'Smile, everybody! You are on television!', 'One of these birds is a genius. The odds are not good.', 'I made name tags, and then I ate them.', 'Such feathers! Such posture! Such confidence! Let us ruin it.']),
  bye: say(PIP, ['And I would like to thank me, for sitting here all evening. Good night!', 'Good night! If you learned something, please tell nobody it was here.', 'That is the show! Somebody help me down from this chair.', 'We laughed, we cried, we argued about ducks. Good night!']),
  kTurn: say(PIP, ['Go on, roll it!', 'Big number, big number!', 'Blow on it first. That does nothing, but it looks good.', 'If it lands on seven, call somebody.', 'Mind the ducks. The ducks do not mind you.', 'I parked my balloon round here somewhere.', 'Whichever way you go, there is a gift shop.', 'Walk, do not run. Unless there are churros.', 'I have been on this path since Tuesday.', 'Roll it like you mean it!', '[whisper] The third lamp post is hollow. That is all I can say.', 'Hold on to your hat. You have no hat. Get a hat.']),
  kPin: say(PIP, ['Shiny! I want one.', 'Look at it sparkle! Look at you sparkle!', 'I had one just like it, before the goat.', 'Pin it on straight, you have a castle to visit.', 'One more for the collection. I collect napkins, myself.', 'That color is so good on you, I am furious.']),
  kReady: say(PIP, ['To the castle! To the castle!', 'All of them? Already? Leave some for the rest of us!', 'Somebody warn the castle!']),
  // Tuck, behind the curtain
  case: say(TUCK, ['New case! I put the cards out myself. I did not look. I looked.', 'New case, same curtain. I ironed it. You are welcome.', 'I shuffled the cards so hard that one of them cried.', 'Here we go again! I bit my nails, and I do not even have nails.', 'I am not saying who it is. I am just going to stare at them.', 'The Baroness told me to say nothing. So. Nothing.']),
  card: say(TUCK, ['Cards are out! No peeking at your neighbor!', 'If your card is blank, that is my sandwich list. Give it back.', 'Read it twice. I had to read it six times.', 'Hold it close! Closer! Now you cannot read it. A bit less close.']),
  talk: say(TUCK, ['Ooh. I think I know who it is. I do not. But I think I do.', 'Somebody blinked! I saw it! Was that me?', 'It is always the quiet one. Or the loud one. It is one of those two.', '[whisper] I would vote for the one with the feathers.', 'I can see everything from up here! It does not help!', 'My aunt has a face like that when she lies about the soup.']),
  count: say(TUCK, ['Drum roll! That is me. I am the drum roll.', 'I counted them on my toes. I have to borrow a toe.', 'Votes are in! Nobody voted for me, and I was not even playing.', 'I cannot watch. Somebody tell me when it is over.']),
  caught: say(TUCK, ['You got them! You actually got them!', 'I knew it! I wrote it down! I lost the paper!', 'Shall I bring the tiny handcuffs? They are for very tiny hands.', 'Guilty! I have goose bumps, and I am not even a goose.']),
  honest: say(TUCK, ['Oh no. Oh no, no, no. Not that one!', 'That was an honest bird! Somebody fetch it a biscuit!', 'I feel sick. Is it the guilt, or the shrimp?', 'And now it has to go home and tell its mother.']),
  away: say(TUCK, ['It was them? It was them the whole time?', 'They walked right past me! They said good evening!', 'I lent that bird my pencil!']),
  table: say(TUCK, ['I counted the points twice! I got two answers!', 'Here are the scores. I spilled tea on some of them.', 'Somebody is winning! I will not say who. It is right there on the wall.', 'I made the numbers extra big this time.']),
  kBye: say(TUCK, ['Good night! Can somebody help me with the curtain? I am still under it.', 'Good night! If you find a shoe, it is mine. If you find two, one is not.']),
  last: say(TUCK, ['This is the last one! Double points! I am so nervous!', 'Last case! I promised myself I would not cry. I lied.']),
};
/** Hands out lines so that none comes back before the rest have had their turn. Remembered for as long as the game is open. */
const told = new Map();
export function fresh(key, list, rand = Math.random) {
  let used = told.get(key); if (!used) told.set(key, (used = [])); let left = list.filter((l) => !used.includes(l[1])); if (!left.length) { const last = used.at(-1); used.length = 0; left = list.length > 1 ? list.filter((l) => l[1] !== last) : list; }
  const l = left[Math.floor(rand() * left.length)]; used.push(l[1]); return l;
}
export const REST = 3, ODDS = 0.4;   // this many moments without a joke after each one; and how likely one is after that
/** picks(k): the host's line for a moment, or now and then a joke. can(line): is it recorded. */
export function picker(SAID, { can = () => true, rand = Math.random, joke = (k) => k } = {}) {
  let since = 0; return (k) => {
    const J = (JOKES[joke(k)] ?? []).filter(can), host = SAID[k]; if (J.length && (!host || (since >= REST && rand() < ODDS))) { since = 0; return fresh(`joke/${joke(k)}`, J, rand); }
    if (J.length) since++; return fresh(`${host[0][0]}/${k}`, host, rand);
  };
}
