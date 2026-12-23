// Boot, state machine (menu / race / paused / results) and the frame loop.
import * as THREE from 'three';
import { lerp, lerpAngle, clamp } from './core/math.js';
import { randomSeedName } from './core/rng.js';
import { generateTrack } from './track/TrackGenerator.js';
import { RaceSim, STEP } from './sim/RaceSim.js';
import { paceBot } from './sim/PaceBot.js';
import { SURFACES } from './sim/tuning.js';
import { InputManager, feedRumble } from './input/InputManager.js';
import { World, emitRunner } from './render/World.js';
import { FlamingoModel } from './render/FlamingoModel.js';
import { ChaseCamera, CAMERA_MODES } from './render/ChaseCamera.js';
import { RainbowTrail, TripPost, advanceTrip } from './render/psychedelia.js';
import { HUD, fmt, ord, TIERS } from './ui/HUD.js';
import { GameAudio } from './audio/Audio.js';

const $ = (s) => document.querySelector(s), panel = $('#panel');
const COLORS = ['#ff3f97', '#19b8ff'];
const SAVE = 'flamingo-gp/settings';
const settings = { split: 'horizontal', trip: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'mellow' : 'full', sound: true, metric: false, rumble: 1, curve: 1.5, deadzone: 0.12 };
try { Object.assign(settings, JSON.parse(localStorage.getItem(SAVE) ?? '{}')); } catch { /* storage blocked or corrupt: defaults are fine */ }
const saveSettings = () => { try { localStorage.setItem(SAVE, JSON.stringify(settings)); } catch { /* not persisted */ } };

const renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
const post = new TripPost(renderer), hud = new HUD($('#hud')), input = new InputManager(), audio = new GameAudio();
const params = new URLSearchParams(location.search);
let seed = params.get('seed')?.toUpperCase() || randomSeedName(), humans = 0, state = 'menu', sim, track, world, models = [], trails = [], cams = [], prev = [], acc = 0, last = performance.now(), doneT = 0;

function resize() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio, 1.5);
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); post.resize(Math.floor(w * dpr), Math.floor(h * dpr)); hud.resize(w, h, Math.min(devicePixelRatio, 2));
}
addEventListener('resize', resize); resize();

function load(n) {
  humans = n; world?.dispose();
  if (track?.seed !== seed) track = generateTrack(seed);
  world = new World(track);
  sim = new RaceSim(track, [{ name: n ? 'Player 1' : 'Bot 1' }, { name: n === 2 ? 'Player 2' : 'Pace bot' }], { laps: n ? 3 : 99 });
  models = sim.racers.map((_, i) => new FlamingoModel(COLORS[i], i ? 0xffe14d : 0xffffff)); trails = sim.racers.map(() => new RainbowTrail());
  world.scene.add(...models.map((m) => m.root), ...trails.map((t) => t.mesh));
  const modes = cams.map((c) => c.mode); cams = sim.racers.map((_, i) => { const c = new ChaseCamera(); c.mode = modes[i] ?? 0; return c; });
  hud.buildMap(track); hud.msg = [null, null]; prev = sim.racers.map((r) => ({ ...r })); acc = 0; doneT = 0;
}
const panes = () => humans !== 2 ? [{ x: 0, y: 0, w: 1, h: 1 }]
  : settings.split === 'horizontal' ? [{ x: 0, y: 0.5, w: 1, h: 0.5 }, { x: 0, y: 0, w: 1, h: 0.5 }] : [{ x: 0, y: 0, w: 0.5, h: 1 }, { x: 0.5, y: 0, w: 0.5, h: 1 }];

// ---------- menus
function show(html, bind) { panel.hidden = false; panel.innerHTML = html; panel.querySelectorAll('[data-do]').forEach((b) => b.addEventListener('click', () => { audio.start(); bind[b.dataset.do](b); })); panel.querySelector('button')?.focus(); }
const hide = () => { panel.hidden = true; panel.innerHTML = ''; };
const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const optionRows = () => `
  <button class="opt" data-do="split">Split screen <b>${settings.split === 'horizontal' ? 'Top / bottom' : 'Side by side'}</b></button>
  <button class="opt" data-do="trip">Visuals <b>${settings.trip === 'full' ? 'Full trip' : 'Mellow'}</b></button>
  <button class="opt" data-do="sound">Sound <b>${settings.sound ? 'On' : 'Off'}</b></button>
  <button class="opt" data-do="metric">Speed <b>${settings.metric ? 'KPH' : 'MPH'}</b></button>
  <button class="opt" data-do="rumble">Rumble <b>${['Off', 'Light', 'Full'][Math.round(settings.rumble * 2)]}</b></button>
  <button class="opt" data-do="curve">Stick response <b>${{ 1: 'Linear', 1.5: 'Smooth', 2.2: 'Precise' }[settings.curve]}</b></button>
  <button class="opt" data-do="deadzone">Stick deadzone <b>${Math.round(settings.deadzone * 100)}%</b></button>`;
const cycle = (key, vals) => (b) => {
  settings[key] = vals[(vals.indexOf(settings[key]) + 1) % vals.length]; saveSettings(); apply();
  const t = document.createElement('div'); t.innerHTML = optionRows(); b.querySelector('b').textContent = t.querySelector(`[data-do=${key}] b`).textContent;
};
const optionBinds = { split: cycle('split', ['horizontal', 'vertical']), trip: cycle('trip', ['full', 'mellow']), sound: cycle('sound', [true, false]), metric: cycle('metric', [false, true]), rumble: cycle('rumble', [1, 0, 0.5]), curve: cycle('curve', [1, 1.5, 2.2]), deadzone: cycle('deadzone', [0.05, 0.12, 0.2]) };
function apply() { audio.setEnabled(settings.sound); Object.assign(input.settings, { rumble: settings.rumble, curve: settings.curve, deadzone: settings.deadzone }); }
apply();

const padText = () => input.slots.map((s, i) => `Player ${i + 1}: ${s.index >= 0 ? `${s.model} connected` : `keyboard ${i ? '(arrows)' : '(WASD)'}. Press any controller button to join`}`).join('<br>');
input.onChange = () => { const p = panel.querySelector('.pads'); if (p) p.innerHTML = padText(); };
input.onLost = (i, model) => { if (state === 'race' && i < humans) pause(`Player ${i + 1}'s ${model} disconnected. Reconnect it and press any button.`); };

const CONTROLS = `<details><summary>Controls</summary><table><tr><th></th><th>DualSense / DualShock</th><th>P1 keys</th><th>P2 keys</th></tr>
${[['Sprint', 'R2', 'W', 'Up'], ['Brake, reverse', 'L2', 'S', 'Down'], ['Steer', 'Left stick', 'A D', 'Left Right'], ['Drift', 'R1 or Circle', 'Space', 'Right Shift'], ['Nitro', 'Cross', 'Left Shift', 'Enter'], ['Look behind', 'Square', 'Q', ','], ['Squawk', 'Triangle', 'E', '.'], ['Camera', 'D-pad up, touchpad', 'C', 'M'], ['Reset to track', 'D-pad down', 'R', 'Backspace'], ['Nose down / up', 'Stick forward / back', 'G / T', '] / ['], ['Pause', 'Options', 'Esc', 'Esc']].map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></details>`;

function menu() {
  state = 'menu'; load(0);
  show(`<section class="card"><h1>Flamingo Grand Prix</h1><div class="stack">
    <button class="main" data-do="two">2 players</button><button class="alt" data-do="one">1 player vs pace bot</button>
    <label>Track seed<div class="row"><input id="seed" value="${esc(seed)}" maxlength="32" spellcheck="false" autocomplete="off"><button class="fit" data-do="shuffle">New track</button></div></label>
    <details><summary>Options</summary><div class="stack">${optionRows()}</div></details></div><p class="pads">${padText()}</p>${CONTROLS}</section>`, {
    ...optionBinds, two: () => begin(2), one: () => begin(1), shuffle: () => { seed = randomSeedName(); $('#seed').value = seed; load(0); },
  });
}
function begin(n) { const v = $('#seed')?.value.trim().toUpperCase(); if (v) seed = v; hide(); document.activeElement?.blur(); load(n); state = 'race'; }
function pause(note = '') {
  if (state !== 'race') return; state = 'paused';
  show(`<section class="card"><h2>Paused</h2>${note ? `<p>${esc(note)}</p>` : ''}<div class="stack"><button class="main" data-do="resume">Resume</button><button data-do="restart">Restart race</button><details><summary>Options</summary><div class="stack">${optionRows()}</div></details><button data-do="menu">Main menu</button></div><p class="pads">${padText()}</p>${CONTROLS}</section>`,
    { ...optionBinds, resume, restart: () => begin(humans), menu });
}
function resume() { hide(); state = 'race'; last = performance.now(); }
function results() {
  state = 'results'; const rows = sim.order(), u = settings.metric ? [3.6, 'KPH'] : [2.237, 'MPH'];
  show(`<section class="card wide"><h2>${esc(rows[0].name)} wins on ${esc(seed)}</h2><div class="scroll"><table><tr><th>Place</th><th>Racer</th><th>Time</th><th>Best lap</th><th>Top speed</th><th>Drift</th><th>Wall hits</th></tr>
    ${rows.map((r) => `<tr><td>${ord(r.rank)}</td><td>${esc(r.name)}</td><td>${r.finished ? fmt(r.finishTime) : 'Still running'}</td><td>${fmt(r.lapTimes.length ? Math.min(...r.lapTimes) : null)}</td><td>${Math.round(r.stats.topSpeed * u[0])} ${u[1]}</td><td>${Math.round(r.stats.driftDist)} m</td><td>${r.stats.wallHits}</td></tr>`).join('')}</table></div>
    <div class="stack"><button class="main" data-do="next">Next track</button><button data-do="again">Replay this track</button><button data-do="menu">Main menu</button></div></section>`,
    { next: () => { seed = randomSeedName(); begin(humans); }, again: () => begin(humans), menu });
}
function menuNav(m) {
  if (panel.hidden) return;
  const items = [...panel.querySelectorAll('button,input,summary')].filter((e) => e.offsetParent !== null), i = items.indexOf(document.activeElement);
  if (m.down || m.up) items[(i + (m.down ? 1 : -1) + items.length) % items.length]?.focus();
  if (m.ok) document.activeElement?.click();
  if (m.back && state === 'paused') resume();
}

// ---------- frame
const NAMES = { clean: ['Clean landing!', '#7ff5c0'], stumble: ['Stumble!', '#ff7a7a'] };
function react(i, evs) {
  const r = sim.racers[i], human = i < humans;
  for (const e of evs) {
    if (e.type === 'reset') { cams[i].snap(); prev[i] = { ...r }; }
    if (e.type === 'wall') cams[i].kick(0.7 * e.force * (settings.trip === 'full' ? 1 : 0.4));
    if (!human) continue;
    if (e.type === 'go') hud.say(i, 'Go!', '#7ff5c0');
    if (e.type === 'boost') hud.say(i, e.name, TIERS[e.tier] ?? '#5ff0df');
    if (e.type === 'lap') hud.say(i, e.final ? 'Final lap!' : `Lap ${e.lap}: ${fmt(r.lapTimes.at(-1))}`, '#ffd21f', 2);
    if (e.type === 'land' && NAMES[e.grade]) hud.say(i, ...NAMES[e.grade]);
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  tick(clamp((now - last) / 1000, 0, 0.1), now / 1000); last = now;
}
function tick(dt, time) {
  const { players, menu: m } = input.poll();
  if (state === 'race' && m.pause) pause(); else if (state === 'paused' && m.pause) resume(); else menuNav(m);
  const running = state !== 'paused', evs = sim.racers.map(() => []);
  if (state === 'race') players.slice(0, humans).forEach((p, i) => {
    if (p.camera) { cams[i].mode = (cams[i].mode + 1) % CAMERA_MODES.length; hud.say(i, CAMERA_MODES[cams[i].mode]); }
    if (p.honk) { audio.honk(i); const r = sim.racers[i]; world.particles.burst(r.x, r.y + 2.6, r.z, 8, 0xffffff, 5, 0.6); }
  });
  if (running) for (acc += dt; acc >= STEP; acc -= STEP) {
    prev = sim.racers.map((r) => ({ x: r.x, y: r.y, z: r.z, psi: r.psi, stride: r.stride }));
    sim.step(sim.racers.map((r, i) => (i < humans && state === 'race' ? players[i] : paceBot(r, track, humans ? 0.8 : 0.9 + i * 0.05))));
    players.forEach((p) => { p.reset = false; });
    sim.racers.forEach((r, i) => evs[i].push(...r.events.splice(0)));
  }
  const a = acc / STEP, pdt = running ? dt : 0;
  const view = sim.racers.map((r, i) => ({ ...r, x: lerp(prev[i].x, r.x, a), y: lerp(prev[i].y, r.y, a), z: lerp(prev[i].z, r.z, a), psi: lerpAngle(prev[i].psi, r.psi, a), stride: lerp(prev[i].stride, r.stride, a) }));
  advanceTrip(pdt, settings.trip === 'full' ? 1 : 0.15);
  view.forEach((v, i) => {
    react(i, evs[i]); models[i].pose(v, pdt, time, v.finished ? (v.rank === 1 ? 'cheer' : 'sulk') : undefined);
    if (running) { trails[i].update(v, dt); emitRunner(world.particles, v, dt, evs[i]); }
    if (i < humans && state === 'race') { audio.events(i, evs[i]); feedRumble(input.slots[i].rumble, v, SURFACES[v.surface].rough, evs[i]); }
  });
  world.particles.update(pdt); input.flushRumble(state !== 'race');
  audio.update(view, { active: state === 'race', finalLap: view.some((v, i) => i < humans && v.lap === sim.laps), listeners: humans });

  const ps = panes();
  ps.forEach((p, i) => {
    const aspect = (p.w * innerWidth) / (p.h * innerHeight), v = view[i];
    if (pdt || cams[i].yaw === null) cams[i].update(v, dt, { lookBack: state === 'race' && players[i].lookBack, aspect, wide: aspect > 2.4, finished: v.finished });
    else { cams[i].cam.aspect = aspect; cams[i].cam.updateProjectionMatrix(); }
    p.camera = cams[i].cam; p.rush = v.boosting ? 1 : clamp((v.speed - 40) / 30, 0, 0.4); p.before = () => world.focus(v, p.camera);
  });
  post.render(world.scene, ps);
  hud.clear();
  if (humans && state !== 'results') {
    ps.forEach((p, i) => hud.draw(i, view[i], sim, p, pdt, settings.metric, COLORS));
    if (humans === 2) { hud.g.fillStyle = '#2a0d3f'; settings.split === 'horizontal' ? hud.g.fillRect(0, innerHeight / 2 - 2, innerWidth, 4) : hud.g.fillRect(innerWidth / 2 - 2, 0, 4, innerHeight); }
  }
  if (state === 'race' && sim.racers.slice(0, humans).every((r) => r.finished) && (doneT += dt) > 3.5) results();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
menu();
requestAnimationFrame((t) => { last = t; frame(t); });
if (params.has('debug')) window.__game = { get sim() { return sim; }, get track() { return track; }, get state() { return state; }, get cams() { return cams; }, tick, input, renderer, begin, settings };
