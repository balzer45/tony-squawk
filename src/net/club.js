// Season mode on a LAN. Everybody plays for one club, or runs a club of their own. The host's computer keeps the league and moves it on from day to day; the others see the
// same office, may look behind every door, give orders for their own club (the host carries them out) and can send ideas for trades. A match is an ordinary LAN match with the season's line-ups.
import { brains } from '../party/hoopsSliders.js';
import { createSeason } from '../party/seasonMenu.js';
import { createSport } from '../party/sportMenu.js';
import { SPORTS, sportOf } from '../party/sportKinds.js';
import { createChamp } from '../motor/champMenu.js';
import { createTour } from '../party/tourMenu.js';
import { TOURS, tourOf } from '../party/tourKinds.js';
import { levelFor } from '../party/sportLeague.js';
import { LEVELS, partsFitted } from '../party/cup.js';
import { setupOf } from '../party/setups.js';
import { randomSeedName } from '../core/rng.js';
import { text } from './crew.js';

export function createClub(ctx0, net) {
  const ctx = { ...ctx0, folk: { save: () => (net.role() === 'host' ? ctx0.mine?.() ?? null : null), persist: () => ctx0.persist?.() } };
  let on = false, boss = '', back = null, folk = []; const host = () => net.role() === 'host', level = net.court;
  const spread = (S, folk) => { if (on && host()) net.say('*', { t: 'club', league: S, boss: net.seats()[0].name, folk }); }, away = () => { if (host()) { on = false; net.update(); } net.lobby(); };
  const season = createSeason({ ...ctx, humans: () => net.people(), level, home: 'Back to the LAN room', leave: away, spread, watch: () => (host() ? '' : boss), me: () => net.me(), order: (q) => net.tell({ t: 'order', ...q }), suggest: (q) => net.tell({ t: 'idea', ...q }),
    scene() { ctx.state('menu'); ctx.lineup(net.seats().map((p) => ({ ...p.look, gear: { ...p.up } }))); },
    kick(job) {
      let hs = []; const begin = (folk) => { const D = level.dials(), M = job.field(hs, brains(D), folk); M.deal.dials = D; net.run({ kind: 'party', season: true, id: 'hoops', extra: { deal: M.deal }, seed: `${randomSeedName()}/0`, skill: brains(D), level: level.worth(), entrants: M.birds }); }, make = () => { hs = net.people(); return job.sides(hs, (i) => net.keptSide(hs[i])); }; if (job.alone && net.people().length < 2) { const V = make(); return begin(V.folk); } net.askSides({ back: () => { season.office(); }, make, start: begin });
    } });
  // The other sports. The office stays on the host's screen, and the others wait in the room and come along to every match.
  const sports = {}; let at = null; const quit = () => { at = null; net.lobby(); net.update(); }, usual = () => (LEVELS[net.prefs.level].off ? 1 : net.prefs.level);
  const sportFor = (id) => (sports[id] ??= (id === 'formula' ? createChamp : tourOf(id) ? createTour : createSport)({ ...ctx, humans: () => net.people().map((h) => ({ ...h, level: levelFor(partsFitted({ upgrades: h.up ?? {} })) })), home: 'Back to the LAN room', leave: quit, levels: LEVELS.filter((l) => !l.off).map((l, i) => [i, l.name, '']), level: usual,
    scene() { ctx.state('menu'); ctx.lineup(net.seats().map((p) => ({ ...p.look, gear: { ...p.up } }))); },
    kick(job) {
      let hs = []; const skill = LEVELS[job.level].skill, make = () => { hs = net.people(); return job.sides(hs, (i) => net.keptSide(hs[i])); }, begin = (folk) => { const M = job.field(hs, skill, folk); net.run({ kind: 'party', season: true, id, extra: job.extra(M, setupOf(net.prefs, id)), seed: `${randomSeedName()}/0`, skill, level: job.level, entrants: M.birds }); };
      if (job.direct) { hs = net.people(); return begin(null); } if (job.alone && net.people().length < 2) return begin(make().folk); net.askSides({ back: () => sportFor(id).office(), make, start: begin });
    } }, tourOf(id) ?? sportOf(id)));
  const idList = (a) => (Array.isArray(a) ? a : []).slice(0, 6).map((x) => text(x, 12));
  return {
    get on() { return on; }, get boss() { return boss; }, get season() { return at ? sportFor(at) : season; }, /** What the others read in the room while the host sits in an office. */ get office() { return !at ? '' : at === 'formula' ? 'Formula Flamingo, the championship' : tourOf(at) ? `${TOURS[tourOf(at)].name}, the tour` : `${SPORTS[sportOf(at)].name}, the league`; },
    open(what, id = 'hoops') { if (id !== 'hoops') { at = id; net.update(); return sportFor(id).open(what); } at = null; on = true; net.update(); season.open(what === 'career' ? 'career' : 'season'); },
    crowd() { if (at) return sportFor(at).crowd(); if (on && host()) season.crowd(); }, off() { on = false; at = null; boss = ''; back = null; }, look: () => { if (back) season.heard(back, false, folk); },
    /** From another computer: an idea for a trade. */
    idea(who = 'Somebody', m) { const foe = text(m.foe, 20); if (on) season.idea({ who, foe, give: idList(m.give), get: idList(m.get) }); },
    /** From another computer: an order for the club it runs. */
    order(id, m) { if (on) season.order(id, m); },
    /** At the others: news from the office. It comes up by itself in the room, and never in the middle of a match. */
    heard(m) { const first = !boss; boss = text(m.boss, 30) || 'The host'; back = m.league; folk = (Array.isArray(m.folk) ? m.folk : []).slice(0, 8).map((p) => ({ id: text(p?.id, 12), name: text(p?.name, 30), club: text(p?.club, 20), peer: +p?.peer || 0 })); on = true; const at = ctx.stateIs('menu') ? ctx.screen() : ''; season.heard(back, !(first && at === 'lan-room'), folk); },
    /** The host shut the office. */
    shut() { if (!on || host()) return; on = false; boss = ''; back = null; if (ctx.stateIs('menu') && `${ctx.screen()}`.startsWith('season-')) net.lobby(); },
  };
}
