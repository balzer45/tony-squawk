// Season mode on a LAN. Everybody plays for one club, or runs a club of their own. The host's computer keeps the league and moves it on from day to day; the others see the
// same office, may look behind every door, give orders for their own club (the host carries them out) and can send ideas for trades. A match is an ordinary LAN match with the season's line-ups.
import { LEVELS } from '../party/cup.js';
import { levelRows } from '../party/menu.js';
import { createSeason } from '../party/seasonMenu.js';
import { randomSeedName } from '../core/rng.js';
import { text } from './crew.js';

export function createClub(ctx, net) {
  let on = false, boss = '', back = null, folk = []; const P = net.prefs, host = () => net.role() === 'host', level = { name: () => LEVELS[level.now()].name, rows: () => levelRows('A season needs other clubs'), now: () => (LEVELS[P.level].off ? 1 : P.level), set: (v) => { P.level = v; ctx.savePrefs(); } };
  const spread = (S, folk) => { if (on && host()) net.say('*', { t: 'club', league: S, boss: net.seats()[0].name, folk }); }, away = () => { if (host()) { on = false; net.update(); } net.lobby(); };
  const season = createSeason({ ...ctx, humans: () => net.people(), level, home: 'Back to the LAN room', leave: away, spread, watch: () => (host() ? '' : boss), me: () => net.me(), order: (q) => net.tell({ t: 'order', ...q }), suggest: (q) => net.tell({ t: 'idea', ...q }),
    scene() { ctx.state('menu'); ctx.lineup(net.seats().map((p) => ({ ...p.look, gear: { ...p.up } }))); },
    kick(job) {
      let hs = []; const begin = (folk) => { const M = job.field(hs, LEVELS[level.now()].skill, folk); net.run({ kind: 'party', season: true, id: 'hoops', extra: { deal: M.deal }, seed: `${randomSeedName()}/0`, skill: LEVELS[level.now()].skill, level: level.now(), entrants: M.birds }); }, make = () => { hs = net.people(); return job.sides(hs, (i) => net.keptSide(hs[i])); }; if (job.alone && net.people().length < 2) { const V = make(); return begin(V.folk); } net.askSides({ back: () => { season.office(); }, make, start: begin });
    } });
  const idList = (a) => (Array.isArray(a) ? a : []).slice(0, 6).map((x) => text(x, 12));
  return {
    get on() { return on; }, get boss() { return boss; }, season,
    open(what) { on = true; net.update(); season.open(what === 'career' ? 'career' : 'season'); },
    crowd() { if (on && host()) season.crowd(); }, off() { on = false; boss = ''; back = null; }, look: () => { if (back) season.heard(back, false, folk); },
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
