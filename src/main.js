// Boot and scene manager: menu, campaign, garage, quick race, race, paused, podium results.
import { cinema } from './core/cinema.js';
import { merge, newTally } from './game/tally.js';
import { careerOf, statsHTML } from './game/statsPage.js';
import { WORLDS } from './audio/sounds.js';
import { progress } from './party/rollLevels.js';
import { courtOf, handOut } from './party/career.js';
import * as THREE from 'three';
import { clamp } from './core/math.js';
import { randomSeedName } from './core/rng.js';
import { BIOMES, UPGRADES, CAMPAIGN, COSMETICS, AI_DATA, STYLES, seasonal, storeWares, wareOf } from './core/data.js';
import { dateText, daysLeft, nextUp, onNow, yule } from './core/season.js';
import { buildTuning } from './sim/tuning.js';
import { AIDriver } from './sim/AIDriver.js';
import { parseCode, planTour, formatCode, CLASSIC, SHORTCUT, LAPS, lapFor, anyBiome, near } from './track/library.js';
import { withUsb } from './input/usb.js';
import { InputManager, LAYOUTS, SEATS } from './input/InputManager.js';
import { createTouchPad } from './input/touchPad.js';
import { layoutOf } from './input/touchLayout.js';
import { Triggers, glowOf } from './input/dualsense.js';
import { feelFor } from './input/triggers.js';
import { gunOf } from './party/ops.js';
import { VIEWS, nextView } from './party/hoopsCam.js';
import { BOOTH } from './party/booth.js';
import { wheelOf } from './input/wheels.js';
import { BTN, HEADS, WHEEL_ASKS, wheelBindings, cleanMaps, familyOf, identifyPad, padWords } from './input/pads.js';
import { TRIP, TripPost, advanceTrip, setLook } from './render/psychedelia.js';
import { CHOICES, FLOOR, LOOKS, PRESETS, SHARPEST, canvasFor, chipOf, cleanQuality, pixelsFor, presetOf, setQuality } from './render/quality.js';
import { createBackend } from './render/backend.js';
import { GarageStage, LineupStage, PodiumStage } from './render/Stage.js';
import { HUD, fmt, ord } from './ui/HUD.js';
import { createCreator } from './ui/creator.js';
import { createKeys, isText } from './ui/keys.js';
import { shouldPlayIntro, startIntro } from './ui/intro.js';
import { resolveLook } from './render/FlamingoModel.js';
import { SIDES, TUNES } from './audio/tunes.js';
import { GameAudio, LEVELS as VOLUMES, LOUDEST, cleanLevels } from './audio/Audio.js';
import { SONGS, SONG_KEYS } from './audio/songs.js';
import { Session } from './game/Session.js';
import * as C from './game/Campaign.js';
import * as Q from './game/atlas.js';
import { gains, percent } from './game/attributes.js';
import { createParty } from './party/menu.js';
import { PartySession } from './party/PartySession.js';
import { LEVELS, gameOpen, seatPlayers, shutWord } from './party/cup.js';
import { createLan } from './net/lan.js';
import { REST } from './net/wire.js';
import { adopt, courtFiles } from './game/courtFiles.js';
import { diskSaves } from './game/diskSaves.js';
import { createCloudSync, openCloudModal } from './net/cloudSync.js';
import { clipOf } from './story/spoken.js';
import { createCrier } from './audio/crier.js';
import { createBirdVoices } from './audio/birdVoice.js';
import { createTalk } from './hangout/typing.js';
import * as S from './story/story.js';
import { CHAPTERS } from './story/script.js';
import { CAST } from './story/cast.js';
import { createStory } from './story/player.js';
import { createCrib } from './story/crib.js';
import { createHang } from './hangout/menu.js';
import { birdOf, racerOf, relation, setBonds } from './game/bonds.js';
import { createResort } from './resort/menu.js';
import { canFull, keepFull } from './ui/fullscreen.js';
import { AI_HERE, WEB_AI, askVoice, voiceShelf } from './ai/home.js';
import { PHONE, edges, firstGraphics, iconTip, settleIn } from './ui/phone.js';
import { loadWheels } from './motor/wheelTune.js';
import { restWheel } from './input/force.js';
import { createHoopsPause } from './party/hoopsPause.js';
import { createPicker, optRow } from './ui/picker.js';
import { createPreviews } from './ui/previews.js';
import { createPep } from './ui/pep.js';
import { aboutHTML } from './party/about.js';
import { SIZES, fitMenus, hudPixels, hudScale, hudSize } from './ui/scale.js';
import { PLACES } from './hangout/places.js';
import { STORES } from './hangout/citySpots.js';
import { hangTinsel } from './ui/tinsel.js';
import { SantaFlight } from './render/sleigh.js';
import { portrait } from './render/portrait.js';
import { createPirates } from './story/pirateShow.js';
import { noteRace } from './story/pirate.js';
import { SaveStore, SLOTS, newSave, statKeys, exportSave, importSave, toggleFavorite } from './game/Save.js';
import { createFlock, made } from './game/flock.js';
import { createFlockMenu } from './ui/flock.js';
import { padArt } from './ui/padArt.js';
import { remember, shareTally } from './party/asked.js';

const $ = (s) => document.querySelector(s), panel = $('#panel'), rate = $('#rate');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), money = (n) => `${Math.round(n).toLocaleString('en-US')} SB`, glitter = (n) => `${Math.round(n ?? 0).toLocaleString('en-US')} sequins`;
const params = new URLSearchParams(location.search), PREFS = 'flamingo-gp/settings';
let storage; try { storage = localStorage; storage.getItem('x'); } catch { const m = new Map(); storage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; }

const settings = { full: true, split: 'horizontal', trip: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'mellow' : 'full', gore: true, pvp: false, pvpMelee: 100, pvpGuns: 100, police: 'on', brawlAI: 'standard', fightCam: 'dynamic', bonds: 'on', films: true, killcam: true, court: 'play', meter: 'bar', booth: 'on', size: 1, sound: true, voices: true, music: 'shuffle', metric: false, rumble: 1, triggers: true, lights: true, touchSize: 1, touchSide: 'right', touchGas: true, curve: 1.5, deadzone: 0.12, cursor: 'normal', slot: 0, quick: {}, steady: true, fps: false, hz: 0, pirates: true, gpsVoice: true, pep: 'on', pepVoice: true, crier: true, ownVoices: true, chat: true };
try { Object.assign(settings, JSON.parse(storage.getItem(PREFS) ?? '{}')); if (settings.pep === 'after') settings.pep = 'on'; } catch { /* corrupt settings: keep defaults */ }
remember(storage); shareTally(); cleanQuality(settings); firstGraphics(settings, PHONE, PRESETS.mobile);
const urlGfx = params.get('gfx');
if (urlGfx) {
  const norm = urlGfx.toLowerCase().replace(/[^a-z]/g, '');
  const match = Object.keys(PRESETS).find((k) => k.toLowerCase() === norm);
  if (match) { Object.assign(settings, PRESETS[match]); if (match === 'potato' || match === 'superSadPotato') settings.cars = 'classic'; }
}
const urlCars = params.get('cars')?.toLowerCase();
if (urlCars === 'classic' || urlCars === 'real') settings.cars = urlCars;
const urlHz = Number(params.get('hz'));
if (params.has('hz') && [0, 120, 60, 30].includes(urlHz)) settings.hz = urlHz;
if (![0, 120, 60, 30].includes(settings.hz)) settings.hz = 0; settings.levels = cleanLevels(settings.levels);
const quick = (settings.quick = { players: 1, bots: true, mode: 'circuit', biome: 'any', league: 0, level: 1, laps: 3, lap: 'mix', seed: randomSeedName(), ...settings.quick });
if (Number.isFinite(quick.lap) && !quick.long) quick.lap = near(quick.lap * 1.5); quick.long = true;   // laps became half as long again in 0.92.0
loadWheels(settings);
const savePrefs = () => { try { storage.setItem(PREFS, JSON.stringify(settings)); } catch { /* not persisted */ } };
const disk = diskSaves(), store = new SaveStore(storage, disk.copy), cloud = createCloudSync({ storage });
const flock = createFlock(storage, disk.copy); flock.hold(); store.gather(flock); let slot = settings.slot, save = store.load(slot); if (save) flock.take(save);
/** The campaign on screen: the LAN host's while you are visiting, otherwise your own. mates: players of it at this computer. */
const T = () => lan.camp.table ?? save, mates = () => (lan.camp.on ? lan.camp.link.here : save.crew);
const persist = () => { lan.camp.changed(); if (save) flock.keep(save); if (save && !store.write(slot, save)) toast('Could not save. Browser storage is full or blocked.'); cloud.schedulePush(store, flock); };
const onCloudSynced = (res, onDone) => { if (!res?.ok) return; if (res.restored?.length) { store.gather(flock); if (!save || !store.has(slot) || res.newer?.includes(slot)) { if (!res.restored.includes(slot)) { slot = settings.slot = res.restored[0]; savePrefs(); } save = store.load(slot); if (save) flock.take(save); } } else if (res.flamingos) { store.gather(flock); } if (onDone) onDone(); else if (state === 'menu' && screen?.id === 'menu') menu(); else if (screen) redraw?.(); };
const cloudMenu = (firstTime = false, onDone = null) => openCloudModal(cloud, { store, flock, firstTime, onSynced: (res) => onCloudSynced(res, onDone), onClose: () => { if (onDone) onDone(); else if (screen) redraw?.(); }, toast });

// The renderer is made in one place now (backend.js): ?gpu=auto|webgl|webgpu|nodes picks it, and it writes what it chose, and what WebGPU this browser has, to the page's log.
const back = await createBackend($('#gl'), { debug: params.has('debug') }), renderer = back.renderer; renderer.shadowMap.enabled = true;
// The node materials are loaded before the first scene is built, so the sky and the road of the first picture are already TSL: for a
// WebGPURenderer always (usable() must be true before any scene builder runs, or it hands back a GLSL material the renderer cannot draw),
// and for ?gpu=nodes on the WebGL bridge. The ordinary ?gpu=webgl game never loads them: three/webgpu is 2.5 MB and nothing of it is needed.
// If the node code cannot be loaded at all, the game still runs: usable() stays false and every scene keeps its GLSL material.
if (back.kind === 'webgpu' || back.requested === 'nodes') await import('./render/tsl/index.js').then((m) => m.prepareTSL()).catch((e) => console.warn('[gpu] node materials unavailable; the game keeps its GLSL ones', e));
// A WebGPURenderer draws the node post chain (tsl/postRun.js), not the hand-written GLSL one, so it is loaded before the game's first picture.
if (back.kind === 'webgpu') await import('./render/psychedelia.js').then((m) => m.prepareNodePost()).catch((e) => console.warn('[gpu] node post chain unavailable', e));
setQuality(settings);   // The very first canvas and shader warm-up must respect the requested memory budget.
const post = new TripPost(renderer), hud = new HUD($('#hud')), input = new InputManager(), touchPad = createTouchPad({ settings, save: () => savePrefs() }), audio = new GameAudio(), kit = { hud, audio, input, settings, post };
hud.relation = (id, key) => relation(T(), id, key);
audio.voicesFrom(); audio.box.load(); audio.foley.load(); settleIn();
const normalCache = post.kiln.most;
function budget() {
  const small = PHONE || post.compact || (back.kind === 'webgl' && navigator.deviceMemory <= 4);
  post.kiln.most = small ? 90 : normalCache;
  for (const [bank, limit] of [[audio, 10], [audio.foley, 45]]) {
    bank.keep = small ? limit : undefined;
    while (small && bank.clips?.size > limit) bank.clips.delete(bank.clips.keys().next().value);
  }
}
let state = 'menu', ses = null, stage = null, last = 0, resultInfo = null, auto = 1, slowFrames = 0, fastT = 0, raises = 0;

let edge = { l: 0, r: 0 }; /** The part of the window that players' views and words are laid out in. */ const roomy = () => innerWidth - edge.l - edge.r;
function resize() { budget(); edge = edges(); const w = innerWidth, h = innerHeight, sw = roomy(), dpr = pixelsFor(devicePixelRatio, auto); renderer.setPixelRatio(canvasFor(devicePixelRatio, auto)); renderer.setSize(w, h, false); post.resize(Math.max(2, Math.floor(w * dpr)), Math.max(2, Math.floor(h * dpr))); const z = hudScale(sw, h); hud.resize(sw / z, h / z, hudPixels(sw, h, devicePixelRatio) * z); hud.size = hudSize(settings.size); fitMenus(w, h, settings.size); }
addEventListener('resize', resize); resize();
/** Tidying up after a place must never keep anybody from the next one: a slip there is written down, and the game goes on. */
const close1 = (s) => { try { s?.dispose(); } catch (e) { console.error(e); } };
/** A LAN hangout never stops for one player's shopping: it waits here, still running, while this screen shows something else. */
let parked = null; const dropParked = () => { close1(parked); parked = null; };
/** all: everybody is going somewhere together, so nothing is left running behind it. */
const setStage = (s, all = false) => { close1(stage); if (ses?.ctx === 'hang' && ses.wire && lan.camp.on && !all) { parked = ses; parked.park(true); setLook(s.inks); TRIP.uGray.value = s.gray ?? 0; } else close1(ses); if (all || !lan.camp.on) dropParked(); ses = null; stage = s; post.cut(); };
/** The hangout, on screen or behind a shop. still: whatever is open here stays open. */
const setHang = (s, still) => { if (!still) { const r = setSession(s, 'hang'); if (!link()) pirates.tune(); return r; } s.ctx = 'hang'; if (parked) { close1(parked); parked = s; s.park(true); if (stage) { setLook(stage.inks); TRIP.uGray.value = stage.gray ?? 0; } } else { close1(ses); ses = s; post.cut(); } return s; };
/** Back to the hangout, wherever it went. */
const settle = () => { if (parked) { close1(stage); stage = null; ses = parked; parked = null; ses.park(false); post.cut(); } else if (ses?.ctx !== 'hang') hang.regroup(); };
/** Close whatever this screen was busy with, because everybody is on the move. */
const clearAway = () => { choosing = null; if (seating) { seating = null; input.endOrder(false); } if (setupUI) { input.setup = null; setupUI = null; } creator.close(); garageTry = garageFor = resultInfo = null; radio(null); hide(); };
/** Puts what the players did into their flamingos' careers. Without a save it waits until there is one. */
let loose = [];
const bank = (s = ses) => { const got = s?.book?.take() ?? []; if (save && loose.length) { got.push(...loose); loose = []; } if (!got.length) return; if (!save) { loose.push(...got); return; } for (const [h, t] of got) if (save.players[h]) merge((save.players[h].tally ??= newTally()), t); persist(); };
const setSession = (race, ctx) => { side(bank); close1(stage); stage = null; dropParked(); close1(ses); ses = race.party ? race : new Session(race, kit); ses.ctx = ctx; post.cut(); return ses; };

// ---------- panels
let redraw = null, seating = null, choosing = null;                      // seating: set while the controller screen is up
/** What is on the panel: { id, draw }. spots: where the highlight and the scroll bar were on screens left a moment ago. returning: a back button is being pressed right now. */
let screen = null, returning = false; const spots = new Map();
const spotNow = () => { const el = document.activeElement; return { tag: panel.contains(el) && el.dataset.do ? `[data-do="${el.dataset.do}"]${el.dataset.arg !== undefined ? `[data-arg="${CSS.escape(el.dataset.arg)}"]` : ''}` : null, top: panel.querySelector('.card')?.scrollTop ?? 0, folds: [...panel.querySelectorAll('details')].map((d) => d.open) }; };
/** Whatever this opens is a screen you have been on before, so you land where you left it. */
const goBack = (f) => { returning = true; try { f(); } finally { returning = false; } };
/** draw() returns [html, handlers]. id: the name of the screen. Drawing the same screen again, or going back to it, keeps the highlight, the scroll bar and the folds. */
function show(draw, id = draw) {
  drawing = true; try { put(draw, id); } finally { drawing = false; }
}
/** Buttons that sound like what they do. */
const CLICK = { buy: 'tool', wear: 'wear', start: 'uiStart', go: 'uiStart', race: 'uiStart', play: 'uiStart', save: 'uiSave' }; let drawing = false, lastRow = null;
panel.addEventListener('focusin', (e) => { if (drawing || e.target === lastRow || !e.target.closest?.('button,input,summary')) return; lastRow = e.target; audio.ui(true, 'uiMove'); });
function put(draw, id) {
  const same = !panel.hidden && screen?.id === id; if (screen && !panel.hidden) { spots.delete(screen.id); spots.set(screen.id, spotNow()); if (spots.size > 24) spots.delete(spots.keys().next().value); } const at = same || returning ? spots.get(id) : null;
  if (id !== 'sides') choosing = null; const [html, on] = draw(); if (!same && !panel.querySelector('.say') && !/class="say/.test(html)) audio.ui(true, 'uiOpen'); screen = { id, draw }; redraw = () => show(draw, id); panel.hidden = false; panel.innerHTML = html; panel.querySelectorAll('details').forEach((d, i) => { if (at?.folds[i]) d.open = true; });
  panel.querySelectorAll('[data-do]').forEach((b) => b.addEventListener('click', () => { audio.start(); b.focus({ preventScroll: true }); if (b.getAttribute('aria-disabled') === 'true') return audio.ui(false); audio.ui(true, CLICK[b.dataset.do] ?? (b.dataset.do === 'back' ? 'uiBack' : b.hasAttribute('aria-pressed') || b.classList.contains('opt') ? 'uiFlip' : 'uiOk')); const act = () => on[b.dataset.do](b.dataset.arg, b); b.dataset.do === 'back' ? goBack(act) : act(); }));
  const card = panel.querySelector('.card'); if (card && at) card.scrollTop = at.top;
  // On the controller screen nothing starts highlighted, so testing a button there cannot press anything by accident.
  const was = at?.tag && panel.querySelector(at.tag), stay = same && pointer.free;   // a page drawn again under the cursor leaves it where the stick put it
  (was || (seating || stay ? null : panel.querySelector('[data-first]') || panel.querySelector('button')))?.focus({ preventScroll: !!at });
}
/** Choosing from a list: see src/ui/picker.js. */
/** Puts a screen up and gives back a handle to redraw it, or to go back to the one before. */
const listen = (draw) => { const last = screen; show(draw); return { on: () => screen?.draw === draw && !panel.hidden, redraw: () => redraw(), before: () => show(last.draw, last.id) }; };
const previews = createPreviews({ panel, audio, about: (see) => (see.startsWith('game:') ? aboutHTML(see.slice(5)) : ''), songName: (k) => ({ shuffle: 'Every world has its own song, such as this one', band: 'The classic songs, one after another', off: 'Silence' })[k] ?? `${SONGS[k].name}. ${SONGS[k].feel}` });
const pickOne = createPicker({ looks: previews.rows, redraw: () => redraw(), families: () => input.families(), show: listen });
const grab = (f) => { choosing = f; };   // the sides screen of Flamingsketball reads every controller by itself
const hide = () => { choosing = null; panel.hidden = true; panel.innerHTML = ''; redraw = null; screen = null; };
function toast(text) { const n = panel.querySelector('.note'); if (n) n.textContent = text; else hud.say(0, text); }
const btn = (label, act, arg, cls = '') => `<button class="${cls}" data-do="${act}"${arg !== undefined ? ` data-arg="${esc(arg)}"` : ''}>${label}</button>`;
const tab = (label, act, arg, on) => `<button data-do="${act}" data-arg="${esc(arg)}" aria-pressed="${!!on}">${label}</button>`;
const item = (title, sub, right, act, arg, { cls = '', off = false, see = '' } = {}) => `<button class="item ${cls}"${see ? ` data-see="${see}"` : ''} data-do="${act}" data-arg="${esc(arg)}"${off ? ' aria-disabled="true"' : ''}><span>${title}</span><b>${right}</b><small>${sub}</small></button>`;

const OPTIONS = {
  ...(canFull ? { full: ['Full screen', [true, false], (v) => (v ? 'On' : 'Off')] } : {}),
  size: ['Text and menu size', SIZES, (v) => ({ 0.85: 'Small', 1: 'Fits the screen', 1.2: 'Large', 1.4: 'Very large' })[v]],
  ...(PHONE || navigator.maxTouchPoints > 0 ? { touchSize: ['Touch buttons', [0.85, 1, 1.2], (v) => ({ 0.85: 'Small', 1: 'Normal', 1.2: 'Large' })[v]], touchSide: ['Touch stick', ['right', 'left'], (v) => (v === 'left' ? 'On the right' : 'On the left')] } : {}),
  split: ['Two-player split', ['horizontal', 'vertical'], (v) => (v === 'horizontal' ? 'Top / bottom' : 'Side by side')], trip: ['Visuals', ['full', 'mellow'], (v) => (v === 'full' ? 'Full trip' : 'Mellow')],
  pvp: ['City PvP (host)', [true, false], (v) => v ? 'On' : 'Off'],
  pvpMelee: ['PvP punch damage', [0, 25, 50, 75, 100, 150, 200], (v) => v ? v + '%' : 'Off'],
  pvpGuns: ['PvP weapon damage', [0, 25, 50, 75, 100, 150, 200], (v) => v ? v + '%' : 'Off'],
  police: ['City police (host)', ['on', 'calm', 'off'], (v) => ({ on: 'On', calm: 'Calm (max 2 stars)', off: 'Off' })[v] ?? 'On'],
  brawlAI: ['Street fight AI (host)', ['standard', 'tough', 'wild'], (v) => ({ standard: 'Standard', tough: 'Tough', wild: 'Wild brawlers' })[v] ?? 'Standard'],
  fightCam: ['Brawl camera', ['dynamic', 'standard'], (v) => (v === 'standard' ? 'Standard' : 'Dynamic (close-in)')],
  gore: ['Blood and gore (Beak Ops)', [true, false], (v) => (v ? 'On' : 'Off')], bonds: ['Friends and nemeses', ['on', 'calm', 'off'], (v) => ({ calm: 'Friends only', off: 'Off' })[v] ?? 'On'], films: ['Cinematics', [true, false], (v) => (v ? 'On' : 'Off')], killcam: ['Killcams (Beak Ops and battle royale)', [true, false], (v) => (v ? 'On' : 'Off')], court: ['Basketball camera', ['play', 'side'], (v) => VIEWS[v] ?? VIEWS.play], meter: ['Basketball shot meter', ['bar', 'ring', 'off'], (v) => ({ ring: 'A ring round the bird', off: 'Off' })[v] ?? 'A bar beside the bird', 'Where you see when to let go of a shot. Without it you watch the wings of your flamingo, and the perfect moment is a little wider. On a LAN it stays as wide as everybody\'s.'], booth: ['Commentary in the ball games', ['on', 'words', 'off'], (v) => BOOTH[v] ?? BOOTH.on], sound: ['Sound', [true, false], (v) => (v ? 'On' : 'Off')], voices: ['Voices', [true, false], (v) => (v ? 'On' : 'Off')], crier: [`Town crier who knows your name${WEB_AI ? '' : ' (VoxForge Studio)'}`, [true, false], (v) => (v ? 'On' : 'Off')], ownVoices: [`A voice of its own for every bird${WEB_AI ? '' : ' (VoxForge Studio)'}`, [true, false], (v) => (v ? 'On' : 'Off')], chat: ['Birds answer typed words in their own words', [true, false], (v) => (v ? 'On' : 'Off')], gpsVoice: ['Spoken directions (open world)', [true, false], (v) => (v ? 'On' : 'Off')], pep: ['Hints from Pep', ['on', 'off'], (v) => (v === 'off' ? 'Off' : 'After a loss')], pepVoice: ['Pep reads her hints aloud', [true, false], (v) => (v ? 'On' : 'Off')], pirates: ['Pirate radio (campaign)', [true, false], (v) => (v ? 'On' : 'Off')], music: ['Race music', ['shuffle', 'band', ...SONG_KEYS, 'off'], (v) => (v === 'off' ? 'No music at all' : v === 'band' ? 'Shuffle the classic songs' : SONGS[v] ? `${SONGS[v].name} (${SONGS[v].feel})` : 'Match the world')], metric: ['Speed', [false, true], (v) => (v ? 'KPH' : 'MPH')], rumble: ['Rumble', [1, 0.5, 0], (v) => ({ 0: 'Off', 0.5: 'Light', 1: 'Full' })[v]],
  cursor: ['Menu cursor', ['slow', 'normal', 'fast', 'off'], (v) => ({ slow: 'Slow', fast: 'Fast', off: 'Off, step from button to button' })[v] ?? 'Normal'],
  curve: ['Stick response', [1, 1.5, 2.2], (v) => ({ 1: 'Linear', 1.5: 'Smooth', 2.2: 'Precise' })[v]], deadzone: ['Stick deadzone', [0.05, 0.12, 0.2], (v) => `${Math.round(v * 100)}%`],
};
/** Graphics. Every choice shows the same birds, cover, shadows and distances: see src/render/quality.js. A row: name, choices, words for a choice, what it does, how much work it is. */
const dots = (v) => { const k = Math.min(devicePixelRatio, SHARPEST) * v; return `${Math.floor(innerWidth * k)} × ${Math.floor(innerHeight * k)}`; }, onOff = (v) => (v ? 'On' : 'Off'), much = (...w) => (v) => w[v], NAMES = { ultra: 'Ultra', high: 'High', medium: 'Medium', low: 'Low', mobile: 'Mobile', potato: 'Potato', superSadPotato: 'Super sad potato', custom: 'Your own mix' }, GROUPS = {
  Picture: {
    res: ['Resolution', CHOICES.res, (v) => `${dots(v)} (${Math.round(v * 100)}%)`, 'How many points the picture is drawn with, in this window. The biggest saving there is for a slow computer. For the most points, play in full screen.', 3], upscale: ['Upscaling', CHOICES.upscale, much('Off, soft and simple', 'Sharp', 'AMD FSR 1'), 'Only does something when the resolution is below 100%: it draws the smaller picture large again. AMD FSR 1 keeps edges cleanest and works on any graphics chip.', 1], sharpen: ['Crispness', CHOICES.sharpen, much('Off', 'Normal', 'Strong'), 'Brings out fine detail after everything is drawn.', 1],
    smooth: ['Smooth edges', CHOICES.smooth, (v) => ({ 8: 'Best (8x)', 4: 'Fine (4x)', 2: 'Good (2x)', 0: 'Off' })[v], 'Takes the stair steps off the edges of things.', 3], polish: ['Smooth patterns and lines', CHOICES.polish, onOff], aniso: ['Textures at a slant', CHOICES.aniso, (v) => ({ 16: 'Sharpest (16x)', 8: 'Sharp (8x)', 4: 'Normal (4x)', 1: 'Simple' })[v], 'Keeps signs and floors readable when you see them from the side.', 1],
  },
  'Light and shadow': {
    shadow: ['Shadow detail', CHOICES.shadow, (v) => ({ 2: 'Finest', 1: 'Fine', 0.5: 'Coarse', 0.25: 'Minimal' })[v], 'Shadows are always there, because they give birds away. This is how finely they are drawn.', 2], edge: ['Shadow edges', LOOKS.edge, (v) => (v === 'soft' ? 'Soft' : 'Crisp')], contact: ['Contact shade', CHOICES.contact, much('Off', 'Normal', 'Fine'), 'Soft shade in corners and under feet, so things sit on the ground.', 2],
    bloom: ['Glow', CHOICES.bloom, (v) => ({ 1: 'Full', 0.5: 'Light', 0: 'Off' })[v], 'Neon, lava and bright paint light up the air around them.', 2], shafts: ['Sun shafts', CHOICES.shafts, onOff],
  },
  Surfaces: { shine: ['Reflections', CHOICES.shine, much('Off', 'Normal', 'Fine'), 'Feathers, gear and polished things mirror the sky of the world they are in.', 1], fine: ['Fine grain in roads and ground', CHOICES.fine, onOff] },
  Colors: { colour: ['Color', LOOKS.colour, (v) => ({ natural: 'As painted', vivid: 'Vivid', soft: 'Soft' })[v], 'A matter of taste. It costs nothing.', 0], film: ['Gentle highlights', LOOKS.film, onOff], frame: ['Darker corners', LOOKS.frame, onOff], grain: ['Film grain', LOOKS.grain, onOff] },
  'Car games': { cars: ['Flockcar and Formula Flamingo', LOOKS.cars, (v) => (v === 'classic' ? 'Classic' : 'Realistic')] },
  Speed: { hz: ['Frame rate limit', [0, 120, 60, 30], (v) => (v ? `${v} a second` : 'None, follow the screen'), 'A limit keeps a laptop cooler and its battery going longer.', 0], steady: ['Lower the resolution when it gets slow', [true, false], onOff], fps: ['Show frame rate', [true, false], onOff] },
}, GRAPHICS = Object.assign({}, ...Object.values(GROUPS)), WORK = ['Costs no speed.', 'Easy work for the graphics chip.', 'Some work for the graphics chip.', 'Hard work for the graphics chip. Lower this first if the game is slow.'];
const chip = renderer.getContext ? chipOf(renderer.getContext()) : { name: 'the graphics chip', soft: false };   // a WebGPU renderer has no WebGL context to ask; the ?gpu log names its adapter instead
const SLOW_CHIP = 'This browser is not using a graphics chip, so the game will be slow. Turn on hardware acceleration (graphics acceleration) in the browser\'s settings, then restart it.';
const choice = (k, [name, all, f]) => optRow(name, f(settings[k]), 'opt', k, all.length < 3 && k !== 'split' && k !== 'court'), list = (o) => Object.entries(o).filter(([k]) => (k !== 'voices' || audio.known?.size) && (!['crier', 'ownVoices'].includes(k) || (AI_HERE && (crier.there || voiceShelf.state === 'on'))) && (k !== 'chat' || (AI_HERE && ['ready', 'on'].includes(talk.info.state)))).map(([k, v]) => choice(k, v)).join('');
/** The volume sliders. Left and right move the one under the highlight, and each plays a taste of itself. */
const share = (k) => `${Math.round(settings.levels[k] * 100)}%`, soundList = () => `<p class="hint" style="margin:10px 0 0">100% is the normal mix.${settings.sound ? '' : ' Sound is switched off at the moment.'}</p>${Object.entries(VOLUMES).map(([k, name]) => `<label class="dial"><span>${name} <b data-share="${k}">${share(k)}</b></span><input type="range" data-level="${k}" min="0" max="${LOUDEST * 100}" step="5" value="${Math.round(settings.levels[k] * 100)}" aria-label="${name} volume"></label>`).join('')}<div class="stack" style="margin-top:12px">${btn('Back to the normal mix', 'opt', 'levels')}</div>`;
const HANG_KEYS = ['pvp', 'pvpMelee', 'pvpGuns', 'police', 'brawlAI', 'fightCam', 'bonds', 'gore', 'gpsVoice', 'films', 'chat', 'pirates'];
const hangOptionList = () => `<div class="stack">${list(Object.fromEntries(HANG_KEYS.filter((k) => k in OPTIONS).map((k) => [k, OPTIONS[k]])))}</div>`;
/** On the web the voices for the crier, the birds and a player's own questions are fetched here. On a computer VoxForge Studio has them. */
const voiceWords = () => `Getting the voices: ${Math.floor(voiceShelf.got * 100)}%. Press to stop`, voiceRows = () => (!WEB_AI ? '' : `${voiceShelf.why ? `<p>${esc(voiceShelf.why)}</p>` : ''}${{ getting: () => btn(voiceWords(), 'opt', 'voicestop'), none: () => btn('Get voices for the birds and the town crier - 92 MB', 'opt', 'voiceget'), slow: () => btn('Try the voices again', 'opt', 'voiceget') + btn('Delete the voices', 'opt', 'voicegone'), waking: () => btn('Delete the voices', 'opt', 'voicegone'), on: () => btn('Delete the voices', 'opt', 'voicegone') }[voiceShelf.state]()}`);
const voiceDo = (what) => { askVoice({ method: 'POST', body: JSON.stringify({ do: what }) }, '/voice/setup').then(() => { const was = voiceShelf.state; redraw?.(); if (was !== 'getting') return; const t = setInterval(() => { const el = document.querySelector('[data-do="opt"][data-arg="voicestop"]'); if (voiceShelf.state === 'getting') { if (el) el.textContent = voiceWords(); return; } clearInterval(t); if (voiceShelf.state === 'on') toast('The voices are ready'); if (el) redraw?.(); }, 500); }); };
/** The language model for typed talks. On the web it can be fetched here too, not only from the box you type into. */
const chatSize = (n) => `${(n / 1e9).toFixed(1)} GB`, chatWords = () => `Getting the language model: ${Math.floor(talk.info.got * 100)}%. Press to stop`, chatRows = () => { const I = talk.info, gone = () => btn('Delete the language model for typed talks', 'opt', 'chatgone'); if (!AI_HERE) return ''; if (!WEB_AI) return ['ready', 'on', 'slow'].includes(I.state) ? gone() : ''; if (I.state === 'never') { chatSoon(); return ''; } return `${I.why ? `<p>${esc(I.why)}</p>` : ''}${I.state === 'getting' ? btn(chatWords(), 'opt', 'chatstop') : I.state === 'none' ? btn(`Get a language model, so birds answer what you type - ${chatSize(I.size)}`, 'opt', 'chatget') : `${I.again ? btn('Try the language model again', 'opt', 'chatagain') : ''}${I.upgrade ? btn(`Get the ${I.next} language model instead - ${chatSize(I.upgrade)}`, 'opt', 'chatmore') : ''}${gone()}`}`; };
/** Looks until the model is settled, and keeps the row up to date. */
let chatT = null; const chatSoon = () => { if (chatT) return; let was = talk.info.state, n = 0; talk.look(); chatT = setInterval(() => { const I = talk.info, el = document.querySelector('[data-do="opt"][data-arg="chatstop"]'); if (I.state !== was) { if (was === 'getting' && ['ready', 'on'].includes(I.state)) toast('The language model is ready'); was = I.state; if (document.querySelector('[data-do="opt"][data-arg="gfx"]')) redraw?.(); } else if (el) el.textContent = chatWords(); if (I.state !== 'getting' && ++n > 8) { clearInterval(chatT); chatT = null; return; } talk.look(); }, 400); }, chatDo = (what) => { talk[what](); chatSoon(); };
const optionList = () => `<div class="stack">${optRow('Graphics', NAMES[presetOf(settings)], 'opt', 'gfx')}${list(OPTIONS)}${triggerOption()}${voiceRows()}${chatRows()}</div>
  <details><summary>Volume</summary>${soundList()}</details>
  <div class="stack" style="margin-top:10px">${btn('Advanced graphics', 'opt', 'gfxall')}</div>`;
/** Every part of the picture on one page. It opens from any list of options and goes back to the same place. */
function graphicsPage() {
  const from = screen; show(() => [`<section class="card mid tall"><h2>Graphics</h2><p>${chip.soft ? SLOW_CHIP : `Graphics chip: ${esc(chip.name)}.`} Every setting shows the same birds, shadows, cover and distances, so nobody gets an edge.</p>
    <div class="stack">${optRow('Preset', NAMES[presetOf(settings)], 'opt', 'gfx')}${btn('Find the best for this computer', 'opt', 'gfxfit')}</div>${Object.entries(GROUPS).map(([name, rows]) => `<h3>${name}</h3><div class="stack">${list(rows)}</div>`).join('')}<div class="stack done">${btn('Done', 'back', undefined, 'main')}</div></section>`, { opt, back: () => show(from.draw, from.id) }], 'graphics');
}
/** Draws what is behind the menu with one preset after another, finest first, and keeps the first that leaves plenty of time to spare: a busy four-player race takes about twice as long as a menu. */
function fitGraphics() {
  const gl = renderer.getContext(), one = new Uint8Array(4), w = roomy(), h = innerHeight, ps = stage ? [{ x: 0, y: 0, w: 1, h: 1, camera: stage.cam, rush: 0 }] : ses.panes(settings.split, 0, w, h, idle(), false), world = stage ? stage.scene : ses.world.scene, wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
  auto = 1; let pick = 'superSadPotato'; for (const q of PHONE ? ['mobile', 'low', 'potato', 'superSadPotato'] : Object.keys(PRESETS).filter((k) => k !== 'mobile')) { setQuality(PRESETS[q]); resize(); for (let i = 0; i < 4; i++) post.render(world, ps); wait(); const t = performance.now(); for (let i = 0; i < 6; i++) post.render(world, ps); wait(); if ((performance.now() - t) / 6 < 7.5) { pick = q; break; } }
  post.cut(); Object.assign(settings, PRESETS[pick]); setOpt('gfx'); toast(`${NAMES[pick]} suits this computer best.`); redraw?.();
}
/** The adaptive triggers of a DualSense. The browser wants a real click before it lets a page near them, and forgets some controllers when they are unplugged. */
const triggers = new Triggers(input), triggerWord = () => (!settings.triggers ? 'Off' : triggers.on < Math.max(1, triggers.seats().length) ? (triggers.on ? `On for ${triggers.on}. Click to add another` : 'Click to connect') : 'On');
const triggerOption = () => (triggers.able && (triggers.on || triggers.seats().length) ? `<button class="opt" data-do="opt" data-arg="triggers">DualSense trigger effects <b>${triggerWord()}</b></button>${triggers.note ? `<p class="pads">${triggers.note}</p>` : ''}${triggers.on ? optRow('DualSense light in your color', settings.lights ? 'On' : 'Off', 'opt', 'lights', true) : ''}` : '');
/** The color of each seat's own flamingo, for the light bars. Looked up four times a second, so a new coat of feathers shows at once. */
let lampsAt = 0, lampsNow = [], blank = null; const lamps = () => { const t = performance.now(); if (t > lampsAt) { lampsAt = t + 250; lampsNow = (save ?? (blank ??= newSave())).players.map((p) => glowOf(resolveLook(C.lookOfPlayer(p)).body)); } return lampsNow; };
triggers.onChange = () => { if (panel.querySelector('[data-arg=triggers]') || triggers.on) redraw?.(); };
/** Automatic updates belong to the copy of the game on this computer, so a page from a LAN host does not show the switch. */
let version = '', fresh = false, updates = null, newer = '';
/** An update may arrive while a window is open. That window keeps running the old game until it is loaded again, so say so. */
const lookForNewer = () => { if (!version || newer || gone) return; fetch('/data/version.json').then((r) => r.json()).then((v) => { if (!/^[\d.]{3,12}$/.test(v.version) || v.version === version) return; newer = v.version; if (state === 'menu' && screen?.id === 'menu') redraw?.(); else if (ses?.ctx === 'hang') hud.say(0, `Version ${newer} is here. Go to the main menu to switch to it`, '#ffd21f', 6); }).catch(() => {}); };
setInterval(lookForNewer, 180000); addEventListener('focus', lookForNewer);
fetch('/data/version.json').then((r) => r.json()).then((v) => { version = v.version; try { fresh = !!localStorage.tonyVersion && localStorage.tonyVersion !== version; localStorage.tonyVersion = version; } catch { /* no storage */ } const p = panel.querySelector('#version'); if (p) p.textContent = versionLine(); }).catch(() => {});
fetch('/updates').then((r) => (r.ok ? r.json() : null)).then((u) => { updates = u; }).catch(() => {});
const versionLine = () => (version ? `Version ${version}${fresh ? ', just updated' : ''}` : ''), flipUpdates = () => fetch('/updates', { method: 'POST', headers: { 'x-tony-squawk': updates.on ? 'updates-off' : 'updates-on' } }).then((r) => r.json()).then((u) => { updates = u; redraw?.(); }).catch(() => {});
const optionsPage = () => { const cs = cloud.getSession(); return `${optionList()}<div class="stack" style="margin-top:10px"><button class="opt" data-do="cloud">Cloud sync <b>${cs?.username ? esc(cs.username) : 'Off (optional)'}</b></button>${updates ? `<button class="opt" data-do="updates">Automatic updates <b>${updates.on ? 'On' : 'Off'}</b></button>` : ''}${btn('Set up controller buttons', 'buttons')}</div>`; };
const full = keepFull(() => settings.full);
const opt = (k) => { if (k === 'gfxall') return graphicsPage(); if (k.startsWith?.('voice') && k !== 'voices') return voiceDo({ voiceget: 'install', voicestop: 'cancel', voicegone: 'remove' }[k]); if (k === 'chatgone') { talk.remove(); setTimeout(() => redraw?.(), 700); return; } if (k.startsWith?.('chat')) return chatDo({ chatget: 'get', chatstop: 'cancel', chatmore: 'upgrade', chatagain: 'again' }[k]); if (k === 'gfxfit') return fitGraphics(); if (k === 'levels') { settings.levels = cleanLevels(); audio.setLevels(settings.levels); savePrefs(); return redraw(); } if (k === 'triggers' && settings.triggers && triggers.on < Math.max(1, triggers.seats().length)) return void triggers.ask(); if (k === 'triggers') { settings.triggers = !settings.triggers; triggers.note = ''; } else if (k === 'lights') settings.lights = !settings.lights; else if (k === 'gfx') return pickOne({ title: 'Graphics', rows: () => Object.keys(PRESETS).map((q) => [q, NAMES[q], GFX_NOTE[q]]), now: () => presetOf(settings), set: (q) => { Object.assign(settings, PRESETS[q]); setOpt(k); } });
  else { const [title, all, f, what, work] = OPTIONS[k] ?? GRAPHICS[k]; return pickOne({ title, head: what ? () => `<p>${what}${work === undefined ? '' : ` ${WORK[work]}`}</p>` : undefined, rows: () => all.map((v) => [v, f(v), '', { see: k === 'music' ? `song:${v}` : k === 'split' || k === 'court' ? `${k}:${v}` : '' }]), always: k === 'split' || k === 'court', now: () => settings[k], set: (v) => { settings[k] = v; setOpt(k); } }); } setOpt(k); redraw(); };
const GFX_NOTE = { ultra: 'Everything at its finest, for a strong graphics chip', high: 'All the light, glow and reflections. Right for most computers', medium: 'A little softer, and lighter work for the computer', low: 'For older laptops. You see the same things, only coarser', mobile: 'For phones and tablets. Sharp on a small screen, without the costly extras', potato: 'Built for very slow computers: lowest resolution and light shadows, kept crisp with sharp upscaling', superSadPotato: 'For Celeron laptops and 4 GB RAM: skips upscaling and edge passes completely to save memory and speed' };
const setOpt = (k) => { if (k === 'gfx' || k in GRAPHICS) { auto = 1; raises = slowFrames = fastT = 0; } savePrefs(); applySettings(); if (k === 'full') full.sync(); };
function applySettings() { setQuality(settings); resize(); rate.hidden = !settings.fps; cinema.on = settings.films !== false; setBonds(settings.bonds); audio.setEnabled(settings.sound); audio.setLevels(settings.levels); audio.spoken = settings.voices; audio.setMusic(settings.music); triggers.level = settings.triggers ? 1 : 0; triggers.glow = settings.lights !== false; Object.assign(input.settings, { rumble: settings.rumble, curve: settings.curve, deadzone: settings.deadzone }); }
applySettings(); input.maps = settings.padMaps = cleanMaps(settings.padMaps);
/** Who holds what, for the players who are racing plus any extra pad that has checked in. */
const padText = () => { const keys = input.layouts(); return input.slots.map((s, i) => (i >= Math.max(input.crew, 2) && s.index < 0 ? '' : `Player ${i + 1}: ${s.index >= 0 ? `${s.model} connected` : keys[i] >= 0 ? `keyboard (${LAYOUTS[keys[i]]}). Press any controller button to join` : 'needs a controller. Press any button on one'}`)).filter(Boolean).join('<br>'); };
const setCrew = (n) => { if (input.crew !== n) { input.crew = n; input.onChange(); } };
input.onChange = () => { if (seating) { redraw?.(); return document.activeElement?.blur(); } const p = panel.querySelector('.pads'); if (p) p.innerHTML = padText(); for (const s of input.slots) if (s.index >= 0 && wheelOf(s.id)?.unsure && !input.maps[s.id] && !greeted.has(s.id)) { greeted.add(s.id); toast(`${s.model} found. If a pedal or button is wrong: Car garage, Set up your wheel`); } };
const greeted = new Set();
input.onLost = (i, model) => { if (state === 'race' && ses.sim.locals().some((r) => r.human === i)) pause(`Player ${i + 1}'s ${model} disconnected. Reconnect it and press any button.`); };
const controls = () => { const F = input.families(); return `<div class="scroll"><table><tr><th></th>${F.map((f) => `<th>${HEADS[f]}</th>`).join('')}<th>WASD keys</th><th>Arrow keys</th></tr>${[['Sprint', 'R2', 'W', 'Up'], ['Brake, reverse', 'L2', 'S', 'Down'], ['Steer', 'Left stick', 'A D', 'Left Right'], ['Drift', 'R1 or Circle', 'Space', 'Right Shift'], ['Nitro', 'Cross', 'Left Shift', 'Enter'], ['Look behind', 'Square', 'Q', ','], ['Squawk', 'Triangle', 'E', '.'], ['Camera', 'D-pad up, touchpad', 'C', 'M'], ['Reset to track', 'D-pad down', 'R', 'Backspace'], ['In the air: fly down / up', 'Stick forward / back', 'G / T', '] / ['], ['Pause', 'Options', 'Esc', 'Esc']].map((r) => `<tr>${[r[0], ...F.map((f) => padWords(r[1], f)), ...r.slice(2)].map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`; };

// ---------- main menu
function attract(code = `${Object.keys(BIOMES)[Math.floor(Math.random() * Object.keys(BIOMES).length)].toUpperCase()}/${randomSeedName()}/60S`) { const seed = parseCode(code).seed, field = C.makeField(seed, 6, 3); setSession({ code, title: '', entrants: field.map((f) => C.toEntrant(f, 3, seed)), opts: { laps: 99 } }, 'attract'); }
function menu() {
  lookForNewer(); state = 'menu'; setCrew(1); if (ses?.ctx !== 'attract') attract();
  const cs = cloud.getSession();
  show(() => [`<section class="card"><h1>Tony Squawk</h1>${save?.players.slice(0, save.crew).filter((p) => p.refund).map((p) => `<p class="aim">${owed(p)} Spend it in the garage.</p>`).join('') ?? ''}<div class="stack">
    ${newer ? btn(`Switch to version ${newer}`, 'reload', undefined, 'main') : ''}${btn(save ? 'Continue campaign' : 'Start campaign', 'campaign', undefined, 'main')}${btn('Party', 'party', undefined, 'main')}${btn('Quick race', 'quick', undefined, 'alt')}${btn('Flockland Resort', 'resort', undefined, 'alt')}${btn('Online/LAN game', 'lan', undefined, 'alt')}${btn(flock.size ? 'Your flamingos' : 'Create your flamingo', 'create', undefined, 'alt')}${save ? btn('Career stats', 'stats') : ''}${btn(cs?.username ? `Cloud sync (${cs.username})` : 'Cloud sync', 'cloud')}${btn('Soundtrack', 'album')}${btn('Controllers', 'seats')}${btn('Save slots', 'slots')}${btn('Options', 'options')}${btn('Controls', 'controls')}${btn('Quit game', 'quit')}</div><p class="pads" style="margin-bottom:0">${padText()}</p>${chip.soft ? `<p class="pads">${SLOW_CHIP}</p>` : ''}${iconTip(canFull)}<p id="version" style="margin:8px 0 0;font-size:13px;color:#ffc9e3">${versionLine()}</p></section>`,
  { reload: () => { persist(); Promise.allSettled([disk.flush(), cloud.flush()]).finally(() => location.reload()); }, campaign: () => { if (save && (made(save.players[0]) || Object.keys(save.events).length)) return campaign(); save ??= newSave(); persist(); const begin = () => levelMenu(() => campaign(), 'How hard should the campaign be?'); if (flock.size) return birds.who(0, { back: menu, then: begin }); creator.open(0, { back: begin, done: 'Start campaign' }); }, create: () => { save ??= newSave(); persist(); if (flock.size) return birds.home(); creator.open(0, { back: menu }); }, party: () => party.open(), resort: () => resort.open(), lan: () => lan.open(), seats: () => seatsMenu(menu), quick: quickMenu, slots: slotsMenu, cloud: () => cloudMenu(false), album: albumMenu, stats: () => statsMenu(), quit: quitMenu, options: () => simple('Options', optionsPage), controls: () => simple('Controls', controls) }], 'menu');
}
// ---------- quitting: save, stop the little server behind the game, and close the window. Most browsers only let a page close itself if nothing else was open in it, so otherwise a last page says it is done
// gone: nothing runs or saves any more. A window left open like that must not write its old save over a newer one
let gone = false;
const BYE = (own) => `<div style="position:fixed;inset:0;display:grid;place-content:center;text-align:center;background:#2a1040;color:#fff3d1;font-size:20px"><h1 style="margin:0 0 8px;color:#ffd21f;font-size:44px">See you, flamingo</h1><p style="margin:0">Your game is saved. You can close this window.</p>${own ? '<p style="margin:8px 0 0;font-size:15px;color:#ffc9e3">To play again, start Tony Squawk the way you always do.</p>' : ''}</div>`;
function quitMenu() { let going = false; show(() => [`<section class="card"><h2>${going ? 'Saving…' : 'Quit game?'}</h2>${going ? '' : `<p>Everything is saved first.</p><div class="stack">${btn('Quit game', 'yes', undefined, 'main')}${btn('Keep playing', 'back')}</div>`}</section>`, { back: menu, yes: () => { if (going) return; going = true; redraw(); quitGame(); } }], 'quit'); }
async function quitGame() {
  persist(); await Promise.race([Promise.allSettled([disk.flush(), files.flush(), cloud.flush()]), new Promise((ok) => setTimeout(ok, 3000))]);
  const own = !lan.visiting && await fetch('/quit', { method: 'POST', headers: { 'x-tony-squawk': 'bye' }, signal: AbortSignal.timeout(2000) }).then((r) => r.json()).then((o) => o.bye).catch(() => false);
  gone = true; triggers.rest(); audio.ctx?.suspend(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); document.body.innerHTML = BYE(own); window.close();
}
/** The soundtrack: every piece in the running order. Pick one and the album plays on from there, in all the menus, until it is stopped. */
function albumMenu() {
  const J = audio.box, where = (k) => (TUNES[k].menu ? 'Menus' : BIOMES[k] ? BIOMES[k].name : 'Party games'), mute = () => (!settings.sound ? 'Sound is switched off in the options.' : settings.music === 'off' ? 'Music is switched off in the options.' : ''); J.onAlbum = () => { if (screen?.id === 'album') redraw(); };
  show(() => { let n = 0; return [`<section class="card mid tall"><h2>Soundtrack</h2><p aria-live="polite">${mute() || (J.album ? `Now playing: <b>${esc(TUNES[J.album].name)}</b>` : 'Pick a song and the album plays on from there.')}</p>
    ${J.album ? `<div class="stack">${btn('Stop the album', 'stop')}</div>` : ''}${SIDES.map(([title, L], i) => `<h3>Side ${'ABCD'[i]}: ${title}</h3><div class="stack">${L.map((k) => item(`${++n}. ${esc(TUNES[k].name)}`, `${TUNES[k].feel}. ${where(k)}`, J.album === k ? 'Playing' : '', 'play', k, { off: !J.has(k), cls: J.album === k ? 'on' : '' })).join('')}</div>`).join('')}<div class="stack done">${btn('Back', 'back', undefined, 'main')}</div></section>`,
  { play: (k) => { if (!J.has(k)) return; J.playAlbum(k); redraw(); }, stop: () => { J.playAlbum(null); redraw(); }, back: menu }]; }, 'album');
}
function simple(title, body) { show(() => [`<section class="card mid tall"><h2>${title}</h2>${body()}<div class="stack" style="margin-top:14px">${btn('Back', 'back', undefined, 'main')}</div></section>`, { back: menu, opt, buttons: buttonsMenu, updates: flipUpdates, cloud: () => cloudMenu(false) }], title); }
// ---------- controllers: everyone stands up, then takes a seat in player order
function seatsMenu(back, seatsWanted = state === 'menu' && input.crew === 1 ? SEATS : input.crew) {
  state = state === 'paused' ? 'paused' : 'menu'; const max = Math.min(SEATS, Math.max(1, seatsWanted)), taken = (s) => s.index >= 0 || s.kb >= 0; seating = { glow: Array(SEATS).fill(0), max }; input.startOrder(max);
  const leave = (keep) => { const any = input.slots.some(taken); seating = null; input.endOrder(keep && any); goBack(back); }; seating.ok = () => leave(true); seating.cancel = () => leave(false); seating.redo = () => { input.startOrder(max); redraw(); };
  show(() => {
    const n = input.slots.filter(taken).length, one = input.slots[0], fam = one.index >= 0 ? familyOf(one.id) : null, yes = fam ? `Press <b>${padWords(fam === 'nintendo' ? 'Circle' : 'Cross', fam)}</b>` : 'Press <b>Enter</b>', next = input.slots.findIndex((s, i) => i < max && !taken(s));
    return [`<section class="card order"><h2>${n === max ? 'Everyone is in!' : n ? `Player ${next + 1}, you are next` : 'Who is playing?'}</h2><p class="big">${n === max ? 'Check the order below.' : `Press <b>L + R</b> on your controller to be player ${next + 1}.`}</p>
      <div class="seats" style="--n:${max}">${input.slots.slice(0, max).map((s, i) => `<div class="seat${taken(s) ? ' in' : i === next ? ' next' : ''}">${taken(s) ? padArt(s.kb >= 0 ? 'keyboard' : familyOf(s.id)) : `<svg viewBox="0 0 120 80" aria-hidden="true"><text x="60" y="52" text-anchor="middle">L + R</text></svg>`}<i>${i + 1}</i><b>${taken(s) ? esc(save?.players[i].name ?? `Player ${i + 1}`) : `Player ${i + 1}`}</b><small>${s.index >= 0 ? s.model : s.kb >= 0 ? `Keyboard, ${LAYOUTS[s.kb]}` : 'Empty'}</small></div>`).join('')}</div>
      <p class="note" aria-live="polite">${n ? `${yes} on player 1${fam ? "'s controller" : ''} when the order is right.` : 'Player 1 goes first.'}</p>
      <div class="row">${btn('OK', 'ok', undefined, n ? 'main' : '')}${btn(`Start over${fam ? ` (${padWords('Triangle', fam)})` : ''}`, 'redo')}${btn('Cancel (Esc)', 'back')}</div>
      <p class="pads">On the keyboard, press Space to play with WASD or Right Shift to play with the arrow keys. No L and R buttons? Hold any button for a second.</p></section>`,
    { ok: () => seating.ok(), redo: () => seating.redo(), back: () => seating.cancel() }];
  });
  document.activeElement?.blur();
}
/** Once a frame while everyone is taking a seat. */
function runSeats(m, who, dt) {
  const hint = input.order?.hint, note = panel.querySelector('.note'); if (hint && performance.now() - hint.at < 60 && note) note.textContent = `${identifyPad(hint.id)}: press the left and right shoulder buttons together.`;
  if (input.escaped) return seating.cancel(); if (who[0].ok || input.entered) { if (input.slots.some((s) => s.index >= 0 || s.kb >= 0)) return seating.ok(); } if (who[0].redo) return seating.redo();
  const on = panel.querySelectorAll('.seat'); who.forEach((s, i) => { seating.glow[i] = s.any ? 0.3 : seating.glow[i] - dt; on[i]?.classList.toggle('lit', seating.glow[i] > 0); });
}
/** For odd pads whose buttons land in the wrong place. Kept out of the way, under Options. */
function buttonsMenu() {
  show(() => [`<section class="card mid tall"><h2>Set up buttons</h2><p>Only needed if a button does the wrong thing. You will press each one once.</p><div class="stack">${input.slots.map((s, i) => (s.index < 0 || input.onGlass(i) ? '' : `<div class="row">${btn(`Player ${i + 1}: ${s.model}`, 'setup', i, 'alt')}${input.maps[s.id] ? btn('Use standard', 'plain', i, 'fit') : ''}</div>`)).join('') || '<p>No controller is connected. Press any button on one.</p>'}${btn('Back', 'back', undefined, 'main')}</div></section>`,
    { setup: (i) => { if (input.configure(+i)) setupMenu(+i, buttonsMenu); }, plain: (i) => { delete input.maps[input.slots[i].id]; savePrefs(); redraw(); }, back: () => simple('Options', optionsPage) }]);
}
/** One question at a time: press this, then this. Skips itself, so a pad with few buttons never gets stuck. */
let setupUI = null;
function setupMenu(seat, back, single) {
  const S = input.setup, fam = input.families(seat)[0], word = () => { const k = S.asking; return S.wheel ? WHEEL_ASKS[k] : /stick|D-pad/.test(k) ? `Push the ${k.replace(/^D/, 'd').replace(/^L/, 'l').replace(/^R/, 'r')}` : `Press ${({ Cross: 'the bottom face button', Circle: 'the right face button', Square: 'the left face button', Triangle: 'the top face button', L1: 'the left shoulder button', R1: 'the right shoulder button', L2: 'the left trigger', R2: 'the right trigger', R3: 'down on the right stick', Options: 'Start or Pause', touchpad: 'Select or View' })[k]}${fam === 'plain' || k === 'R3' ? '' : ` (${padWords(k, fam)})`}`; };
  if (single) { S.list = [single]; S.total = 1; }
  const stop = () => { input.setup = null; setupUI = null; input.waiting.clear(); input.slots[seat].prev = Array(18).fill(true); back(); };
  const finish = () => { if (Object.keys(S.map).length > (S.wheel ? 0 : 3)) { input.maps[S.id] = S.wheel ? wheelBindings(input.maps[S.id] ?? wheelOf(S.id).map, S.map) : S.map; settings.padMaps = input.maps; savePrefs(); } stop(); };
  setupUI = (dt) => { let raw = null; try { raw = withUsb(pads()[S.index]); } catch { /* not allowed here */ } if (!raw) return stop(); if (S.step(raw, dt)) { input.slots[seat].rumble.jolt(0.3, 0.6, 120); audio.ui(); if (S.done) return finish(); redraw(); } const seen = panel.querySelector('.seen'); if (seen) seen.textContent = `I can see: ${[...raw.buttons.map((b, i) => (b.pressed || b.value > 0.4 ? `button ${i + 1}` : null)).filter(Boolean), ...raw.axes.map((v, i) => (Math.abs(v - (S.rest?.[i] ?? 0)) > 0.08 ? `axis ${i}` : null)).filter(Boolean)].join(', ') || 'nothing moving'}.${raw.nativeWheel ? '' : ' If a button is missing, try connecting force feedback.'}`; const bar = panel.querySelector('.wait'); if (bar) bar.textContent = S.rest ? raw.nativeWheel ? 'Waiting for input' : `Skips in ${Math.max(1, Math.ceil(9 - S.t))}` : S.wheel ? 'Feet off the pedals and let go of the buttons first' : 'Let go of everything first'; };
  show(() => [`<section class="card mid"><h2>Player ${seat + 1}: ${esc(input.slots[seat].model)}</h2><p style="font-size:26px;line-height:1.25;color:var(--gold)">${word()}</p><p>${S.at + 1} of ${S.list.length}. <span class="wait"></span></p><p>${S.wheel ? 'Skip controls you do not have.' : 'Wait or skip if your controller does not have it.'}</p>${S.wheel ? '<p class="hint seen"></p>' : ''}<div class="stack">${btn('Skip this one', 'skip', undefined, 'main')}${btn('Stop and keep the old buttons', 'back')}</div></section>`, { skip: () => { S.skip(); S.done ? finish() : redraw(); }, back: stop }]);
}
let erasing = -1;
/** Everything a flamingo ever did, one page for each player who has one. */
function statsMenu(who = 0) {
  side(bank); persist(); const seats = save.players.filter((p) => p.joined && made(p)), sat = new Set(seats.map((p) => p.id)), all = [...seats, ...flock.list().filter((p) => !sat.has(p.id))], L = (all.length ? all : [save.players[0]]).map((p) => [p]), one = Math.min(who, L.length - 1), p = L[one][0];
  show(() => [statsHTML(careerOf(p, p.tally ?? {}, settings.metric, { level: C.playerLevel(p), events: Object.values(save.events).filter((e) => e?.won || e?.best === 1).length }), one, L.map(([q]) => q.name), { tab, btn, esc }), { who: (i) => statsMenu(+i), back: menu }]);
}
function slotsMenu() {
  show(() => [`<section class="card mid tall"><h2>Save slots</h2><div class="stack">${Array.from({ length: SLOTS }, (_, n) => { const s = n === slot ? save : store.load(n), lv = s ? C.playerLevel(s.players[0]) : 0;
    return `<div class="row">${item(`Slot ${n + 1}`, s ? `Level ${lv}, ${C.LEAGUES.filter((_, i) => C.leagueOpen(s, i)).at(-1).name}` : 'Empty', n === slot ? 'In use' : s ? 'Load' : 'New', 'use', n, { cls: n === slot ? 'on' : '' })}${s ? btn(erasing === n ? 'Really erase?' : 'Erase', 'erase', n, 'fit') : ''}</div>`; }).join('')}</div>
    <h3>Backup</h3><p>Copy this code somewhere safe, or paste one here to restore it into slot ${slot + 1}.</p><textarea aria-label="Save code" spellcheck="false">${save ? exportSave(save) : ''}</textarea><p class="note good"></p>
    <div class="row">${btn('Restore from code', 'restore')}${btn('Back', 'back', undefined, 'main')}</div></section>`,
  { use: (n) => { persist(); slot = settings.slot = +n; savePrefs(); save = store.load(slot) ?? newSave(); flock.take(save); persist(); erasing = -1; redraw(); }, erase: (n) => { if (erasing !== +n) { erasing = +n; return redraw(); } store.erase(+n); if (+n === slot) save = null; erasing = -1; redraw(); },
    restore: () => { const s = importSave(panel.querySelector('textarea').value); if (!s) return toast('That code is not a valid save.'); flock.take(s, true); save = s; persist(); redraw(); toast('Save restored.'); }, back: () => { erasing = -1; menu(); } }]);
}

// ---------- quick race
/** Seconds a lap should take, or 0 for the roads as they were before laps had a length. A drift trial's target was set on those. */
const lapOf = (q) => (q.classic || q.mode === 'drift' || q.lap === 'old' ? 0 : q.lap === 'mix' ? lapFor(q.seed) * (q.mode === 'rally' ? 1.5 : 1) : q.lap);
const lapWord = (q) => (q.classic ? 'As the original road' : q.lap === 'mix' ? 'Surprise me' : q.lap === 'old' ? 'The plain roads' : `About ${q.lap} seconds`);
const lapLengths = () => [['mix', 'Surprise me', 'Every seed has its own length. Most laps take about a minute'], ...LAPS.map((n) => [n, `About ${n} seconds`, { 30: 'A sprint around one giant moment', 45: 'Short, with one giant moment', 60: 'The usual, with one giant moment', 75: 'A proper trip, with one giant moment', 90: 'A long one, two giant moments', 135: 'An expedition, two giant moments', 180: 'Pack a lunch, two giant moments' }[n] ?? '']), ['old', 'The plain roads', 'No cannons, waterfalls or loops']];
/** Events that may be run on the road with the shortcut: the ones that go round in laps. q.cut is that road's code. */
const cutOn = (q) => !!q.cut && !['drift', 'rally', 'tour'].includes(q.mode);
const quickCode = (q) => { if (cutOn(q)) return q.cut; const lap = lapOf(q), biome = q.biome === 'any' ? (lap ? anyBiome(q.seed) : parseCode(q.seed).biome) : q.biome; return formatCode({ lap, tour: q.mode === 'tour', via: q.via, wild: q.tame === 'worlds' ? 2 : q.tame === 'seven' ? 1 : q.tame ? 0 : 3, biome, seed: q.seed, rally: q.mode === 'rally', layout: q.classic ? CLASSIC : BIOMES[biome].style }); };
/** Events that make sense for this many birds. With rivals off there is no boss to duel, and nobody to knock out if you are alone. */
const MODES = { circuit: 'Circuit race', duel: 'Rival duel', elimination: 'Elimination', drift: 'Drift trial', rally: 'Rally stage', tour: 'Grand Tour' };
const modesFor = (q) => Object.keys(MODES).filter((m) => q.bots || (m !== 'duel' && (m !== 'elimination' || q.players > 1)));
const MODE_NOTES = { circuit: 'Laps against the whole field', duel: 'You against one boss', elimination: 'Last place is out every lap', drift: 'Points for sliding, against the clock', rally: 'One long road from start to finish', tour: 'Five to seven worlds in one long run, joined by portals' };
/** The lists behind the race choices, here and on a LAN. */
const crewRows = (most) => Array.from({ length: most }, (_, i) => [i + 1, `${i + 1} player${i ? 's' : ''}`, i ? 'Split screen' : '']), lapRows = () => [1, 2, 3, 4, 5].map((n) => [n, `${n} lap${n > 1 ? 's' : ''}`]), leagueRows = () => C.LEAGUES.map((l, i) => [i, l.name, i ? '' : 'The gentlest']);
const biomeRows = (any, why) => [['any', any, why], ...Object.entries(BIOMES).map(([k, b]) => [k, b.name, b.blurb, { see: `biome:${k}` }])];
/** Point the quick race menu at a share code. */
const takeCode = (c) => { const p = parseCode(c); if (p.tour) { quick.seed = p.seed; quick.via = p.via ?? null; quick.tame = p.wild === 3 ? false : ['', 'seven', 'worlds'][p.wild] || true; return p; } quick.cut = p.cut ? formatCode(p) : null; if (!p.cut) Object.assign(quick, { biome: p.biome, seed: p.seed, classic: p.layout === CLASSIC, lap: p.lap || 'old' }); return p; };
/** What stands behind the menu: the chosen map, or the world a tour sets off from. */
const backdrop = () => { const code = quickCode(quick); if (quick.mode !== 'tour') return code; const p = parseCode(code); return formatCode(planTour(p.seed, p.wild, p.via)[0]); };
let previewT = 0;
/** Show the chosen map behind the menu, once the presses stop. */
function preview(wait = 220) {
  clearTimeout(previewT); if (ses?.ctx === 'attract' && ses.track.code === backdrop()) return;
  previewT = setTimeout(() => { if (state === 'menu') attract(backdrop()); }, wait);
}
function quickMenu() {
  state = 'menu'; setCrew(quick.players); if (ses?.ctx !== 'attract') attract(backdrop()); else preview(0);
  const fit = () => { if (!modesFor(quick).includes(quick.mode)) quick.mode = 'circuit'; }; fit();
  const turn = (k, title, rows) => () => { grab(); pickOne({ title, rows, now: () => quick[k], set: (v) => { quick[k] = v; if (k === 'players') setCrew(v); fit(); savePrefs(); preview(); } }); };
  const grab = () => { const v = $('#seed')?.value.trim(); if (v?.includes('/')) { const p = takeCode(v); if (p.tour) quick.mode = 'tour'; else if (p.rally) quick.mode = 'rally'; else if (quick.mode === 'tour') quick.mode = 'circuit'; } else if (v) { quick.cut = null; const was = quick.seed; quick.seed = parseCode(v).seed; if (quick.seed !== was) { quick.tame = false; quick.via = null; } } savePrefs(); };
  const about = () => { const b = BIOMES[parseCode(quickCode(quick)).biome]; return `<div class="world"><i class="sw ${b.style}"></i><p class="blurb"><b>${b.name}.</b> ${b.blurb}.${quick.classic ? '' : ` Roads: ${STYLES[b.style].layout.name.toLowerCase()}.`}</p></div>`; };
  const route = () => { const p = parseCode(quickCode(quick)), legs = planTour(p.seed, p.wild, p.via); return `<div><h3>The route: ${legs.length} worlds</h3><div class="styles">${legs.map((q, i) => `<div class="style"><i class="sw ${q.layout}"></i>${i + 1}. ${BIOMES[q.biome].name}</div>`).join('')}</div><p class="blurb">A portal at the end of each world leads into the next. Another seed is another route.</p></div>`; }, tour = () => quick.mode === 'tour';
  const row = (n, v, k, two) => optRow(n, v, k, undefined, two);
  show(() => [`<section class="card mid tall"><h2>Quick race</h2><div class="stack">${btn('Race', 'go', undefined, 'main')}
    ${row('Players', quick.players, 'players')}<p class="pads">${padText()}</p>${btn('Controllers', 'seats')}${btn('Who is playing', 'who')}${row('Computer rivals', quick.bots ? C.RIVALS[quick.level].name : 'Off, humans only', 'bots')}${row('Event', MODES[quick.mode], 'mode')}${tour() ? route() : ['drift', 'rally'].includes(quick.mode) ? '' : `${row('Shortcut road', cutOn(quick) ? 'On' : 'Off', 'cut', true)}`}${tour() ? '' : cutOn(quick) ? `${about()}<p class="blurb">One fixed road with a narrow, sandy shortcut across the infield. Shorter, but slower to run and easy to hit the wall in.</p>` : `${row('Biome', quick.biome === 'any' ? 'Chosen by seed' : BIOMES[quick.biome].name, 'biome')}${about()}${row('Road shape', quick.classic ? 'Original' : 'Made for this world', 'classic', true)}`}${row(quick.bots ? 'Rivals' : 'Upgrade level', C.LEAGUES[quick.league].name, 'league')}${tour() ? '' : `${['drift', 'rally'].includes(quick.mode) ? '' : row('Laps', quick.laps, 'laps')}${quick.mode === 'drift' || quick.classic || cutOn(quick) ? '' : row(quick.mode === 'rally' ? 'Stage length' : 'Lap length', lapWord(quick), 'lap')}`}
    <label>Track seed or share code<div class="row"><input id="seed" value="${esc(cutOn(quick) ? quick.cut : quick.seed)}" maxlength="120" spellcheck="false" autocomplete="off">${btn('New seed', 'shuffle', undefined, 'fit')}</div></label></div>
    ${save?.favorites.length ? `<h3>Favorite tracks</h3><div class="stack">${save.favorites.map((c) => { const p = parseCode(c); return item(esc(p.seed), p.tour ? 'Grand Tour' : BIOMES[p.biome].name + (p.layout === CLASSIC ? ', original road' : '') + (p.rally ? ', rally' : '') + (p.lap ? `, ${p.lap} seconds` : '') + (p.cut ? ', with a shortcut' : ''), save.records[c] ? fmt(save.records[c]) : 'No time', 'fav', c); }).join('')}</div>` : ''}
    <div class="stack" style="margin-top:14px">${btn('Back', 'back')}</div></section>`,
  { go: () => { grab(); startQuick(); }, seats: () => { grab(); seatsMenu(quickMenu); }, who: () => { grab(); save ??= newSave(); birds.seats(quick.players, quickMenu, false); }, players: turn('players', 'Players', () => crewRows(SEATS)), bots: () => { grab(); pickOne({ title: 'Computer rivals', rows: () => [...C.RIVALS.map((r, i) => [i, r.name, r.note]), [-1, 'Off, humans only', 'Only the people here']], now: () => (quick.bots ? quick.level : -1), set: (v) => { quick.bots = v >= 0; if (v >= 0) quick.level = v; fit(); savePrefs(); preview(); } }); }, mode: turn('mode', 'Event', () => modesFor(quick).map((m) => [m, MODES[m], MODE_NOTES[m], { see: `mode:${m}` }])), biome: turn('biome', 'Biome', () => biomeRows('Chosen by seed', 'The track seed decides')), cut: () => { const on = cutOn(quick); grab(); quick.cut = on ? null : SHORTCUT; savePrefs(); redraw(); preview(); }, classic: () => { grab(); quick.classic = !quick.classic; savePrefs(); redraw(); preview(); }, league: turn('league', 'Rivals and upgrades', leagueRows), laps: turn('laps', 'Laps', lapRows), lap: turn('lap', quick.mode === 'rally' ? 'Stage length' : 'Lap length', lapLengths), shuffle: () => { quick.cut = null; quick.seed = randomSeedName(); quick.tame = false; savePrefs(); redraw(); preview(); },
    fav: (c) => { const p = takeCode(c); quick.mode = p.tour ? 'tour' : p.rally ? 'rally' : ['rally', 'tour'].includes(quick.mode) ? 'circuit' : quick.mode; savePrefs(); startQuick(); }, back: () => { grab(); menu(); } }], 'quick');
}
/** Quick races give everyone the league's standard garage, so they test skill rather than savings. */
const standardMods = (li) => C.modsFor(C.buildFor(C.rivalBudget(li)));
function startQuick(over = {}) {
  const q = { ...quick, ...over }; if (!modesFor(q).includes(q.mode)) q.mode = 'circuit';
  const code = over.code ?? quickCode(q), li = q.league, base = save ?? newSave();
  const n = !q.bots ? 0 : { circuit: 8, rally: 8, tour: 8, elimination: 6, duel: 1 + q.players, drift: q.players }[q.mode] - q.players, field = C.makeField(code, n, li), boss = C.LEAGUES[li].events.at(-1).rival;
  if (q.mode === 'duel') Object.assign(field[0], { name: boss.name, arch: boss.arch, look: C.bossOf(li).look });
  const us = Array.from({ length: q.players }, (_, i) => ({ ...C.humanEntrant(base, i), mods: standardMods(li) })), trial = C.LEAGUES[li].events.find((e) => e.type === 'drift');
  startRace({ code, title: parseCode(code).seed, entrants: [...field.map((f) => C.rivalAt(q.level, f, li, code)), ...us], opts: { laps: q.laps, mode: q.mode, timeLimit: trial.seconds, target: trial.target }, li, humansOnly: !q.bots }, 'quick', { ...q, code });
}

/** Somebody you know and you, two laps, right here. Whoever is in the crew runs along. */
function grudgeRace(id, back) {
  const q = birdOf(save, id); if (!q) return back(); const li = hang.at, us = Array.from({ length: save.crew }, (_, i) => C.humanEntrant(save, i)), day = save.bonds.day, code = quickCode({ ...quick, mode: 'circuit', biome: PLACES[li].biome, seed: `${q.name.split(' ')[0]} ${day + 1}`, via: null, tame: false, classic: false, cut: null }), ai = racerOf(q, 'A0', `duel/${day}`);
  startRace({ code, title: `${q.name} against ${save.crew > 1 ? 'your crew' : save.players[0].name}`, entrants: [C.toEntrant(ai, li, `duel/${id}/${day}`, C.rivalBudget(li, save.players.slice(0, save.crew)), C.heatOf(save) + 0.1), ...us], opts: { laps: 2, mode: 'circuit' }, li, back, again: () => grudgeRace(id, back) }, 'grudge');
}
// ---------- campaign: the hangout is home, and the race board in it has everything else
let league = -1;
/** Whatever the story owes you first, then home. at: 'board' when you come back from a race. */
/** How hard the rivals of this campaign try. On a LAN only the host decides. */
const levelWord = () => C.LEVELS[C.levelOf(T())].name, levelRow = () => (lan.camp.link && !lan.camp.link.host ? '' : `<button class="opt more" data-do="level">Difficulty <b>${levelWord()}</b></button>`);
function levelMenu(back, title = 'Campaign difficulty') {
  pickOne({ title, always: true, back, head: () => `<p>${C.adapts(T()) ? `Right now the rivals are ${C.moodOf(T())}.` : 'It stays like this until you change it.'} It counts from the next race, never costs you money or progress, and you can change it whenever you like.</p>`, rows: () => Object.entries(C.LEVELS).map(([k, l]) => [k, l.name, l.note]), now: () => C.levelOf(T()), set: (v) => { C.setLevel(T(), v); persist(); } });
}
function campaign(at) {
  const save = T(), again = () => campaign(at); if (S.needsCatchUp(save)) return meetStory(); const scenes = S.due(save); setCrew(mates()); if (scenes.length) return story.play(scenes, again); if (S.cribWaiting(save)) return crib.open(); const late = S.tuckAway(save); if (late.length) persist(); hang.home(at); if (mine().players.slice(0, mates()).some((p) => p.refund)) toast('Your old upgrades were paid back. Spend the Shrimp Bucks in the garage!'); if (late.length) toast(`New in the codec: ${late.join(', ')}. A scene from an earlier chapter.`);
}
/** The race board, over the hangout it stands in. li: the chapter to show. */
function raceBoard(li) {
  settle(); state = 'paused'; league = li ?? hang.at; const save = T(), L0 = lan.camp.link, n = mates(), crewed = () => { setCrew(save.crew); persist(); hang.regroup(); raceBoard(league); }, more = (k) => { L0.more(k); raceBoard(league); }, off = () => (L0 ? L0.quit() : hang.out(menu));
  show(() => {
    const L = C.LEAGUES[league], open = C.leagueOpen(save, league), a = save.active, act = a && C.findEvent(a.id), types = { cup: (e) => `${e.races.length} races`, drift: (e) => `Drift trial: ${e.target} points in ${e.seconds} s`, elimination: () => 'Last place is out every lap', rally: () => 'Point-to-point rally', tour: () => 'Grand Tour: five to seven worlds, joined by portals', boss: () => '1v1 rival showdown, unlocks the next league' };
    const todo = S.nextStep(save), gifts = S.presents(save), last = Math.max(4, C.LEAGUES.findLastIndex((_, i) => C.leagueOpen(save, i)) + 1);     // the road past the Apex is not on the board until there is one
    const list = L.events.map((e) => { const r = C.record(save, e.id), can = C.eventOpen(save, e.id); return item(esc(e.name), can || !open ? types[e.type](e) : `Reach the podium in ${CAMPAIGN.unlock.cupsForBoss - C.cupsPassed(save, L)} more cup${CAMPAIGN.unlock.cupsForBoss - C.cupsPassed(save, L) > 1 ? 's' : ''}`, !can ? 'Locked' : r.won ? 'Won' : r.best ? ord(r.best) : 'New', 'event', e.id, { off: !can }); }).join('');
    return [`<section class="card mid tall"><h2>${todo.act === 'done' ? 'Home by supper' : save.champion && league < 5 ? 'Apex Avian Champion' : 'Race board'}</h2>
      <div class="tabs">${C.LEAGUES.map((l, i) => (i <= last ? tab(C.leagueOpen(save, i) ? l.name.replace(' Championship', '').replace(' Grand Prix', '') : `Locked ${i + 1}`, 'league', i, i === league) : '')).join('')}</div>
      ${save.players.slice(0, save.crew).map((p, i) => { const at = L0 ? L0.seatOf(i) : i; return `<p class="purse"><span>${esc(p.name)}</span><b>${at >= 0 ? `${money(mine().players[at].bucks)}, ${glitter(mine().players[at].sequins)}` : 'On the LAN'}</b><span>Level ${C.playerLevel(p)}</span></p>`; }).join('')}
      <div class="stack" style="margin-bottom:14px">${todo.act === 'done' ? `<p class="aim"><b>${todo.title}.</b> ${todo.why}</p>` : item(`Next: ${esc(todo.title)}`, esc(S.fill(save, todo.why)), 'Go', 'next', '', { cls: 'go' })}${Q.atlasOpen(save) ? item('The Grand Tour', S.questStep(save) ? `Marguerite\'s map. Next: ${esc(S.questStep(save).title)}` : 'Every page has footprints on it. Run any of it again', `${Q.doneRuns(save)}/${Q.ATLAS.events.length}`, 'atlas', '', { cls: S.questStep(save) && todo.act === 'done' ? 'go' : '' }) : league >= 5 ? item('The Grand Tour', 'Marguerite is still drawing it. Finish the story first', 'Later', 'atlas', '', { off: true }) : ''}${league !== hang.at && hang.reached(league) ? item(`Go to ${PLACES[league].name}`, PLACES[league].sub, save.hang?.been[PLACES[league].id] ? 'Visit' : 'New', 'hang') : ''}${gifts.length && (!L0 || L0.host) ? item('Open a Christmas present', 'A short Christmas scene, apart from the story', gifts.length > 1 ? `${gifts.length} left` : 'Open', 'gift') : ''}${btn(`Back to ${PLACES[hang.at].name}`, 'resume')}</div>
      ${open ? `<h3>Chapter ${league + 1}: ${CHAPTERS[league].title}</h3><p class="aim">${esc(S.fill(save, S.goalOf(save, league)))}</p>` : ''}
      <div class="stack">${open ? list : `<p>Beat ${esc(C.LEAGUES[league - 1].events.at(-1).rival.name)} to open the ${esc(L.name)}.</p>`}</div><p class="note"></p>
      <h3>Team</h3><div class="stack">${btn('Garage', 'garage', undefined, 'alt')}${btn('Who is playing', 'who', undefined, 'alt')}${btn('Codec: the story so far', 'codec', undefined, 'alt')}${btn('Controllers', 'seats')}${levelRow()}${n < SEATS && !L0?.full ? `<button class="opt" data-do="add">Player ${n + 1} <b>Press to drop in</b></button>` : ''}${n > 1 ? `<button class="opt" data-do="drop">Player ${n} <b>Racing. Press to drop out</b></button>` : ''}${save.crew > 1 && (!L0 || L0.host) ? `<button class="opt" data-do="team">Points <b>${save.team === 'coop' ? 'Co-op squad, combined' : 'Versus, individual'}</b></button>` : ''}${btn(L0 ? (L0.host ? 'Close the LAN game' : 'Leave the LAN game') : 'Main menu', 'quit')}</div><p class="pads" style="margin-top:14px">${padText()}</p></section>`,
    { league: (i) => { league = +i; redraw(); }, atlas: () => atlasMenu(null, () => raceBoard(league)), gift: () => hang.out(() => { const id = S.unwrap(save); persist(); id ? story.play([id], () => campaign('board')) : campaign('board'); }), codec: () => codec(() => raceBoard(league)), next: () => { if (!L0) return hang.out(goNext); L0.want('next'); resume(); }, resume, hang: () => { if (!L0) return hang.open(league); L0.want('go', { li: league }); resume(); }, garage: () => { garageFor = { crew: n, back: () => raceBoard(league) }; garage(0); }, seats: () => seatsMenu(() => raceBoard(league)), level: () => levelMenu(() => raceBoard(league)), quit: off, who: () => birds.seats(n, () => (L0 ? raceBoard(league) : crewed())), add: () => birds.who(n, { back: () => raceBoard(league), then: () => { if (L0) return more(n + 1); C.addPlayer(save); crewed(); } }), drop: () => { if (L0) return more(n - 1); C.dropPlayer(save); crewed(); }, team: () => { save.team = save.team === 'coop' ? 'versus' : 'coop'; persist(); redraw(); },
      event: (id) => { if (save.active && save.active.id !== id && save.active.race > 0 && swap !== id) { swap = id; return toast(`This abandons ${act.ev.name}. Press again to switch.`); } swap = null; if (L0) { L0.want('event', { id }); return resume(); } if (save.active?.id !== id) C.startEvent(save, id); persist(); hang.out(launch); } }];
  }, 'board');
}
let swap = null;
/** The Grand Tour quest: five sheets of map, four runs on each, the great run, and the twenty-two worlds that get their color back. */
let sheet = null;
function atlasMenu(k = null, back = () => raceBoard()) {
  state = 'paused'; const save = T(), L0 = lan.camp.link, now = Q.nextRun(save); sheet = k ?? (now ? Q.sheetOf(now.id) : Q.SHEETS.length);
  show(() => {
    const last = sheet >= Q.SHEETS.length, list = last ? [Q.FINAL] : Q.SHEETS[sheet].events, ink = Q.inked(save), done = Q.doneRuns(save), open = Q.sheetOpen(save, sheet), a = save.active, act = a && C.findEvent(a.id);
    const rows = list.map((e) => { const r = C.record(save, e.id), can = Q.runOpen(save, e), ok = Q.passed(save, e); return item(esc(e.name), can ? `${e.via.length} worlds. ${Q.asks(e)}` : !open ? (last ? 'Beat Crumple on all five sheets first' : 'This sheet is still folded') : `Finish ${Q.DUEL_AT - Q.tried(save, sheet)} more run${Q.DUEL_AT - Q.tried(save, sheet) > 1 ? 's' : ''} on this sheet`, !can ? 'Locked' : ok ? 'Done' : r.runs ? 'Try again' : 'New', 'event', e.id, { off: !can, cls: e === now ? 'go' : '' }); }).join(''), sel = list.find((e) => e === now) ?? list[0];
    return [`<section class="card mid tall"><h2>The Grand Tour</h2>
      <p class="purse"><span>Marguerite's map</span><b>${done} of ${Q.ATLAS.events.length} runs done</b><span>${ink.size} of ${Object.keys(BIOMES).length} worlds in color</span></p>
      <div class="tabs">${Q.SHEETS.map((S, i) => tab(Q.sheetOpen(save, i) ? S.name : `Sheet ${i + 1}`, 'sheet', i, i === sheet)).join('')}${tab('The great run', 'sheet', Q.SHEETS.length, last)}</div>
      ${act && act.league === Q.ATLAS ? `<p class="aim">You are in the middle of <b>${esc(act.ev.name)}</b>.</p>` : ''}
      <div class="stack">${rows}</div>
      <p class="aim" style="margin-top:14px">${esc(S.whyOf(sel.id))}</p>
      <p class="aim"><b>Reward:</b> ${last ? 'The Golden Atlas, 40,000 Shrimp Bucks and 20,000 sequins' : `${esc(Q.SHEETS[sheet].gift.map((g) => wareOf(...g.split(':')).name).join(', '))}, and sequins, for beating Crumple on this sheet`}</p>
      <h3>The twenty-two worlds</h3><div class="atlas">${Object.entries(BIOMES).map(([id, b]) => `<figure class="${ink.has(id) ? 'on' : ''}${list.some((e) => e.via.includes(id)) ? ' here' : ''}"><img src="data/previews/biome-${id}.webp" alt="" loading="lazy"><figcaption>${b.name}</figcaption></figure>`).join('')}</div>
      <p class="note"></p><div class="stack">${btn('Race board', 'back')}</div></section>`,
    { sheet: (i) => { sheet = +i; redraw(); }, back, event: (id) => { if (save.active && save.active.id !== id && save.active.race > 0 && swap !== id) { swap = id; return toast(`This abandons ${act.ev.name}. Press again to switch.`); } swap = null; if (L0) { L0.want('event', { id }); return resume(); } if (save.active?.id !== id) C.startEvent(save, id); persist(); hang.out(launch); } }];
  }, 'atlas'); panel.querySelector('.item.go')?.focus({ preventScroll: true });
}
/** Do whatever the pointer says: carry on, travel, or start the event. */
function goNext() { const save = T(), todo = S.nextStep(save); if (todo.act === 'done') return campaign(); if (todo.act === 'resume') return launch(); if (todo.act === 'travel') return story.play([todo.id, ...(C.LEAGUES[todo.li].id === 'lagoon' ? ['lagoon.nana'] : [])], () => campaign()); C.startEvent(save, todo.id); persist(); launch(); }
function launch() { const save = T(), go = () => { if (lan.camp.on) return lan.camp.link.race(); const r = C.currentRace(save); startRace({ ...r, title: `${r.title}: ${r.sub}` }, 'campaign'); radio(S.radioRaw(save)); }, first = S.beforeRace(save); setCrew(mates()); story.play(first, go); }

// ---------- story
/** A save from before the campaign had a story. */
function meetStory() {
  state = 'menu'; setCrew(mates()); if (ses?.ctx !== 'attract') attract(); const save = T(), scenes = S.backlog(save), begin = (watch) => () => { S.catchUp(save); persist(); story.play(watch ? scenes : [], () => campaign()); };
  show(() => [`<section class="card"><h2>The campaign has a story now</h2><p>You are already on your way through it. Nothing you have won changes.</p><div class="stack">${btn(`Watch the story so far (${scenes.length} scenes)`, 'watch', undefined, 'main')}${btn('Pick it up from here', 'jump', undefined, 'alt')}${btn('Back', 'back')}</div><p style="margin:14px 0 0">You can watch any of them later in the codec, on the pause page.</p></section>`, { watch: begin(true), jump: begin(false), back: menu }]);
}
/** The codec: every scene seen so far, ready to watch again. back: where it was opened from. A scene closes the hangout, so everybody is put back where they stood. */
function codec(back = raceBoard) {
  settle(); state = 'menu'; const pages = S.album(T()), past = S.recap(T()), again = () => codec(back), watch = (ids) => story.play(ids, again, { replay: true });
  show(() => [`<section class="card mid tall"><h2>Codec</h2><p>${pages.length ? 'Every scene you have seen, ready to watch again.' : 'Scenes are kept here once you have seen them.'}</p>${past.length ? `<div class="stack">${btn('Read the story so far', 'past', undefined, 'main')}</div>` : ''}${pages.map((c, i) => `<h3>${c.li < 0 ? '' : `Chapter ${c.li + 1}: `}${esc(c.title)}</h3><div class="stack">${c.scenes.map((x) => item(esc(x.name), '', 'Watch', 'watch', x.id)).join('')}${c.scenes.length > 1 ? btn(`Watch all ${c.scenes.length} in a row`, 'all', i, 'alt') : ''}</div>`).join('')}<div class="stack" style="margin-top:14px">${btn('Back', 'back', undefined, 'main')}</div></section>`, { past: () => soFar(0, () => codec(back)), watch: (id) => watch([id]), all: (i) => watch(pages[+i].scenes.map((x) => x.id)), back: () => back() }]);
}
/** The story so far in a few sentences a chapter, one chapter a page, and on the last page what you are after now. */
function soFar(i, back) {
  const save = T(), past = S.recap(save), todo = S.nextStep(save), list = [...past.map((c, k) => ({ h: `Chapter ${k + 1}: ${c.title}`, t: c.text })), { h: 'Right now', t: `${todo.title}. ${S.fill(save, todo.why ?? '')}` }], c = list[i], go = (k) => () => soFar(k, back);
  show(() => [`<section class="card mid"><h2>${esc(c.h)}</h2><p style="text-align:left">${esc(S.fill(save, c.t))}</p><div class="stack">${i < list.length - 1 ? btn('Next', 'on', undefined, 'main') : ''}${i ? btn('Previous', 'prev', undefined, 'alt') : ''}${btn('Back to the codec', 'back')}</div></section>`, { on: go(i + 1), prev: go(i - 1), back }]);
}
/** A word from the radio while everybody lines up. */
let radioT = 0, radioNext = null; const radioBox = $('#radio');
function radio(raw) { radioNext = null; if (raw && ses?.sim?.open > 0 && ses.race?.entrants.some((e) => e.cue)) { radioNext = raw; raw = null; }   /* somebody has something to say in the opening film first */ const who = S.gridVoice(T()), text = raw && S.fill(T(), raw); radioT = text ? (mates() > 1 ? 4.6 : 7) : 0; radioBox.hidden = !text; if (!text) return; radioBox.innerHTML = `<b>${esc(S.nameOf(T(), who))}</b><br>${esc(text)}`; if (audio.say(clipOf(who, raw, T().crew), { wire: true })) return; for (let i = 0; i < 7; i++) setTimeout(() => { if (state === 'race') audio.chatter(CAST[who === 'radio' ? 'al' : who].look.form, true); }, 250 + i * 130); }
const pirates = createPirates({ audio, box: radioBox, esc, save: () => save, settings, persist: () => persist() }), runPirates = (dt) => { if (!pirates.on) return; if (ses?.ctx !== 'hang' || radioT) return pirates.stop(); if (state !== 'race' || link()) return pirates.hide(); pirates.tick(dt, ses.sim.locals().some((b) => b.talk)); };
const runRadio = (dt) => { if (radioNext && state === 'race' && !(ses?.sim?.open > 0)) radio(radioNext); if (!radioT) return; if (!['race', 'paused', 'loading'].includes(state)) return radio(null); radioBox.hidden = state !== 'race'; if (state === 'loading') return; radioBox.style.cssText = ses.sim.locals().length > 1 && (settings.split === 'horizontal' || ses.sim.locals().length > 2) ? 'zoom:min(1,var(--ui));top:calc(50% - 31px)' : 'bottom:calc(11*var(--vh))'; if (state === 'race' && (radioT -= dt) <= 0) radio(null); };

// ---------- garage
let garageTry = null, lastFocus = null, lastIn = null;   // lastIn: the last thing highlighted in a menu
const tryFrom = (el, leave) => { if (state !== 'garage' || !garageTry) return; const b = el?.closest?.('button,input'); if (['wear', 'buy'].includes(b?.dataset.do)) garageTry(b.dataset.arg); else if (b && leave) garageTry(null); };
panel.addEventListener('pointermove', (e) => { if (mouse) tryFrom(e.target, false); });
/** Read once a frame, because focus events do not fire while the window is in the background. */
const watchFocus = () => { const el = document.activeElement; if (el !== lastFocus) { lastFocus?.classList.remove('lit'); lastFocus = el; if (panel.contains(el)) lastIn = el; tryFrom(el, true); } previews.update(post.dt || 1 / 60, el, mouse); el?.classList.toggle('lit', !mouse && panel.contains(el)); };
/** The shelf of a slot, cheapest first; at Christmas the seasonal things stand in front. */
const shelfOf = (P, k) => C.shelf(P, k).sort((a, b) => (a.price && b.price ? seasonal(k, b.id) - seasonal(k, a.id) : 0) || a.price - b.price || a.level - b.level);
let garageFor = null;                                  // party mode and the hangouts borrow the garage: { crew, back, only: 'tune' | 'wear' | 'wear:' and a shop of the open world }
/** One upgrade of a flamingo, written out: what it is good for, and every attribute it lifts, from what it is now to what one more level makes of it. */
function gainsOf(levels, k) {
  const n = levels[k], top = n >= C.TIERS;
  return `${UPGRADES.upgrades[k].role}. ${top ? 'Fully trained' : ''}<i class="gains">${gains(levels, k).map((a) => `<i><u>${a.name}</u><em>${percent(a.now)}${top ? '' : ` <q>${percent(a.next)}</q>`}</em><s><s style="width:${Math.min(100, (a.next / a.full) * 100).toFixed(1)}%"></s><s style="width:${Math.min(100, (a.now / a.full) * 100).toFixed(1)}%"></s></s></i>`).join('')}</i>`;
}
/** What a stretch of the seasonal shelf is there for, and for how long. */
const shelfHead = (id) => { const o = onNow().find((q) => q.id === id), n = o && daysLeft(o); return `<h3 class="when">${!o ? 'Christmas <small>until January 1</small>' : `${/^m\d/.test(id) ? `Piece of the month: ${o.name}` : o.name} <small>${n === 1 ? 'last day today' : n < 15 ? `${n} days left` : `until ${dateText(o.to)}`}</small>`}</h3>`; };
/** Whoever was paid back for the 25 old upgrades and has not been to the garage since. */
const owed = (P) => (P?.refund > 0 ? `Upgrades are simpler now: five instead of 25. Everything ${esc(P.name)} had paid for the old ones is back in the purse: ${money(P.refund)}.` : '');
function garage(who, slotTab = 'up') {
  const crew = garageFor?.crew ?? save.crew, only = garageFor?.only;
  const store = only?.startsWith('wear:') ? only.slice(5) : null, tuning = () => slotTab === 'up', year = () => store === 'almanac' || ((!only || only === 'wear') && slotTab === 'now'), part = (id) => (store || year() ? id.split(':') : [slotTab, id]);   // a shop of the open world has one shelf for everything, so its rows say which slot they are for; so has the seasonal shop, which every garage and clothes shop has a door to
  let trying = null, armed = null;                       // item on show, item waiting for a second press
  const costOf = (P, c, slot = slotTab) => { const lv = C.playerLevel(P); return c.price === 0 || P.owned.includes(`${slot}:${c.id}`) ? { own: true } : lv < c.level ? { why: `Unlocks at level ${c.level}` } : P.sequins < c.price ? { why: `${glitter(c.price - P.sequins)} short` } : {}; };
  /** Highlighting an item puts it on the bird; leaving the list puts the real outfit back. Nothing is spent or saved. */
  const tryOn = (id) => {
    if (id === trying || !(stage instanceof GarageStage)) return; const P = p(); trying = id; if (armed !== id) armed = null;
    const up = tuning() && id && UPGRADES.upgrades[id], [slot, own] = id && !up ? part(id) : [slotTab, id], c = !up && id && wareOf(slot, own), note = panel.querySelector('.note'); panel.querySelectorAll('.item.arm').forEach((b) => { b.classList.remove('arm'); b.querySelector('b').textContent = b.dataset.was; });
    if (up) { // turn the muscles that do the work to the camera
      const n = P.upgrades[id], look = C.lookOfPlayer(P); look.gear[id] = Math.min(C.TIERS, n + 1); stage.setLook(look, false, id); if (note) note.textContent = n >= C.TIERS ? `${up.name}: fully upgraded.` : `${up.name} level ${n + 1}: faster, and a little fitter.`; return;
    }
    if (!c) { stage.setLook(C.lookOfPlayer(P)); if (note) note.textContent = ''; return; }
    stage.preview({ ...C.lookOfPlayer(P), [slot]: own }, slot); const s = costOf(P, c, slot);
    if (note) note.textContent = P.look[slot] === own ? `Wearing ${c.name}.` : s.own ? `Trying on ${c.name}. You own it.` : `Trying on ${c.name}. ${glitter(c.price)}${s.why ? `, ${s.why.toLowerCase()}` : ''}.`;
  };
  state = 'garage'; const p = () => save.players[who]; if (parked) hud.msg = []; if (!(stage instanceof GarageStage)) setStage(new GarageStage(C.lookOfPlayer(p()))); else stage.setLook(C.lookOfPlayer(p()));
  garageTry = tryOn;
  show(() => {
    const P = p(), lv = C.playerLevel(P), S = COSMETICS.slots;
    const fitted = (keys) => keys.reduce((n, k) => n + P.upgrades[k], 0), owned = (k) => C.shelf(P, k).filter((c) => c.price === 0 || P.owned.includes(`${k}:${c.id}`)).length;
    const body = tuning() ? statKeys.map((k) => { const n = P.upgrades[k], cost = C.upgradeCost(k, n); return item(`${UPGRADES.upgrades[k].name} <span class="pips">Level ${n} of ${C.TIERS}</span>`, gainsOf(P.upgrades, k), cost === null ? 'Maxed' : money(cost), 'buy', k, { off: cost === null || P.bucks < cost, cls: 'up' }); }).join('')
      : (year() ? C.almanac() : store ? storeWares(store) : shelfOf(P, slotTab).map((c) => [slotTab, c])).map(([slot, c], i, L) => { const own = c.price === 0 || P.owned.includes(`${slot}:${c.id}`), on = (P.look[slot] ?? 'none') === c.id, low = lv < c.level, mixed = store || year(), head = year() && (i === 0 || L[i - 1][1].when !== c.when) ? shelfHead(c.when) : ''; return head + item(`${c.body ? `<i class="dot" style="background:linear-gradient(120deg,${c.body} 45%,${c.tip ?? c.body} 55% 78%,${c.accent} 79%)"></i>` : ''}${esc(c.name)}`, `${mixed ? `${S[slot]}. ` : ''}${own ? 'Owned' : low ? `Level ${c.level}` : year() ? 'In season' : store ? 'Only sold here' : seasonal(slot, c.id) ? 'Christmas only' : 'Available'}`, on ? 'Wearing' : own ? 'Wear' : glitter(c.price), 'wear', mixed ? `${slot}:${c.id}` : c.id, { cls: on ? 'on' : !own && (low || P.sequins < c.price) ? 'dim' : '' }); }).join('');
    return [`<section class="card mid tall"><h2>${store ? esc(STORES[store].name) : only ? esc(PLACES[hang.at][only === 'tune' ? 'tuner' : 'shop']) : 'Garage'}</h2>${crew > 1 ? `<div class="tabs">${save.players.slice(0, crew).map((q, i) => tab(esc(q.name), 'who', i, i === who)).join('')}</div>` : ''}
      <p class="purse">${store || only === 'wear' ? '' : `<b>${money(P.bucks)}</b>`}${only === 'tune' ? '' : `<b class="sequins">${glitter(P.sequins)}</b>`}<span>Level ${lv}</span><span>${fitted(statKeys)} of ${statKeys.length * C.TIERS} upgrades</span></p>
      ${only === 'tune' || store ? '' : `<div class="stack">${btn('Create your flamingo: shape, face, colours', 'create', undefined, 'alt')}</div>`}${P.refund ? `<p class="aim"><b>${owed(P)}</b></p>` : ''}${only === 'tune' || store ? '' : `<h3>${only === 'wear' ? 'Style' : 'Upgrades and style'}</h3><div class="tabs">${only === 'wear' ? '' : tab('Upgrades', 'tab', 'up', slotTab === 'up')}${Object.entries(S).filter(([k]) => C.shelf(P, k).length > 1).map(([k, n]) => tab(n, 'tab', k, slotTab === k)).join('')}${tab('Seasonal shop', 'tab', 'now', slotTab === 'now')}</div>`}
      <p style="margin-bottom:10px">${tuning() ? 'Each level lifts everything you see listed. Press to buy. Your flamingo stays dressed as it is and only gets fitter. Rivals spend more as you do, from the next event on.' : year() ? `Highlight to try on. Press twice to buy. What you buy is yours all year. Next: ${esc(nextUp().name)}, from ${dateText(nextUp().from)}.` : store ? 'Highlight to try on. Press twice to buy. No other shop has these. What you buy joins your wardrobe.' : `Highlight to try on. Press twice to buy. Clothes and colors cost sequins, which you earn beside shrimp bucks, most of all in party games and hangouts. You own ${owned(slotTab)} of ${C.shelf(P, slotTab).length}.${yule() ? ' Christmas things leave the shop after January 1, but what you buy is yours for good.' : ''}`}</p><div class="${tuning() ? 'stack' : 'wares'}">${body}</div><p class="note tryon" aria-live="polite"></p>
      <label style="margin-top:14px">Name<input id="name" maxlength="14" value="${esc(P.name)}"></label><div class="stack" style="margin-top:14px">${btn('Done', 'back', undefined, 'main')}</div></section>`,
    { create: () => { rename(); garageTry = null; creator.open(who, { crew, back: () => { garage(who, slotTab); } }); }, who: (i) => { rename(); garage(+i, slotTab); }, tab: (k) => { rename(); tryOn(null); slotTab = k; redraw(); if (k === 'dance') stage.setLook(C.lookOfPlayer(p()), true); }, back: () => { rename(); save.players.slice(0, crew).forEach((q) => { delete q.refund; }); persist(); const g = garageFor; garageFor = null; g ? g.back() : resultInfo ? results(true) : campaign('board'); },
      buy: (k) => { if (C.buyUpgrade(P, k)) { audio.fx('uiBuy'); persist(); trying = k; stage.setLook(C.lookOfPlayer(P), false, k); stage.sparkle(); redraw(); toast(`${UPGRADES.upgrades[k].name} level ${P.upgrades[k]}.`); } }, wear: (id, b) => {
        const [slot, own] = part(id), c = wareOf(slot, own), s = costOf(P, c, slot); tryOn(id);
        if (s.why) return toast(`${c.name}: ${s.why.toLowerCase()}. Preview only.`);
        if (!s.own && armed !== id) { armed = id; const t = b.querySelector('b'); b.dataset.was = t.textContent; b.classList.add('arm'); t.textContent = `Buy for ${glitter(c.price)}?`; return toast(`Press again to buy ${c.name}.`); }
        armed = trying = null; const r = C.chooseCosmetic(P, slot, own); if (r === 'bought') { audio.fx('uiBuy'); stage.sparkle(); } persist(); stage.setLook(C.lookOfPlayer(P), slotTab === 'dance'); redraw(); } }];
  });
  const rename = () => { const v = $('#name')?.value.trim(); if (v) { p().name = v.slice(0, 14); persist(); } };
}

// ---------- racing
function startRace(race, ctx, quickSpec) {
  if (!parseCode(race.code).tour) return setOff(race, ctx, quickSpec); state = 'loading';   // five to seven worlds take a few seconds to build: say so first
  show(() => ['<section class="card mid"><h2>Grand Tour</h2><p>Opening the portals…</p></section>', {}]); requestAnimationFrame(() => setTimeout(() => { if (state === 'loading') setOff(race, ctx, quickSpec); }, 30));
}
function setOff(race, ctx, quickSpec) { hide(); document.activeElement?.blur(); resultInfo = null; setSession(race, ctx); setCrew(ses.sim.locals().length); ses.quickSpec = quickSpec; state = 'race'; const tune = audio.nextSong(BIOMES[ses.track.biome].song, ses.world.style, ses.track.biome); hud.tune(settings.sound ? tune : null); }
function pause(note = '', by, typed) {
  if (state !== 'race') return; state = 'paused'; restWheel(); coach.from(by, typed); if (ses.ctx === 'lan') return lan.paused(note); if (ses.ctx === 'crib') return crib.paused(note); if (ses.ctx === 'hang') return hang.paused(note); if (ses.ctx === 'resort') return resort.paused(note); if (ses.party) return party.paused(note); pausePanel(note);
}
function pausePanel(note) {
  const camp = ses.ctx === 'campaign';
  const n = ses.sim.humans().length;
  show(() => [`<section class="card"><h2>Paused</h2>${note ? `<p>${esc(note)}</p>` : ''}<div class="stack">${btn('Resume', 'resume', undefined, 'main')}${ses.canJoin() ? btn(`Player ${n + 1} drops in now`, 'add', undefined, 'alt') : ''}${n > 1 ? btn(`Player ${n} drops out`, 'drop', undefined, 'alt') : ''}${btn('Controllers', 'seats')}${camp ? levelRow() : ''}${btn('Restart race', 'restart')}${btn(camp ? `Leave to ${PLACES[hang.reach()].name}` : ses.race.back ? `Back to ${PLACES[hang.at].name}` : 'Quit to menu', 'quit')}</div>
    <details><summary>Options</summary>${optionList()}</details><details><summary>Controls</summary>${controls()}</details><p class="pads">${padText()}</p><p>Track code: ${esc(ses.track.code)}</p></section>`,
  { resume, opt, level: () => levelMenu(() => pausePanel(note)), seats: () => seatsMenu(() => pausePanel(note)), restart: () => (ses.race.again ? ses.race.again() : camp ? launch() : startQuick(ses.quickSpec)), quit: () => (ses.race.back ? ses.race.back() : camp ? campaign('board') : quickMenu()),
    drop: () => { ses.leave(() => new AIDriver(AI_DATA.archetypes.technical, AI_DATA.leagues[ses.race.li], 'sub')); if (camp) { C.dropPlayer(save); persist(); } setCrew(n - 1); resume(); },
    add: () => birds.who(n, { live: true, poor: camp, back: () => pausePanel(note), then: () => { const joiner = save.players[n]; if (camp) { C.addPlayer(save); persist(); } ses.join(joiner.name, C.lookOfPlayer(joiner), buildTuning(camp ? C.modsFor(joiner.upgrades) : standardMods(ses.race.li))); setCrew(n + 1); resume(); } }) }], 'pause');
}
function resume() { hide(); state = 'race'; last = performance.now(); }

// ---------- podium and results
/** Write a campaign race into the save, then let the story take note. */
function side(f) { try { return f(); } catch (e) { console.error(e); return null; } }   // the radio and the story may trip, but never keep anybody from the results
const close = (sim) => { const save = T(), id = save.active.id, out = C.finishRace(save, sim), top = sim.ranked.find((r) => r.human >= 0), clocked = !['drift', 'elimination'].includes(sim.mode); side(() => noteRace(save, { type: out.type, event: out.title, boss: out.type === 'boss', won: out.type === 'drift' ? out.won : top.rank === 1, raceNo: out.raceNo ?? 1, raceOf: out.raceCount ?? 1, stats: { walls: top.stats.wallHits, resets: top.stats.resets, passes: top.overtakes }, order: sim.ranked.map((r) => ({ name: r.name, human: r.human, rank: r.rank, time: clocked ? r.finishTime : 0, best: C.bestLapOf(r) })) })); side(() => S.afterRace(save, id, out)); return out; };
/** The results, whatever happens: if something in them breaks, there is still a way on from the finished race. */
function finish() {
  side(bank); try { results(); } catch (e) { console.error(e); state = 'results'; const camp = ses?.ctx === 'campaign', L = lan.camp.link; if (camp) side(persist); resultInfo = null;
    show(() => [`<section class="card"><h2>Race finished</h2><p>The results page could not be drawn, but the race counts.</p><div class="stack">${btn('Continue', 'on', undefined, 'main')}${L ? btn('Leave the LAN game', 'quit') : btn('Main menu', 'menu')}</div></section>`, { on: () => (ses?.race?.back ? ses.race.back() : camp ? campaign('board') : ses?.party || L ? menu() : quickMenu()), quit: () => L.quit(), menu: () => menu() }]); }
}
/** back: again, after the garage. told: what the LAN host made of the race, at a guest. */
const crier = createCrier(audio, { on: () => AI_HERE && settings.crier !== false && settings.voices, seek: () => AI_HERE && settings.voices && (settings.crier !== false || settings.ownVoices !== false) }), birdVoices = createBirdVoices(audio, { on: () => AI_HERE && settings.ownVoices !== false && settings.voices && crier.there }), talk = createTalk({ on: () => AI_HERE && settings.chat !== false }); audio.birds = birdVoices;
const pep = createPep({ save: () => save, settings, audio, persist: () => side(persist), money, esc });
function results(back = false, told = null) {
  if (!back) side(() => pep.note(ses));
  const L = lan.camp.link, race = L && lan.camp.place !== 'game' && lan.spec?.camp === 'race'; if (race && !L.host && !back && !told) return;
  if (ses?.ctx === 'lan' && !race) return lan.finished();
  if (ses?.ctx === 'crib') return crib.finished();
  if (ses?.party) { const s = ses.sim, ball = !!s.clubs || !!s.game.final || s.game.motor; party.finished(); if (!ball) side(() => crier.result((s.ranked ?? []).map((r) => ({ name: r.name, human: r.human, rank: r.rank })), { party: true })); return; }
  state = 'results';
  if (told) resultInfo = { ...told, camp: true, code: ses.track.code, biome: ses.finale };
  else if (!back) {
    const sim = ses.sim, camp = race || ses.ctx === 'campaign';
    resultInfo = { camp, quickSpec: ses.quickSpec, code: ses.track.code, biome: ses.finale, li: ses.race.li, mode: sim.mode, target: sim.target, won: sim.won, order: sim.ranked.map((r) => ({ id: r.id, name: r.name, human: r.human, rank: r.rank, time: r.finishTime, est: r.estimated, out: r.out, left: r.left, best: C.bestLapOf(r), top: r.stats.topSpeed, drift: r.stats.driftDist, score: Math.round(r.stats.driftScore), look: ses.looks[r.id] })), out: camp ? close(sim) : null, ...(ses.ctx === 'grudge' ? { grudge: ses.race.back, bonds: C.afterRace(save, sim) } : {}) }; if (ses.ctx === 'grudge') persist();
    if (camp) persist(); if (race) { const o = resultInfo.out; L.results(resultInfo, () => (o.eventDone ? campaign('board') : launch())); }
    const mine = resultInfo.order.filter((r) => r.human >= 0).some((r) => r.rank === 1); audio.cheer(sim.mode === 'drift' ? sim.won : mine);
  }
  if (told) audio.cheer(told.mode === 'drift' ? told.won : told.order.some((r) => r.human >= 0 && r.human < SEATS && r.rank === 1));
  if (!back) { const R0 = resultInfo; side(() => { R0.tip = pep.pick(ses, () => state === 'results' && resultInfo === R0); }); }
  if (resultInfo.out?.unlocked?.length) audio.fx('unlock', { after: 1.6 });
  if (!back && resultInfo.mode !== 'drift') side(() => crier.result(resultInfo.order));
  const R = resultInfo; setStage(new PodiumStage(R.order, R.biome));
  const u = settings.metric ? [3.6, 'KPH'] : [2.237, 'MPH'], trial = R.mode === 'drift', us = R.order.filter((r) => r.human >= 0).sort((a, b) => a.human - b.human), lead = R.order[0], o = R.out;
  const title = trial ? (R.won ? 'Target hit!' : 'Not quite enough drift') : R.order.length === 1 ? `Finished in ${fmt(lead.time)}` : lead.human >= 0 ? `${esc(lead.name)} wins!` : us.length === 1 ? `You finished ${ord(us[0].rank)}` : `${esc(lead.name)} wins`;
  show(() => {
    const fav = save?.favorites.includes(R.code), next = R.grudge ? 'Continue' : R.camp ? (o.eventDone ? 'Continue' : 'Next race') : 'Next race';
    return [`<section class="card mid tall"><h2>${title}</h2>
      ${o ? `<p>${esc(o.title)}${o.type === 'cup' ? `, race ${o.raceNo} of ${o.raceCount}` : ''}${o.type === 'cup' && o.eventDone ? `. Cup result: ${ord(o.place)}` : ''}${o.record ? '. New track record!' : ''}</p>${o.note ? `<p${o.pass ? ' class="good"' : ''}>${esc(o.note)}</p>` : ''}${o.unlocked.map((x) => `<p class="good">${esc(x)}</p>`).join('')}` : ''}${(R.bonds ?? o?.bonds ?? []).map(([n, w, good]) => `<p class="${good ? 'good' : 'foe'}"><b>${esc(n)}</b>: ${esc(w)}</p>`).join('')}
      <div class="stack" style="margin-bottom:16px"><div class="row">${btn(next, 'next', undefined, 'main')}</div><div class="row">${L || R.grudge ? '' : btn('Replay seed', 'replay')}${save ? btn('Upgrade garage', 'garage', undefined, 'alt') : ''}</div><div class="row">${save ? btn(fav ? 'Remove favorite' : 'Save to favorites', 'fav') : ''}${L ? btn(L.host ? 'Close the LAN game' : 'Leave the LAN game', 'quit') : btn('Main menu', 'menu')}</div></div>
      ${pep.html(R.tip, (l, a) => btn(l, a, undefined, 'alt'))}<div class="scroll"><table><tr><th>Pos</th><th>Racer</th>${trial ? '<th>Score</th>' : `<th>Time</th>${R.mode === 'tour' ? '' : '<th>Best lap</th>'}`}<th>Top ${u[1]}</th><th>Drift</th></tr>${R.order.map((r) => `<tr class="${r.human >= 0 ? 'me' : ''}"><td>${r.rank}</td><td>${esc(r.name)}</td>${trial ? `<td>${r.score} / ${R.target}</td>` : `<td>${r.left ? 'Dropped out' : r.out ? 'Knocked out' : fmt(r.time)}${r.est ? ' est.' : ''}</td>${R.mode === 'tour' ? '' : `<td>${fmt(r.best)}</td>`}`}<td>${Math.round(r.top * u[0])}</td><td>${Math.round(r.drift)} m</td></tr>`).join('')}</table></div>
      ${o ? `<div class="pay">${[...o.pay].sort((a, b) => a.racer.human - b.racer.human).map((p) => `<div><h3>${esc(p.racer.name)} earned ${money(p.total)} and ${glitter(p.sequins)}</h3><table>${p.items.map((x) => `<tr><td>${esc(x.label)}</td><td>${x.amount}</td></tr>`).join('')}</table>${p.levelUp ? `<p class="good">Level ${p.levelUp} reached. New things in the shops.</p>` : ''}</div>`).join('')}
      ${o.standings ? `<div><h3>Cup points</h3><table>${o.standings.map((s, i) => `<tr class="${s.human ? 'me' : ''}"><td>${i + 1}. ${esc(s.name)}</td><td>${s.points}</td></tr>`).join('')}</table></div>` : ''}</div>` : ''}
      <p style="margin:12px 0 0">Track code: ${esc(R.code)}. Scroll with the right stick.</p></section>`,
    { pep: () => { const { h, part } = R.tip; garageFor = L ? { crew: mates(), back: () => results(true) } : null; garage(h); setTimeout(() => panel.querySelector(`[data-do=buy][data-arg="${part}"]`)?.focus(), 60); }, quit: () => L.quit(), next: () => { if (L) return L.want('on'); if (R.grudge) { resultInfo = null; return R.grudge(); } if (!R.camp) { quick.seed = randomSeedName(); quick.tame = false; quick.via = null; savePrefs(); return startQuick({ ...R.quickSpec, code: undefined, tame: false, via: null, seed: quick.seed }); } resultInfo = null; o.eventDone ? campaign('board') : launch(); },
      replay: () => startQuick(R.quickSpec ?? { code: R.code, bots: true, players: us.length, league: R.li, laps: 3, mode: R.mode }), garage: () => { garageFor = L ? { crew: mates(), back: () => results(true) } : null; garage(0); }, fav: () => { toggleFavorite(save, R.code); persist(); redraw(); }, menu: () => { resultInfo = null; menu(); } }];
  });
}

// ---------- mouse or controller: whichever was used last. Browsers hide the highlight after a click and never bring it back for a controller, so the game draws its own.
import { PACE, menuPointer } from './ui/menuPointer.js';
let mouse = false, slid = 0;
const useMouse = (on) => { mouse = on; slid = 0; document.body.classList.toggle('pad', !on); };
addEventListener('pointerdown', () => useMouse(true)); addEventListener('pointermove', (e) => { if (!mouse && (slid += Math.abs(e.movementX) + Math.abs(e.movementY)) > 6) useMouse(true); });   // a bumped desk is not a mouse in use
// ---------- controller focus: move to the nearest control in the pressed direction
const pointer = menuPointer(useMouse);
const activeMenu = () => document.getElementById('cloud-modal') ?? panel;
function menuNav(m) {
  const root = activeMenu(), modal = root !== panel;
  if (panel.hidden && !modal) return;
  if (m.up || m.down || m.left || m.right || m.ok || m.back) {
    const lost = !root.contains(document.activeElement), next = root.querySelector('.say [data-do=next]'), blind = mouse || lost; useMouse(false);
    if (lost) (!modal && lastIn?.isConnected ? lastIn : root.querySelector('[data-first]') ?? root.querySelector('button:not(:disabled),input:not(:disabled)'))?.focus();   // a click on an empty spot had let go of it
    if (blind && m.ok && next) next.focus(); else if (blind && !m.back) return document.activeElement?.scrollIntoView({ block: 'nearest' });   // show where you are before anything moves or gets pressed
  }
  if (m.scroll) (root.querySelector('.tall,.card') ?? root).scrollTop += m.scroll * 16;      // right stick
  const dir = m.up ? [0, -1] : m.down ? [0, 1] : m.left ? [-1, 0] : m.right ? [1, 0] : null, cur = document.activeElement;
  if (dir && !dir[1] && cur?.type === 'range' && root.contains(cur)) return;      // a slider takes left and right itself
  if (dir && cur?.closest('.pick')) { const all = [...root.querySelectorAll('.pick button')]; all[all.indexOf(cur) + (dir[1] || 0)]?.focus(); }   // a list goes in order, whatever its last button floats over
  else if (dir) {
    const all = [...root.querySelectorAll('button:not(:disabled),input:not(:disabled),summary')].filter((e) => e.offsetParent !== null), a = (root.contains(cur) && cur !== root ? cur : all[0])?.getBoundingClientRect(); if (!a) return; let best = null, bs = Infinity;
    for (const e of all) { if (e === cur) continue; const b = e.getBoundingClientRect();
      const along = dir[1] ? (dir[1] > 0 ? b.top - a.bottom : a.top - b.bottom) : dir[0] > 0 ? b.left - a.right : a.left - b.right; if (along < -4) continue;
      const off = dir[1] ? Math.max(0, b.left - a.right, a.left - b.right) + Math.abs(b.left - a.left) * 0.1 : Math.max(0, b.top - a.bottom, a.top - b.bottom) * 8, sc = along + off * 2; if (sc < bs) { bs = sc; best = e; } }
    best?.focus();
  }
  if (m.ok) document.activeElement?.click?.();
  if (m.back) (modal ? root.querySelector('[data-do=back],#cs-close,#cs-skip') : root.querySelector('[data-do=resume]') ?? root.querySelector('[data-do=back]'))?.click();
}

/** Text fields of the menus, with a controller: a press on one brings up the keys. True while they are there. */
const keys = createKeys({ esc }); document.addEventListener('keydown', (e) => { if (keys.on && e.isTrusted) keys.shut(); });
function keysOn(m, dt) {
  const root = activeMenu(), modal = root !== panel;
  if (keys.on && ((panel.hidden && !modal) || !root.contains(keys.field))) keys.shut(); if (keys.on) { const L = input.slots.filter((q) => q.index >= 0), B = { du: BTN.UP, dd: BTN.DOWN, dl: BTN.LEFT, dr: BTN.RIGHT, jump: BTN.CROSS, circle: BTN.CIRCLE, sq: BTN.SQUARE, tri: BTN.TRIANGLE, l1: BTN.L1, r2: BTN.R2 }, far = (k) => L.reduce((a, q) => (Math.abs(q[k] ?? 0) > Math.abs(a) ? q[k] : a), 0); keys.tick({ ...Object.fromEntries(Object.entries(B).map(([k, b]) => [k, L.some((q) => q.prev?.[b])])), mx: far('stickX'), my: -far('stickY') }, dt); /* straight from the controllers: players hear nothing of them while a menu is up */ return true; }
  const el = document.activeElement; if (!m.ok || mouse || (panel.hidden && !modal) || !root.contains(el) || !isText(el)) return false; const slot = input.slots.find((s, i) => s.index >= 0 && !input.onGlass(i)); if (!slot) return false; keys.open(el, { loose: true, id: slot.id, send: 'Done' }); return true;
}

/** Hold left or right on a pad to move the slider under the highlight; it speeds up the longer you hold. */
let pushT = 0, pushN = 0;
function nudge(push, dt) {
  const el = document.activeElement; if (!push || panel.hidden || el?.type !== 'range') { pushT = pushN = 0; return; }
  if ((pushT -= dt) > 0) return; pushT = pushN++ ? 0.055 : 0.32; el[push > 0 ? 'stepUp' : 'stepDown'](); el.dispatchEvent(new Event('input', { bubbles: true }));
}
let tasteT = 0;
panel.addEventListener('input', (e) => { const k = e.target.dataset?.level; if (!k) return; settings.levels[k] = e.target.value / 100; audio.start(); audio.setLevels(settings.levels); panel.querySelector(`[data-share=${k}]`).textContent = share(k); savePrefs(); clearTimeout(tasteT); tasteT = setTimeout(() => audio.sample(k), 140); });
panel.addEventListener('keydown', (e) => { if (e.target.type === 'range' && ['ArrowUp', 'ArrowDown'].includes(e.code)) { e.preventDefault(); menuNav({ [e.code === 'ArrowUp' ? 'up' : 'down']: true }); } });

// ---------- frame
const santaFlight = new SantaFlight(audio);
hangTinsel(panel);
const inMenu = () => ['menu', 'garage', 'results', 'loading'].includes(state);   // where the soundtrack plays
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { if (!gone) audio.start(); });        // a browser stays silent until somebody presses something
/* A controller counts as a press too, whatever is pressed on it; and where the browser has nothing against sound, it starts with the page. */
const soundOn = () => { if (!gone && audio.ctx?.state !== 'running' && navigator.userActivation?.hasBeenActive !== false) audio.start(); };
if (!new URLSearchParams(location.search).has('debug')) { const probe = new AudioContext(); setTimeout(() => { if (probe.state === 'running' && !gone) audio.start(); probe.close(); }, 400); }
/** A menu is up: whatever is pressed belongs to it, and the game behind it feels nothing. */
const covered = () => state !== 'race' || activeMenu() !== panel || (!panel.hidden && !!panel.querySelector('button,input')); input.menuUp = covered;
let wasLive = false, calm = 0;   // calm: until then a menu that came up by itself takes no yes or no, so nobody hammering a button picks something unseen
/** The buttons on the glass: which ones, or null where a menu, a scene or a game with buttons of its own is up. */
const touchWords = (o) => { if (state !== 'race' || covered() || stage || !ses || ses.ctx === 'attract') return null; const typing = document.getElementById('typing'); return typing && !typing.hidden ? null : layoutOf(ses, o); };
function tick(dt, time) {
  input.glass = touchPad.frame(touchWords, dt, { real: input.slots.some((s, i) => s.index >= 0 && !input.onGlass(i)), shape: settings }); hud.glass = touchPad.on; const polled = input.poll();
  const { menu: m, seats } = polled, live = state === 'race', players = covered() ? idle() : polled.players, w = roomy(), h = innerHeight; full.pads(input.touched); if (input.touched) soundOn();
  if (wasLive && !live) calm = performance.now() + 350; wasLive = live; if (performance.now() < calm) m.ok = m.back = false;
  if (setupUI) setupUI(dt); if (mouse && input.touched && (live || seating || choosing)) useMouse(false);
  { const root = activeMenu(), free = settings.cursor in PACE; if (covered()) pointer.frame(m, dt, { on: free && (root !== panel || !panel.hidden) && !keys.on && !seating && !choosing && !m.pause, where: root, zoomed: root === panel, mouse, pace: PACE[settings.cursor] }); else pointer.frame(m, dt, { on: false }); }
  if (state !== 'paused') input.only = null; if (activeMenu() !== panel) { if (!keysOn(m, dt)) menuNav(m); } else if (live && m.pause) pause('', m.by, m.typed); else if (seating) runSeats(m, seats, dt); else if (choosing) choosing(seats, m, dt); else if (m.pause && !panel.hidden && panel.querySelector('.pick')) menuNav({ back: true }); else if (keysOn(m, dt)) { /* the keys on the screen have the controller */ } else if (state === 'paused' && m.pause) ses?.ctx === 'lan' ? lan.resume() : resume(); else menuNav(m);
  watchFocus(); crier.tick(dt); nudge(m.push, dt); creator.update(dt, m.turn); story.update(dt); runRadio(dt); runPirates(dt); lan.camp.tick(dt); const shared = ses?.ctx === 'hang' && !!ses.wire;
  const moving = state !== 'waiting' && (state !== 'paused' || !!ses?.wire?.guest || shared);   // a LAN guest's menu cannot stop the race for everyone
  post.dt = dt; advanceTrip(moving ? dt : 0, settings.trip === 'full' ? 1 : 0.15); hud.clear();
  if (live && ses?.id === 'hoops' && players.some((p, i) => p.view && i < SEATS)) { settings.court = nextView(settings.court); savePrefs(); ses.humans.forEach((b) => hud.say(b.human, VIEWS[settings.court], '#ffd21f', 1.2)); }
  if (parked) parked.tick(dt, time, lan.inputs(idle()), true);
  if (ses?.sim?.game?.view && ses.ctx === 'party' && !stage) party.phones.frame(ses.sim, state === 'race' ? 'play' : state); else party.phones.frame(null, 'menu');
  if (stage) {
    stage.update(dt); stage.view(innerWidth / h); post.side = null; post.render(stage.scene, [{ x: 0, y: 0, w: 1, h: 1, camera: stage.cam, rush: 0 }, ...(stage.insets?.() ?? [])], stage.keep); audio.foley.kit = null; audio.update([], { active: true, listeners: 0, menu: inMenu(), bed: stage.set ? WORLDS[stage.biome] : null });
  } else {
    if (moving) ses.tick(dt, time, party.phones.inputs(lan.inputs(live || !shared ? players : idle()), ses.sim), live || shared);
    post.side = [edge.l / innerWidth, edge.r / innerWidth]; const ps = ses.panes(settings.split, moving ? dt : 0, w, h, players, live); post.render(ses.world.scene, santaFlight.fly(ses, ps, moving ? dt : 0, live));
    audio.foley.kit = ses.party ? ses.foley ?? null : null;
    if (ses.party) { ses.draw(ps, moving ? dt : 0, state === 'menu' || state === 'results'); audio.update(live && ses.racing?.() || [], { menu: inMenu(), active: live, bed: live ? ses.foley?.bed ?? null : null, listeners: Math.max(1, ses.humans.length), finalLap: live && (ses.hurry || (ses.first && ses.sim.limit - ses.sim.time < 45)) }); }
    else {
    if (ps[0]?.film) ses.director.hud(hud); else if (ses.ctx !== 'attract') { ps.forEach((p) => hud.draw(p.seat.human, ses.view[p.seat.id], ses.sim, p, moving ? dt : 0, settings.metric, ses.colors, ses.show ?? ses.view, p.camera)); hud.frame(ps.length, settings.split, ses.sim, ses.view, ses.colors); }
    const heard = []; if (live) ps.forEach((p) => { heard[p.seat.human] = ses.view[p.seat.id]; });
    audio.update(heard, { menu: inMenu(), active: live, bed: live ? WORLDS[ses.world.biome ?? ses.track.biome] : null, listeners: ps.length, finalLap: live && ses.sim.laps > 1 && ses.sim.mode !== 'drift' && ps.some((p) => p.seat.lap === ses.sim.laps) });
    }
    if (live && ses.sim.phase === 'done' && ses.idle > (ses.director?.stay ?? ses.stay ?? 2.6)) finish();
  }
  pep.tick(dt);
  input.flushRumble(!live); if (triggers.on) triggers.frame(stage ? null : feelFor(ses, players, { live, gunOf }), pads(), lamps()); if ((live && ses?.ctx === 'hang') || (ses?.ctx === 'hang' && ses.wire) || parked) hang.update(); hang.typingNow(post.dt || 1 / 60, players);
}
/** Nobody touching anything: what a hangout hears from players who are busy in a menu. */
const idle = () => Array.from({ length: SEATS }, () => ({ ...REST, taps: [] }));
/** The small counter in the corner: frames a second over the last half second, and the size they are drawn at. */
const seen = { n: 0, t: 0 }; const countFrame = (raw) => { seen.n++; if ((seen.t += raw) < 0.5) return; rate.textContent = `${Math.round(seen.n / seen.t)} FPS at ${post.w} \u00d7 ${post.h}`; seen.n = seen.t = 0; };
function frame(now) {
  if (gone) return; requestAnimationFrame(frame); if (settings.hz && now - last < 1000 / settings.hz - 2) return; const raw = (now - last) / 1000, ask = settings.hz ? 1 / settings.hz : 0; last = now; if (raw <= 0) return; if (settings.fps) countFrame(raw);
  // Hold the frame rate: after a second of slow frames, render at a lower resolution.
  if (state === 'race' && raw < 0.2) { slowFrames = clamp(slowFrames + (raw > Math.max(1 / 45, ask * 1.3) ? 1 : -0.5), 0, 60); if (slowFrames >= 60 && settings.steady && settings.res * auto > FLOOR + 0.001) { auto = Math.max(FLOOR / settings.res, auto - 0.15); slowFrames = 0; fastT = 0; resize(); }
    fastT = raw < Math.max(1 / 55, ask * 1.1) ? fastT + raw : 0; if (fastT > 8 && auto < 1 && raises < 3) { auto = Math.min(1, auto + 0.15); raises++; fastT = 0; resize(); } }   // recover after a hiccup, but do not oscillate
  // A new scene's shaders are being built: a race holds still until they are there, a menu goes on.
  const K = post.kiln; if (K.busy && state === 'race' && !K.look()) return; K.patient = true; try { tick(Math.min(raw, 0.1), now / 1000); } finally { K.patient = false; }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('pagehide', () => { if (gone) return; persist(); disk.flush(); files.flush(); triggers.rest(); });
import { padList as pads } from './input/rim.js';
/** Seasons and careers of Flamingsketball, each in a file of its own. */
const files = courtFiles(storage), moveIn = (revive, tell) => adopt(files, store, revive, tell);
/** Basketball in quick play uses the skills and badges of a flamingo's own career. They are looked up when a menu opens, and kept up to date while a career is played. */
const cards = () => { if (save) handOut(save.players, files).catch(() => {}); };
{ const write = files.write, drop = files.drop; files.write = (id, kind, title, sub, S) => { if (kind === 'career' && S?.career && save) for (const p of save.players) if (p.name === S.birds.h0?.name) p.court = courtOf(S); return write(id, kind, title, sub, S); }; files.drop = async (id) => { await drop(id); cards(); }; }
const coach = createHoopsPause({ show, esc, btn, pickOne, audio, kit, grab, toast: (t) => toast(t), redraw: () => redraw?.(), session: () => ses, tell: () => lan.guest });
for (const e of ['keydown', 'keyup']) panel.addEventListener(e, (ev) => { if ((input.shut || ev.repeat || performance.now() < calm) && (ev.code === 'Enter' || ev.code === 'Space') && !ev.target.matches?.('input[type=text],input:not([type]),textarea')) { ev.preventDefault(); ev.stopPropagation(); } }, true);   // somebody else paused
progress.save = () => save;
const party = createParty({
  portrait: async (look, slot) => portrait(renderer, look, slot),   // a promise: the picture is read back off the card a frame or two later
  coach, storage, panel,
  files, cards, adopt: moveIn, grab, toast: (t) => toast(t), show, hide, pickOne, listen, crewRows, btn, item, esc, money, glitter, audio, hud, kit, padText, settings, savePrefs, optionList, opt, resume, persist, menu, seats: seatsMenu, setStage, setSession: (s) => setSession(s, 'party'), crew: setCrew,
  wheel: { name: (i) => { const s = input.slots[i]; return s?.index >= 0 ? wheelOf(s.id)?.name ?? '' : ''; }, setup: (i, back, key) => { if (input.configure(i)) setupMenu(i, back, key); else back(); } },
  birds: () => birds, save: () => save, ensureSave: () => { save ??= newSave(); persist(); }, redraw: () => redraw(), state: (s) => { state = s; }, stage: () => stage, session: () => ses, garage: (i, crew, back) => { garageFor = { crew, back }; garage(i); },
});
const creator = createCreator({
  show, btn, tab, esc, panel, audio, persist, save: () => save, look: C.lookOfPlayer, redraw: () => redraw(), state: (s) => { state = s; garageTry = null; }, stage: () => stage,
  natural: (p, k) => { const { form, ...rest } = p.look, L = resolveLook(k === 'cTip' && form?.cBody ? { ...rest, form: { cBody: form.cBody } } : rest); return { cBody: L.body, cTip: L.tip ?? form?.cBody ?? L.body, cAccent: L.accent, cBeak: form?.cAccent ?? L.accent, cNib: '#1c1a22', cEye: '#1c1a22', cLegs: '#ff9d76', cTuft: form?.cTip ?? form?.cBody ?? L.tip ?? L.body, cMark: '#ff6b8f', cNeck: L.body, cHead: L.tip ?? L.body, cWing: L.tip ?? L.body, cWingTip: '#1c1a22', cTail: L.body, cBrow: form?.cTuft ?? '#1c1a22', cLid: L.tip ?? L.body, cKnee: form?.cLegs ?? '#ff9d76', cFoot: form?.cLegs ?? '#ff9d76', cCoat: form?.cAccent ?? L.accent, cNeckP: form?.cAccent ?? L.accent, cLegP: form?.cAccent ?? L.accent, cWingP: form?.cAccent ?? L.accent }[k]; },
  ready: (look, who) => { if (!(stage instanceof GarageStage)) setStage(new GarageStage(look(save.players[who]))); return stage; }, garage: (i, crew, back) => { garageFor = { crew, back }; garage(i); },
});
const link = () => lan.camp.link, mine = () => save;
/** Who sits where, out of every flamingo on this computer. */
const birds = createFlockMenu({
  show, btn, item, tab, esc, money, glitter, C, toast: (t) => toast(t), audio, flock, creator, rows: previews.rows, menu, persist, redraw: () => redraw(), bank: () => side(bank), save: () => (save ??= newSave()), state: (s) => { state = s; garageTry = null; },
  see: (look) => { if (!(stage instanceof GarageStage)) setStage(new GarageStage(look)); else stage.setLook(look); },
  /** Everybody whose earnings a player at this computer could catch up with. n: how many play here. */
  party: (seat, n) => { const L0 = lan.camp.on ? lan.camp.link : null, all = L0 ? T().players.map((p, i) => [p, L0.seatOf(i)]).filter(([, at]) => at < 0) : []; return [...save.players.slice(0, n).filter((_, i) => i !== seat), ...all.map(([p]) => p)]; },
});
const story = createStory({ link, show, hide, btn, esc, panel, audio, persist, setStage, save: T, state: (s) => { state = s; } });
const crib = createCrib({ pickOne, link, mine, item, redraw: () => redraw(), stage: () => stage, setStage, show, hide, btn, esc, money, glitter, audio, hud, kit, padText, persist, resume, story, campaign: () => campaign('board'), seats: seatsMenu, crew: setCrew, save: T, state: (s) => { state = s; }, session: () => ses, setSession: (s) => setSession(s, 'crib') });
const busy = () => !!parked || (ses?.ctx === 'hang' && state !== 'race');
const hang = createHang({ talk, birdVoices, playing: () => state === 'race' && !parked, bonds: () => settings.bonds, grudge: (id, back) => { audio.quiet(false); grudgeRace(id, back); }, savePrefs, link, mine, busy, settle: () => { settle(); resume(); }, play: (id, crew, name, back) => party.visit(id, crew, name, back), gameOpen: (id) => gameOpen(save, id), houseGames: (one, V) => { settle(); state = 'paused'; party.choose({ title: V.name, ids: V.games, off: (id) => (gameOpen(save, id) ? '' : shutWord(id)), one, back: resume, state: 'specials' }); }, optionList, hangOptionList, opt, cloud, cloudMenu, show, hide, btn, item, esc, money, glitter, audio, hud, kit, C, padText, persist, resume, board: raceBoard, codec, menu, birds, levelRow, levelMenu, joiner: (n) => { n > save.crew ? C.addPlayer(save) : C.dropPlayer(save); setCrew(save.crew); persist(); }, seats: seatsMenu, crew: setCrew, save: T, state: (s) => { state = s; }, session: () => ses, setSession: setHang, garage: (i, crew, back, only) => { garageFor = { crew, back, only }; garage(i, only?.startsWith('wear') ? 'palette' : 'up'); } });
const resort = createResort({ show, hide, btn, item, esc, audio, hud, kit, C, padText, pickOne, crewRows, optRow, opt, optionList, toast, resume, menu, seats: (back) => seatsMenu(back, input.crew), seat: (n) => { seatPlayers(save, n); persist(); }, crew: setCrew, save: () => save, ensureSave: () => { save ??= newSave(); persist(); }, state: (s) => { state = s; }, stateIs: (s) => state === s, session: () => ses, setSession: (s) => setSession(s, 'resort') });
const lan = createLan({ coach, cards, mine, S, story, crib, hang, campaign, launch, goNext, out: hang.out, busy, clear: clearAway, radio: () => radio(S.radioRaw(T())), shown: (info) => { clearAway(); results(false, info); }, birds, arcade: () => ({ level: LEVELS[party.rules.level].off && T().crew < 2 ? 1 : party.rules.level, rules: party.rules }), stage: () => stage, setStage,
  files, adopt: moveIn, grab, show, screen: () => (panel.hidden ? null : screen?.id), pickOne, listen, crewRows, lapRows, lapLengths, lapWord, leagueRows, biomeRows, modeNotes: MODE_NOTES, hide, btn, item, esc, money, glitter, C, quick, settings, savePrefs, hud, audio, kit, padText, optionList, opt, cloud, cloudMenu, resume, persist, menu, fmt, toast, slots: COSMETICS.slots, modes: MODES, modesFor, codeOf: quickCode, cutOn, SHORTCUT, standard: standardMods,
  crew: setCrew, seat: (n) => { seatPlayers(save, n); persist(); }, seats: (back) => seatsMenu(back, input.crew), save: () => save, ensureSave: () => { save ??= newSave(); persist(); }, redraw: () => redraw(), state: (s) => { state = s; }, stateIs: (s) => state === s, session: () => ses,
  begin: (race, isRace) => { setSession(isRace ? race : new PartySession(race.id, race.entrants, race.opts, kit), 'lan'); setCrew(Math.max(1, ses.sim.locals().length)); }, lineup: (looks) => { if (stage instanceof LineupStage) stage.show(looks); else setStage(new LineupStage(looks)); },
  create: (crew, back) => creator.open(0, { crew, back }), podium: (list, race, at) => setStage(new PodiumStage(list, at ? at.biome : race ? ses?.finale ?? parseCode(race.code).biome : 'salt', at?.style)),
});
const afterMenuReady = () => {
  if (cloud.getSession()?.token) {
    cloud.syncNow(store, flock, { idle: () => state === 'menu' }).then((r) => { if (r?.ok) onCloudSynced(r); }).catch(() => {});
  } else if (cloud.shouldPromptFirstTime({ visiting: lan.visiting, params })) {
    cloudMenu(true);
  }
};
if (shouldPlayIntro(params, lan.visiting)) {
  state = 'intro';
  attract();
  startIntro({ audio, versionLine: versionLine(), onDone: () => { menu(); afterMenuReady(); } });
} else {
  menu();
  if (lan.visiting) lan.open();
  else afterMenuReady();
}
requestAnimationFrame((t) => { last = t; requestAnimationFrame(frame); });
if (params.has('debug')) window.__game = { backend: { kind: back.kind, drawing: back.drawing, requested: back.requested }, triggers, get parked() { return parked; }, T, post, get ses() { return ses; }, put(id, birds, opts) { setSession(new PartySession(id, birds, opts, kit), 'party'); resume(); return ses; }, get sim() { return ses?.sim; }, get track() { return ses?.track; }, get state() { return state; }, get save() { return save; }, set save(s) { save = s; }, get stage() { return stage; }, get auto() { return auto; }, set auto(v) { auto = v; resize(); }, resize, opt, chip, tick, input, renderer, settings, quick, startQuick, launch, garage, campaign, C, results, audio, party, lan, seatsMenu, creator, story, crib, hang, resort, S, codec };
// Saves the browser has lost come back from the copies on disk.
disk.sync(store, flock, () => state === 'menu').then((back) => { if (back.length) store.gather(flock); if (save && back.length && !disk.newer?.includes(slot)) flock.take(save); if (!back.length) { if (disk.flamingos && state === 'menu') { toast('Your flamingos are back.'); menu(); } return; } if (!save || !store.has(slot) || disk.newer?.includes(slot)) { if (!back.includes(slot)) { slot = settings.slot = back[0]; savePrefs(); } save = store.load(slot); if (save) flock.take(save); } if (state === 'menu') menu(); toast(disk.newer?.length === back.length ? 'You played on in another browser. This is the newest save.' : `Your saves are back: ${back.map((n) => `slot ${n + 1}`).join(', ')}.`); });
