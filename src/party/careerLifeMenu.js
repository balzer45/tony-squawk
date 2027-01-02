// The rooms of a career away from the court: who works for you, the nest, what the flock says, the summer, every season on one page, and the list of the greatest. The rules are in careerLife.js. Basketball and every league of sportCareer.js share these screens.
import * as Life from './careerLife.js';

const num = (n) => Math.round(n).toLocaleString('en');
/** k: { S(), host, card(html, on, id, wide), btn, item, esc, toast, keep(), home(), more(): doors only one sport has, as [[key, name, what, job]] }. */
export function createLife(k) {
  const { card, btn, item, esc, toast, host } = k, S = () => k.S(), C = () => S().career, purse = () => `<p><b>${num(C().feathers)} feathers.</b></p>`, back = () => btn('Back', 'back', undefined, 'main'), poor = () => toast('Not enough feathers. Play games, and look at Goals.');
  /** What can be built in this sport. */
  const things = () => Object.entries(Life.NEST).filter(([id]) => !host.without?.includes(id));
  const posts = (L) => L.map((f) => `<p><b>${esc(f.who)}</b><br>${esc(f.text)}</p>`).join('');
  /** One voice out of the flock, for the first screen of a career. */
  const voice = () => { const f = C().life?.feed[0]; return f ? `<p class="aim"><b>${esc(f.who)}:</b> ${esc(f.text)}</p>` : ''; };
  function rooms() {
    const L = Life.lifeOf(C()), more = k.more?.() ?? [], n = Object.keys(L.staff).length, h = things().filter(([id]) => L.nest[id]).length, all = things().length; card(() => `<h2>Your life</h2>${purse()}<div class="stack">${back()}${host.alone ? '' : item('People who work for you', n ? `${n} of ${Object.keys(Life.STAFF).length}, for ${Life.upkeep(C())} feathers a game` : 'Nobody yet. You carry your own towel', 'Open', 'staff')}${item('Your nest', h ? `${h} of ${all} things built` : 'A mattress, a lamp, and big plans', 'Open', 'nest')}${more.map(([id, name, what]) => item(name, what, 'Open', id)).join('')}</div>${L.feed.length ? `<h3>What the flock says</h3>${posts(L.feed)}` : ''}`,
      { back: k.home, staff, nest, ...Object.fromEntries(more.map(([id, , , job]) => [id, () => job(rooms)])) }, 'career-life');
  }
  function staff() {
    const c = C(), L = Life.lifeOf(c); card(() => `<h2>People who work for you</h2>${purse()}<p>They cost something once, and a little for every game.${Life.upkeep(c) ? ` Now ${Life.upkeep(c)} feathers a game.` : ''}</p><div class="stack">${back()}</div>${Object.entries(Life.STAFF).map(([id, [n, what, by]]) => { const at = L.staff[id] ?? 0, [v] = Object.values(by), now = at ? `${Life.STEP[at - 1]}, ${Life.PAY[at - 1]} feathers a game. ${what}: ${Math.round(100 * v * at)}% more` : `${what}: ${Math.round(100 * v)}% with every step`; return `<h3>${n}</h3><p>${id === 'mind' ? now.replace(/(\d+%) more/, '$1 less is held against you').replace('with every step', 'less with every step') : now}.</p><div class="stack">${at > 2 ? '' : item(at ? `Make it ${Life.STEP[at].toLowerCase()}` : 'Hire', `${Life.PAY[at]} feathers a game from then on`, `${num(Life.FEE[at])} feathers`, 'hire', id, { off: c.feathers < Life.FEE[at], cls: c.feathers < Life.FEE[at] ? '' : 'go' })}${at ? btn('Let them go', 'bye', id) : ''}</div>`; }).join('')}`,
      { back: rooms, hire: (id) => { if (!Life.hire(C(), id)) return poor(); k.keep(); staff(); }, bye: (id) => { Life.letGo(C(), id); k.keep(); staff(); } }, 'career-staff');
  }
  function nest() { const c = C(), L = Life.lifeOf(c); card(() => `<h2>Your nest</h2>${purse()}<p>What you build stays for the whole career.</p><div class="stack">${back()}${things().map(([id, [n, what, cost]]) => item(n, what, L.nest[id] ? 'Built' : `${num(cost)} feathers`, 'build', id, { off: !!L.nest[id] || cost > c.feathers, cls: !L.nest[id] && cost <= c.feathers ? 'go' : '' })).join('')}</div>`, { back: rooms, build: (id) => { if (L.nest[id]) return; if (!Life.build(C(), id)) return poor(); k.keep(); toast('Built. It looks better than in the drawing.'); nest(); } }, 'career-nest'); }

  // ---------- the summer
  /** A row for the summer screen, or nothing once it has been used. */
  const trip = () => (Life.canSummer(S()) ? `<div class="stack">${item('What to do with the summer', 'One thing a year: camp, the national flock, a holiday and more', 'Choose', 'trip', '', { cls: 'go' })}</div><p></p>` : '');
  /** Whoever plays alone has no team to go on holiday with. */
  const plans = () => (host.rest ? { ...Life.SUMMERS, holiday: ['Three weeks on a beach', 'You come back sure of yourself', 0] } : Life.SUMMERS);
  function away(then) {
    const o = host.overall(S()); card(() => `<h2>The summer is yours</h2><p>There is time for one thing.</p><div class="stack">${Object.entries(plans()).map(([id, [n, what, min]]) => { const no = o < min ? `They call at ${min} overall. You are at ${o}` : id === 'give' && C().feathers < 300 ? 'Costs 300 feathers, and you do not have them' : ''; return item(n, no || what, no ? '' : 'Go', 'go', id, { off: !!no }); }).join('')}${btn('Not now', 'back')}</div>`,
      { back: then, go: (id) => { const name = plans()[id][0], text = Life.goSummer(S(), host, id); if (!text) return; k.keep(); card(() => `<h2>${name}</h2><p class="good">${esc(text)}</p><div class="stack">${btn('Go on', 'back', undefined, 'main')}</div>`, { back: then }, 'career-summered'); } }, 'career-away');
  }

  // ---------- what stays
  /** Every season on a line of its own, and one page for each of them. */
  const seasons = () => { const H = [...Life.lifeOf(C()).hist].reverse(); return H.length ? `<h3>Season by season</h3><div class="stack">${H.map((h) => item(`Year ${h.y}: ${esc(h.c)}`, `${h.rec}, ${h.o} overall. ${h.line.slice(0, 4).map(([n, v]) => (n === 'In all' ? v : `${n} ${v}`)).join(', ')}${h.got.length ? `. ${h.got.map(esc).join(', ')}` : ''}`, 'Look', 'season', h.y)).join('')}</div>` : ''; };
  function season(y, then) { const h = Life.lifeOf(C()).hist.find((q) => q.y === +y); if (!h) return then(); card(() => `<h2>Year ${h.y}</h2><p>${esc(h.c)}, ${h.rec}. You were ${h.age} and ${h.o} overall.</p><div class="stack">${back()}</div>${h.got.length || h.months ? `<h3>That year</h3>${h.got.map((t) => `<p class="good">${esc(t)}</p>`).join('')}${h.months ? `<p class="good">Bird of the month${h.months > 1 ? ` ${h.months} times` : ''}</p>` : ''}` : ''}<h3>Numbers</h3><div class="scroll"><table>${h.line.map(([n, v]) => `<tr><td>${esc(n)}</td><td>${esc(v)}</td></tr>`).join('')}</table></div>`, { back: then }, 'career-season'); }
  const placeNow = () => Life.greats(S(), host).findIndex((q) => q.me) + 1;
  function greats(then) { const L = Life.greats(S(), host), at = L.findIndex((q) => q.me), up = L[at - 1]; card(() => `<h2>The greatest of all time</h2><p>${at ? `You are number ${at + 1}. ${up.n - L[at].n + 1} more points with the Hall of Fame and you pass ${esc(up.name)}.` : 'Nobody is ahead of you. Nobody ever was better at this.'}</p><div class="stack">${back()}</div><p></p><div class="scroll"><table>${L.map((q, i) => `<tr class="${q.me ? 'me' : ''}"><td>${i + 1}</td><td>${esc(q.name)}</td><td>${q.me ? 'You' : esc(q.what)}</td><td>${q.n}</td></tr>`).join('')}</table></div>`, { back: then }, 'career-greats', 'wide'); }
  return { rooms, voice, trip, away, seasons, season, greats, placeNow };
}
