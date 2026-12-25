// What is said on the radio in the two car games. Pure words. A line is [who, words] or [who, words with names in them, the same without]: names can only be said by a computer voice made for this race, everything else comes recorded.
//   who: W the race manager, T the spotter up on the roof, S the reporter in the pit lane, G the steward, F the rival of the story, V the other driver in it.
export const VOICE = { W: 'x-wrench', T: 'x-tower', S: 'x-scoop', G: 'x-gavel' }, WHO = { 'x-wrench': 'Wrench, race manager', 'x-tower': 'Tower, spotter', 'x-scoop': 'Scoop, pit lane', 'x-gavel': 'Gavel, race control' };
/** Six voices for the whole field. A driver always has the same one. */
export const RIVALS = { her: ['x-ada', 'x-bea', 'x-cleo'], him: ['x-abe', 'x-buck', 'x-cyrus'] };
const HER = new Set('Kiki Isla Fernanda Franca Alix Carla Esti Gabi Katie Riley'.split(' '));
export const voiceOf = (name) => { const L = HER.has(name.split(' ')[0]) ? RIVALS.her : RIVALS.him; let h = 7; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0; return L[h % 3]; };
export const PLACES = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth'];

// ---------- the race manager and the spotter: always there, story or not
const W = (...L) => L.map((t) => ['W', t]), T = (...L) => L.map((t) => ['T', t]);
export const CALLS = {
  green: W('Green, green, green. Nice and clean.', 'And away we go. Breathe, driver.', 'We are racing. Look far ahead and trust your wings.'),
  roll: T('Green flag! Green, green, green!', 'We are green! Go, go, go!', 'Green, green! Hold your line into one.'),
  up: W('Good move. Now go and get the next one.', 'That is how it is done. Eyes forward.', 'Lovely. I am writing that one down.', 'One more behind us. Keep it tidy.', 'Clean pass. I like clean.'),
  down: W('Never mind. Get it back when it is easy.', 'We lost one there. Plenty of road left.', 'Let that one go. We race at the end, not now.', 'Shake it off. The car is still good.', '[sigh] All right. Work on the exit and we will have them again.'),
  lead: W('You are leading this race. Do not look so surprised.', 'That is the lead! Now drive like nobody is watching.', '[chuckle] There is nobody in front of you. I checked twice.'),
  lost: W('We lost the lead. We know the way back.', 'That was the lead. They have to look at you in the mirrors now.'),
  close: W('The car behind is within a second. Do not give them the inside.', 'Company behind you. Be wide, be fair.', 'They are filling your mirrors. Hit your marks and they cannot pass.'),
  hunt: W('The next car is right there. Be patient, then be rude.', 'You are catching them. Do not rush it.', 'They are worried. I can see their tail from here.'),
  alone: W('Nobody near you. This is where races are won, so no daydreaming.', 'Clear road. Hit your marks, one lap at a time.', 'Quiet out there. Good. I like quiet.'),
  worn: W('Those tires are getting tired. Be gentle with your feet.', 'The rubber is going away. Smooth hands from here.', 'Your tires are about done. Think about coming in.'),
  hot: W('Tires are too hot. Two calm corners and they will come back.', 'You are cooking the rubber. Stop sliding about.'),
  bent: W('That bent something. Tell me how it feels.', 'The car took a knock there. Try not to do that again.', '[groan] I just fixed that. Drive on, we will look at it when you stop.'),
  bad: W('The damage is slowing you down. Come in and we will patch it up.', 'I can see daylight through that car. Pit when you can.'),
  slide: W('Easy! Straighten it, then the gas.', 'I saw that. My heart saw that.', 'Nice save. Please never make me watch another one.'),
  dirt: W('That is the lawn. The road is the gray part.', 'Back on the road, please. Tires are dirty now, go easy.'),
  fuel: W('Fuel is getting low. Lift early before the corners.', 'We are short on fuel. Coast a little, save a lot.'),
  box: W('Box, box. Come in this lap.', 'Pit this lap. Crew is over the wall.', 'In this time around. Hit your marks and leave the rest to us.'),
  out: W('Good stop. Tires are cold, so mind the first corner.', 'Out you go. That was a good one.', 'That is us done. Go and get those places back.'),
  slow: W('That stop was not pretty. That one is on us.', '[sigh] A nut ran away. Sorry, driver.'),
  yellow: W('Yellow, yellow. Slow down and catch your breath.', 'Caution is out. Nobody passes, nobody panics.'),
  ten: W('Halfway. If you have something left, now is a good time to tell me.', 'That is half of it done. You are doing fine.'),
  two: W('Two laps to go. Everything you have saved, spend it now.', 'Two to go. No more waiting.'),
  last: W('Last lap! Leave nothing in that car.', 'This is the last one. Bring it home.', 'Final lap. Whatever happens, I had a nice day.'),
  win: W('[excited] You won! You won the race!', '[excited] That is the win! Get up here, driver!', '[laugh] First! I have waited a long time to say that word.'),
  podium: W('On the podium! That was a proper drive.', 'Top three. The crew is already dancing, and it is not pretty.'),
  points: W('Good points today. I will take that.', 'Solid job. We have something to build on.'),
  low: W('Not our day. We will go home, fix it and come back.', 'You kept going, and that counts. Next time we count higher.'),
  dead: W('She is done. Park it somewhere safe and walk back.', '[sigh] That is the end of it. You did nothing wrong. Well, almost nothing.'),
  fast: W('That is the fastest lap of the race. Do not tell them how.', 'Purple! Nobody has gone quicker today.'),
};
export const PLACE_CALL = PLACES.map((p, i) => (i ? [['W', `That makes you ${p}.`]] : []));
export const SPOT = {
  inside: T('Inside.', 'Car inside.', 'One low.'), outside: T('Outside.', 'Car outside.', 'One high.'), still: T('Still there.', 'Still there. Hold your line.', 'Still alongside.'), clear: T('Clear.', 'Clear all around.', 'All clear.'), wide: T('Three wide! You are in the middle.', 'Three wide, middle. Do not move.'),
  pack: T('Stay in line. The draft is your friend.', 'Good run coming. Use it or lose it.'), push: T('You are being pushed. Hold it straight.', 'You have help behind. Go with it.'), wreck: T('Trouble ahead! Check up!', 'Wreck in front! Go low!', 'Smoke ahead. Slow down, slow down!'), white: T('White flag! One to go!', 'White flag is in the air. This is it!'), flag: T('Checkered flag! That is all of it.', 'Checkered is out. Good job, driver.'),
};

// ---------- the stories
//   me: a story between one player and a rival. Otherwise it is about somebody else in the race.
//   cast: who the rival is, by place on the grid: near (close to the player), front, back, mid. kinds: only in this game.
//   pre: before the start. on: [when, how important, lines]. The last word comes after the flag.
export const STORIES = {
  grudge: { me: true, cast: 'near',
    pre: [[['S', 'Remember last week? {foe} does. That car went into the wall, and guess who gets the blame. {me}.', 'Remember last week? A certain somebody ended up in the wall, and guess who gets the blame. You do.'], ['F', 'I have not forgotten. When you see me in your mirror, move.']],
      [['S', 'I just spoke to {foe}. Well, I spoke. {foe} growled, and pointed at the car of {me}.', 'I just spoke to one of your rivals. Well, I spoke. The rival growled, and pointed at your car.'], ['W', 'Ignore it. A grudge weighs more than fuel.']],
      [['F', 'This is for {me}. I saved your number on a napkin. I look at it at breakfast.', 'I wrote your number on a napkin. I look at it at breakfast.'], ['W', '[sigh] Lovely. Drive your own race.']]],
    behind: [[['W', 'That is {foe} right behind you, and in no mood to talk.', 'Your old friend is right behind you, and in no mood to talk.']], [['F', 'Knock knock. Move over or get moved.']], [['W', 'Guess who. {foe}, one second back. Leave no door open.', 'Guess who is one second back. Leave no door open.']]],
    ahead: [[['W', 'That is {foe} in front. Clean pass, please. I beg you.', 'There goes your rival, right in front. Clean pass, please. I beg you.']], [['F', 'I see you back there. You are not coming through.']]],
    gotme: [[['F', '[laugh] That is how you pass somebody. Write it down!']], [['F', 'One of us learned to drive this week.']], [['W', '{foe} is through. Do not take the bait.', 'The one with the grudge is through. Do not take the bait.']]],
    gotfoe: [[['F', '[angry] Again? Every single week, it is you!']], [['W', '[chuckle] You are past {foe}. Expect a letter.', '[chuckle] You are past. Expect a letter.']]],
    hit: [[['F', '[angry] Are you kidding me? You did it again!']], [['F', '[angry] That is it. My beak will be waiting for you after this race!']], [['F', '[angry] Did you all see that? Somebody write that down!']], [['G', 'Race control here. We saw that contact. We are watching both of you.']]],
    won: [[['S', '{me} beat {foe} today. Somebody take the hammer away from {foe}.', 'You came home ahead of your rival. Somebody take the hammer away, quick.'], ['F', 'Fine. Fair and square. I still do not like it.']], [['F', '[sigh] All right. You were better. Tell nobody I said that.'], ['W', 'It was on the radio. Everybody heard.']]],
    lost2: [[['F', '[laugh] Tonight that napkin goes in the bin. We are even.'], ['W', 'Let them celebrate. Next week it is our turn.']], [['F', 'Now you know how the wall felt.'], ['S', '{foe} is smiling, everybody. I did not know the beak could do that.', 'The rival is smiling, everybody. I did not know that beak could do that.']]] },
  bet: { me: true, cast: 'near',
    pre: [[['S', 'Hot from the pit lane: {foe} and {me} have a bet. The loser wears the shrimp costume to the next race.', 'Hot from the pit lane: there is a bet on you today. If you lose to your rival, you wear the shrimp costume to the next race.'], ['F', 'I already know your size.']],
      [['F', 'So, we have a deal? Whoever comes home second washes both cars. With a toothbrush.'], ['W', 'You agreed to what? [sigh] Then do not lose.']]],
    behind: [[['W', '{foe} is right behind. Think about what you bet.', 'Your bet is right behind you. Think about what you stand to lose.']], [['F', 'I can smell a wager from here.']]],
    ahead: [[['F', 'The view from up here is lovely. Shame about you.']], [['W', 'There goes your bet, right in front. Go and fetch it.']]],
    gotme: [[['F', '[laugh] Start warming up those wings!']], [['W', 'Now you are losing the bet. I thought I should mention it.']]],
    gotfoe: [[['F', 'Hey! We said nothing about passing!']], [['W', 'You are winning the bet. Try not to gloat before the flag.']]],
    hit: [[['F', 'Touching was not part of the bet!']], [['F', '[gasp] Careful! That is my good side!']]],
    won: [[['F', '[groan] A bet is a bet. Do not take pictures.'], ['S', 'We are absolutely going to take pictures.']], [['S', 'The bet goes to {me}! {foe} is already looking for the back door.', 'You won the bet! Somebody is already looking for the back door.'], ['F', 'Double or nothing next week?']]],
    lost2: [[['F', '[excited] Pay up! Pay up! Pay up!'], ['W', 'I will say this for the record. I advised against it.']], [['S', '{foe} wins the bet. {me}, there is a parcel for you. It smells of the sea.', 'You lost the bet. There is a parcel for you. It smells of the sea.']]] },
  money: { me: true, cast: 'none',
    pre: [[['W', 'I did not want to tell you before a race. The bank called. We need a good result today, or the garage doors close.'], ['W', 'Finish in the top {want}, and we keep the lights on.', 'The prize money goes down to the place I wrote on your dash. Finish there, and we keep the lights on.']],
      [['S', 'Here is a sad one. They say the team of {me} is out of money. Even the wrenches are borrowed.', 'Here is a sad one. They say your team is out of money. Even the wrenches are borrowed.'], ['W', 'Top {want} pays the bills. That is all you need to know.', 'A good finish pays the bills. That is all you need to know.']]],
    safe: [[['W', 'Right now we can pay the bills. Hold it there.']], [['W', 'You are in the money. Do not do anything heroic.']]],
    risk: [[['W', 'That place does not pay enough. We need more, driver.']], [['W', 'I have the bank on the other line. Give me one more place.']]],
    won: [[['W', '[laugh] You did it. The doors stay open! I am going to go and hug a tire.']], [['W', 'That pays for everything. Even the coffee. Thank you, driver.'], ['S', 'There are grown mechanics crying down here. It is beautiful.']]],
    lost2: [[['W', 'Not enough today. [sigh] I will sell my hat. We race again next week.']], [['W', 'We are short. But I found a buyer for the tea kettle, so we live another week.']]] },
  mates: { me: true, cast: 'mate', kinds: ['grand'],
    pre: [[['S', 'Trouble at home for {me}. The team has one new wing, and two drivers. {foe} wants it too.', 'Trouble at home today. The team has one new wing, and two drivers who want it.'], ['F', 'May the best bird win. That is me, by the way.']],
      [['W', 'The boss only keeps one of you next season. Beat {foe} today and it is you.', 'The boss only keeps one of you next season. Beat your team mate today and it is you.'], ['W', 'And please do not hit each other. I have to pay for both cars.']]],
    behind: [[['W', 'Your team mate is right behind. No team orders today. Race.']], [['F', 'Hey, tell our driver to let me by. I am quicker!']]],
    ahead: [[['W', 'That is your team mate in front. You know what this one is worth.']], [['F', 'I am not moving over. Not today.']]],
    gotme: [[['F', 'Sorry! Actually, no. Not sorry.']], [['W', 'Your team mate is through. The boss is looking at me. Do something.']]],
    gotfoe: [[['F', '[angry] What was that? We are on the same team!']], [['W', 'You are ahead of your team mate. The boss is nodding.']]],
    hit: [[['W', '[angry] You two! That is my car! Both of those are my cars!']], [['F', 'Tell the boss that was not me.']]],
    won: [[['F', 'You earned it. Look after that seat for me.'], ['W', 'The boss has a pen in one wing and a contract in the other. Come and sign.']], [['W', 'You beat your team mate, and the whole garage saw it. That wing is yours.']]],
    lost2: [[['F', 'No hard feelings? I will leave you the old wing.'], ['W', 'Today was theirs. The season is long.']], [['W', 'The boss is shaking hands with the wrong driver. We will fix that next time.']]] },
  promise: { me: true, cast: 'none',
    pre: [[['W', 'My old man ran this track thirty years ago. He never finished. Not once.'], ['W', 'Do me a favor. Whatever place it is, bring the car home.']],
      [['W', 'There is a little one on the fence with our number painted on a bed sheet. First race ever.'], ['W', 'I said you would wave after the flag. So get to the flag.']]],
    safe: [[['W', 'Halfway there. The car is in one piece, and so am I.']], [['W', 'You remember what I asked you. Bring it home.']]],
    won: [[['W', 'You finished. [sniff] There is something in my eye. It is oil.']], [['W', 'You made it to the flag. Now wave. Bigger. [chuckle] There you go.']]],
    lost2: [[['W', 'We did not get to the flag. That is racing. He would have said the same.']], [['W', 'I will go and explain it at the fence. They will be back next year, and so will we.']]] },

  oldhand: { cast: 'front',
    pre: [[['S', 'Bring a tissue, everybody. This is the last race for {foe}. Hundreds of starts, and not one win at this track.', 'Bring a tissue, everybody. One of the old hands is retiring today. Hundreds of starts, and not one win at this track.'], ['F', 'I am not here to wave. I am here to win.']],
      [['S', '{foe} hangs up the helmet tonight. The whole pit lane is standing on the wall.', 'One of the greats hangs up the helmet tonight. The whole pit lane is standing on the wall.'], ['F', 'One more time. Then I will learn to fish.']]],
    first: [[['S', '[excited] {foe} is leading! Last race ever, and out in front! I am not crying, you are.', '[excited] The old hand is leading! Last race ever, and out in front! I am not crying, you are.']]],
    mid: [[['S', 'I am with the crew of {foe}. Nobody will say a word. They are just holding their hats very tight.', 'I am with the old hand\'s crew. Nobody will say a word. They are just holding their hats very tight.']]],
    gotme: [[['F', 'Out of the way, youngster. I have somewhere to be.']]], gotfoe: [[['F', 'Good move. I would have done the same at your age.']]],
    won: [[['F', '[sniff] That is it, then. Turn the engine off for me. I cannot quite do it.'], ['S', '{foe} won the last race of a lifetime. I have no jokes. Good night.', 'The last race of a lifetime, and it is a win. I have no jokes. Good night.']]],
    lost2: [[['F', 'No win. But I got to do this for a living. Imagine that.'], ['S', 'They are all standing for {foe}. Every single team.', 'They are all standing. Every single team.']], [['F', 'That was fun. Somebody else can have my locker.']]] },
  rookie: { cast: 'back',
    pre: [[['S', 'Look at the back of the grid. That is {foe}. First race ever. Lunch did not stay down.', 'Look at the back of the grid. There is a rookie. First race ever. Lunch did not stay down.'], ['F', '[whisper] Which one is the gas again?']],
      [['F', 'Hi, everybody! Is this button the radio? Hello?'], ['S', 'That is {foe}, first race today. Everybody be nice.', 'That is our rookie, first race today. Everybody be nice.']]],
    first: [[['S', '[excited] The rookie is leading! {foe} is leading the race! Who let this happen?', '[excited] The rookie is leading the race! Who let this happen?']]],
    mid: [[['S', 'Nobody is talking about it, so I will. {foe} started at the back and is flying.', 'Nobody is talking about it, so I will. The rookie started at the back and is flying.']], [['F', 'I passed somebody! Did you see? I passed somebody!']]],
    gotme: [[['F', 'Sorry! Excuse me! Thank you! Sorry!']]], gotfoe: [[['F', 'Oh, wow. So that is how you take that corner.']]],
    won: [[['F', '[excited] I won? Is that allowed? Mom! I won!']]], lost2: [[['F', 'That was the best day of my life. Can we go again?']], [['S', '{foe} finished the first race, and has already asked three drivers for an autograph.', 'The rookie finished the first race, and has already asked three drivers for an autograph.']]] },
  sick: { cast: 'front', trouble: 'engine',
    pre: [[['S', 'You did not hear it from me, but there is a puddle under the car of {foe}. The crew put a bucket there and smiled.', 'You did not hear it from me, but there is a puddle under one of the fast cars. The crew put a bucket there and smiled.']],
      [['F', 'What do you mean, it should last? Should?'], ['S', 'That was {foe}, on an open radio. The engine has a cough today.', 'That was one of the front runners, on an open radio. The engine has a cough today.']]],
    mid: [[['F', 'It is making a noise. Not a good noise. A very expensive noise.']], [['S', 'There is smoke from the car of {foe}. Just a little. For now.', 'There is smoke from one of the front runners. Just a little. For now.']]],
    broke: [[['F', '[angry] No, no, no! Not now! [sigh] It is gone. It is all gone.']], [['S', 'And there it goes! {foe} is out, and the bucket was not big enough.', 'And there it goes! The engine is gone, and the bucket was not big enough.']]],
    won: [[['F', '[laugh] It held! It held together! Do not touch anything!']]], lost2: [[['F', 'I nursed it all the way home. I sang to it. It worked.']]] },
  gamble: { cast: 'mid', trouble: 'fuel',
    pre: [[['S', 'The crew of {foe} is whispering, and they put in half the fuel of everybody else. Light, quick, and maybe stupid.', 'One crew is whispering, and they put in half the fuel of everybody else. Light, quick, and maybe stupid.']],
      [['F', 'Trust me on this one. Less fuel, less weight. What could go wrong?']]],
    mid: [[['S', '{foe} is quick today. Of course, so is a car with no fuel in it.', 'Somebody is very quick today. Of course, so is a car with no fuel in it.']]],
    broke: [[['F', 'It is spluttering! How many corners are left? How many?']], [['S', 'The gamble is coming apart! {foe} is running dry!', 'The gamble is coming apart! Somebody is running dry!']]],
    won: [[['F', '[laugh] Not a drop left! I told you! I told all of you!']]], lost2: [[['F', 'So, in theory, that was a very good plan.']]] },
  checked: { cast: 'front', trouble: 'steward',
    pre: [[['G', 'Race control. We have had a letter about the car of {foe}. It is not a nice letter. We are looking into it.', 'Race control. We have had a letter about one of the cars today. It is not a nice letter. We are looking into it.'], ['F', 'My car is as legal as I am.']],
      [['S', 'Three teams have complained about {foe}. The fourth one is still looking for a pen.', 'Three teams have complained about the same car. The fourth one is still looking for a pen.'], ['G', 'I have a ruler, and I am not afraid to use it.']]],
    broke: [[['G', 'We measured it. Twice. {foe}, that is a penalty.', 'We measured it. Twice. That is a penalty.'], ['F', '[angry] By how much? By a feather!']]],
    clean: [[['G', 'We measured it. {foe} is clean. Somebody owes me an afternoon.', 'We measured it. The car is clean. Somebody owes me an afternoon.'], ['F', '[laugh] I accept flowers.']]],
    won: [[['F', 'You can measure this trophy too, if you like.']]], lost2: [[['F', 'I want to speak to whoever wrote that letter.']]] },
  feud: { cast: 'pair',
    pre: [[['S', '{foe} and {two} shared a hotel wall last night. One of them snores. Neither of them slept.', 'Two of our drivers shared a hotel wall last night. One of them snores. Neither of them slept.'], ['F', 'I am not saying who. But it is not me.'], ['V', 'It is very much you.']],
      [['F', 'If that car touches mine again, I am sending a bill.'], ['V', 'Send it to the wall. That is where you will be.'], ['S', '{foe} and {two}, everybody. Best friends until Tuesday.', 'Those two were best friends until Tuesday.']]],
    swapA: [[['F', 'Out of my road, snorer!']], [['F', 'Bye bye! Write to me!']]], swapB: [[['V', 'And that is me in front again. Good night.']], [['V', 'You left the door open. You always leave the door open.']]],
    hit: [[['V', '[angry] You did that on purpose!'], ['F', 'I do nothing on purpose. Ask anybody.']]],
    won: [[['F', 'I came home first. That is all I wanted from today.'], ['V', 'Next week I am bringing earplugs, and a faster car.']]], lost2: [[['V', '[laugh] Sleep well tonight!'], ['F', '[groan] I am switching hotels.']]] },
};
export const STORY_IDS = Object.keys(STORIES);

/** Every line without a name in it, once for each voice that may have to say it: [[voice, words]], for the recordings. */
export function raceLines() {
  const out = [], put = ([k, full, plain = full], who = VOICE[k]) => out.push([who, plain]); for (const L of [...Object.values(CALLS), ...Object.values(SPOT), ...PLACE_CALL]) L.forEach((l) => put(l));
  const all = [...RIVALS.her, ...RIVALS.him]; for (const X of Object.values(STORIES)) for (const [k, L] of Object.entries(X)) if (Array.isArray(L) && k !== 'kinds') for (const l of L.flat()) if (VOICE[l[0]]) put(l); else for (const v of all) put(l, v); return out;
}
