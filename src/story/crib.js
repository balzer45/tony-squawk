// The night your buddy brings over a video game: a real Beak Ops match in the middle of the campaign, everybody on your sofa on one side.
import { CAST } from './cast.js';
import * as S from './story.js';
import { GAMES } from '../party/games.js';
import { PartySession } from '../party/PartySession.js';
import { TEAM_NAMES } from '../party/teams.js';
import { controlsTable } from '../party/menu.js';
import { createLoadouts } from '../party/loadout.js';
import { padWords } from '../input/pads.js';
import { finishGame, lineup, newCup, nextGame } from '../party/cup.js';

/** Six against six. The sofa shares a team; a lone player gets Pickles beside them. Returns { cup, field }. */
export function cribMatch(save) {
  const cup = newCup(save, { players: save.crew, level: 1, own: true, arms: { mode: 'tdm', map: 'estate', twist: 'none' } }, ['ops'], `CRIB-${save.story.night}-${Object.keys(save.story.seen).length}`), all = lineup(save, cup), us = all.filter((e) => e.human >= 0), them = all.filter((e) => e.human < 0);
  if (us.length > 6) return { cup, field: us.concat(them) };                    // too many for one sofa: a LAN splits them, computer by computer
  if (us.length === 1) us.push({ ...them.shift(), name: CAST.pickles.name, look: { ...CAST.pickles.look, gear: { ...us[0].look.gear } }, mods: us[0].mods, skill: 0.72, key: 'PICKLES' });
  const half = all.length / 2, home = [...us, ...them.splice(0, half - us.length)]; return { cup, field: home.flatMap((e, i) => [e, them[i]]) };
}

export function createCrib(ctx) {
  const { show, hide, btn, esc, money, audio, hud, kit, padText, story } = ctx, loadouts = createLoadouts({ ...ctx, save: ctx.mine }); let match = null; const save = () => ctx.save();
  const leave = () => { match = null; const after = S.cribDone(save()); ctx.persist(); story.play(after ? [after] : [], ctx.campaign); };
  const open = () => story.play([S.cribScene(save())], () => (ctx.link() ? ctx.link().offer() : rules()));
  function rules() {
    match = cribMatch(save()); ctx.crew(save().crew); const g = nextGame(match.cup); ctx.setSession(new PartySession(g.id, match.field, { seed: g.seed, skill: g.skill, extra: g.extra }, kit)); page();
  }
  function page() {
    ctx.state('menu'); const L = ctx.link(), n = L ? L.here : save().crew, mates = save().crew > 6 ? 'Computers are split between the teams' : save().crew > 1 ? 'Everybody on the sofa plays on the same team' : `${CAST.pickles.name} plays on your team`;
    show(() => [`<section class="card mid tall"><h2>Beak Ops</h2><p>One match, five minutes. ${mates}. Most kills wins, and you keep the prize money.</p><div class="stack">${btn('Play', 'play', undefined, 'main')}${btn('Loadouts and attachments', 'kits', undefined, 'alt')}${btn('Not tonight', 'back')}</div><p>Three kills in one life earn a killstreak. When it says ready, press ${kit.input.families().map((f) => padWords('L1', f)).join(' or ')}, or F or / on the keyboard.</p><h3>Controls</h3>${controlsTable('ops', kit.input.families())}<p class="pads">${padText()}</p>${btn('Controllers', 'seats')}</section>`, { play: () => (L ? L.want('yes') : play()), kits: () => loadouts.open(0, n, L ? page : rules), back: () => (L ? L.want('no') : leave()), seats: () => ctx.seats(page) }], 'crib');
  }
  function play() { hide(); document.activeElement?.blur(); hud.msg = []; audio.nextSong('thrash'); hud.tune(null); ctx.state('race'); }
  function paused(note) { show(() => [`<section class="card tall"><h2>Paused</h2>${note ? `<p>${esc(note)}</p>` : ''}<div class="stack">${btn('Resume', 'resume', undefined, 'main')}${btn('Controllers', 'seats', undefined, 'alt')}${btn('Stop playing, back to the campaign', 'quit')}</div><h3>Controls</h3>${controlsTable('ops', kit.input.families())}</section>`, { resume: ctx.resume, seats: () => ctx.seats(() => { ctx.state('paused'); paused(note); }), quit: leave }]); }
  function finished() {
    const sim = ctx.session().sim, r = finishGame(save(), match.cup, sim, match.field); ctx.persist(); const [a, b] = sim.goals, mine = r.rows.filter((x) => x.human >= 0).sort((x, y) => x.human - y.human); audio.cheer(a > b); ctx.state('results');
    show(() => [`<section class="card mid tall"><h2>${a > b ? 'Your sofa wins!' : a < b ? 'Beaten, this time' : 'A draw!'}</h2><p>${TEAM_NAMES[0]} ${a}, ${TEAM_NAMES[1]} ${b}</p><div class="stack" style="margin-bottom:14px">${btn('Continue', 'back', undefined, 'main')}</div><div class="scroll"><table><tr><th>Flamingo</th><th>Kills</th><th>Deaths</th><th></th></tr>${mine.map((x) => `<tr class="me"><td>${esc(x.name)}</td><td>${x.bird.kills}</td><td>${x.bird.deaths}</td><td>+${money(x.paid)}</td></tr>`).join('')}${save().crew < 2 ? (() => { const p = sim.birds.find((x) => x.key === 'PICKLES'); return p ? `<tr><td>${esc(p.name)}</td><td>${p.kills}</td><td>${p.deaths}</td><td></td></tr>` : ''; })() : ''}</table></div></section>`, { back: leave }]);
  }
  return { open, page, leave, paused, finished };
}
