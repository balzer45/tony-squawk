// The badge cabinet of a career: five shelves, a page for every badge, mastery and crowns. The rules are in career.js, the book in hoopsBadges.js.
import { SKILLS } from './hoopsBuilds.js';
import { LEVELS, worthOf } from './hoopsBadges.js';
import * as K from './career.js';

const COLOR = ['#c98a5a', '#cfd8e2', '#ffd21f', '#7ff5e6', '#ff8ad8'], num = (n) => Math.round(n).toLocaleString('en');
/** Five dots: full for what you have, dark for what you can reach, empty for what is out of reach. */
export const pips = (n, top, most = 5) => Array.from({ length: most }, (_, i) => `<i class="dot" style="background:${i < n ? COLOR[n - 1] : i < top ? '#5b3a86' : 'transparent'};${i < top ? '' : 'box-shadow:none;border-color:transparent'}"></i>`).join('');
/** How far along the way to the next level, 0 to 1. */
const along = (c, id) => { const at = K.badgeAt(c, id), from = at ? K.NEED[at - 1] : 0; return at > 4 ? 1 : Math.min(1, Math.max(0, ((c.xp[id] ?? 0) - from) / (K.NEED[at] - from))); };
/** k: the same box of tools the other career screens get. home: the way out. */
export function badgeCabinet(k, home) {
  const { card, btn, item, toast } = k, S = () => k.league(), C = () => S().career, poor = () => toast('Not enough feathers. Play games, and look at Goals.'), purse = (c) => `<p><b>${num(c.feathers)} feathers</b>${c.crowns ? `, <b>${c.crowns} crown${c.crowns === 1 ? '' : 's'}</b> to give away` : ''}.</p>`;
  const state = (c, id) => { const at = K.badgeAt(c, id), top = K.badgeTop(c, id); return at > 4 ? 'The very best there is' : at >= top ? (at > 3 ? 'Only a crown makes it a Legend' : 'At your limit. Feathers or a crown go past it') : `${num(c.xp[id] ?? 0)} of ${num(K.NEED[at])} to ${LEVELS[at]}`; };
  function shelves() {
    const c = C(), near = K.badgeIds().filter((id) => K.badgeAt(c, id) < K.badgeTop(c, id)).sort((a, b) => along(c, b) - along(c, a)).slice(0, 3), all = K.badgeIds(), have = all.filter((id) => K.badgeAt(c, id)).length;
    card(() => `<h2>Badges</h2><p>${have} of ${all.length}. Every badge makes one thing on the court easier, and grows when you do that thing. Bronze, Silver, Gold, Hall of Fame, and Legend for the few that wear a crown.</p>${purse(c)}<div class="stack">${k.back()}</div><h3>The five shelves</h3><div class="stack">${Object.entries(K.GROUPS).map(([g, [n, skills, ids]]) => { const sum = K.levelsIn(c, g), r = K.rankIn(c, g), next = K.MASTER[r]; return item(`${n}${r ? `: ${K.MASTER[r - 1][1]}` : ''}`, `${ids.filter((id) => K.badgeAt(c, id)).length} of ${ids.length} badges, ${sum} levels. ${next ? `At ${next[0]} you are ${next[1]}, and ${skills.map((s) => SKILLS[s].toLowerCase()).join(', ')} can go ${next[2]} higher` : 'Nobody has more'}`, 'Open', 'shelf', g); }).join('')}</div>
      ${near.length ? `<h3>Nearly there</h3><div class="stack">${near.map((id) => item(`${K.BADGE_NAMES[id]} ${pips(K.badgeAt(c, id), K.badgeTop(c, id))}`, `${state(c, id)}. ${K.EARN[id][0]}`, 'Look', 'one', id)).join('')}</div>` : ''}<p class="note"></p>`, { back: home, shelf, one: (id) => page(id, shelves) }, 'career-badges', 'wide');
  }
  function shelf(g) {
    const c = C(), [n, , ids] = K.GROUPS[g]; card(() => `<h2>${n}</h2>${purse(c)}<div class="stack">${k.back()}${ids.map((id) => item(`${K.BADGE_NAMES[id]} ${pips(K.badgeAt(c, id), K.badgeTop(c, id))}`, `${K.BADGE_DOES[id]}. ${state(c, id)}`, K.badgeAt(c, id) ? LEVELS[K.badgeAt(c, id) - 1] : 'Not yet', 'one', id)).join('')}</div>`, { back: shelves, one: (id) => page(id, () => shelf(g)) }, `career-shelf-${g}`, 'wide');
  }
  function page(id, out) {
    const c = C(), at = K.badgeAt(c, id), top = K.badgeTop(c, id), cost = K.badgeCost(c, id), worn = c.crowned?.[id] | 0, again = () => page(id, out);
    card(() => `<h2>${K.BADGE_NAMES[id]}</h2><p>${pips(at, top)} ${at ? LEVELS[at - 1] : 'Not yet yours'}${worn ? `, ${worn === 1 ? 'a crown' : 'two crowns'} on it` : ''}</p><p><b>${K.BADGE_DOES[id]}.</b>${id === 'deadeye' ? ' From Hall of Fame on, closely guarded jump shots can still fall.' : ''}</p><div class="gauges"><span>${at > 4 ? 'Legend' : `To ${LEVELS[at]}`}</span><i><em style="width:${Math.round(100 * along(c, id))}%"></em></i></div><p>It grows when you: ${K.EARN[id][0].toLowerCase()}. In a match you play yourself, every time it pays off counts on top.${c.work?.[id] ? ` So far it has paid off ${num(c.work[id])} time${c.work[id] === 1 ? '' : 's'}.` : ''}</p>${purse(c)}
      <div class="stack">${cost ? item(`Make it ${LEVELS[at]}`, at >= top ? 'Past the limit of your kind of player, so it costs half as much again' : 'Cheaper the closer you already are', `${num(cost)} feathers`, 'up', id, { off: cost > c.feathers, cls: cost > c.feathers ? '' : 'go' }) : ''}${K.canCrown(c, id) ? item('Put a crown on it', `Lifts its limit to ${LEVELS[top]}. For good`, `1 of ${c.crowns}`, 'crown', id) : ''}${k.back()}</div><h3>What every level is worth</h3><div class="scroll"><table>${LEVELS.map((t, i) => `<tr class="${i === at - 1 ? 'me' : ''}"><td>${t}</td><td>${Math.round(100 * worthOf(id, i + 1))}% ${i < at ? '' : i < top ? '' : i > 3 ? 'with a crown' : 'past your limit'}</td></tr>`).join('')}</table></div><p>A crown comes at the end of every season, and with the greatest milestones.</p><p class="note"></p>`,
      { back: out, up: () => { if (!K.upgradeBadge(S(), id)) return poor(); k.keep(); again(); toast(`${LEVELS[K.badgeAt(C(), id) - 1]} ${K.BADGE_NAMES[id]}!`); }, crown: () => { if (!K.crown(S(), id)) return; k.keep(); again(); toast(`${K.BADGE_NAMES[id]} wears a crown now.`); } }, 'career-badge');
  }
  return shelves;
}
