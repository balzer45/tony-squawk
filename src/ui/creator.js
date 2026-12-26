// The flamingo creator: sculpt a bird the way role-playing games let you sculpt a hero. Every change shows at once, is saved at once, and follows the bird into every mode.
import { COLOURS, DYES, KINDS, NAMES, SECTIONS, SLIDERS, TEMPLATES, cleanForm, keysIn, randomForm, rangeOf } from '../core/form.js';
import { fitView } from '../render/Stage.js';

/** Where the camera goes for each tab: [turn of the bird, height, zoom, how far forward]. Heights are for a standard bird. */
const CLOSE = { body: [0.95, 2.15, 1.35], neck: [0.95, 2.8, 1.75, 0.45], head: [0.75, 3.45, 2.6, 0.62], beak: [0.85, 3.4, 2.8, 0.8], eyes: [0.62, 3.46, 3, 0.68], legs: [0.6, 1.25, 1.6], colour: [0.75, 2.2, 1.05], voice: [0.5, 3.1, 1.6, 0.5], start: [0.7, 2.1, 1] };
const hsl = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), a = Math.max(r, g, b), z = Math.min(r, g, b), d = a - z, l = (a + z) / 2; const h = !d ? 0 : a === r ? ((g - b) / d + 6) % 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4; return [Math.round(h * 60), Math.round(d ? (d / (1 - Math.abs(2 * l - 1))) * 100 : 0), Math.round(l * 100)]; };
const hex = ([h, s, l]) => { const a = (s / 100) * Math.min(l / 100, 1 - l / 100), f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return `#${f(0)}${f(8)}${f(4)}`; };

export function createCreator(ctx) {
  const { show, btn, tab, esc, panel, audio } = ctx; let me = null, dirty = false, drag = null;
  const player = () => me.opts.bird ?? ctx.save().players[me.who], keep = () => (me.opts.keep ?? ctx.persist)(), form = () => player().look.form ?? {}, look = () => ctx.look(player());
  const put = (f) => { const c = cleanForm(f), p = player(); if (Object.keys(c).length) p.look.form = c; else delete p.look.form; dirty = true; keep(); };
  const set = (k, v) => put({ ...form(), [k]: v }), rename = () => { const v = panel.querySelector('#name')?.value.trim(); if (v && me) { player().name = v.slice(0, 14); keep(); } };
  const squawk = () => { audio.tune(0, form()); audio.honk(0); };
  /** The colour a part has now, whether mixed here or lent by the palette. */
  const colour = (k) => form()[k] ?? ctx.natural(player(), k);
  const slider = (k, [name, lo, hi], v = form()[k] ?? 0) => `<label class="dial"><span>${name}</span><input type="range" data-form="${k}" min="${Math.round(rangeOf(k)[0] * 100)}" max="${Math.round(rangeOf(k)[1] * 100)}" step="10" value="${Math.round(v * 100)}" aria-label="${name}, ${lo} to ${hi}"><small>${lo}</small><small>${hi}</small></label>`;
  const mixer = (k) => { const [h, s, l] = hsl(colour(k)); return [['h', 'Hue', h, 0, 355, 'linear-gradient(90deg,red,#ff0,lime,cyan,blue,#f0f,red)'], ['s', 'Strength', s, 0, 100, `linear-gradient(90deg,${hex([h, 0, l])},${hex([h, 100, l])})`], ['l', 'Lightness', l, 5, 96, `linear-gradient(90deg,#000,${hex([h, s, 50])},#fff)`]].map(([c, name, v, a, b, bg]) => `<label class="dial mix"><span>${name}</span><input type="range" data-mix="${c}" min="${a}" max="${b}" step="${c === 'h' ? 5 : 3}" value="${v}" style="--track:${bg}"></label>`).join(''); };
  const pick = (k) => `<h3>${KINDS[k].name}</h3><div class="tabs">${Object.entries(KINDS[k].of).map(([v, n]) => tab(n, 'kind', `${k}:${v}`, (form()[k] ?? Object.keys(KINDS[k].of)[0]) === v)).join('')}</div>`;

  function body() {
    const s = me.section; if (s === 'start') return `<p>Start from one of these, then change anything you like.</p><div class="tabs">${Object.entries(TEMPLATES).map(([k, [n]]) => tab(n, 'template', k, false)).join('')}</div><div class="row">${btn('Surprise me', 'random', undefined, 'alt')}${btn('Undo everything', 'undo')}</div>
      <label style="margin-top:14px">Name<input id="name" maxlength="14" value="${esc(player().name)}"></label><div class="stack" style="margin-top:10px">${btn('Suggest a name', 'suggest')}${me.opts.bird ? '' : btn('Clothes, dances and upgrades', 'garage')}</div>`;
    if (s === 'colour') return `<div class="tabs">${Object.entries(COLOURS).map(([k, n]) => tab(`<i class="dot" style="background:${colour(k)}"></i>${n}`, 'part', k, me.part === k)).join('')}</div><div class="dyes">${DYES.map((c) => `<button data-do="dye" data-arg="${c}" aria-label="${c}" aria-pressed="${colour(me.part) === c}" style="background:${c}"></button>`).join('')}</div>${mixer(me.part)}<div class="stack" style="margin-top:12px">${btn('Back to the natural colour', 'natural')}</div>`;
    return `${Object.keys(KINDS).filter((k) => KINDS[k].in === s).map(pick).join('')}${Object.entries(SLIDERS[s]).map(([k, d]) => slider(k, d)).join('')}<div class="row" style="margin-top:14px">${s === 'voice' ? btn('Squawk', 'squawk', undefined, 'alt') : btn(`Shuffle ${SECTIONS[s].toLowerCase()}`, 'shuffle', undefined, 'alt')}${btn(`Reset ${SECTIONS[s].toLowerCase()}`, 'reset')}</div>`;
  }
  function draw() {
    const on = { who: (i) => { rename(); open(+i, me.opts); }, section: (k) => { rename(); me.section = k; aim(); ctx.redraw(); }, template: (k) => { put({ ...TEMPLATES[k][1] }); squawk(); ctx.redraw(); }, random: () => { put(randomForm()); squawk(); ctx.redraw(); }, undo: () => { put(me.was.form); player().name = me.was.name; keep(); ctx.redraw(); },
      suggest: () => { const taken = ctx.save().players.map((p) => p.name), free = NAMES.filter((n) => !taken.includes(n)); player().name = free[Math.floor(Math.random() * free.length)]; keep(); ctx.redraw(); }, kind: (a) => { const [k, v] = a.split(':'); set(k, v); ctx.redraw(); }, part: (k) => { me.part = k; aim(); ctx.redraw(); }, dye: (c) => { set(me.part, c); ctx.redraw(); }, natural: () => { const f = { ...form() }; delete f[me.part]; put(f); ctx.redraw(); },
      shuffle: () => { const r = randomForm(), f = { ...form() }; for (const k of keysIn(me.section)) { if (r[k] === undefined) delete f[k]; else f[k] = r[k]; } put(f); ctx.redraw(); }, reset: () => { const f = { ...form() }; for (const k of keysIn(me.section)) delete f[k]; put(f); ctx.redraw(); }, squawk, garage: () => { rename(); const { who, opts } = me; close(); ctx.garage(who, opts.crew, () => open(who, opts)); }, back: () => { rename(); const b = me.opts.back; close(); b(); } };
    return [`<section class="card mid tall creator"><h2>${esc(player().name)}</h2>${me.opts.crew > 1 ? `<div class="tabs">${ctx.save().players.slice(0, me.opts.crew).map((q, i) => tab(esc(q.name), 'who', i, i === me.who)).join('')}</div>` : ''}<div class="tabs">${tab('Start', 'section', 'start', me.section === 'start')}${Object.entries(SECTIONS).map(([k, n]) => tab(n, 'section', k, me.section === k)).join('')}</div>${body()}
      <p class="blurb">Right stick or drag to turn your flamingo. Shape never changes speed or how easy you are to hit; colours, patterns, hair and faces are where birds really differ.</p><div class="stack done">${btn(me.opts.done ?? 'Done', 'back', undefined, 'main')}</div></section>`, on];
  }
  /** Taller birds need the camera higher; the face is what most people came to change. */
  const aim = () => { const S = ctx.stage(), part = { cBeak: 'beak', cNib: 'beak', cEye: 'eyes', cLegs: 'legs', cTuft: 'head', cMark: 'eyes', cNeck: 'neck', cHead: 'head', cBrow: 'eyes', cLid: 'eyes', cKnee: 'legs', cFoot: 'legs', cLegP: 'legs', cNeckP: 'neck', cCoat: 'body', cWingP: 'body' }, v = [...CLOSE[me.section === 'colour' ? part[me.part] ?? 'colour' : me.section]]; S.focus = S.b ? fitView(v, S.b.m) : v; };
  const refresh = () => { const S = ctx.stage(), turn = S.turn; S.setLook(look()); S.turn = turn; aim(); };
  function open(who = 0, opts = {}) { ctx.state('garage'); const S = ctx.ready(ctx.look, who); me = { who, opts: { crew: 1, ...opts }, section: 'start', part: 'cBody', was: null }; me.was = { form: { ...form() }, name: player().name }; S.setLook(look()); S.turn = 0; aim(); show(draw); }
  const close = () => { me = null; dirty = false; const S = ctx.stage(); if (S) S.turn = 0; };

  panel.addEventListener('input', (e) => {
    if (!me) return; const t = e.target, k = t.dataset?.form;
    if (k) { set(k, +t.value / 100); if (me.section === 'voice') { clearTimeout(me.say); me.say = setTimeout(() => me && squawk(), 120); } }
    else if (t.dataset?.mix) { const v = [...panel.querySelectorAll('[data-mix]')].map((q) => +q.value); set(me.part, hex(v)); const c = hex(v); panel.querySelector('[data-do=part][aria-pressed=true] .dot')?.style.setProperty('background', c); }
  });
  panel.addEventListener('pointerdown', (e) => { if (me && e.target === panel) { drag = e.clientX; panel.setPointerCapture(e.pointerId); } });
  panel.addEventListener('pointermove', (e) => { if (me && drag !== null) { ctx.stage().turn += (e.clientX - drag) * 0.011; drag = e.clientX; } });
  for (const k of ['pointerup', 'pointercancel']) panel.addEventListener(k, () => { drag = null; });
  return { open, close, get on() { return !!me; }, /** Once a frame. Rebuilds the bird at most once however fast a slider moves. */ update(dt, turn) { if (!me) return; if (dirty) { dirty = false; refresh(); } if (Math.abs(turn) > 0.15) ctx.stage().turn += turn * 2.6 * dt; } };
}
