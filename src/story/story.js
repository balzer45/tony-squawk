// Decides which scene plays when. Pure functions over a save: what has happened on the track says what is due, so a closed game never loses a scene.
import { yule } from '../core/season.js';
import { BOSS, CAST } from './cast.js';
import { CHAPTERS, RADIO, SCENES, WHY } from './script.js';
import { AFTER, RECAP, TELLER, before, roleOf } from './guide.js';
import { newStory } from './state.js';
import { ATLAS_AFTER, ATLAS_BEFORE, ATLAS_SCENES, gridLine } from './atlas.js';
import { ATLAS, FINAL, SHEETS, atlasOpen, flat, nextRun, passed, sheetOf, sheetOpen, tried } from '../game/atlas.js';
import { LEAGUES, cupsPassed, eventOpen, findEvent, leagueOpen, record } from '../game/Campaign.js';
import { CAMPAIGN } from '../core/data.js';

const TYPES = ['drift', 'elimination', 'rally'], REVEAL = 'world.radio';
export const arrival = (li) => (li ? `${LEAGUES[li].id}.arrive` : 'prologue');
const beaten = (save, li) => !!record(save, LEAGUES[li].events.at(-1).id).won;
const evOf = (li, type) => LEAGUES[li].events.find((e) => e.type === type);
/** Did you do well enough in a side event for its scene? Knockouts and drift trials have to be won, a rally needs the podium. */
const shone = (save, li, type) => { const r = record(save, evOf(li, type).id); return type === 'rally' ? !!r.best && r.best <= 3 : !!r.won; };

/** Every scene of a chapter in story order, with the test for whether the race results have earned it. main: the plot does not work without it. */
export function chapterScenes(li) {
  const id = LEAGUES[li].id, out = [{ id: arrival(li), main: true, earned: (s) => leagueOpen(s, li), name: li ? 'Arrival' : 'How it starts' }];
  if (id === 'lagoon') out.push({ id: 'lagoon.nana', main: true, earned: (s) => leagueOpen(s, li), name: 'Nana tells' });
  out.push({ id: `${id}.cup1`, earned: (s) => cupsPassed(s, LEAGUES[li]) >= 1, name: 'First podium' }, { id: `${id}.cup2`, main: true, earned: (s) => cupsPassed(s, LEAGUES[li]) >= 2, name: 'Second podium' }, { id: `${id}.cup3`, earned: (s) => cupsPassed(s, LEAGUES[li]) >= 3, name: 'Third podium' });
  for (const t of TYPES) if (evOf(li, t)) out.push({ id: `${id}.${t}`, earned: (s) => shone(s, li, t), name: evOf(li, t).name });
  out.push({ id: `${id}.boss.won`, main: true, earned: (s) => beaten(s, li), name: `${CAST[BOSS[id]].short}, beaten` });
  if (id === 'world') out.push({ id: REVEAL, main: true, earned: (s) => beaten(s, li), name: 'Reedmouth, 2 a.m.' });
  if (id === 'apex') out.push({ id: 'epilogue', main: true, earned: (s) => beaten(s, li), name: 'Morning' }, { id: 'ticket', main: true, earned: (s) => beaten(s, li), name: 'Lost property' });
  if (id === 'edge') out.push({ id: 'finish', main: true, earned: (s) => beaten(s, li), name: 'The finish line' }, { id: 'homecoming', main: true, earned: (s) => beaten(s, li), name: 'Supper' });
  return out;
}
const ALL = LEAGUES.map((_, li) => chapterScenes(li));
/** The quest after the story, in order: hello, and for every sheet a scene after two of its runs and one after its duel. Crumple's start line scenes come from beforeRace. */
const QUEST = [{ id: 'atlas.start', earned: atlasOpen }, ...SHEETS.flatMap((_, k) => [{ id: `atlas.${k + 1}.mid`, earned: (s) => sheetOpen(s, k) && tried(s, k) >= 2 }, { id: `atlas.${k + 1}.won`, earned: (s) => flat(s, k) }]), { id: 'atlas.final.won', earned: (s) => passed(s, FINAL) }];

export const seen = (save, id) => !!save.story?.seen[id];
export const markSeen = (save, id) => { (save.story ??= newStory()).seen[id] = 1; };

/** A save from before there was a story, with races already won. It gets asked whether to catch up. */
export const needsCatchUp = (save) => !save.story && Object.values(save.events).some((e) => e?.best || e?.won);
export const backlog = (save) => ALL.flatMap((list, li) => (leagueOpen(save, li) ? list.filter((x) => x.main && x.earned(save)).map((x) => x.id) : []));
export function catchUp(save) { save.story = newStory(); ALL.forEach((list, li) => { for (const x of list) if (x.earned(save)) markSeen(save, x.id); if (beaten(save, li)) markSeen(save, `${LEAGUES[li].id}.boss.pre`); }); }

/** Scenes to play now, in order. The arrival in a new league waits until you travel there. */
export function due(save) {
  const out = []; for (const [li, list] of ALL.entries()) { if (!leagueOpen(save, li)) break; for (const x of list) if (!seen(save, x.id) && x.earned(save) && (!li || seen(save, arrival(li))) && !(isEarlier(save, x.id) && !x.main)) out.push(x.id); }
  if (seen(save, 'homecoming')) for (const x of QUEST) if (!seen(save, x.id) && x.earned(save)) out.push(x.id);
  const p = save.story?.pending; if (p && Object.hasOwn(SCENES, p)) out.push(p); return out;
}
/** Side scenes earned after their chapter was over. They would only interrupt the next one, so they go straight into the codec. Marks them and returns their names. */
export function tuckAway(save) { const out = []; ALL.forEach((list, li) => { if (leagueOpen(save, li)) for (const x of list) if (!x.main && !seen(save, x.id) && x.earned(save) && isEarlier(save, x.id)) out.push(x); }); for (const x of out) markSeen(save, x.id); return out.map((x) => x.name); }
/** Is this scene of a chapter whose boss has already been beaten? */
export const isEarlier = (save, id) => { const [k, part] = id.split('.'), li = LEAGUES.findIndex((l) => l.id === k); return li >= 0 && !!part && part !== 'boss' && id !== REVEAL && id !== 'lagoon.nana' && part !== 'arrive' && beaten(save, li) && seen(save, `${k}.boss.won`); };
/** What plays before the next race of the active event starts. */
export function beforeRace(save) { const at = save.active && findEvent(save.active.id); if (!at) return []; const out = []; if (at.league === ATLAS) return (at.ev.kind === 'duel' ? [`atlas.${sheetOf(at.ev.id) + 1}.duel`] : at.ev === FINAL ? ['atlas.final.pre'] : []).filter((x) => !seen(save, x)); if (!seen(save, arrival(at.li))) out.push(arrival(at.li), ...(at.league.id === 'lagoon' ? ['lagoon.nana'] : [])); if (at.ev.type === 'boss' && !beaten(save, at.li)) out.push(`${at.league.id}.boss.pre`); return out.filter((x) => !seen(save, x)); }

/** Call once an event's race has been written to the save. */
export function afterRace(save, id, out) {
  if (!out.eventDone) return; const st = (save.story ??= newStory()), { li, ev, league } = findEvent(id), lost = `${league.id}.boss.lost`;
  if (ev.kind === 'duel' && !out.won && !st.seen['atlas.lost']) st.pending = 'atlas.lost';
  if (ev.type === 'boss') { if (!out.won && !beaten(save, li) && !st.seen[lost]) st.pending = lost; }
}
/** At Christmas: a little scene for every hangout you have reached, the newest first, each once a year. They wait on the race board as presents and never start by themselves. */
export function presents(save, now = new Date()) {
  if (!yule() || !save.story) return []; const y = now.getMonth() ? now.getFullYear() : now.getFullYear() - 1, N = save.story.noel, told = N?.y === y ? N.told : [];
  return LEAGUES.map((L, li) => [`xmas.${L.id}`, li]).filter(([id, li]) => !told.includes(id) && leagueOpen(save, li) && seen(save, arrival(li)) && (li < LEAGUES.length - 1 || beaten(save, li))).map(([id]) => id).reverse();
}
/** Opens the next present. Returns its scene, or null. */
export function unwrap(save, now = new Date()) { const id = presents(save, now)[0] ?? null, y = now.getMonth() ? now.getFullYear() : now.getFullYear() - 1; if (!id) return null; if (save.story.noel?.y !== y) save.story.noel = { y, told: [] }; save.story.noel.told.push(id); return id; }
/** Your buddy comes over on the night before a big race, in these chapters. Not in the marsh, where Pickles is stuck in Joan's garage, and not while the world is gray. */
export const NIGHTS = [2, 3, 5, 7];
export function cribWaiting(save) { const li = LEAGUES.findIndex((_, i) => !beaten(save, i)); return !!save.story && !save.active && NIGHTS.includes(li) && (save.story.night ?? -1) < li && seen(save, arrival(li)) && eventOpen(save, LEAGUES[li].events.at(-1).id); }
export const cribScene = (save) => (seen(save, 'crib.in') ? 'crib.again' : 'crib.in');
/** The match is over, or was turned down. Your buddy will be back in a later chapter. Returns the scene that follows, if any. */
export function cribDone(save) { const st = save.story, first = !seen(save, 'crib.clue') && !seen(save, 'crib.known'); st.night = LEAGUES.findIndex((_, i) => !beaten(save, i)); return first ? (seen(save, REVEAL) ? 'crib.known' : 'crib.clue') : null; }

// ---------- what to do next
/** The one thing the story wants from you now: { act: 'travel' | 'resume' | 'event' | 'done', id, title, why }. */
export function nextStep(save) {
  if (save.active) { const { ev } = findEvent(save.active.id); return { act: 'resume', id: ev.id, title: ev.type === 'cup' ? `${ev.name}, race ${save.active.race + 1} of ${ev.races.length}` : ev.name, why: WHY[ev.id] }; }
  const li = LEAGUES.findIndex((_, i) => !beaten(save, i));
  if (li < 0) return { act: 'done', title: 'Everybody is home', why: 'Every track is yours to run again, just for the joy of it.' };
  const L = LEAGUES[li], boss = L.events.at(-1); if (li && !seen(save, arrival(li))) return { act: 'travel', li, id: arrival(li), title: `Travel to ${CHAPTERS[li].place}`, why: CHAPTERS[li].hook };
  if (eventOpen(save, boss.id)) return { act: 'event', id: boss.id, title: boss.name, why: WHY[boss.id] };
  const cup = L.events.find((e) => { const r = record(save, e.id); return e.type === 'cup' && !(r.best && r.best <= CAMPAIGN.unlock.cupPodium); }); return { act: 'event', id: cup.id, title: cup.name, why: WHY[cup.id] };
}
/** The words under a run on the quest's map. */
export const whyOf = (id) => WHY[id];
/** Marguerite's quest is never in the way of the story: the race board shows this beside the pointer. The next run, or null. */
export const questStep = (save) => { const ev = nextRun(save); return ev && { id: ev.id, title: ev.name, why: WHY[ev.id] }; };
/** The chapter's goal and how far along it is. */
export function goalOf(save, li) { const n = Math.min(CAMPAIGN.unlock.cupsForBoss, cupsPassed(save, LEAGUES[li])); return beaten(save, li) ? CHAPTERS[li].done : n < CAMPAIGN.unlock.cupsForBoss ? `Finish on ${CAMPAIGN.unlock.cupsForBoss} cup podiums (${n} so far), then beat ${CAST[BOSS[LEAGUES[li].id]].name}.` : `Beat ${CAST[BOSS[LEAGUES[li].id]].name}.`; }

// ---------- who is in it
/** The buddy is player 2 whenever there is one. */
export const crewOf = (save) => ({ p1: save.players[0], buddy: save.crew > 1 ? save.players[1] : { name: CAST.pickles.name, look: CAST.pickles.look }, p3: save.crew > 2 ? save.players[2] : null, p4: save.crew > 3 ? save.players[3] : null, ...Object.fromEntries(save.players.slice(4, save.crew).map((p, i) => [`p${i + 5}`, p])) });
export const fill = (save, text) => { const c = crewOf(save); return text.replace(/\{rival\}/g, () => { const li = LEAGUES.findIndex((_, i) => !beaten(save, i)); return li < 0 ? 'the best' : CAST[BOSS[LEAGUES[li].id]].name; }).replace(/\{(p1|buddy|p3|p4)\}/g, (_, k) => c[k]?.name ?? ''); };
/** Name on the dialogue box. Once you know who Al is, everybody calls him Tony. */
export function nameOf(save, who) {
  const c = crewOf(save); if (who in c) return c[who]?.name ?? ''; if (who === 'narrator') return ''; const known = seen(save, REVEAL);
  if (who === 'radio') return known ? 'Tony, on the radio' : 'Al Batross, on the radio'; if (who === 'al' && known) return CAST.tony.name; if (who === 'chick' && seen(save, 'ticket')) return 'Sunny'; return CAST[who].name;
}
/** The lines of a scene for this crew and these choices, in order. A question keeps its answers. */
export const linesOf = (save, id) => SCENES[id].lines.filter((l) => { const o = Array.isArray(l) ? l[2] ?? {} : l; return (!o.crew || save.crew >= o.crew) && (!o.solo || save.crew === 1) && (!o.if || save.story?.picks[o.if[0]] === o.if[1]); });

/** The same lines with a word from the storyteller before and after: where you are and why, and what it meant. He says it to the player. */
export const toldOf = (save, id) => { if (Object.hasOwn(ATLAS_SCENES, id)) { const b = ATLAS_BEFORE[id], a = ATLAS_AFTER[id]; return [['wayward', b[1], { cam: 'wide', aside: b[0] }], ...linesOf(save, id), ...(a ? [['wayward', a, { cam: 'wide', aside: 'What comes next' }]] : [])]; } const b = before(id), a = AFTER[id]; return [...(b ? [[TELLER, b[1], { cam: 'wide', as: b[0], card: true, hey: id === 'prologue' }]] : []), ...linesOf(save, id), ...(a ? [[TELLER, a, { cam: 'wide', as: 'What this means', card: true }]] : [])]; };
/** Who that is, in a few words. */
export const roleIn = (save, who) => roleOf((id) => seen(save, id), who);
/** The story so far: every finished chapter, and what you are after now. */
export const recap = (save) => LEAGUES.flatMap((_, li) => (beaten(save, li) ? [{ title: CHAPTERS[li].title, text: fill(save, RECAP[li]) }] : []));

/** Who has the word on the grid: Al, or Marguerite on the runs of her own map. */
export const gridVoice = (save) => (save.active && findEvent(save.active.id).league === ATLAS ? 'wayward' : 'radio');
/** A word from the radio while the grid lines up. Never the same one twice running. */
export function radioRaw(save) { const a = save.active; if (!a) return null; const { league, li, ev } = findEvent(a.id); if (league === ATLAS) return gridLine(ev.kind, a.run); const list = RADIO[league.id].filter((t) => li < 4 || seen(save, REVEAL) || !t.startsWith('Tony here')); const n = a.run * 5 + a.race + LEAGUES[li].events.findIndex((e) => e.id === a.id) * 3; return list[n % list.length]; }
export const radioLine = (save) => { const t = radioRaw(save); return t && fill(save, t); };

/** The codec: every scene that has played, chapter by chapter in story order. What has not played is left out completely, with no gaps, names or totals to give anything away. */
export function album(save) {
  const pages = LEAGUES.map((L, li) => { const list = ALL[li].slice(), boss = CAST[BOSS[L.id]].short, at = list.findIndex((x) => x.id === `${L.id}.boss.won`); list.splice(at, 0, { id: `${L.id}.boss.pre`, name: 'On the start line' }, { id: `${L.id}.boss.lost`, name: `${boss} wins one` }); return { li, title: CHAPTERS[li].title, place: CHAPTERS[li].place, scenes: list }; });
  const old = [['tour.meet', 'The bird with the map'], ['motel.tour', 'The first page'], ['front.tour', 'A sack of mail'], ['city.tour', 'Seams in the dark'], ['light.tour', 'The crease'], ['edge.tour', 'Flat as a pancake']]; pages.push({ li: -1, title: 'The Grand Tour', place: '', scenes: [...old.map(([id, name]) => ({ id, name })), ...Object.keys(ATLAS_SCENES).map((id) => ({ id, name: SCENES[id].title }))] });
  pages.push({ li: -1, title: 'Christmas', place: '', scenes: LEAGUES.map((L) => ({ id: `xmas.${L.id}`, name: SCENES[`xmas.${L.id}`].title })) });
  pages.push({ li: -1, title: 'Your place, late', place: '', scenes: [{ id: 'crib.in', name: 'A game in the post' }, { id: 'crib.clue', name: 'High scores' }, { id: 'crib.known', name: 'High scores' }, { id: 'crib.again', name: 'The rematch' }] });
  return pages.map((p) => ({ ...p, scenes: p.scenes.filter((x) => Object.hasOwn(SCENES, x.id) && seen(save, x.id)).map(({ id, name }) => ({ id, name })) })).filter((p) => p.scenes.length);
}
