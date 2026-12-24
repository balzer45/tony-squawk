// Season mode on a LAN. Everybody in the room plays for one club. The host's computer keeps the league and runs the club; the others see the same office,
// may look behind every door, and can send ideas for trades. A match is an ordinary LAN match with the season's line-ups.
import { LEVELS } from '../party/cup.js';
import { levelRows } from '../party/menu.js';
import { createSeason } from '../party/seasonMenu.js';
import { CLUB_IDS } from '../party/hoopsTeams.js';
import { entrantsFor } from '../party/season.js';
import { randomSeedName } from '../core/rng.js';
import { text } from './crew.js';

export const MOST = 5;                                     // a club has five places on the court
export function createClub(ctx, net) {
  let on = false, boss = '', back = null; const P = net.prefs, host = () => net.role() === 'host', level = { name: () => LEVELS[level.now()].name, rows: () => levelRows('A season needs other clubs'), now: () => (LEVELS[P.level].off ? 1 : P.level), set: (v) => { P.level = v; ctx.savePrefs(); } };
  const spread = (S) => { if (on && host()) net.say('*', { t: 'club', league: S, boss: net.seats()[0].name }); }, away = () => { if (host()) { on = false; net.update(); } net.lobby(); };
  const season = createSeason({ ...ctx, humans: () => net.people(), level, home: 'Back to the LAN room', leave: away, spread, watch: () => (host() ? '' : boss), suggest: (q) => net.tell({ t: 'idea', ...q }),
    scene() { ctx.state('menu'); ctx.lineup(net.seats().map((p) => ({ ...p.look, gear: { ...p.up } }))); },
    kick(S) { const M = entrantsFor(S, net.people(), LEVELS[level.now()].skill); net.run({ kind: 'party', season: true, id: 'hoops', extra: { deal: M.deal }, seed: `${randomSeedName()}/0`, skill: LEVELS[level.now()].skill, level: level.now(), entrants: M.birds }); } });
  const idList = (a) => (Array.isArray(a) ? a : []).slice(0, 6).map((x) => text(x, 12));
  return {
    get on() { return on; }, get boss() { return boss; }, season,
    open() { if (net.seats().length > MOST) return ctx.toast(`A club has ${MOST} places on the court, so a season takes up to ${MOST} players.`); on = true; net.update(); season.open(); },
    crowd() { if (on && host()) season.crowd(); }, off() { on = false; boss = ''; back = null; }, look: () => { if (back) season.heard(back); },
    /** From another computer: an idea for a trade. */
    idea(who = 'Somebody', m) { const foe = text(m.foe, 20); if (on && CLUB_IDS.includes(foe)) season.idea({ who, foe, give: idList(m.give), get: idList(m.get) }); },
    /** At the others: news from the office. It comes up by itself in the room, and never in the middle of a match. */
    heard(m) { const first = !boss; boss = text(m.boss, 30) || 'The host'; back = m.league; on = true; const at = ctx.stateIs('menu') ? ctx.screen() : ''; season.heard(back, !(at === 'season-office' || (first && at === 'lan-room'))); },
    /** The host shut the office. */
    shut() { if (!on || host()) return; on = false; boss = ''; back = null; if (ctx.stateIs('menu') && `${ctx.screen()}`.startsWith('season-')) net.lobby(); },
  };
}
