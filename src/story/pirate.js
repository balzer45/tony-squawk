// Radio Barnacle, ninety-nine point wet: a pirate station on a boat nobody can find. Static and Moth talk about what you really did in your last race.
// Pure words, no sound. Every remark comes twice: with the names and numbers in it, which only a computer voice can say, and plain, which is recorded like everything else.
const ST = 'x-static', MO = 'x-moth';
export const STATION = 'Radio Barnacle';
/** Said word for word every time: [[who, words], ...] each. */
export const TALK = {
  hello: [
    [[ST, 'You are listening to Radio Barnacle, ninety-nine point wet. Do not write that down.'], [MO, 'I wrote it down.']],
    [[ST, 'This is Radio Barnacle, coming to you from a boat. I will not say which boat.'], [MO, 'The green one!'], [ST, '[sigh] We are painting it tonight.']],
    [[MO, '[excited] Radio Barnacle! The only station with barnacles!'], [ST, 'Good evening. I am Static. That was Moth. I am sorry about Moth.']],
    [[ST, '[whisper] Is it on? Is the little light on?'], [MO, '[excited] It is on! Hello, birds!'], [ST, 'Radio Barnacle, back on the air.']],
    [[ST, 'If you can hear this, your radio is broken. Welcome to Radio Barnacle.']],
    [[MO, 'They found our last hiding place, so we are in a new one.'], [ST, 'It is the same one. We put a hat on it.']],
    [[ST, 'Ninety-nine point wet. All of the news, some of it twice.']],
  ],
  shop: [
    [[ST, 'This hour is brought to you by Second Hand Socks. One leg? One sock. Half the price.']],
    [[MO, 'Tonight\'s sponsor is a sandwich. I have eaten the sponsor.'], [ST, 'We have no sponsor.']],
    [[ST, 'Lost your keys? Lost your boat? Lost your boat keys? Try Lenny. Lenny has them. Lenny took them.']],
    [[MO, 'Try new Puddle! It is like a pond, but you can finish it.']],
    [[ST, 'And now the weather. Outside. That was the weather.']],
    [[MO, 'The tide is in, the tide is out, and nobody will tell me who is doing it.'], [ST, 'It is the moon.'], [MO, '[gasp] The moon does the ponds as well?']],
    [[ST, 'A listener writes: how do you two pay for all this? We do not. Next letter.']],
    [[MO, 'We had a letter, but it was damp, and then it was soup.']],
    [[ST, 'A word about hats. No. Thank you.']],
    [[MO, 'I was told a secret today, and I promised not to tell anybody.'], [ST, 'You are on the radio, Moth.'], [MO, 'Then it is a good thing I forgot it.']],
  ],
  bye: [
    [[ST, 'That is all from us. If anybody asks, you were listening to the sea.']],
    [[MO, 'Somebody is knocking on the boat.'], [ST, '[whisper] Nobody is home. Good night.']],
    [[ST, 'This was Radio Barnacle. We were never here.'], [MO, '[excited] Same time tomorrow!']],
    [[ST, 'Keep your beaks up and your radios down. Good night.']],
    [[MO, 'Good night, birds. Good night, boat. Good night, Lenny.'], [ST, 'Who let Lenny in?']],
  ],
};
/** What happened, biggest news first: [id, when it is true, [[who, with names, plain]], ...]. F: the race, R: what the station remembers. */
export const NEWS = [
  ['bossWon', (F) => F.boss && F.won, [
    [[ST, '[dramatic] It happened. {ahead} has been beaten. By {me}. I had to sit down.', '[dramatic] It happened. The champion of these parts has been beaten. I had to sit down.'], [MO, '[excited] I was already sitting down, and I fell off!']],
    [[MO, '[excited] {me} beat {ahead}! {me} beat {ahead}! I am going to say it until they find us!', '[excited] Our bird beat the big one! I am going to say it until they find us!'], [ST, 'She will, too.']],
  ]],
  ['bossLost', (F) => F.boss && !F.won, [
    [[ST, '{ahead} was too much for {me} today, by {gap}. Nobody is laughing. Moth, stop laughing.', 'The big one was too much for our bird today. Nobody is laughing. Moth, stop laughing.'], [MO, '[chuckle] It was a very small laugh.']],
    [[MO, '[sad] Oh, {me}. So close to {ahead}. Well. Quite close. Well.', '[sad] Oh, little one. So close. Well. Quite close. Well.'], [ST, 'They will be back. They always look like they will be back.']],
  ]],
  ['photo', (F) => F.won && F.margin < 0.6 && F.behind, [
    [[ST, '[excited] {gap}! {me} had it by {gap}! I have blinked for longer than that!', '[excited] By a feather! They won it by one feather! I have blinked for longer than that!'], [MO, 'I blinked. What happened?']],
    [[MO, '{behind} is asking for the photograph.', 'Second place is asking for the photograph.'], [ST, '{behind} can ask. {me} was in front. By a beak, and not a long one.', 'They can ask. It was won by a beak, and not a long one.']],
  ]],
  ['easy', (F) => F.won && F.margin >= 6 && F.behind, [
    [[ST, '{me} won by {gap}. I went to make tea, and I still saw the finish. Both times.', 'They won by so much that I went to make tea, and I still saw the finish. Both times.']],
    [[MO, 'Somebody should tell {behind} that the race is over. It has been {gap}.', 'Somebody should tell second place that the race is over. It has been a while.'], [ST, 'Let them find out in their own time.']],
  ]],
  ['won', (F) => F.won, [
    [[ST, 'The winner of {event} is {me}, and I would like it known that I said so. Quietly. To myself.', 'We have a winner, and I would like it known that I said so. Quietly. To myself.'], [MO, 'He said it was going to be a pigeon.']],
    [[MO, '[excited] {me} won! With {behind} right there behind, making a face!', '[excited] Our bird won! With the others right there behind, making faces!'], [ST, 'What sort of face?'], [MO, 'The one you are making now.']],
    [[ST, 'First place went to {me}. {behind} would like a word. The word is ouch.', 'First place went to our favorite. Second place would like a word. The word is ouch.']],
  ]],
  ['driftLost', (F) => F.type === 'drift' && !F.won, [
    [[MO, '{me} went sideways, but not sideways enough.', 'Somebody went sideways today, but not sideways enough.'], [ST, 'There is a number, Moth. They did not reach the number.'], [MO, 'I have never reached a number.']],
  ]],
  ['podium', (F) => F.rank > 1 && F.rank <= 3, [
    [[ST, '{me} came {place} in {event}. {ahead} got there first, by {gap}, and has not stopped mentioning it.', 'A place on the podium today, but not the top one. The bird who got there first has not stopped mentioning it.']],
    [[MO, '{place}! That is a real cup! You can drink out of it!', 'On the podium! That is a real cup! You can drink out of it!'], [ST, 'Please do not drink out of it. We have met {ahead}.', 'Please do not drink out of it. We have met the others.']],
  ]],
  ['last', (F) => F.rank === F.of && F.of > 2, [
    [[ST, '{me} finished {place} out of {of}. In fairness, somebody has to hold up the back.', 'And in last place, a bird we all like. In fairness, somebody has to hold up the back.'], [MO, 'I came last once. I got a very nice sit down.']],
    [[MO, '[whisper] We are not going to say who came last.', '[whisper] We are not going to say who came last.'], [ST, 'It was {me}.', 'It rhymes with you.']],
  ]],
  ['middle', () => true, [
    [[ST, '{me}, {place} of {of}. {ahead} was just in front, and enjoying the view of nobody.', 'A finish somewhere in the middle today. The leaders enjoyed the view of nobody.']],
    [[MO, 'My friend {me} finished {place}, and I think that is a lovely number.', 'My favorite bird finished in the middle, which is where they keep the jam.'], [ST, 'It is a number, Moth.', 'In what, Moth?'], [MO, 'It is lovely, though.', 'In everything.']],
  ]],
];
/** Small remarks, the most special ones first. Two of them get on the air. */
export const ASIDE = [
  ['streak', (F, R) => R.run >= 3, [[[ST, 'That is {run} wins in a row for {me}. I am starting to suspect practice.', 'That is a whole row of wins now. I am starting to suspect practice.']], [[MO, '{run} in a row! Is there a rule about that?', 'Another one! In a row! Is there a rule about that?'], [ST, 'There is about to be.']]]],
  ['slump', (F, R) => R.run <= -3, [[[MO, 'It has been {dry} races without a win for {me}. I have knitted something.', 'It has been a while between wins. I have knitted something.'], [ST, 'It is a sock. It is one sock.']]]],
  ['feud', (F, R) => R.feud, [[[ST, 'And that makes {met} races between {me} and {feud}. {me} was in front in {over} of them.', 'And those two again. They keep meeting, and neither of them ever waves.'], [MO, 'Are they friends?'], [ST, 'They are {over} to {under}, Moth. That is not friends.', 'They are counting, Moth. That is not friends.']], [[MO, 'I asked {feud} about {me}. {feud} bit the microphone.', 'I asked a certain rival about a certain race. They bit the microphone.'], [ST, 'That is our only microphone.']]]],
  ['mate', (F) => F.mate, [[[ST, '{mate} came home ahead of {me}, by the way. They share a sofa. It is a quiet sofa tonight.', 'One friend came home ahead of the other, by the way. They share a sofa. It is a quiet sofa tonight.']]]],
  ['fish', (F) => F.fish, [[[MO, 'I hear {me} pulled a {fish} out of the water. {kilos} kilos!', 'I hear somebody pulled something enormous out of the water!'], [ST, 'I hear it was a small one with a loud owner.']], [[ST, 'In other news, there is a {fish} missing from the pond, and {me} smells of it.', 'In other news, there is a fish missing from the pond, and we know who smells of it.']]]],
  ['walls', (F) => F.walls >= 4, [[[ST, '{me} hit the wall {walls} times. The wall has asked for a day off.', 'There was a lot of wall in that race. The wall has asked for a day off.']], [[MO, '{walls} times into the wall! Was the wall in the way?', 'Right into the wall! Was the wall in the way?'], [ST, 'The wall was where it always is.']]]],
  ['fell', (F) => F.resets >= 2, [[[MO, '{me} left the track {resets} times. I leave places all the time. Nobody puts me on the radio.', 'Somebody left the track. I leave places all the time. Nobody puts me on the radio.'], [ST, 'You are on the radio.']]]],
  ['clean', (F) => !F.walls && !F.resets && F.type !== 'drift', [[[ST, 'Not one wall touched, all race long. I find that suspicious.', 'Not one wall touched, all race long. I find that suspicious.']], [[MO, '{me} did not hit a single thing!', 'Our bird did not hit a single thing!'], [ST, 'I hit three things on the way to this microphone.']]]],
  ['passes', (F) => F.passes >= 8, [[[ST, '{passes} birds overtaken. Some of them twice. One of them was a sign.', 'So many birds overtaken. Some of them twice. One of them was a sign.']]]],
  ['fast', (F) => F.lap, [[[MO, 'And the quickest lap was {lap} seconds! I cannot even find my glasses in {lap} seconds.', 'And the quickest lap of the day! I cannot even find my glasses that quickly.'], [ST, 'You are wearing them.']]]],
  ['cup', (F) => F.cup, [[[ST, 'That was race {raceNo} of {raceOf} in the {event}. Do not go far.', 'And there is more of that cup still to come. Do not go far.']]]],
  ['nothing', () => true, [[[MO, 'I waved from the boat. Did anybody see me wave?', 'I waved from the boat. Did anybody see me wave?'], [ST, 'I hope not. It is a secret boat.']]]],
];
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], PLACE = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
const count = (n) => WORDS[n] ?? `${n}`, name = (t) => String(t ?? '').replace(/[[\]{}<>|]/g, '').trim() || 'somebody';
/** A gap as a person would say it. */
export const gapWords = (s) => (s < 0.95 ? `${count(Math.max(1, Math.round(s * 10)))} ${Math.round(s * 10) > 1 ? 'tenths' : 'tenth'} of a second` : s < 1.5 ? 'one second' : s < 12.5 ? `${count(Math.round(s))} seconds` : s < 90 ? `${Math.round(s)} seconds` : 'more than a minute');
const upper = (t) => t.replace(/^((?:\[[a-z ]+\] )?)([a-z])/, (_, a, b) => a + b.toUpperCase());

/** What a race leaves behind for the station. order: everybody in finishing order { name, human, rank, time, best }. who: the best of the players, us: how they did. */
export function noteRace(save, { type, event, boss, won, order, stats = {}, raceNo, raceOf }) {
  const R = (save.radio ??= newRadio()), us = order.filter((r) => r.human >= 0), me = us[0]; if (!me) return; const i = order.indexOf(me), foes = order.filter((r) => r.human < 0), first = order[0], ok = (r) => r?.time > 0, gap = (a, b) => (ok(a) && ok(b) ? Math.min(600, Math.abs(a.time - b.time)) : null);
  const ahead = i > 0 ? (i <= 3 ? first : order[i - 1]) : boss ? foes[0] : null, behind = foes.find((r) => order.indexOf(r) > i), lead = won ? gap(me, behind) : gap(me, ahead), lap = Math.min(...order.map((r) => r.best || Infinity));
  const old = R.fish ?? null, H = save.hang?.fish ?? {}, caught = Object.entries(H).map(([k, f]) => [k, f[1], f[0]]).sort((a, b) => b[1] - a[1])[0] ?? null; R.fish = caught ? caught.slice(0, 2) : null;
  R.run = won ? Math.max(0, R.run) + 1 : Math.min(0, R.run) - 1;
  for (const f of foes.slice(0, 12)) { const k = name(f.name).slice(0, 24), v = (R.vs[k] ??= [0, 0]); v[me.rank < f.rank ? 0 : 1]++; } const known = Object.entries(R.vs); if (known.length > 60) R.vs = Object.fromEntries(known.sort((a, b) => b[1][0] + b[1][1] - a[1][0] - a[1][1]).slice(0, 40));
  const near = [ahead, behind].filter((r) => r && r.human < 0).map((r) => name(r.name).slice(0, 24)).find((k) => R.vs[k][0] + R.vs[k][1] >= 4);
  R.last = { type, event: name(event), boss: !!boss, won: !!won, rank: me.rank, of: order.length, me: name(me.name), ahead: ahead ? name(ahead.name) : null, behind: behind ? name(behind.name) : null, margin: lead ?? 3, timed: lead !== null, walls: stats.walls ?? 0, resets: stats.resets ?? 0, passes: stats.passes ?? 0, lap: me.best && me.best === lap && lap < 500 ? Math.round(lap) : 0, mate: us[1] && order.indexOf(us[1]) - i <= 2 ? name(me.name) : null, cup: raceOf > 1 && raceNo < raceOf, raceNo, raceOf, feud: near ?? null, fish: caught && (!old || caught[1] > old[1]) ? caught.slice(0, 2) : null }; if (R.last.mate) { R.last.winner = R.last.me; R.last.other = name(us[1].name); }
  R.n++; R.fresh = true;
}
export const newRadio = () => ({ n: 0, run: 0, vs: {}, last: null, fish: null, fresh: false });
export function cleanRadio(r) { if (!r || typeof r !== 'object') return newRadio(); const o = newRadio(), n = (x, d = 0) => (Number.isFinite(x) ? Math.floor(x) : d); o.n = Math.max(0, n(r.n)); o.run = n(r.run); if (r.vs && typeof r.vs === 'object') for (const [k, v] of Object.entries(r.vs).slice(0, 60)) if (Array.isArray(v)) o.vs[k.slice(0, 24)] = [Math.max(0, n(v[0])), Math.max(0, n(v[1]))]; if (Array.isArray(r.fish) && Number.isFinite(r.fish[1])) o.fish = [String(r.fish[0]), r.fish[1]]; const L = r.last; if (L && typeof L === 'object' && typeof L.me === 'string' && Number.isFinite(L.rank) && Number.isFinite(L.margin)) { o.last = L; o.fresh = !!r.fresh; } return o; }

/** A whole broadcast: [{ who, text, own }]. names: a computer voice is there, so the words may be anything; own marks the lines that only it can say. fishName: what a kind of fish is called. */
export function broadcast(R, { names = false, fishName = (k) => k } = {}) {
  const F = R.last; if (!F) return []; let h = (R.n * 2654435761) >>> 0; const pick = (L) => { h = (Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return L[h % L.length]; };
  const feud = F.feud && R.vs[F.feud], M = { ...R, feud: !!feud }, say = names && F.timed ? 'gap' : null, swap = { me: F.me, ahead: F.ahead, behind: F.behind, event: F.event, gap: say ? gapWords(F.margin) : null, place: PLACE[F.rank] ?? `number ${F.rank}`, of: count(F.of), run: count(Math.max(0, R.run)), dry: count(Math.max(0, -R.run)), feud: F.feud, over: feud && count(feud[0]), under: feud && count(feud[1]), met: feud && count(feud[0] + feud[1]), walls: count(F.walls), resets: count(F.resets), passes: count(F.passes), lap: count(F.lap), raceNo: count(F.raceNo ?? 1), raceOf: count(F.raceOf ?? 1), fish: F.fish && fishName(F.fish[0]), kilos: F.fish && count(Math.max(1, Math.round(F.fish[1]))) };
  const flat = (L) => L.map(([who, full, plain = full]) => { const slots = [...full.matchAll(/\{(\w+)\}/g)].map((m) => m[1]); if (!names || !slots.length || slots.some((k) => swap[k] === null || swap[k] === undefined)) return { who, text: slots.length || !names ? plain : full, own: false }; return { who, text: upper(full.replace(/\{mate\}/g, F.winner ?? '').replace(/\{(\w+)\}/g, (_, k) => swap[k]).replace(/\b(a) (Greg)/g, '$2').replace(/\ba ([AEIOU])/g, 'an $1')), own: true }; });
  if (F.mate) { swap.mate = F.winner; }
  const news = NEWS.find(([, on]) => on(F, M)), extra = ASIDE.filter(([id, on]) => id !== 'nothing' && on(F, M)).slice(0, 4), aside = extra.length ? [pick(extra)] : [ASIDE.at(-1)]; if (extra.length > 1) { const rest = extra.filter((x) => x !== aside[0]); aside.push(pick(rest)); }
  const mateFix = (L, id) => (id === 'mate' ? L.map((l) => l.map((t, i) => (i === 1 ? t.replace('{me}', F.other) : t))) : L);
  return [...flat(pick(TALK.hello)), ...flat(pick(news[2])), ...aside.flatMap(([id, , L]) => flat(mateFix(pick(L), id))), ...flat(pick(TALK.shop)), ...flat(pick(TALK.bye))];
}
/** Every line that never changes, for the recordings: [[who, words]]. */
export const radioLines = () => [...Object.values(TALK).flat(2), ...[...NEWS, ...ASIDE].flatMap(([, , L]) => L.flat().map(([who, full, plain]) => [who, plain ?? full]))];
