// Runs cutscenes: words, voices, answers and skipping. Everybody at the screen watches the same scene, and anybody can move it along, from any computer in a LAN campaign.
import { CAST } from './cast.js';
import { SCENES } from './script.js';
import { SceneStage } from './SceneStage.js';
import { SETS } from './sets.js';
import { THINGS } from './things.js';
import { BIOMES } from '../core/data.js';
import * as S from './story.js';
import { newStory } from './state.js';
import { answer, clipOf } from './spoken.js';
import { TELLER } from './guide.js';
import { TELLER_NAME, tellerArt, tellerRole } from '../ui/teller.js';
import { UI, boxOf } from '../ui/scale.js';

/** Seconds to rest after these characters. Everything else goes by at reading pace. */
const REST = { '.': 0.24, ',': 0.1, '!': 0.2, '?': 0.24, ':': 0.14, ';': 0.12 };

/** What the big changes in a scene sound like. */
const HEARD = { burst: 'storyHit', color: 'colorBack', gray: 'grayOut', egg: 'eggHum' };
export function createStory(ctx) {
  const { show, hide, btn, esc, audio, panel } = ctx; let run = null;
  /** Both narrators speak with one voice. */
  const lineId = (who, text) => clipOf(who === TELLER ? 'narrator' : who, text, run.save.crew);
  const voiceOf = (who) => (who === 'narrator' || who === TELLER ? null : who === 'radio' ? CAST.al.look.form : (S.crewOf(run.save)[who]?.look ?? CAST[who]?.look)?.form ?? {});

  /** Play these scenes one after another, then go on. replay: from the codec, so nothing is remembered twice. */
  function play(ids, then, { replay = false, link = replay ? null : ctx.link?.() } = {}) {
    if (!ids.length) return then(); if (link?.host) link.scene(ids); ctx.save().story ??= newStory(); run = { save: ctx.save(), ids: [...ids], then, replay, link, n: 0, count: 0 }; ctx.state('scene'); audio.quiet(true); next();
  }
  function next() {
    audio.hush?.();    if (!run.ids.length) return finish(); const id = (run.id = run.ids.shift()), D = SCENES[id]; run.at = -1; run.armed = false; run.lines = S.toldOf(run.save, id); run.queue = null; stageFor(D.set, D.cast, D.gray ?? 0);
    run.card = D.title; run.cardT = run.card ? 2.4 : 0; step();
  }
  function stageFor(set, cast, gray = 0) { const st = new SceneStage(set, S.crewOf(run.save), { gray }); st.place(cast); ctx.setStage(st, !run.replay); run.stage = st; if (SCENES[run.id].yule) { st.dress(); if (run.noel !== run.id) { run.noel = run.id; audio.fx?.('cueNoel', { out: 'music' }); audio.fx?.('xLights'); audio.fx?.('xFire'); } } const song = BIOMES[SETS[set].biome].song ?? null; if (song !== run.song || run.song === undefined) { audio.nextSong(song); run.song = song; } }
  const done = () => { if (!run.replay) { S.markSeen(run.save, run.id); if (run.save.story.pending === run.id) run.save.story.pending = null; ctx.persist(); } };
  function finish() { const r = run; run = null; audio.hush?.(); hide(); audio.quiet(false); audio.home = null; r.then(); }

  /** On to the next line, answer or scene. */
  function step() {
    const l = run.queue?.shift() ?? run.lines[++run.at]; if (!run.queue?.length) run.queue = null; run.asking = null; audio.hush?.(); if (!l) { done(); return next(); }
    if (!Array.isArray(l)) return ask(l); const [who, text, o = {}] = l, D = SCENES[run.id];
    if (o.set && o.set !== run.stage.set) stageFor(o.set, o.stage ?? {}, 0); else if (o.back && run.stage.set !== D.set) stageFor(D.set, D.cast);
    run.stage.line(who, o); if (o.fx === 'santa' && audio.fx?.('cueSanta', { out: 'music' })) audio.fx('xSleigh'); if (o.fx && HEARD[o.fx]) audio.fx?.(HEARD[o.fx]); if (who === 'radio' && run.who !== 'radio') audio.fx?.('codec'); look(o.show ?? (who === 'radio' ? 'radio' : null)); run.who = who; run.text = S.fill(run.save, text); run.n = 0; run.t = 0; run.voice = voiceOf(who); run.wire = who === 'radio' || !!o.voice; run.rate = 1; const id = lineId(who, text), me = run.text; run.tale = who === TELLER; run.told = !!audio.say?.(id, { wire: run.wire, then: (s) => { if (!run || run.text !== me) return; if (!s) { run.told = false; return; } const T = [...me].reduce((n, c) => n + (REST[c] ?? 0.022), 0); run.rate = T / Math.max(0.3, s * 0.94); } }); const nx = run.queue?.[0] ?? run.lines[run.at + 1]; if (Array.isArray(nx)) audio.fetchLine?.(lineId(nx[0], nx[1])); if (run.tale) return drawTale(o.as, !!o.hey); draw(o.as ?? S.nameOf(run.save, who), who === 'narrator', o.as ? '' : o.aside ?? S.roleIn(run.save, who));
  }
  /** What is being talked about goes in a frame beside the scene. The speaker, the name and the words stay where they always are. */
  const look = (id) => { run.held = !!id && run.stage.showing?.id === id; run.stage.thing(id || null); };
  const frame = () => { const s = run.stage.showing; return s ? `<figure class="peek${run.held ? ' held' : ''}"><div></div><figcaption>${esc(S.fill(run.save, THINGS[s.id].name))}</figcaption></figure>` : ''; };
  const skipLabel = () => (run.replay ? 'Back to codec' : run.armed ? 'Press again to skip' : 'Skip scene');
  const skip = () => { if (run.replay) return finish(); if (!run.armed) { run.armed = true; const b = panel.querySelector('[data-do=back]'); if (b) b.textContent = skipLabel(); return; } act('skip'); };
  const card = () => (run.cardT > 0 ? `<p class="chapter${run.stage.showing ? ' beside' : ''}">${esc(run.card)}</p>` : '');
  function draw(name, told, role = '') {
    run.taleOn = false;
    show(() => [`${card()}${frame()}<section class="say${told ? ' told' : ''}">${name ? `<h2>${esc(name)}${run.wire ? '<span class="wire"><i></i><i></i><i></i><i></i></span>' : ''}${role ? `<small>${esc(role)}</small>` : ''}</h2>` : ''}<p class="line" aria-label="${esc(run.text)}"><span></span><i>${esc(run.text)}</i></p><div class="row">${btn('Next', 'next', undefined, 'main')}${btn(skipLabel(), 'back', undefined, 'fit')}</div></section>`, { next: press, back: skip }]);
  }
  /** The storyteller speaks to whoever is playing, so he sits by the words himself, in front of the scene. hey: he waves. */
  function drawTale(place, hey) {
    const still = run.taleOn; run.taleOn = true;
    show(() => [`${card()}${frame()}<section class="say tale${hey ? ' hey' : ''}${still ? ' still' : ''}"><div class="who">${tellerArt()}</div><div><h2>${TELLER_NAME}<small>${tellerRole(run.save.crew)}</small></h2><h3>${esc(place)}</h3><p class="line" aria-label="${esc(run.text)}"><span></span><i>${esc(run.text)}</i></p><div class="row">${btn('Next', 'next', undefined, 'main')}${btn(skipLabel(), 'back', undefined, 'fit')}</div></div></section>`, { next: press, back: skip }]);
  }
  function ask(q) { run.asking = q; run.stage.speak(false); run.text = null; run.stage.line('p1', { cam: 'close' }); look(q.show);
    show(() => [`${card()}${frame()}<section class="say"><h2>${esc(S.fill(run.save, q.ask))}</h2><div class="stack">${['a', 'b'].map((k) => btn(esc(S.fill(run.save, q[k][0])), 'pick', k, k === 'a' ? 'main' : 'alt')).join('')}${run.replay ? btn(skipLabel(), 'back') : ''}</div></section>`, { pick: (k) => act('pick', k), back: () => { if (run.replay) finish(); } }]);
  }
  /** Next first finishes the sentence, then moves on. */
  function press() { if (run.armed) { run.armed = false; const b = panel.querySelector('[data-do=back]'); if (b) b.textContent = skipLabel(); } if (run.text && run.n < run.text.length) { run.n = run.text.length; return reveal(); } act('step'); }
  /** On a LAN everybody watches the same line. The host counts every move, so two people pressing at once move the scene once. */
  function act(op, k) { const L = run.link; if (!L) return move(op, k); if (!L.host) return L.tell({ t: 'act', n: run.count, op, k }); run.count++; L.all({ t: 'act', n: run.count, op, k }); move(op, k); }
  function move(op, k) {
    if (op === 'step') return step(); if (op === 'skip') { done(); return next(); } const q = run.asking; if (!q) return;
    if (!run.replay) { run.save.story.picks[q.key] = k; ctx.persist(); } const said = answer(q[k][0]); run.queue = [...(said ? [['p1', said, { cam: 'close' }]] : []), [q[k][1], q[k][2], { cam: 'close' }]]; step();
  }
  /** Word from another computer. The host lets a line be read out before somebody else's press ends it. */
  function heard(m) {
    if (!run?.link) return; const { op, k } = m; if (!['step', 'skip', 'pick'].includes(op) || (op === 'pick') !== !!(run.asking && op !== 'skip') || (op === 'pick' && k !== 'a' && k !== 'b')) return;
    if (!run.link.host) { run.count = m.n; return move(op, k); } if (m.n !== run.count || (op === 'step' && run.n < run.text.length)) return; act(op, k);
  }
  /** Gone from the scene without an ending: the LAN game closed. */
  function drop() { if (!run) return; run = null; audio.hush?.(); audio.quiet(false); audio.home = null; }
  const fit = () => {
    const b = panel.querySelector('.say'), st = run?.stage, W = innerWidth, H = innerHeight; if (!b || !st) return; st.cover = Math.min(0.55, boxOf(b).height / H + 0.04);
    // The frame takes what the words leave free, never more than two fifths of the width, so whoever is talking keeps the larger share.
    const f = panel.querySelector('.peek'); if (!f) { st.beside = 0; st.slot = null; return; } const under = H - boxOf(b).top, text = boxOf(f.lastChild).height, high = Math.max(70, Math.min(H - under - text - 48, H * 0.52, W * 0.4 * 0.75)); f.style.width = `${high / 0.75 / UI.menu}px`; f.style.top = `${Math.max(16, (H - under - high - text) / 2) / UI.menu}px`;
    const r = boxOf(f.firstChild); st.slot = { x: r.left / W, y: 1 - r.bottom / H, w: r.width / W, h: r.height / H }; st.beside = Math.min(0.5, 1 - (r.left - 14) / W); f.firstChild.classList.add('on');
    const loud = run.wire && run.text && run.n < run.text.length; panel.querySelector('.wire')?.classList.toggle('on', !!loud);
  };
  function reveal() { const p = panel.querySelector('.line'); if (!p) return; p.firstChild.textContent = run.text.slice(0, run.n); p.lastChild.textContent = run.text.slice(run.n); }

  /** Whoever has the word moves the beak: somebody in the scene, or the storyteller beside it. */
  function voiced(on) { run.stage.speak(on && run.who !== 'narrator' && !run.tale); if (run.tale) panel.querySelector('.tale')?.classList.toggle('on', on); }

  /** Once a frame while a scene is up. */
  function update(dt) {
    if (!run) return; fit(); if (run.cardT > 0 && (run.cardT -= dt) <= 0) panel.querySelector('.chapter')?.remove(); if (!run.text) return;
    if (run.n >= run.text.length) return voiced(!!audio.talking?.());
    run.t -= dt * (run.rate ?? 1); voiced(true); let moved = false;
    while (run.t <= 0 && run.n < run.text.length) { const c = run.text[run.n++]; run.t += REST[c] ?? 0.022; moved = true; if (run.voice && !run.told && /[a-z0-9]/i.test(c) && run.n % 4 === 1) audio.chatter(run.voice, run.wire); }
    if (moved) reveal();
  }
  return { play, update, heard, drop, get on() { return !!run; } };
}
