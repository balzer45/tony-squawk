// The sliders of Flamingsketball: how hard it is, for whom, and everything behind it. The rules live in hoopsSliders.js.
import { optRow } from '../ui/picker.js';
import { DIALS, GRADES, GRADE_IDS, cleanDials, gradeName } from './hoopsSliders.js';

const WHO = { cpu: ['The computers', 'Sides without a player'], you: ['You and your side', 'Every side that somebody here plays for'], all: ['The match itself', 'Fouls, movement and shot timing, for everybody'] };
let live = null;   // the one that is open: the menu here and the LAN room both have sliders
/** ctx: show, btn, pickOne, esc, now() (the sliders in use), set(them). */
export function createDials(ctx) {
  const { show, btn, pickOne, esc } = ctx; let who = 'cpu', from = null, up = null; const token = {};
  const groups = () => Object.values(DIALS).filter(([, w]) => (w === 'sides' ? who !== 'all' : w === who));
  const row = (k, [name, word], v) => `<label class="dial"><span>${name} <b data-dialword="${k}">${v}</b></span><input type="range" data-slide="${k}" min="0" max="100" step="1" value="${v}" aria-label="${name}"></label><p class="hint" style="margin-top:14px">${word}</p>`;
  function open(back) {
    if (back) from = back; live = token; up = ctx.now(); const D = up.dials;
    show(() => [`<section class="card mid tall"><h2>Sliders</h2><p>50 is the plain game. A level sets them all, and you can change every one after that.</p><div class="stack">${btn('Back', 'back')}${optRow('Difficulty', `<span data-dialname>${esc(gradeName(up))}</span>`, 'level')}${optRow('Sliders for', WHO[who][0], 'who')}</div><p>${WHO[who][1]}.</p>${groups().map(([name, , L]) => `<h3>${name}</h3>${Object.entries(L).map(([k, q]) => row(k, q, D[who][k])).join('')}`).join('')}<div class="stack" style="margin-top:12px">${btn(`Put everything back to ${GRADES[up.base][0]}`, 'reset')}</div><p class="hint">Left and right move a slider.</p></section>`,
      { back: () => { const f = from; up = null; f(); }, level: () => pickOne({ title: 'Difficulty', rows: () => GRADE_IDS.map((g) => [g, GRADES[g][0], GRADES[g][1]]), now: () => up.level, always: true, set: (v) => { up = cleanDials({ level: v }); ctx.set(up); }, back: () => open() }), who: () => pickOne({ title: 'Sliders for', rows: () => Object.entries(WHO).map(([id, [n, w]]) => [id, n, w]), now: () => who, set: (v) => { who = v; }, back: () => open() }), reset: () => { up = cleanDials({ level: up.base }); ctx.set(up); open(); } }], `sliders-${who}`);
  }
  document.addEventListener('input', (e) => { const k = e.target?.dataset?.slide; if (!k || !up || live !== token) return; const D = up.dials; D[who][k] = +e.target.value; up = cleanDials({ level: 'own', base: up.base, dials: D }); ctx.set(up); const w = document.querySelector(`[data-dialword="${k}"]`), n = document.querySelector('[data-dialname]'); if (w) w.textContent = e.target.value; if (n) n.textContent = gradeName(up); });
  return { open };
}
