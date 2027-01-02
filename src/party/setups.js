// How a single match of a sport is set up: the choices on its rules card, at this computer and on a LAN alike, and what they mean to the game.
import { optRow } from '../ui/picker.js';
import { PROGRAMMES, listFor } from './decathlon.js';
import { LEVELS50, WORLDS, jobWord, levelOf, rollNow } from './rollLevels.js';
import { GRAND, GRAND_ORDER, STOCK, STOCK_ORDER } from '../motor/venues.js';
import { DRIVING } from '../motor/cars.js';
import { lapsFor } from '../motor/race.js';
import { ADAPT, FASTEST, paceWord } from '../motor/level.js';
import { FORMS } from '../motor/form.js';
import { HOW, LEVELS, SHOWS, TOPICS } from './quiz.js';
import { SHELVES, columns, decks, shelfOf } from './quizPool.js';
import { whatIs } from './quizTopics.js';
import { tally } from './asked.js';
const OWN = ['Custom', 'You pick the subjects yourself'], EXPERT = ['Everything', 'Disneyland, the hard way'], topicsFor = (level) => (level === 'expert' ? { all: EXPERT, own: OWN } : { ...TOPICS, own: OWN });
/** The subjects a player picked that exist at this level, and how many this show has room for. */
const mine = (o) => { const L = new Set(o.own); return columns(o.level, 'all').filter((c) => L.has(c[0])); }, room = (o) => SHOWS[o.len][2] * SHOWS[o.len][3] + (SHOWS[o.len][5] ? 1 : 0);
/** A line about a level, and how many of its questions were heard on this computer. */
const heard = (w, rows) => { const t = tally([...new Set(rows.map((r) => r[0]))]); return t ? `${w}. ${t}` : w; };
import { CASES, CHAT, HOW as FHOW } from './fake.js';
import { CLOCKS, HANDS, SETS, TRIPS } from './kingdom.js';
import { PACK_PICK_COUNT, categoryDecksOf, getPack, listPacks, selectPackCategories, selectedCategoriesOf } from './customPack.js';
const kingdomSets = () => ({ ...SETS, ...Object.fromEntries(listPacks().map((p) => [p.id, [p.name, `${p.count} custom questions across ${p.categories.length} ${p.categories.length === 1 ? 'category' : 'categories'}`]])) });
const kingdomCatRows = (pack) => { const by = categoryDecksOf(pack); return (pack?.categories ?? []).map((c) => { const n = by[c]?.length ?? 0; return [c, c, `${n} question${n === 1 ? '' : 's'}`]; }); };
import { BOTS, GAB, GAB_IDS, LONG, PACE } from './gab.js';
import { COURTS as TENNIS_COURTS, LENGTHS as TENNIS_LEN } from './tennis.js';
import { SHAPES as LINEUPS } from './pitch.js';
import { HITTING, PITCHING, SEEING, THROWING } from './park.js';
import { CLUBS, CLUB_IDS, WINGS, nextClub } from './hoopsTeams.js';
import { shirt } from './hoopsLeague.js';
import { birdsIn, clubIn, rosterList, rosterRows, rostersOf } from './rosterFile.js';
import { GRADES, GRADE_IDS, cleanDials, gradeName } from './hoopsSliders.js';
import { LEAGUES } from './flootTeams.js';
import { CONF, pairIn, schoolList, schoolRows, schoolsIn, schoolsOf } from './schoolFile.js';

const FIBS = { parlor: ['The Fibbing Parlor', 'Secret tasks, and one faker who has to bluff. Best with phones'], lamps: ['The fox and the lamps', 'Light every lamp before the fox has everybody in the sack'] };
const MILE = 1609.344, GROUPS = { super: 'Superspeedways', mid: 'Intermediate and mile ovals', short: 'Short tracks', road: 'Road and street courses' }, SHARES = [['laps5', 'A few laps', 'A sprint'], ['s10', '10 percent', 'With pit stops'], ['s25', '25 percent', 'Stages, strategy and tire wear'], ['s50', '50 percent', 'A long afternoon'], ['s100', 'The full distance', 'Exactly as far as the real race']], shareOf = { laps5: 0, s10: 0.1, s25: 0.25, s50: 0.5, s100: 1 };
const GRID = { front: 'At the front', middle: 'In the middle', back: 'At the back', quali: 'Qualify for it' }, SKY = { dry: 'Dry', damp: 'Damp road', rain: 'Rain' }, HURT = { 0: 'Off', 0.5: 'Light', 1: 'Realistic' };
function motorSetup(kind) {
  const grand = kind === 'grand', V = grand ? GRAND : STOCK, order = grand ? GRAND_ORDER : STOCK_ORDER, fields = grand ? [6, 10, 16, 22] : [8, 12, 20, 30, 38], laps = (o, k = o.far) => (k === 'laps5' ? lapsFor(kind, o.venue, 0) : lapsFor(kind, o.venue, shareOf[k])), far = (id) => (grand ? `${(V[id].len / 1000).toFixed(3)} km` : `${(V[id].len / MILE).toFixed(V[id].len < MILE ? 3 : 2)} miles`), dry = (o) => !grand && V[o.venue].type !== 'road';
  return {
    start: { venue: grand ? 'spielberg' : 'bristol', far: 'laps5', field: grand ? 16 : 20, grid: 'middle', sky: 'dry', damage: 1, rules: true, feel: 'sport', fast: 'party', adapt: 'off', form: 'real', v: 2 },
    renew(o) { o.feel = 'sport'; },   /* the middle way is new since 0.78.0, and everybody starts there once */
    rows: (o) => [['venue', 'Track', V[o.venue].name], ['far', 'Distance', `${laps(o)} laps`], ['feel', 'Driving', DRIVING[o.feel][0]], ['fast', 'How fast the rivals are', o.fast === 'party' ? 'Goes by the difficulty' : `${o.fast}, ${paceWord(o.fast).toLowerCase()}`], ['form', 'Cars and drivers', FORMS[o.form][0]], ['adapt', 'Rivals adapt to you', ADAPT[o.adapt][0]], ['field', 'Cars', o.field], ['grid', 'You start', GRID[o.grid]], ...(dry(o) ? [] : [['sky', 'Weather', SKY[o.sky]]]), ['damage', 'Damage', HURT[o.damage]], ['rules', 'Flags and penalties', o.rules ? 'As in real life' : 'None']],
    list: (o, k) => ({ venue: order.map((id) => [id, V[id].name, `${V[id].real}. ${far(id)}${V[id].night ? ', at night' : ''}`, { see: `${kind}:${id}`, group: grand ? '' : GROUPS[V[id].type] }]), far: SHARES.map(([id, n, w]) => [id, `${n}: ${laps(o, id)} laps`, w]), field: fields.map((n) => [n, `${n} cars`, n === fields.at(-1) ? 'The full field. Needs a fast computer' : '']), grid: Object.entries(GRID).map(([id, n]) => [id, n, id === 'quali' ? 'One flying lap, alone on the road' : '']), sky: Object.entries(SKY).map(([id, n]) => [id, n, { dry: '', damp: grand ? 'Intermediate tires' : 'Wet weather tires', rain: 'Spray, puddles and very little grip' }[id]]), fast: [['party', 'Goes by the difficulty', 'About 40 on Chill, 65 on Groovy, 95 on Wild'], ...Array.from({ length: FASTEST / 5 + 1 }, (_, i) => [i * 5, `${i * 5}`, paceWord(i * 5)])], adapt: Object.entries(ADAPT).map(([id, [n, w]]) => [id, n, w]), form: Object.entries(FORMS).map(([id, [n, w]]) => [id, n, w]), feel: Object.entries(DRIVING).map(([id, [n, w]]) => [id, n, w]), damage: [[0, 'Off', 'Hits cost time, not bodywork'], [0.5, 'Light', 'Bent, but it takes a lot to stop you'], [1, 'Realistic', 'Bent bodywork is slow, and a big one ends your day']], rules: [[true, 'As in real life'], [false, 'None']] })[k],
    put(o, k, v) { o[k] = v; if (dry(o)) o.sky = 'dry'; }, extra: (o) => ({ car: { venue: o.venue, laps: laps(o), field: o.field, grid: o.grid, sky: o.sky, damage: o.damage, rules: o.rules, feel: o.feel, fast: o.fast === 'party' ? null : o.fast, adapt: o.adapt, form: o.form } }),
    ok: (o) => !!V[o.venue] && o.far in shareOf && fields.includes(o.field) && !!GRID[o.grid] && !!SKY[o.sky] && Object.hasOwn(DRIVING, o.feel) && Object.hasOwn(ADAPT, o.adapt) && Object.hasOwn(FORMS, o.form) && (o.fast === 'party' || (Number.isInteger(o.fast) && o.fast >= 0 && o.fast <= FASTEST)) && o.damage in HURT && typeof o.rules === 'boolean',
  };
}

export const COURSES = { full: ['All 18 holes', 0, 18], front: ['Front nine', 0, 9], back: ['Back nine', 9, 9], short: ['Three holes', 0, 3] };
const starsOf = (n) => { const k = rollNow().stars[n] ?? 0; return k ? ` ${'★'.repeat(k)}${'☆'.repeat(3 - k)}` : ''; };
/** Four ways to throw in Flootball. */
const THROWS = { classic: ['Classic', 'Press and it goes where the receiver is running. The stick does nothing'], place: ['Placement', 'The left stick leads the receiver: in front, behind, high up the field'], aim: ['Placement and accuracy', 'The stick moves the target further. The closer to the receiver, the surer the throw'], meter: ['Power meter', 'Hold to fill: let go in the blue for a good throw, on the gold for a perfect one. Red sails away'] };
export const VOICES = { people: ['Rex and Pip', 'Recorded voices. The few lines without a recording are babbled'], babble: ['Flamingo babble', 'Every word in little squawks. You still read along on the screen'] };
/** The phone games all ask the same two things. */
const gabSetup = (id) => ({
  start: { len: 'normal', pace: 'normal', bots: 'need' }, rows: (o) => [...(GAB[id]?.people ? [] : [['bots', 'Computer birds', BOTS[o.bots][0]]]), ['len', 'How long', LONG[id][o.len]], ...(id === 'peck' ? [] : [['pace', 'Time to write and draw', PACE[o.pace][0]]])],
  list: (o, k) => (k === 'len' ? Object.entries(LONG[id]).map(([i, n]) => [i, n]) : Object.entries(k === 'bots' ? BOTS : PACE).map(([i, [n, w]]) => [i, n, w])), put(o, k, v) { o[k] = v; }, extra: (o) => ({ film: true, gab: { len: o.len, pace: o.pace } }), ok: (o) => Object.hasOwn(LONG[id], o.len) && Object.hasOwn(PACE, o.pace) && Object.hasOwn(BOTS, o.bots),
});
/** Who is on the court in quick play. */
export const CASTS = { league: ['You and the league', 'Your own flamingo plays with the birds of the club you pick'], stars: ['The league\'s stars', 'You play as the club\'s own birds'], crew: ['The campaign crowd', 'Your flamingo among rivals from the racing world'], none: ['Only the people here', 'No computers at all'] };
/** Only the league's birds come from a roster. packOf: the player's own file that is in use, or null. */
const inLeague = (o) => o.cast === 'league' || o.cast === 'stars'; export const packOf = (o) => (inLeague(o) ? rostersOf(o.pack) : null);
/** What a club is called and wears in quick play. */
export const clubOfSetup = (o, c) => clubIn(packOf(o)?.id, c);
/** The clubs, best first, with who plays there. */
const clubRows = (o, not) => CLUB_IDS.map((id) => [id, inLeague(o) ? birdsIn(o.pack, id).slice(0, 5).reduce((n, p) => n + p.ovr, 0) : 0]).sort((a, b) => b[1] - a[1]).map(([id, n]) => [id, clubOfSetup(o, id).name, n ? `${birdsIn(o.pack, id).slice(0, 3).map((p) => `${shirt(p.name)} ${p.ovr}`).join(', ')}` : '', { dot: clubOfSetup(o, id).color, group: WINGS[CLUBS[id].wing], off: id === not ? 'The home club' : '' }]).sort((a, b) => (a[3].group < b[3].group ? 1 : a[3].group > b[3].group ? -1 : 0));
/** The schools on the field, home first: from the game or from a player's own table. */
const pairOf = (o) => pairIn(o.pack, o.home, o.away, ['coppercreek', 'glimmerbay']);
const schoolPicks = (o, not) => [...schoolsIn(o.pack)].map((c) => [c.id, c.name, `${c.ovr} OVR · ${c.off} OFF / ${c.def} DEF`, { dot: c.color, group: LEAGUES[c.conf] ?? (c.conf || CONF), off: c.id === not ? 'The home school' : '' }]).sort((a, b) => (schoolsOf(o.pack) ? a[3].group.localeCompare(b[3].group) : 0));
export const SETUPS = {
  ...Object.fromEntries([...GAB_IDS, 'fowl'].map((id) => [id, gabSetup(id)])),
  flockcar: motorSetup('stock'), formula: motorSetup('grand'),
  quiz: {
    start: { len: 'normal', how: 'buzz', topic: 'all', level: 'hard', voice: 'people', intro: true, own: [] }, rows: (o) => [['level', 'How hard', LEVELS[o.level][0]], ['how', 'How to play', HOW[o.how][0]], ['len', 'How long', SHOWS[o.len][0]], ['topic', 'Subjects', (topicsFor(o.level)[o.topic] ?? EXPERT)[0]], ...(o.topic === 'own' ? [['own', 'Your subjects', mine(o).length ? `${mine(o).length} picked` : 'None yet']] : []), ['intro', 'Introduce the subjects', o.intro ? 'On' : 'Off'], ['voice', 'Hosts', VOICES[o.voice][0]]],
    many: { own: { rows: (o, shelf) => columns(o.level, 'all').filter((c) => shelfOf(c) === shelf).map((c) => [c[0], c[0], whatIs(c[0])]).sort((a, b) => a[0].localeCompare(b[0])), has: (o, v) => o.own.includes(v), head: (o) => { const n = mine(o).length, need = room(o); return `${n} picked. This show has room for ${need}${n > need ? ', so it draws from yours' : n === need ? ', so yours are the ones that come up' : ', and fills the rest with surprises'}.`; } } },
    list: (o, k, crew = 1) => (k === 'intro' ? [[true, 'On'], [false, 'Off']] : k === 'own' ? Object.entries(SHELVES).map(([i, n]) => { const L = columns(o.level, 'all').filter((c) => shelfOf(c) === i), on = L.filter((c) => o.own.includes(c[0])).length; return [i, n, `${on} of ${L.length}`, L.length]; }).filter((r) => r[3]).map((r) => r.slice(0, 3)) : k === 'len' ? ['short', 'normal', 'long'].map((i) => [i, SHOWS[i][0], SHOWS[i][1]]) : Object.entries({ how: HOW, topic: topicsFor(o.level), level: LEVELS, voice: VOICES }[k]).filter(([i]) => i !== 'pass' || crew > 1).map(([i, [n, w]]) => [i, n, k === 'level' ? heard(w, columns(i, o.topic).flatMap((c) => c[2])) : w])), put(o, k, v) { if (k !== 'own') o[k] = v; else if (v?.names) o.own = v.on ? [...new Set([...o.own, ...v.names])] : o.own.filter((n) => !v.names.includes(n)); },
    extra: (o) => ({ film: true, show: { len: o.len, how: o.how, topic: o.topic, level: o.level, voice: o.voice, intro: o.intro, ...(o.topic === 'own' ? { own: mine(o).map((c) => c[0]) } : {}) } }), ok: (o) => ['short', 'normal', 'long'].includes(o.len) && !!HOW[o.how] && (o.topic === 'own' || !!TOPICS[o.topic]) && !!LEVELS[o.level] && !!VOICES[o.voice] && typeof o.intro === 'boolean' && Array.isArray(o.own) && o.own.every((n) => typeof n === 'string'),
  },
  who: {
    start: { play: 'parlor', how: 'bird', cases: 3, chat: 45, odd: true }, rows: (o) => [['play', 'What to play', FIBS[o.play][0]], ...(o.play === 'parlor' ? [['how', 'Who acts', FHOW[o.how][0]], ['cases', 'How long', CASES[o.cases][0]], ['chat', 'Time to talk', CHAT[o.chat][0]], ['odd', 'Surprises', o.odd ? 'On' : 'Off']] : [])],
    list: (o, k) => (k === 'odd' ? [[true, 'On', 'Two fakers, wrong cards, no talking…'], [false, 'Off', 'One faker, every time']] : k === 'cases' || k === 'chat' ? Object.entries(k === 'cases' ? CASES : CHAT).map(([i, [n, w]]) => [+i, n, w]).sort((a, b) => (a[0] || 999) - (b[0] || 999)) : Object.entries({ play: FIBS, how: FHOW }[k]).map(([i, [n, w]]) => [i, n, w])), put(o, k, v) { o[k] = v; },
    extra: (o) => (o.play === 'parlor' ? { film: true, parlor: { how: o.how, cases: o.cases, chat: o.chat, odd: o.odd } } : {}), ok: (o) => !!FIBS[o.play] && !!FHOW[o.how] && !!CASES[o.cases] && !!CHAT[o.chat] && typeof o.odd === 'boolean',
  },
  kingdom: {
    start: { len: 'normal', set: 'park', level: 'hard', clock: 'full', how: 'own', voice: 'people', cats: [] },
    rows: (o, crew = 1) => { const S = kingdomSets(), pack = getPack(o.set), picked = selectedCategoriesOf(pack, o.cats); return [['level', 'How hard', LEVELS[o.level][0]], ['len', 'How long', TRIPS[o.len][0]], ...(o.level === 'expert' && !pack ? [] : [['set', 'Subjects', (S[o.set] ?? SETS.park)[0]]]), ...(pack && pack.categories.length > PACK_PICK_COUNT ? [['cats', 'Categories', picked.length === PACK_PICK_COUNT ? `${picked.length} of ${pack.categories.length} picked` : `Pick ${PACK_PICK_COUNT} of ${pack.categories.length} (${picked.length}/${PACK_PICK_COUNT})`]] : []), ['clock', 'Time for an answer', CLOCKS[o.clock][0]], ...(crew > 1 ? [['how', 'Controllers', HANDS[o.how][0]]] : []), ['voice', 'Hosts', VOICES[o.voice][0]]]; },
    many: { cats: { flat: true, max: PACK_PICK_COUNT, rows: (o) => kingdomCatRows(getPack(o.set)), has: (o, v) => selectedCategoriesOf(getPack(o.set), o.cats).includes(v), head: (o) => { const pack = getPack(o.set), picked = selectedCategoriesOf(pack, o.cats), n = picked.length, total = pack?.categories?.length ?? 0; return n === PACK_PICK_COUNT ? `${n} of ${PACK_PICK_COUNT} categories selected (${picked.join(', ')}). Ready to play!` : `${n} of ${PACK_PICK_COUNT} categories selected from ${total}. Pick ${PACK_PICK_COUNT - n} more to play.`; } } },
    list: (o, k) => (k === 'cats' ? kingdomCatRows(getPack(o.set)) : k === 'len' ? ['short', 'normal', 'long'].map((i) => [i, TRIPS[i][0], TRIPS[i][1]]) : k === 'level' ? [['easy', LEVELS.easy[0], LEVELS.easy[1]], ['hard', LEVELS.hard[0], 'Every pin you win makes your next question harder'], ['tough', LEVELS.tough[0], LEVELS.tough[1]], ['expert', LEVELS.expert[0], LEVELS.expert[1]]].map(([i, n, w]) => [i, n, getPack(o.set) ? w : heard(w, decks(o.set, i).flat().map((q) => q.row))]) : Object.entries({ set: kingdomSets(), clock: CLOCKS, how: HANDS, voice: VOICES }[k]).map(([i, [n, w]]) => [i, n, w])),
    put(o, k, v) {
      if (k === 'cats') {
        const pack = getPack(o.set), cur = selectedCategoriesOf(pack, o.cats);
        if (Array.isArray(v)) { o.cats = selectedCategoriesOf(pack, v); return; }
        if (v?.names) {
          const next = v.on ? [...cur, ...v.names.filter((n) => !cur.includes(n))] : cur.filter((n) => !v.names.includes(n));
          o.cats = selectedCategoriesOf(pack, next);
        }
        return;
      }
      o[k] = v;
      if (k === 'set') { const pack = getPack(o.set); o.cats = pack && pack.categories.length <= PACK_PICK_COUNT ? [...pack.categories] : selectedCategoriesOf(pack, o.cats); }
    },
    extra: (o) => { const pack = getPack(o.set), picked = selectedCategoriesOf(pack, o.cats), active = pack && (pack.categories.length <= PACK_PICK_COUNT || picked.length === PACK_PICK_COUNT) ? selectPackCategories(pack, picked) : pack; return { film: true, trip: { len: o.len, set: o.set, level: o.level, clock: o.clock, how: o.how, voice: o.voice, ...(active ? { pack: active } : {}) } }; },
    ok: (o) => ['short', 'normal', 'long'].includes(o.len) && !!(SETS[o.set] || getPack(o.set)) && !!LEVELS[o.level] && !!CLOCKS[o.clock] && !!HANDS[o.how] && !!VOICES[o.voice] && Array.isArray(o.cats) && o.cats.every((c) => typeof c === 'string'),
  },
  hoops: {
    start: { v: 2, size: 5, mins: 2, sides: 'mixed', home: 'stilts', away: 'croakers', control: 'team', calls: 'full', cast: 'league', level: 'pro', pack: '' },
    rows: (o) => [...(o.cast === 'none' ? [] : [['level', 'Difficulty', gradeName(cleanDials(o))]]), ['cast', 'Who plays', CASTS[o.cast][0]], ...(inLeague(o) && (rosterList().length || o.pack) ? [['pack', 'Rosters', packOf(o)?.name ?? (o.pack ? 'A file of your own' : 'The game\'s own league')]] : []), ['size', 'Players', `${o.size} on ${o.size}`], ['mins', 'Quarters', `${o.mins} minute${o.mins > 1 ? 's' : ''} each`], ['home', 'Home club', clubOfSetup(o, o.home).name], ['away', 'Away club', clubOfSetup(o, o.away).name], ['calls', 'Referee', o.calls === 'full' ? 'Calls everything' : 'Street rules']],
    /** The bigger court needs longer quarters, and the old default of one minute was stored just by looking at the card. Once only. */
    renew(o) { if (o.mins === 1) o.mins = 2; },
    /** What each row of the card can be: [[value, name, note, extras]]. */
    list: (o, k, crew = 1) => ({ level: GRADE_IDS.map((g) => [g, GRADES[g][0], GRADES[g][1]]), cast: Object.entries(CASTS).map(([id, [n, w]]) => [id, n, w, { off: id === 'none' && crew < 2 ? 'Needs two players' : '' }]), pack: rosterRows(), size: [[3, '3 on 3'], [5, '5 on 5']], mins: [[1, '1 minute each', 'Over in a flash'], [2, '2 minutes each', 'Time to run some plays'], [3, '3 minutes each'], [5, '5 minutes each', 'The long night']], home: clubRows(o), away: clubRows(o, o.home), calls: [['full', 'Calls everything'], ['street', 'Street rules']] })[k],
    /** Choosing a home club moves the other side on if it is the same one. Alike colours are fine: the visitors wear white then. */
    put(o, k, v) { o[k] = v; if (k === 'level') delete o.dials; if (k === 'home' && o.home === o.away) o.away = nextClub(o.away); },
    extra: (o) => ({ deal: { size: o.size, secs: o.mins * 60, periods: 4, sides: o.sides, clubs: [o.home, o.away], control: o.control, calls: o.calls, dials: cleanDials(o).dials } }),
    ok: (o) => [3, 5].includes(o.size) && [1, 2, 3, 5].includes(o.mins) && CLUB_IDS.includes(o.home) && CLUB_IDS.includes(o.away) && o.home !== o.away && !!CASTS[o.cast] && typeof o.pack === 'string' && (o.level === 'own' || !!GRADES[o.level]) && ['team', 'bird'].includes(o.control) && ['full', 'street'].includes(o.calls),
  },
  rollOut: {
    start: { play: 'levels', level: 0 }, rows: (o) => [['play', 'What to play', o.play === 'levels' ? 'The fifty levels' : 'A road by chance'], ...(o.play === 'levels' ? [['level', 'Level', `${o.level + 1}. ${levelOf(o.level).name}${starsOf(o.level)}`]] : [])],
    list: (o, k) => (k === 'play' ? [['levels', 'The fifty levels', 'Each one you finish opens the next'], ['race', 'A road by chance', 'A new one every time']] : Array.from({ length: LEVELS50 }, (_, n) => { const L = levelOf(n), W = WORLDS[L.world]; return [n, `${n + 1}. ${L.name}${starsOf(n)}`, jobWord(L), { see: `roll:${L.world}`, group: `${L.world + 1}. ${W.name}`, off: n > rollNow().open ? `Finish level ${n} first` : '' }]; })), put(o, k, v) { o[k] = v; },
    extra: (o) => (o.play === 'levels' ? { roll: { n: o.level } } : undefined), ok: (o) => ['levels', 'race'].includes(o.play) && Number.isInteger(o.level) && o.level >= 0 && o.level <= Math.min(LEVELS50 - 1, rollNow().open),
  },
  golf: {
    start: { holes: 'full' }, rows: (o) => [['holes', 'Course', COURSES[o.holes][0]]], list: () => Object.entries(COURSES).map(([k, [n, , holes]]) => [k, n, `${holes} holes`, { see: `golf:${k === 'back' ? 'back' : 'front'}` }]), put(o, k, v) { o[k] = v; },
    extra: (o) => ({ round: { from: COURSES[o.holes][1], holes: COURSES[o.holes][2] } }), ok: (o) => !!COURSES[o.holes],
  },
  flootball: {
    start: { what: 'game', size: 11, mins: 2, sides: 'mixed', throws: 'place', home: 'coppercreek', away: 'glimmerbay', pack: '' }, renew(o) { if (!o.pack || schoolsOf(o.pack)) [o.home, o.away] = pairOf(o).map((t) => t.id); }, rows: (o, crew = 1) => [['what', 'What to play', o.what === 'game' ? 'A whole game' : 'Overtime only'], ...(o.what === 'game' ? [['mins', 'Quarters', `${o.mins} minute${o.mins > 1 ? 's' : ''} each`]] : []), ...(schoolList().length || o.pack ? [['pack', 'Schools', schoolsOf(o.pack)?.name ?? (o.pack ? 'A file of your own' : 'The game\'s own schools')]] : []), ...pairOf(o).map((t, i) => [i ? 'away' : 'home', i ? 'Away school' : 'Home school', `${t.name} (${t.ovr})`]), ['size', 'Players', `${o.size} on ${o.size}`], ['throws', 'Throwing', THROWS[o.throws][0]], ...(crew > 1 ? [['sides', 'You play', o.sides === 'mixed' ? 'Against each other' : 'On the same team']] : [])],
    list: (o, k) => ({ what: [['game', 'A whole game', 'Four quarters, and overtime if it is level'], ['ot', 'Overtime only', 'From the 25, turn and turn about. Five minutes']], mins: [[1, '1 minute each', 'A handful of drives'], [2, '2 minutes each', 'About a quarter of an hour'], [3, '3 minutes each'], [5, '5 minutes each', 'A long afternoon'], [15, '15 minutes each', 'Exactly as long as the real thing']], pack: schoolRows(), home: schoolPicks(o), away: schoolPicks(o, pairOf(o)[0].id), throws: Object.entries(THROWS).map(([id, [n, w]]) => [id, n, w]), size: [[7, '7 on 7', 'More room, easier on the computer'], [11, '11 on 11', 'The real thing']], sides: [['mixed', 'Against each other'], ['together', 'On the same team', 'All of you against the computers']] })[k], put(o, k, v) { [o.home, o.away] = pairOf(o).map((t) => t.id); o[k] = v; [o.home, o.away] = pairOf(o).map((t) => t.id); },
    extra: (o) => ({ floot: { size: o.size, mins: o.mins, sides: o.sides, throws: o.throws, only: o.what === 'ot' ? 'ot' : '', ...(schoolsOf(o.pack) ? { teams: pairOf(o).map(({ place, nick, conf, short, rawColor, ovr, off, def }) => ({ place, nick, conf, short, color: rawColor, ovr, off, def })) } : { home: pairOf(o)[0].id, away: pairOf(o)[1].id }) } }), ok: (o) => ['game', 'ot'].includes(o.what) && !!THROWS[o.throws] && [7, 11].includes(o.size) && [1, 2, 3, 5, 15].includes(o.mins) && ['mixed', 'together'].includes(o.sides) && [o.home, o.away, o.pack].every((v) => typeof v === 'string'),
  },
  baseball: {
    start: { what: 'park', innings: 3, hit: 'zone', see: 'full', pitch: 'meter', arm: 'aim', sides: 'mixed' }, rows: (o, crew = 1) => [['what', 'What to play', o.what === 'park' ? 'The ballpark' : 'The backyard'], ...(o.what === 'park' ? [['innings', 'Innings', o.innings], ['hit', 'Hitting', HITTING[o.hit][0]], ['see', 'Pitch help at bat', SEEING[o.see][0]], ['pitch', 'Pitching', PITCHING[o.pitch][0]], ['arm', 'Throwing', THROWING[o.arm][0]], ...(crew > 1 ? [['sides', 'You play', o.sides === 'mixed' ? 'Against each other' : 'On the same team']] : [])] : [])],
    list: (o, k) => { const of = (T) => Object.entries(T).map(([id, [n, w]]) => [id, n, w]); return { what: [['park', 'The ballpark', 'Nine a side, a real field and real rules'], ['yard', 'The backyard', 'Two quick innings on a small field, a few birds a side']], innings: [[1, '1 inning'], [3, '3 innings', 'About a quarter of an hour'], [6, '6 innings'], [9, '9 innings', 'Exactly as long as the real thing']], hit: of(HITTING), see: of(SEEING), pitch: of(PITCHING), arm: of(THROWING), sides: [['mixed', 'Against each other'], ['together', 'On the same team', 'All of you against the computers']] }[k]; }, put(o, k, v) { o[k] = v; },
    extra: (o) => (o.what === 'park' ? { base: { innings: o.innings, hit: o.hit, see: o.see, pitch: o.pitch, arm: o.arm, sides: o.sides } } : {}), ok: (o) => ['park', 'yard'].includes(o.what) && [1, 3, 6, 9].includes(o.innings) && !!HITTING[o.hit] && !!SEEING[o.see] && !!PITCHING[o.pitch] && !!THROWING[o.arm] && ['mixed', 'together'].includes(o.sides),
  },
  soccer: {
    start: { what: 'game', size: 11, mins: 3, shape: '433', level: 'pens', sides: 'mixed' }, rows: (o, crew = 1) => [['what', 'What to play', o.what === 'pens' ? 'Penalty shootout' : 'A match'], ...(o.what === 'pens' ? [] : [['size', 'On the field', o.size === 7 ? 'Seven a side' : 'Eleven a side'], ['mins', 'Each half', `${o.mins} minutes`], ...(o.size === 7 ? [] : [['shape', 'Your formation', LINEUPS[o.shape].name]]), ['level', 'Level at the end', o.level === 'pens' ? 'Penalties' : 'It is a draw']]), ...(crew > 1 ? [['sides', 'You play', o.sides === 'mixed' ? 'Against each other' : 'On the same team']] : [])],
    list: (o, k) => ({ what: [['game', 'A match', 'Two halves, all the rules'], ['pens', 'Penalty shootout', 'Five kicks each, then one at a time']], size: [[11, 'Eleven a side', 'The full field'], [7, 'Seven a side', 'A smaller field, more goals']], mins: [2, 3, 4, 6, 10].map((n) => [n, `${n} minutes`, { 2: 'A quick one', 3: 'About eight minutes in all', 10: 'Bring something to eat' }[n] ?? '']), shape: ['433', '442', '352', '541'].map((i) => [i, LINEUPS[i].name, LINEUPS[i].note]), level: [['pens', 'Penalties', 'Somebody has to win'], ['draw', 'It is a draw']], sides: [['mixed', 'Against each other'], ['together', 'On the same team', 'All of you against the computers']] })[k], put(o, k, v) { o[k] = v; },
    extra: (o) => ({ pitch: { what: o.what, size: o.size, mins: o.mins, shape: o.shape, level: o.level, sides: o.sides } }), ok: (o) => ['game', 'pens'].includes(o.what) && [7, 11].includes(o.size) && [2, 3, 4, 6, 10].includes(o.mins) && ['433', '442', '352', '541'].includes(o.shape) && ['pens', 'draw'].includes(o.level) && ['mixed', 'together'].includes(o.sides),
  },
  tennis: {
    start: { len: 'short', court: 'any', two: 'pairs', wild: true, sides: 'mixed' }, rows: (o, crew = 1) => [['len', 'Match', TENNIS_LEN[o.len].name], ['court', 'Court', o.court === 'any' ? 'Surprise me' : TENNIS_COURTS[o.court].name], ['two', 'On court', o.two === 'pairs' ? 'In pairs' : 'One against one'], ['wild', 'Hot shots', o.wild ? 'On' : 'Off'], ...(crew > 1 ? [['sides', 'You play', o.sides === 'mixed' ? 'Against each other' : 'On the same team']] : [])],
    list: (o, k) => ({ len: Object.entries(TENNIS_LEN).map(([i, L]) => [i, L.name, { quick: 'Two minutes', short: 'Four points a game, like the real thing', set: 'Six games. Sit down for this one' }[i] ?? '']), court: [['any', 'Surprise me'], ...Object.entries(TENNIS_COURTS).map(([i, C]) => [i, C.name, C.note])], two: [['pairs', 'In pairs', 'Two against two when there are birds enough'], ['one', 'One against one', 'With more birds, the others wait on the bench and come on in turn']], wild: [[true, 'On', 'A gauge, hot shots and the Grand Squawk'], [false, 'Off', 'Only the five shots']], sides: [['mixed', 'Against each other'], ['together', 'On the same team', 'All of you against the computers']] })[k], put(o, k, v) { o[k] = v; },
    extra: (o) => ({ tennis: { len: o.len, wild: o.wild, two: o.two === 'pairs', together: o.sides === 'together', ...(o.court === 'any' ? {} : { court: o.court }) } }), ok: (o) => !!TENNIS_LEN[o.len] && (o.court === 'any' || !!TENNIS_COURTS[o.court]) && ['pairs', 'one'].includes(o.two) && typeof o.wild === 'boolean' && ['mixed', 'together'].includes(o.sides),
  },
  decathlon: {
    start: { plan: 'all' }, rows: (o) => [['plan', 'Events', PROGRAMMES[o.plan][0]]], list: () => Object.entries(PROGRAMMES).map(([k, [n, w]]) => [k, n, w, { see: `deca:${k}` }]), put(o, k, v) { o[k] = v; },
    extra: (o) => ({ list: listFor(o.plan) }), ok: (o) => !!PROGRAMMES[o.plan],
  },
};
/** The player's own choices for one sport, or a fresh start if what was stored makes no sense. P: where they are kept. */
export function setupOf(P, id) { const S = SETUPS[id]; if (!S) return null; const old = P[id] && !P[id].v, o = (P[id] = { ...S.start, ...P[id] }); if (old) S.renew?.(o); if (!S.ok(o)) P[id] = { ...S.start }; return P[id]; }
/** The rows of the card. act: the name of the click handler, which gets the row's key. */
export const setupRows = (P, id, crew, act = 'deal', skip = []) => (SETUPS[id] ? SETUPS[id].rows(setupOf(P, id), crew).filter(([k]) => !skip.includes(k)).map(([k, n, v]) => optRow(n, v, act, k, SETUPS[id].list(P[id], k, crew).length < 3)).join('') : '');
/** One row of the card as a list to choose from, for pickOne. */
export const setupPick = (P, id, k, crew) => ({ title: [...SETUPS[id].rows(setupOf(P, id), crew), ...SETUPS[id].rows({ ...SETUPS[id].start }, crew)].find((q) => q[0] === k)[1], rows: () => SETUPS[id].list(setupOf(P, id), k, crew), many: SETUPS[id].many?.[k] && { flat: !!SETUPS[id].many[k].flat, max: SETUPS[id].many[k].max ?? 0, rows: (shelf) => SETUPS[id].many[k].rows(setupOf(P, id), shelf), has: (v) => SETUPS[id].many[k].has(setupOf(P, id), v), head: () => SETUPS[id].many[k].head(setupOf(P, id)) }, now: () => setupOf(P, id)[k], set: (v) => SETUPS[id].put(setupOf(P, id), k, v) });
/** What the player asked for, for whichever game is about to start alone. */
export const armsOf = (P, id) => (SETUPS[id] ? { ...setupOf(P, id) } : id === 'ops' || id === 'royale' ? { ...P[id] } : undefined);
/** Box scores and scorecards on a results card. */
export const sheetHTML = (sim, esc) => (sim.game.sheet?.(sim) ?? []).map((T) => `<h3>${esc(T.title)}</h3><div class="scroll"><table class="sheet"><tr>${T.heads.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${T.rows.map((r) => `<tr class="${r.me ? 'me' : ''}">${r.cells.map((c, i) => `<td${r.colors?.[i] ? ` style="color:${r.colors[i]}"` : ''}>${esc(`${c}`)}</td>`).join('')}</tr>`).join('')}</table></div>`).join('');
