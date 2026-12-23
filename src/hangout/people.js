// Who hangs out where, and what they have to say. Story characters talk about where the story has got to; regulars are made up fresh after every race.
//   A conversation is a list of lines; one that starts with > is yours. {p1} {buddy} {me} are filled in: me is whoever pressed the button.
//   residents: { who: cast key, or name + seed, at, face (radians, 0 faces +z), roam, dances, talk: [[when(p), [conversation, ...]], ...] } The first `when` that holds is used; its conversations take turns.
//   p: { li, now: bosses beaten (0-5), cups: podiums in this chapter, here: is this the chapter you are racing in, open: boss ready, known: do you know who Al is }
import { makeRng } from '../core/rng.js';
import { COSMETICS } from '../core/data.js';
import { CAST } from '../story/cast.js';
import { nameOf, seen } from '../story/story.js';
import { LEAGUES, cupsPassed, currentRace, eventOpen, record, rivalLook, rivalName } from '../game/Campaign.js';
import { FISH, kilos } from '../party/fishing.js';
import { fishPrice } from './hang.js';
import { PLACES } from './places.js';

const always = () => true, S = Math.PI;
const PICKLES = [
  [(p) => p.now >= 5, [['Champion of the whole world. And you still walk about like you left the oven on.', '>I might have.', 'I\'ll check. I\'ll check it right now.']]],
  [(p) => p.li === 4, [['Everybody we ever raced is at one campfire. Nobody has bitten anybody. I counted.'], ['Are you scared?', '>A bit.', 'Good. I\'m scared a lot. That averages out to fine.']]],
  [(p) => p.li === 3, [['I licked the statue.', '>Pickles.', 'I am telling you so you don\'t have to.'], ['Do you think they\'d let me keep a skate? Just the one.']]],
  [(p) => p.li === 2, [['That building is flat! I leaned on it and met a carpenter.'], ['A lady put blush on me. I didn\'t ask. I didn\'t stop her either.']]],
  [(p) => p.li === 1 && p.now < 2, [['Ten years, it said. On page two. Who puts the bad part on page two?', '>Everybody, Pickles.'], ['They let me polish a pump. It\'s a very good pump. I hate it.']]],
  [(p) => p.li === 1, [['I still come here for the tea. Nobody can make me now. That\'s why it tastes better.']]],
  [always, [['I made a list of everything I\'d miss about this pond. Then I ran out of paper.', '>Then we had better win.'], ['The lily pads hold if you don\'t stop on them. That\'s also my advice about life.'], ['Jump on the big daisy. Go on. I\'ll watch your things.']]],
];
export const PEOPLE = {
  pond: [
    { who: 'nana', shop: 'tune', at: [-14.6, -5.4], face: 2.2, favor: { fish: 'oldboot', ask: ['Greg dropped a loafer in that water in 1958. He still walks in a slight circle.', '>And you want me to fish it out.', 'I want you to have a hobby, dear. But yes.'], wait: ['Any luck with that loafer? It\'ll be brown. It\'ll be sulking.'], done: ['Well, I never. That\'s the one. Look at the state of it.', 'He\'ll pretend he doesn\'t care. Then he\'ll sleep in it. Here, for your trouble.'] }, talk: [
      [(p) => p.now >= 5, [['There you are. Eat something. Champions eat.', '>Yes, Nana.'], ['He\'s singing in the caravan. Tony. He can\'t sing either.', 'Leave the door open, would you? I like to hear it.']]],
      [(p) => p.now === 4, [['Funny. All that color, and I only miss the green of that one door.', '>I\'ll bring it back.', 'I know you will. Wipe your feet first.']]],
      [(p) => p.now === 3, [['Thirty years I\'ve had a wrench in my apron. You never asked why.', '>I thought everybody\'s Nana had one.', 'Everybody\'s should.']]],
      [(p) => p.now === 2, [['I should have told you sooner about that night. I practised it on the kettle.', '>What did the kettle say?', 'It got upset, dear.']]],
      [(p) => p.now === 1, [['I promised you a story. Win your marsh and I\'ll tell it.', '>All of it?', 'All of it. I\'ll need a sit-down and a large biscuit.']]],
      [(p) => p.open, [['Two podiums. Then he has to race you. That\'s the oldest rule this pond has.', '>What\'s the second oldest?', 'No diving off my roof.']]],
      [always, [['If your boots pinch, bring them here. I\'ve a few tools. Never mind where I got them.'], ['They want to put a disco on my rhubarb.', '>They won\'t.', 'No. They won\'t, will they.'], ['Hold a drift until it sparks, then let go. It isn\'t the sliding that\'s fast. It\'s the letting go.']]]] },
    { who: 'greg', at: [-9.4, -7.6], face: 0.2, talk: [
      [(p) => p.now >= 4, [['The whole pond turned out to see you. I counted them twice. I ran out of toes.'], ['I have taken up driving again.', '>How is it going?', 'The hedge is recovering.']]],
      [(p) => p.now >= 1, [['The key looks better on you. It gave me a neck.'], ['I sit here at sunset. It used to be so I could guard the place. Now it is because I like it.', '>Is there room on that bench?', 'There is always room on this bench. That was rather the trouble.'], ['In the reeds, that is where I found you. Third clump from the left. I think of it as my best catch.']]],
      [(p) => p.open, [['So. Two podiums. I suppose I must warm up my knees.', '>Take your time.', 'At my age, one does.']]],
      [always, [['I have been champion of this pond for thirty-one years.', '>Doesn\'t it get lonely?', 'It gets quiet. That is a different word for it.'], ['Podiums, young bird. Two of them. I do not race just anybody. I don\'t race anybody, really.']]]] },
    { name: 'Velma Webb', shop: 'wear', seed: 'velma', at: [17.6, -5.9], face: 0, talk: [[(p) => p.now >= 1, [['Everybody wants boots like yours now. I tell them it\'s not the boots. Then I sell them the boots.']]], [always, [['Shoes for webbed feet! Hats for pointed heads! Trying on is free, dear, and nobody ever only tries on.'], ['I had an offer for this stall from those Everglow people. I said it was worth more than money. They asked how much more.']]]] },
    { name: 'Mr. Dibbs', seed: 'dibbs', at: [20, 21.6], face: S, dances: true, talk: [[(p) => p.now >= 1, [['The choir\'s got its song back! Well. Most of a song. The middle\'s still frogs.']]], [always, [['I conduct the bullfrogs. They used to know nine songs. This week they know a hum.', '>What happened?', 'Same as the bank there. Something\'s going out of the place.'], ['Come and dance. It doesn\'t need music. It barely needs you.']]]] },
  ],
  marsh: [
    { who: 'joan', shop: 'tune', at: [-15, -4.4], face: 1.6, talk: [
      [(p) => p.now >= 4, [['My lot are running every pipe backwards. Eleven mechanics, and not one of them has ever been so happy to be wrong.']]],
      [(p) => p.now >= 2, [['Pumps are off. You can hear the marsh again. It mostly complains.', '>You did a good thing.', 'I did a late thing. Hand me that wrench.'], ['You slide like him, you know. All hip and no worry.'], ['Bring your boots in. No charge for looking. Full charge for the rest.']]],
      [(p) => p.open, [['You got your podiums. I read your buddy\'s contract again last night.', '>And?', 'And I hope you\'re quick.']]],
      [always, [['No running in the yard.', '>You run a racing garage.', 'No falling over in the yard, then.'], ['Eleven mechanics. Forty-one chicks between them. You want to know why I keep the pumps on? That\'s why.'], ['Coins on my bench, boots on my hook. I don\'t cheat on work. Not even for birds I\'m going to beat.']]]] },
    { name: 'Bolt Wigeon', seed: 'bolt', at: [-3.4, -7], face: 0.4, roam: 5, favor: { fish: 'spark', ask: ['Don\'t tell Joan. I dropped a spark plug in the bog. The good one.', '>How good?', 'It was her mother\'s. Please. You\'ve got a rod and I\'ve got a wife.'], wait: ['Any sign of that plug? She keeps looking at the shelf. I keep standing in front of it.'], done: ['That\'s it! That\'s her! Oh, you beautiful pink maniac.', 'She knew, you know. She\'s known since Tuesday. Take this. Take it all.'] }, talk: [[(p) => p.now >= 2, [['No more pumps means no more night shift. I saw my chicks awake! They\'re very loud!']]], [always, [['Run along the big pipe if you like. Mind the end. That\'s where it ends.'], ['See those tires? Don\'t jump on them.', '>Why not?', 'Because then I\'ll want a go, and I\'m on the clock.']]]] },
    { name: 'Thrifty Gale', shop: 'wear', seed: 'gale', at: [14.2, -12.6], face: -0.5, talk: [[always, [['One careful owner, every bit of it. Well. One owner.'], ['This bus did eleven years on the Number Six. Now it sells hats. We should all retire so well.'], ['That\'s a lovely {wearing}. Bring it in when you\'re bored of it.']]]] },
    { name: 'Little Wrench', seed: 'chickling', small: true, at: [3, 0], face: 0, roam: 9, pace: 3.6, talk: [[(p) => p.now >= 2, [['My dad\'s HOME! He\'s asleep! But he\'s HOME!']]], [always, [['I\'m going to be a racer. I\'ve got the noise already. Neeeeeeow.', '>That is a very good noise.', 'I KNOW.'], ['Are you the one that\'s going to beat Auntie Joan?', '>I\'m going to try.', 'She lets me win. She won\'t let you win.']]]] },
  ],
  lagoon: [
    { who: 'duke', at: [-13, 10.6], face: S, talk: [
      [(p) => p.now >= 5, [['I read the weather this morning. Clear skies. I cried on the air.', 'Best numbers I ever had. I didn\'t look at them. I looked at them once.']]],
      [(p) => p.now >= 3, [['Nobody is watching this. I checked. The tower is off.', '>How does it feel?', 'Like taking off a very tight hat.'], ['I used to do the weather, you know. I was good. I pointed at things.', '>Do me one.', 'Tonight, a warm front, moving in from... you, actually. Goodness. Give me a moment.']]],
      [(p) => p.open, [['There they are! My favorite villain! Did the cape fit?', '>I\'m not wearing the cape.', 'You will be, darling. It\'s in the contract if you lose.']]],
      [always, [['Kid! Baby! Nobody at home knows what a flamingo wants. So tell me, and make it eleven seconds.', '>I want people to know the truth.', 'Shorter. Sadder. We\'ll get it.'], ['See this smile? It is insured. Not for what you\'d think.']]]] },
    { name: 'Marge Rouge', shop: 'wear', seed: 'marge', at: [18.4, -6.2], face: 0, talk: [[(p) => p.now >= 3, [['He came in without his face on this morning. First time since I met him. I said, there you are, Duke.']]], [always, [['Sit. Chin up. Beak left. Oh, you\'ve got a good side. It\'s the outside.'], ['I do everybody\'s face in this town, sweetheart. I know what\'s under all of them.']]]] },
    { name: 'Rigby Plank', shop: 'tune', seed: 'rigby', at: [-16.6, -6], face: 0.6, favor: { fish: 'starfish', ask: ['We\'re short one star for tonight\'s show.', '>Have you tried calling an agent?', 'A starfish, friend. It sits on the piano. The last one walked off.'], wait: ['Got my star yet? I\'ve put a biscuit on the piano. It\'s not the same.'], done: ['Look at that! Five points and not one opinion. A professional.', 'Here. It\'s real money. Most things in this shed aren\'t.'] }, talk: [[always, [['Everything in here is a fake something. Except the tools. The tools and me.'], ['See that street? Six inches deep. You can bring your boots to me, though. I do real work round the back.'], ['The mattresses are for stunts. Stunts and Thursdays.']]]] },
    { name: 'Dolores Finch', seed: 'dolores', at: [-7, 17.6], face: 2.6, dances: true, talk: [[(p) => p.now >= 3, [['He turned around. I always said he turned around. Five years I said it, in the wash house, to nobody.', '>You were right.', 'I was, wasn\'t I? Say it again. Slower.']]], [(p) => p.now === 2, [['I saw you on the television. They booed.', '>I heard them.', 'I didn\'t. I was too busy booing back.']]], [always, [['I only come for the dancing. And the free sandwiches. And the dancing.']]]] },
  ],
  world: [
    { who: 'contessa', at: [-20.4, 13.2], face: 2.4, favor: { fish: 'record', ask: ['One of his records went through the ice. The wind took it. I did not run after it. I do not run after things.', '>I could fish for it.', 'You could. I would not mind. That is all I will say.'], wait: ['It has a red label. I am told. I certainly never looked.'], done: ['You found it. It is ruined. It is quite ruined.', '>I\'m sorry.', 'Do not be. I know how it goes.', 'Take this. The Federation insists. Which is to say, I do.'] }, talk: [
      [(p) => p.now >= 5, [['He stepped on my feet eleven times. I have had them framed. The shoes. Not the feet.']]],
      [(p) => p.now >= 4, [['Innocent. I wrote it with the good pen.', 'I should like to have been braver, earlier. One cannot file for that.'], ['He owes me one dance. I have cleared my entire calendar. It was not very full.']]],
      [(p) => p.open, [['You have qualified. I have had the ice swept.', '>For me?', 'For the look of the thing.']]],
      [always, [['This is where the band played. I waited here until they packed up the chairs.', '>For somebody?', 'For something to happen. Mind the step.'], ['A film is not a verdict. A race is a verdict. I did not invent it. I merely enforce it beautifully.']]]] },
    { name: 'Ilse Thimble', shop: 'wear', seed: 'ilse', at: [19, -7], face: -0.3, talk: [[always, [['I sew for the Federation. Eleven shades of blue. They complain if I use ten.'], ['You\'re a hard bird to fit. All knee. I like a challenge.'], ['Something warm? Something loud? Something warm and loud?']]]] },
    { name: 'Olaf Sprocket', shop: 'tune', seed: 'olaf', at: [-16.8, -7], face: 0.4, talk: [[always, [['I sharpen anything. Skates. Beaks. Remarks.'], ['On the ice, turn early and turn small. Everybody turns late and big. That is why I sell bandages also.'], ['In my father\'s time we did not have boost tanks. We had hills.']]]] },
    { name: 'Postmistress Pim', seed: 'pim', at: [7, -7.6], face: 3, roam: 4, talk: [[(p) => p.known, [['Reedmouth! Five years I wondered who was in Reedmouth. I should have steamed one open. I am too honest and it is a curse.']]], [always, [['Every year a flat parcel for the Contessa. No name. She signs for it and says it is the gas bill.', '>Is it?', 'It hums, dear.']]]] },
  ],
  apex: [
    { who: 'al', at: [16.6, 11.6], face: -1.9, favor: { fish: 'moonray', ask: ['Your Nana and I caught a moon ray up here once. Best light I ever saw. We let it go.', '>Want me to find you another?', 'Would you? Just to look at. My eyes aren\'t what they were, and neither is the moon.'], wait: ['Rays bite slow and pull hard. Let the line breathe. That\'s cornering, that is. It\'s all cornering.'], done: ['Oh, look at that. It\'s got the whole sky in it.', '>Do we let it go?', 'We do. That\'s the best part, kid. Here. Buy yourself something daft.'] }, talk: [
      [(p) => p.now >= 5, [['You turned round and looked for everybody. That\'s all I ever taught you, and I did it by accident.', '>You did it every night.', 'Get off with you. Something in my eye. It\'s the smoke. There isn\'t any smoke.']]],
      [(p) => p.open, [['He\'ll offer you something at the line. He\'s good at offers.', '>What do I say?', 'Whatever you\'d want the egg to hear.']]],
      [always, [['I never got to walk you to a race. Five years on the radio and I never once got to say it standing up.', '>Say what?', 'Tie your laces, kid.'], ['The legs? They ache before rain. And before big races. So, all the time, lately.'], ['Phoenix was funny, you know. Nobody tells you that. He was the funniest bird I ever met.']]]] },
    { who: 'nana', at: [-19, 9.8], face: 1.7, talk: [[(p) => p.now >= 5, [['Home soon. I left the rhubarb with a heron.']]], [always, [['I\'ve packed your sandwiches, your spare laces and your other spare laces.', '>Nana. It\'s the final.', 'It\'s a cold final. Wear the scarf.'], ['Him and me on one mountain again. I\'ve told him he can carry the wrench. That\'s how he knows it\'s serious.']]]] },
    { who: 'joan', shop: 'tune', at: [-15, -5.6], face: 0.9, talk: [[always, [['Truck\'s open. Anything you want bolted on, tonight\'s the night.'], ['Forty-one chicks painted that truck. That is meant to be you. That is meant to be me. That is a horse.']]]] },
    { who: 'duke', shop: 'wear', at: [18.8, -5], face: -0.4, talk: [[always, [['Welcome to the wardrobe! No contract. I\'ve gone off contracts.'], ['One rule of television, kid. When the light\'s on you, move over a bit, so there\'s room.', 'I made that up just now. I think it might be true.']]]] },
    { who: 'greg', at: [-6.4, 0.4], face: 0.3, talk: [[always, [['I have brought my folding chair. If you lose, I shall be in it. If you win, I shall be standing on it.'], ['Comet koi. They only bite when you have stopped hoping. I have caught nine.']]]] },
    { who: 'contessa', at: [10.6, 0.4], face: -0.8, talk: [[(p) => p.now >= 5, [['Champion. I have looked it up. There is no higher word. I shall have one made.']]], [always, [['The oldest rule in the book says the champion decides about the Mirrorball. I have checked the book. I have also hidden the book.'], ['He asked me to dance by the fire. I said I would consider it. I have been considering it for five years.']]]] },
  ],
};
/** Shopkeepers, once you have heard what they had to say. */
const WELCOME = { tune: [['What are we bolting on today?'], ['Same bench, same prices. Have a look.'], ['Take your time. The boots aren\'t going anywhere. That\'s your job.']], wear: [['Go on, try things on. Looking is free.'], ['What are we wearing today?'], ['I put something aside for you. Well. Everything.']] };
/** The same old bird in every hangout: he buys whatever is in your basket. */
const GILL = { name: 'Skipper Gill', seed: 'skipper gill', buys: true };
const NOFISH = [['No fish, no money. That\'s the whole business.', '>How do I get fish?', 'Walk up to the water, cast, and bring me what bites. I buy the lot.'], ['Rare ones pay more. Big ones pay more. A big rare one, I have to sit down.'], ['Basket\'s empty. So\'s mine. We\'re the same, you and me.'], ['Biggest I ever caught was this big.', '>Your wings are behind your back.', 'That\'s how big it was.']];
function sale(h, who) {
  const B = [...(h.basket?.[who] ?? [])].map(([k, kg]) => ({ k, kg, sb: fishPrice(k, kg) })).sort((a, b) => b.sb - a.sb), top = B[0], of = (q) => `${FISH[q.k].name}, ${kilos(q.kg)}`; if (!top) return null; const all = B.reduce((n, q) => n + q.sb, 0);
  const lines = B.length === 1 ? ['Let\'s see that basket.', `${of(top)}. I'll give you ${top.sb} SB for it. Deal?`] : ['Let\'s see that basket.', `Best of the lot: ${of(top)}. That one's ${top.sb} SB.`, `${B.length} catches, ${all} SB for everything. Deal?`]; return { lines, key: 'sell', end: 'sell' };
}
/** The little favor each place asks. */
export const favorOf = (id) => PEOPLE[id].find((r) => r.favor);

// ---------- regulars
const CHAT = [
  [always, ['Drift marks go sparkly before the boost gets good. Wait for the second sparkle.'], ['Sit right behind somebody for a bit and you\'ll get pulled along. It\'s rude. It\'s also legal.'], ['I save my nitro for the last straight. Then I forget I have it. Every time.'], ['Upgrades from the garage count at parties too. I bowled my uncle off a platform with better brakes.'],
    ['Ever hold jump on the way down? You glide. I found out on a staircase.'], ['I came for the racing and stayed for the parking.'], ['Do these legs make me look tall?', '>You\'re a flamingo.', 'So that\'s a yes.'], ['I\'m on a diet. Only things that are pink. It\'s going fine.'], ['My therapist says stand on both feet. Imagine!'], ['Somebody told me there are five lost feathers in every hangout. I\'ve lost more than that this morning.'],
    ['Tail wind today. Suits me. I\'m all tail.'], ['If the float dips twice and stops, wait. If it dives, don\'t.'], ['Let the line go slack when a big one pulls. My cousin didn\'t. We don\'t say his name at the lake.'], ['I\'ve got a joke about a pelican, but it\'s a mouthful.'], ['Knees high, beak low! That\'s what the radio says. What does he know, he\'s sitting down.'], ['I\'ve been standing on this leg since Tuesday. I\'ve forgotten how the other one works.']],
  [(p) => p.li === 0 && p.now < 1, ['My street\'s got orange stakes too. I pull them up at night. They\'re good for tomatoes.'], ['Is it right you\'re racing for the pond? I\'ve got a whole sandwich riding on you.']], [(p) => p.li === 0 && p.now >= 1, ['Nobody\'s draining anything now. I had a bath to celebrate. In the pond. During your victory speech.']],
  [(p) => p.li === 1 && p.now < 2, ['This bit used to be green. Not this green. Green green.'], ['Joan\'s all right. It\'s the pipe I can\'t stand.']], [(p) => p.li === 1 && p.now >= 2, ['Smell that? That\'s marsh, that is. Horrible. I\'d missed it.']],
  [(p) => p.li === 2 && p.now < 3, ['I got paid a sandwich to clap. I\'d have done it for half.'], ['They say you\'re the firebug\'s kid.', '>They say a lot of things.', 'They do. I bought your shirt.']], [(p) => p.li === 2 && p.now >= 3, ['I watched that film four times. He turns round every time. I still hold my breath.']],
  [(p) => p.li === 3, ['Don\'t lick the statue.', '>I wasn\'t going to.', 'That\'s what the last one said. He\'s still over there some mornings.'], ['I\'m a judge. I hold up numbers. I only own a six and an eight.']],
  [(p) => p.li === 4 && p.now < 5, ['It\'s all gone gray at home. I walked up here so I could see you win it back.'], ['I had a favorite color. I\'m trying very hard to remember it.', '>It\'s coming back.', 'Hurry up, then. Please.']], [(p) => p.now >= 5, ['You\'re the champion! Can you sign my leg? The other one. I\'m using that one.'], ['I named my egg after you. It\'s a girl, probably. We\'ll see.']],
];
const RIVAL = [['See you on the grid, {me}. Bring something to read. You\'ll be behind me a while.'], ['I\'ve been watching you corner.', '>And?', 'And I\'ve changed my plans. All of them.'], ['No hard feelings out there. Some hard elbows.'], ['You\'re in the next one? Oh good. I was worried I\'d have to try.'], ['I drew first row. You drew the back. I\'ll wave.'], ['My coach says ignore you. You\'re very hard to ignore. Is that a new {wearing}?']];

export function progress(save, li) { const boss = LEAGUES[li].events.at(-1).id, now = LEAGUES.filter((l) => record(save, l.events.at(-1).id).won).length; return { li, now, cups: cupsPassed(save, LEAGUES[li]), here: now === li, open: eventOpen(save, boss) && now === li, known: seen(save, 'world.radio') }; }
const STRANGER = (seed, li) => { const r = makeRng(seed); return { name: rivalName(r), look: rivalLook(r, li) }; };
/** Everybody here today. rivals from the race you are in the middle of drop by too. */
export function folkOf(save, li) {
  const P = PLACES[li], p = progress(save, li), races = Object.values(save.events).reduce((n, e) => n + (e?.runs ?? e?.tries ?? 0), 0) + (save.story?.runs ?? 0) + (save.active?.race ?? 0), out = [];
  for (const r of PEOPLE[P.id]) { const c = r.who ? { name: nameOf(save, r.who), look: CAST[r.who].look } : { name: r.name, look: STRANGER(`folk/${r.seed}`, li).look }; if (r.small) c.look = { ...c.look, form: { ...c.look.form, length: -0.7, leg: -0.9, head: 0.9, neck: -0.8 } }; out.push({ ...c, key: r.who ?? r.seed, x: r.at[0], z: r.at[1], psi: r.face, roam: r.roam ?? 0, pace: r.pace, dances: r.dances, small: r.small, src: r }); }
  out.push({ name: GILL.name, look: STRANGER(`folk/${GILL.seed}`, 1).look, key: 'gill', x: P.fisher[0][0], z: P.fisher[0][1], psi: S, roam: 0, src: GILL });
  if (save.crew < 2) out.push({ name: CAST.pickles.name, look: CAST.pickles.look, key: 'pickles', x: 3.4, z: -23, psi: S * 0.9, roam: 3, src: { talk: PICKLES } });
  const spots = [[-5, -5], [7, -4.6], [-26, -14], [26, 9], [-12, -14]], r = makeRng(`regulars/${P.id}/${races}`), used = new Set(out.map((o) => o.name));
  let grid = []; if (save.active) try { grid = currentRace(save).entrants.filter((e) => e.human < 0); } catch { /* an event from an older version */ } const here = save.active && LEAGUES[li].events.some((e) => e.id === save.active.id) && LEAGUES[li].events.at(-1).id !== save.active.id;
  spots.forEach(([x, z], i) => { const g = here && i < 2 ? grid.at(-1 - i) : null, c = g ? { name: g.name, look: g.look } : STRANGER(`regulars/${P.id}/${races}/${i}`, li); if (used.has(c.name)) return; used.add(c.name); out.push({ ...c, key: `r${i}`, rival: !!g, x, z, psi: r.range(-3, 3), roam: r.range(4, 7), pace: r.range(1.6, 2.6) }); });
  return out;
}
const wearing = (look) => { const c = look?.shoes && look.shoes !== 'none' && COSMETICS.items.shoes.find((x) => x.id === look.shoes); return c ? `pair of ${c.name.toLowerCase()}` : 'beak'; };
/** Whose basket: the seat number, or a LAN visitor's own key. */
export const basketOf = (save, i) => save.players[i].key ?? i;
/** What one bird says to one player. Returns { lines, key }; key 'ask' or 'done' is a favor to settle once the talk is over. */
export function chatWith(save, li, n, who = 0) {
  const P = PLACES[li], p = progress(save, li), h = save.hang, id = P.id, F = n.src?.favor, me = save.players[who], fill = (t) => t.replace(/\{me\}/g, me.name).replace(/\{wearing\}/g, wearing(me.look)).replace(/\{p1\}/g, save.players[0].name).replace(/\{buddy\}/g, save.crew > 1 ? save.players[1].name : CAST.pickles.name), shop = n.src?.shop, give = (list, key) => ({ lines: list.map(fill), key, shop, end: shop && !key ? 'open the shop' : undefined });
  if (n.src?.buys) { const deal = sale(h, basketOf(save, who)); if (deal) return deal; const k = h.heard.gill ?? 0; h.heard.gill = k + 1; return give(NOFISH[k % NOFISH.length]); }
  if (F && h.favor[id] !== 2) { const got = h.fish[F.fish]?.[0] > 0; if (!h.favor[id]) return give(got ? [...F.ask, `>You mean this ${FISH[F.fish].name.toLowerCase()}?`, ...F.done] : F.ask, got ? 'done' : 'ask'); if (got) return give(F.done, 'done'); if (!(h.heard[`${id}/${n.key}/wait`] % 2)) { h.heard[`${id}/${n.key}/wait`] = (h.heard[`${id}/${n.key}/wait`] ?? 0) + 1; return give(F.wait); } h.heard[`${id}/${n.key}/wait`]++; }
  const list = n.rival ? RIVAL : n.src ? n.src.talk.find(([when]) => when(p))[1] : CHAT.flatMap(([when, ...c]) => (when(p) ? c : [])), key = n.src ? `${id}/${n.key}/${n.src.talk.findIndex(([when]) => when(p))}` : n.rival ? 'rivals' : 'regulars', k = h.heard[key] ?? 0; h.heard[key] = k + 1;
  if (shop && k >= list.length) return give(WELCOME[shop][(k - list.length) % 3]);
  return give(list[(n.src ? k : k * 7 + id.length) % list.length]);
}
/** How much color is missing: all of it before the last chapter, less with every event you win there, none once you are champion. */
export function grayOf(save, li) { const p = progress(save, li); if (p.now !== 4 || !seen(save, 'apex.arrive')) return 0; if (li < 4) return 0.85; const L = LEAGUES[4], done = L.events.filter((e) => { const r = record(save, e.id); return r.won || (r.best && r.best <= 3); }).length; return 0.8 * (1 - done / (L.events.length - 1)) + 0.05; }
