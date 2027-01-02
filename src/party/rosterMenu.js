// The roster editor of season mode: any club, any flamingo, everything about it. The rules live in rosterEdit.js.
import { optRow } from '../ui/picker.js';
import { BUILDS, SKILLS, SPOT_NAMES } from './hoopsBuilds.js';
import { CLUBS } from './hoopsTeams.js';
import { BADGE_NAMES, GROUPS, TIER } from './career.js';
import * as E from './rosterEdit.js';
import { TENDS, TEND_GROUPS, knownFor, tendsOf } from './hoopsTend.js';
import * as L from './season.js';
import { TEMPLATE_NAME, tableOfSeason } from './rosterFile.js';
import { saveTable } from './rosterFiles.js';
import { clipName } from './sportRotation.js';

const NAMES = Object.values(SKILLS), dot = (c) => (c ? `<i class="dot" style="background:${CLUBS[c].color}"></i> ` : ''), million = (v) => `${v} million`, KEEP = ['name', 'pos', 'b', 'age', 'r', 'pot', 'pay', 'years', 'hurt', 'fix', 'bt', 'td'];
/** k: { league(), keep(), seat(), card, back, btn, item, esc, toast, pickOne } from seasonMenu.js. */
export function createEditor(k) {
  const { card, btn, item, esc, toast, pickOne } = k, S = () => k.league(), bird = (id) => S().birds[id]; let at = null, me = null, timer = 0;
  const place = (c) => (c ? CLUBS[c].name : 'Free agents'), clubs = () => L.ids(S()).sort((a, b) => CLUBS[a].name.localeCompare(CLUBS[b].name)), best = (L1) => [...L1].map(bird).sort((a, b) => L.overall(b) - L.overall(a)), list = (c) => best(c ? S().clubs[c].roster : S().free), facts = (p) => `${L.SPOTS[p.pos]}, ${p.age}, ${L.overall(p)}`;
  const about = (c) => (c ? `${E.paid(S(), c)} birds, strength ${L.strength(S(), c)}` : `${S().free.length} birds without a club`), where = () => [...clubs(), ''], rowOf = (c, off = '') => [c, place(c), about(c), { ...(c ? { dot: CLUBS[c].color } : {}), off }];
  /** Line-ups and the file follow when a slider rests, not at every step. */
  const save = () => { clearTimeout(timer); timer = 0; L.settleAll(S()); k.keep(); }, soon = () => { clearTimeout(timer); const was = S(); timer = setTimeout(() => { if (S() === was) save(); }, 500); };

  function rosters(club = at ?? S().club, from) {
    at = club; if (from) rosters.from = from; const L1 = list(at);
    card(() => `<h2>Edit rosters</h2><p>Change anybody in the league and put them wherever you like. Pay limits and trade rules do not count here.</p><div class="stack">${k.back()}${optRow('Club', `${dot(at)}${esc(place(at))}`, 'club')}${btn('Make a new flamingo', 'make', undefined, 'alt')}${btn('Save these rosters as a table', 'table')}</div><p>${about(at)}${at ? `, pay ${L.payroll(S(), at).toFixed(1)} of ${L.CAP} million` : ''}.</p><div class="stack">${L1.map((p) => item(esc(clipName(p.name, 22)), `${facts(p)}. ${p.me !== undefined ? 'A player\'s own flamingo' : L.kindOf(p)}${knownFor(tendsOf(p)).length ? `. Likes ${knownFor(tendsOf(p)).join(', ')}` : ''}${p.hurt ? `. Hurt, ${p.hurt} games` : ''}`, 'Edit', 'one', p.id)).join('') || '<p>Nobody here.</p>'}</div><p class="note"></p>`,
      { back: () => { const f = rosters.from; at = null; f(); }, club: () => pickOne({ title: 'Whose roster?', rows: () => where().map((c) => rowOf(c)), now: () => at, set: (c) => { at = c; }, back: () => rosters() }), make: () => { const id = E.create(S(), at); if (!id) return toast('There are too many free agents already.'); save(); const c = L.clubOf(S(), id) ?? ''; edit(id, () => rosters()); toast(c === at ? 'Here is your new flamingo.' : `${place(at)} has no room, so it starts as a free agent.`); }, table: () => saveTable(tableOfSeason(S()), TEMPLATE_NAME, toast), one: (id) => edit(id, () => rosters()) }, 'season-edit');
  }

  const nameNow = () => { const v = document.getElementById('bird-name')?.value; if (v === undefined || !me || v.trim() === bird(me.id).name) return ''; const why = E.change(S(), me.id, 'name', v); if (!why) soon(); return why; };
  const dial = (key, name, v, [lo, hi, step], word = `${v}`) => `<label class="dial"><span>${name} <b data-word="${key}">${word}</b></span><input type="range" data-bird="${key}" min="${lo}" max="${hi}" step="${step}" value="${v}" aria-label="${name}"></label>`;
  const words = { pay: million, years: (v) => `${v} year${v === 1 ? '' : 's'}`, hurt: (v) => (v ? `${v} games out` : 'Healthy') }, badgeWord = (v) => (v ? TIER[v - 1] : 'None'), say = (key, v) => (`${key}`.startsWith('badge:') ? badgeWord : words[key] ?? String)(v);
  const top = (p, c) => `${SPOT_NAMES[p.pos]}, ${L.overall(p)} overall, ${dot(c)}${esc(c ? place(c) : S().draft?.pool.includes(p.id) ? 'waiting for the draft' : 'free agent')}`;
  /** Everything about one bird. from: where to go back to. */
  function edit(id, from) {
    const p = bird(id); if (me?.id !== id) me = { id, base: [...p.r], pot: p.pot, was: structuredClone(Object.fromEntries(KEEP.map((q) => [q, p[q]]))) }; me.from = from ?? me.from; const c = L.clubOf(S(), id) ?? '', own = p.me !== undefined, again = () => edit(id);
    const go = (f) => (...a) => { const why = nameNow(); if (why) return toast(why); f(...a); }, pick = (key, title, rows) => pickOne({ title, rows, now: () => bird(id)[key], always: true, set: (v) => { E.change(S(), id, key, v); soon(); }, back: again });
    card(() => `<h2>${esc(p.name)}</h2><p data-top>${top(p, c)}</p><div class="stack">${k.back()}${own ? '<p>This is a player\'s own flamingo. Its skills normally come from its upgrades. Whatever you set here counts in this season only.</p>' : `<label>Name<input id="bird-name" maxlength="22" value="${esc(p.name)}" spellcheck="false" autocomplete="off"></label>`}${optRow('Place on the floor', SPOT_NAMES[p.pos], 'set', 'pos')}${own ? '' : `${optRow('Kind of player', BUILDS[p.b]?.[0] ?? L.typeOf(p), 'set', 'b')}${optRow('Club', `${dot(c)}${esc(place(c))}`, 'club')}${btn('Swap with another flamingo', 'swap')}`}</div>
      <h3>Skills</h3>${dial('all', 'Everything at once', L.overall(p), E.SPAN.skill)}${NAMES.map((n, i) => dial(i, n, p.r[i], E.SPAN.skill)).join('')}
      <h3>Badges</h3><p>They grow with the skills they belong to, until you set one yourself.</p>${Object.values(GROUPS).flatMap((g) => g[2]).map((b) => { const v = L.badgesFor(p)[b] ?? 0; return dial(`badge:${b}`, BADGE_NAMES[b], v, E.SPAN.badge, badgeWord(v)); }).join('')}
      <h3>Tendencies</h3><p>What they like to do, and how often: 0 is never, 50 is like anybody else, 100 is all the time. They follow from the skills until you set one yourself.</p>${Object.entries(TEND_GROUPS).map(([g, ids]) => `<h4>${g}</h4>${ids.map((t) => dial(`tend:${t}`, TENDS[t][0], tendsOf(p)[t], E.SPAN.tend) + `<p class="hint" style="margin-top:14px">${TENDS[t][1]}</p>`).join('')}`).join('')}
      ${own ? '' : `<h3>About them</h3>${dial('pot', 'Could reach', p.pot, E.SPAN.pot)}${dial('age', 'Age', p.age, E.SPAN.age)}${c ? dial('pay', 'Pay a season', p.pay, E.SPAN.pay, million(p.pay)) + dial('years', 'Contract', p.years, E.SPAN.years, say('years', p.years)) : ''}${dial('hurt', 'Injury', p.hurt, E.SPAN.hurt, say('hurt', p.hurt))}`}
      <div class="stack" style="margin-top:12px">${own && (p.fix || p.bt || p.td) ? btn('Use their own upgrades again', 'own') : ''}${btn('Undo my changes to this flamingo', 'undo')}</div><p class="hint">Left and right move a slider. The club stays as it is when you undo.</p><p class="note"></p>`,
      { back: go(() => { const f = me.from; me = null; save(); f(); }), set: go((key) => (key === 'pos' ? pick('pos', 'Place on the floor', () => SPOT_NAMES.map((n, i) => [i, n])) : pick('b', 'Kind of player', () => E.buildsAt(p.pos).map((b) => [b, BUILDS[b][0]])))),
        club: go(() => pickOne({ title: `${esc(p.name)} plays for`, rows: () => where().map((x) => rowOf(x, E.moveWhy(S(), id, x))), now: () => L.clubOf(S(), id) ?? '', set: (x) => { const why = E.move(S(), id, x); if (why) toast(why); else save(); }, back: again })), swap: go(() => swapWith(id)),
        own: () => { E.ownAgain(S(), id); k.seat(); me = null; save(); edit(id, from); }, undo: () => { const w = me.was; for (const q of KEEP) if (w[q] === undefined) delete p[q]; else p[q] = structuredClone(w[q]); const here = L.clubOf(S(), id); if (!here) p.pay = p.years = 0; else if (!p.pay || !p.years) { p.pay = L.askOf(p); p.years = 1; } const f = me.from; me = null; save(); edit(id, f); } }, `season-edit-${id}`);
  }
  /** Two clubs trade places for one bird each, or one comes from the free agents. */
  function swapWith(id, c = null) {
    const p = bird(id), mine = L.clubOf(S(), id) ?? ''; if (c === null) return pickOne({ title: `Swap ${esc(p.name)} with a flamingo of`, always: true, rows: () => where().filter((x) => x !== mine).map((x) => rowOf(x)), now: () => null, set: (x) => swapWith(id, x), back: () => edit(id) });
    card(() => `<h2>${esc(place(c))}</h2><p>Who comes for ${esc(p.name)}, ${facts(p)}?</p><div class="stack">${k.back()}${list(c).filter((q) => q.me === undefined).map((q) => item(esc(clipName(q.name, 22)), `${facts(q)}. ${L.kindOf(q)}`, 'Swap', 'take', q.id)).join('')}</div><p class="note"></p>`, { back: () => swapWith(id), take: (q) => { const why = E.swap(S(), id, q); if (why) return toast(why); save(); const n = bird(q).name; edit(id); toast(`Done. ${n} went the other way.`); } }, 'season-edit-swap');
  }

  /** A slider moved. The numbers change on the spot, the screen stays as it is. */
  document.addEventListener('input', (e) => {
    const key = e.target?.dataset?.bird; if (key === undefined || !me || !S()?.birds[me.id]) return; const p = bird(me.id), v = +e.target.value, own = p.me !== undefined;
    if (key === 'all') { p.pot = me.pot; E.skills(S(), me.id, E.lift(me.base, p.pos, v)); } else if (/^\d+$/.test(key)) { p.pot = me.pot; E.change(S(), me.id, +key, v); me.base = [...p.r]; } else { E.change(S(), me.id, key, v); if (key === 'pot') me.pot = v; }
    const show = (q, x) => { const el = document.querySelector(`[data-word="${q}"]`), bar = document.querySelector(`[data-bird="${q}"]`); if (el) el.textContent = say(q, x); if (bar && bar !== e.target) bar.value = x; }; p.r.forEach((x, i) => show(i, x)); show('all', L.overall(p)); const B = L.badgesFor(p); for (const b in BADGE_NAMES) show(`badge:${b}`, B[b] ?? 0); const T = tendsOf(p); for (const t in TENDS) show(`tend:${t}`, T[t]); if (!own) for (const q of ['pot', 'age', 'pay', 'years', 'hurt']) show(q, p[q]);
    const head = document.querySelector('[data-top]'); if (head) head.innerHTML = top(p, L.clubOf(S(), me.id) ?? ''); soon();
  });
  return { rosters, edit };
}
