// Offline replies only word the outcome that heard() chose. The host makes the same choice for a LAN guest.
import { citizen } from './townsfolk.js';
import { hashString } from '../core/rng.js';
import { FRIEND } from '../game/bonds.js';
import { storyOf } from './lives.js';
import { lines, voices } from './smallTalk.js';

const topics = [
  ['lostRace', /\b(i |we |just )(lost|blew|failed|came last|finished last|didn'?t win)\b.*\b(game|race|round|match|again|final|lap)\b|^(i |we )?(just )?(lost|came last|finished last)$/],
  ['won', /\b(i|we) (just )?(won|came first|finished first|got first|beat you)\b/],
  ['lost', /\b(i'?m|i am|we'?re|i feel|bit|got|so|totally) lost\b|^(lost|directions)|\b(find my way|way back|where am i|how (do|can) i get to|where is the|where's the)\b/],
  ['new', /\b(new (here|in town|to (town|this city|the city))|just moved|first time here)\b/],
  ['lonely', /\b(lonely|all alone|feel alone|no friends|miss (you|my)|nobody likes me)\b/],
  ['sad', /\b(sad|unhappy|rough day|bad day|awful day|hard day|feeling down|feel down|depressed|crying|heartbroken|upset|not (okay|ok|happy|great)|miserable)\b/],
  ['nervous', /\b(nervous|scared|afraid|worried|anxious|anxiety|stressed|terrified|panic|overwhelmed)\b/],
  ['angry', /\b(angry|furious|mad|annoyed|frustrated)\b/],
  ['tired', /\b(tired|sleepy|exhausted|worn out|wiped out|need a nap)\b/],
  ['hurt', /\b(i'?m (hurt|sick|ill)|i (feel sick|am sick|am hurt|feel ill)|hurts|in pain|not feeling well)\b/],
  ['bored', /\b(bored|nothing to do|what (can|should) (we|i) do|entertain me)\b/],
  ['happy', /\b(happy|excited|great day|good mood|feeling good|feel great|thrilled|fantastic day|so glad)\b/],
  ['hungry', /\b(hungry|starving|need food|want (a snack|lunch|food)|what should i eat)\b/],
  ['joke', /\b(tell|give|know|hear|got|say|crack)\b.*\b(jokes?|funny)\b|\bmake me laugh\b/],
  ['knock', /\bknock knock\b/],
  ['tips', /\b(tips?|advice|how (do|can) i (win|race|drive|steer|drift|go faster)|teach me to race)\b/],
  ['race', /\b(races?|racing|racers?|raced|circuit|drifting|cars?|lap|speed)\b/],
  ['games', /\b(games?|play together|sports?|golf|soccer|football|basketball|tennis|flootball|flamingsketball|baseball|minigames?)\b/],
  ['foodShare', /\b(my favou?rite food|i (like|love|eat|ate|had) .*(shrimp|pizza|noodles|toast|lunch|dinner|breakfast|pie))\b/],
  ['petShare', /\b(my|i (have|own|got)) (a |two |[0-9]+ )?(pets?|dogs?|cats?|fish|puppy|kitten|hamsters?|rabbits?)\b/],
  ['workShare', /\b(i work|my job|i'?m a (teacher|cook|driver|pilot|baker|doctor))\b/],
  ['fishing', /\b(fishing|go fish|catch fish|fisherman)\b/],
  ['music', /\b(music|songs?|sing|singing|band|playlist|guitar)\b/],
  ['dance', /\b(dance|dancing|boogie|tango)\b/],
  ['pink', /\b(pink|feather colou?r)\b/],
  ['leg', /\b(one leg|one foot|stand like that|balance like that)\b/],
  ['weather', /\b(weather|sunny|rainy|raining|snowing|windy|cloudy|nice day|beautiful day)\b/],
  ['help', /\b(help me|need (some )?help|can you help|what do i do)\b|^help$/],
  ['confused', /\b(confused|don'?t (get it|understand)|what (do|did) you mean|say that again|come again)\b|^(huh|what|why|pardon)$/],
  ['morning', /^(good )?(morning|mornin|rise and shine)\b/],
  ['night', /^(good ?night|night|sleep well|sweet dreams|bedtime)\b/],
  ['bye', /\b(bye|goodbye|farewell|gotta go|see (ya|you)|take care|catch you later|later alligator)\b|^later$/],
  ['back', /\b(i'?m back|i am back|hello again|long time no see|good to see you again|hey again)\b/],
  ['welcome', /\b(nice|pleased|glad|good) (to meet|meeting) (you|ya)\b/],
  ['hello', /^(hi+|he+y+|hello+|hiya|yo|sup|hey there|howdy|greetings|good (evening|afternoon)|what'?s up|wassup|hi there|ahoy|good day)\b/],
];

function about(q, key, me, t, day, tie) {
  const L = storyOf(q, day), bond = q.foe === key ? 'foe' : tie >= FRIEND ? 'friend' : tie < -15 ? 'cold' : 'new';
  if (/^(how about you|and you|what about you)$/.test(t)) return null;
  if (/\b(what are you|are you a (bird|flamingo))$/.test(t)) return "I'm a flamingo. Did the beak give it away?";
  if (/\b(your favou?rite colou?r|what colou?r do you like)\b/.test(t)) return 'Pink. I wear it every day.';
  if (/\b(my name|who am i)\b/.test(t)) return "You're " + me + '.';
  if (/\b(remember me|met before|know me|are we friends|do you (like|hate|love) me|what do you think of me)\b/.test(t)) {
    if (bond === 'foe') return "We're rivals. I haven't forgotten.";
    if (bond === 'cold') return "We've got some things to sort out.";
    if (bond === 'friend') return "You're a friend of mine, " + me + '.';
    return q.chat?.last?.[key]?.length ? "We've talked before. I'm still getting to know you." : "We're just getting to know each other.";
  }
  if (/\b(remember|what did i|what (are|were|is|was) my|what'?s my)\b/.test(t)) {
    const words = t.match(/\b(?:dogs?|cats?|pets?|jobs?|work|live|food|family|hobb(?:y|ies))\b/g);
    const item = [...(q.chat?.told?.[key] ?? [])].reverse().find((a) => !words || words.some((w) => a.toLowerCase().includes(w.replace(/s$/, ''))));
    return item ? 'You told me, "' + item + '"' : "I don't recall that. Will you remind me?";
  }
  if (/\b(your name|who are you|what are you called|introduce yourself)\b/.test(t)) return "I'm " + q.name + '. I live in ' + L.home + '.';
  if (/\b(how old|your age|your birthday)\b/.test(t)) return "I'm " + L.age + ' years old.';
  if (/\b(are you|how are you|how'?s|your|you feel|you doing)\b/.test(t) && /\b(feel|feeling|doing|day|how are you|okay|alright|worr\w*|wrong|sad|happy|mind|ok)\b/.test(t)) return (q.morale >= 55 ? "I'm doing all right, though " : "I've had better days. For one thing, ") + L.worry + '.';
  if (/\b(your (?:best )?friends?|work with|coworkers?|colleagues?)\b/.test(t)) return L.mate ? 'I work with ' + L.mate + ". We're friends." : "I keep my work and my friends separate.";
  if (/\b(family|parents?|cousins?|brothers?|sisters?|siblings?|relatives?)\b/.test(t)) return L.kin ? 'My ' + L.kin.rel + ' ' + L.kin.name + ' ' + L.kin.does + (L.kin.good ? '. We get along.' : ". We're not speaking.") : "I don't have family in town.";
  if (/\b(secret|secrets|confess)\b/.test(t)) return bond === 'friend' ? 'Keep this between us. ' + q.name + ' ' + L.secret + '.' : 'I only tell my secrets to close friends.';
  if (/\bpet peeve\b/.test(t)) return "I can't stand " + L.hate + '.';
  if (/\b(pets?|cats?|dogs?|animals?)\b/.test(t)) return L.pet ? 'I have ' + L.pet + '.' : 'No pets at my place. How about you?';
  if (/\b(food|eat|meals?|snacks?|breakfast|dinner|lunch|hungry|dish)\b/.test(t)) return 'My favorite food is ' + L.food + '.';
  if (/\b(hobbies|hobby|free time|for fun|you enjoy|you like to do|your interests|your spare time)\b/.test(t)) return 'I like ' + L.likes + '.';
  if (/\b(you hate|you dislike|annoys you)\b/.test(t)) return "I can't stand " + L.hate + '.';
  if (/\b(dreams?|ambition|hope|goals?|future|aspirations?)\b/.test(t)) return 'One day I want to ' + L.hope + '.';
  if (/\b(past|childhood|born|grew up|grow up|your story)\b/.test(t)) return 'I ' + L.past + '.';
  const home = /\b(live|home|neighborhood|neighbourhood|you from|yourself|your house)\b/.test(t), job = /\b(job|work|career|living|yourself|what do you do)\b/.test(t);
  if (home || job) return [home && 'I live in ' + L.home + '.', job && 'I earn my keep ' + L.job + '.'].filter(Boolean).join(' ');
}

export function offline(q, key, me, text, kind, result, day, tie) {
  if (!citizen(q.id) || result.turned) return null;
  const t = text.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').trim().replace(/\s+/g, ' ');
  const good = result.good, previous = q.chat?.last?.[key] ?? [];
  let topic;
  if (kind === 'threat') topic = 'threat';
  else if (kind === 'insult') topic = good ? 'banter' : 'rude';
  else if (kind === 'sorry') topic = good ? 'sorry' : 'notYet';
  else if (/^knock knock\b/.test(t)) topic = 'knock';
  else if (kind === 'joke') topic = good ? 'funny' : 'unfunny';
  else if (kind === 'kind' && !good) topic = 'doubt';
  else if (/^no thanks$/.test(t)) return 'No problem. Maybe another time.';
  else if (/\b(thank(s| you)|thx|ty)\b/.test(t)) topic = 'thanks';
  else if (/\bi love (you|u)$/.test(t)) topic = 'love';
  else if (kind === 'kind' && !/\b(are you|how are|do you)\b/.test(t)) topic = 'nice';
  else {
    const last = previous.at(-1);
    if (last && /^(tell me more|go on|what else|and then|like what)$/.test(t)) {
      const L = storyOf(q, day);
      if (/\b(job|work|home|live|living|yourself)\b/i.test(last[0])) return 'After work I like ' + L.likes + '.';
      if (/\b(like|enjoy|hobbies|dream|future)\b/i.test(last[0])) return 'One day I want to ' + L.hope + '.';
      if (/\b(past|childhood|grew up|your story)\b/i.test(last[0])) return 'These days I live in ' + L.home + '.';
    }
    if (last && /^(yes|yeah|sure|please|ok|okay|yep|yes please)$/.test(t) && /joke|another one|laugh/i.test(last[1])) topic = 'joke';
    if (last && /^(no|nope|no thanks|not really)$/.test(t) && last[1].includes('?')) return "Fair enough. We can leave it there.";
    const personal = /\b(you|your|youre|yourself|who am i|my name|remember|what did i|what (are|were|was|is) my|what'?s my)\b/.test(t);
    if (personal && (kind === 'question' || /\?|^(how|tell me|do you|are you|where|what|who|remember|your)\b/.test(text.toLowerCase()))) {
      const answer = about(q, key, me, t, day, tie); if (answer) return answer;
    }
    if (/^(and you|how about you|what about you|you)$/.test(t) && previous.length) {
      const answer = about(q, key, me, previous.at(-1)[0].toLowerCase(), day, tie); if (answer) return answer;
    }
    topic ??= topics.find(([, pattern]) => pattern.test(t))?.[0];
  }
  if (!topic) return null;
  const [open, next] = lines[topic], voice = voices.indexOf(q.kind);
  if (voice < 0) return null;
  const start = hashString(q.id + '/' + key + '/' + topic + '/' + day) + (q.said?.turns ?? 0);
  for (let i = 0; i < next.length; i++) {
    const answer = open[voice] + ' ' + next[(start + i) % next.length];
    if (!previous.some(([, line]) => line === answer)) return answer;
  }
  return null;
}
