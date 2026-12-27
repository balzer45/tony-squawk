// Three save slots in localStorage, with validation, migration, and text export for backups.
import { cleanRoll, newRoll } from '../party/rollLevels.js';
import { wareOf } from '../core/data.js';
import { KINDS, cap, none, oldWorth } from '../core/parts.js';
import { cleanForm } from '../core/form.js';
import { cleanStory, newStory } from '../story/state.js';
import { cleanRadio, newRadio } from '../story/pirate.js';
import { cleanHang, newHang } from '../hangout/hang.js';
import { cleanBonds, newBonds } from './bonds.js';
import { PLACES } from '../hangout/places.js';
import { cleanKits } from '../party/opsGuns.js';
import { cleanCars } from '../motor/garage.js';
import { cleanTally, newTally } from './tally.js';
import { cleanPep, newPep } from './hints.js';
import { formatCode, near, parseCode } from '../track/library.js';

export const VERSION = 1, SLOTS = 3, MAX_PLAYERS = 4;
export const statKeys = KINDS;
// The key keeps the game's first name so that older saves still load.
const KEY = (n) => `flamingo-gp/save/${n}`, LEAGUE = (n) => `flamingo-gp/league/${n}`;

export const STARTERS = ['pink', 'sky', 'tangerine', 'grape'];          // everyone starts in, and owns, a different colour
export const newPlayer = (i) => ({ name: `Player ${i + 1}`, bucks: 0, sequins: 0, earned: 0, xp: 0, joined: i === 0,
  upgrades: none(), owned: i > 1 ? [`palette:${STARTERS[i]}`] : [],
  look: { palette: STARTERS[i], eyewear: 'none', shoes: 'none', decal: 'none', trail: 'rainbow', dance: 'hop' }, kits: cleanKits(null), cars: cleanCars(null), tally: newTally(), pep: newPep() });

/** Laps became half as long again in layouts 3, so a best time from before no longer says anything about the same code. It is kept, under a name of its own. */
const short = (code) => `${code}|short`;
/** Art styles began to shape the roads in layouts 2. Times and favorites from before then belong to the original roads. */
const toOriginal = (code) => (/\/CLASSIC$/.test(code) ? code : `${code}/CLASSIC`);
export const newSave = () => ({ version: VERSION, layouts: 4, updated: 0, crew: 1, team: 'versus', champion: false, players: Array.from({ length: MAX_PLAYERS }, (_, i) => newPlayer(i)), events: {}, active: null, records: {}, favorites: [], story: newStory(), hang: newHang(), bonds: newBonds(), radio: newRadio(), roll: newRoll(), heat: 0.25, level: 'adaptive' });

const num = (x, d = 0) => (Number.isFinite(x) && x >= 0 ? x : d);
/** One flamingo out of anything. i: the seat it had, for what is missing. */
export function cleanPlayer(q, i = 0, p = newPlayer(i)) {
  if (!q) return p; if (typeof q.id === 'string' && /^[a-z0-9]{8,20}$/.test(q.id)) p.id = q.id;
  p.name = String(q.name ?? p.name).slice(0, 14); p.bucks = num(q.bucks);
  /* sequins pay for looks since 0.105.0. Whoever has none yet starts with as many as there are shrimp bucks in the purse, not counting what came back for old upgrades */ p.sequins = q.sequins === undefined ? Math.min(20000, Math.max(0, Math.round(num(q.bucks) - num(q.refund)))) : num(q.sequins);
  p.earned = num(q.earned); p.xp = num(q.xp); p.joined = !!q.joined || i === 0;
  for (const k of statKeys) p.upgrades[k] = cap(q.upgrades?.[k]);
  /* 25 upgrades became five in 0.102.0: what the old ones cost goes back into the purse, once, because what is saved from here on has only the five */
  const back = oldWorth(q.upgrades); p.bucks += back; if (back || num(q.refund)) p.refund = num(q.refund) + back;
  p.owned = Array.isArray(q.owned) ? q.owned.filter((x) => typeof x === 'string') : [];
  for (const k of Object.keys(p.look)) if (wareOf(k, q.look?.[k])) p.look[k] = q.look[k];
  if (wareOf('hat', q.look?.hat) && q.look.hat !== 'none') p.look.hat = q.look.hat;
  p.kits = cleanKits(q.kits); p.cars = cleanCars(q.cars); p.tally = cleanTally(q.tally); p.pep = cleanPep(q.pep); const form = cleanForm(q.look?.form); if (Object.keys(form).length) p.look.form = form; return p;
}
/** Accepts anything, returns a usable save or null. Unknown fields are dropped; bad numbers are reset. */
export function normalise(raw) {
  if (!raw || typeof raw !== 'object' || raw.version > VERSION || !Array.isArray(raw.players)) return null;
  const s = newSave();
  s.updated = num(raw.updated); s.crew = Math.min(MAX_PLAYERS, Math.max(1, Math.floor(num(raw.crew, raw.p2 ? 2 : 1))));   // p2: saves from before four-player
  s.team = raw.team === 'coop' ? 'coop' : 'versus'; s.champion = !!raw.champion; if (['mellow', 'easy', 'groovy', 'wild', 'far'].includes(raw.level)) s.level = raw.level;
  s.players.forEach((p, i) => cleanPlayer(raw.players[i], i, p));
  for (const k of ['events', 'records']) if (raw[k] && typeof raw[k] === 'object') s[k] = raw[k];
  // How hard rivals try. A save from before that was kept starts from how the campaign has gone: winning everything means a hotter field.
  const ran = Object.values(s.events).filter((e) => e?.best); s.heat = Number.isFinite(raw.heat) ? Math.min(1.2, Math.max(-0.65, raw.heat)) : ran.length ? Math.round((0.35 + 0.35 * (ran.filter((e) => e.best === 1).length / ran.length)) * 100) / 100 : 0.25;
  s.hang = cleanHang(raw.hang, PLACES.map((p) => p.id));
  s.bonds = cleanBonds(raw.bonds); s.radio = cleanRadio(raw.radio); s.roll = cleanRoll(raw.roll); s.story = cleanStory(raw.story);   // null: from before there was a story
  s.active = raw.active?.id && Array.isArray(raw.active.field) ? raw.active : null;
  s.favorites = Array.isArray(raw.favorites) ? raw.favorites.filter((x) => typeof x === 'string').slice(0, 50) : [];
  if (!(raw.layouts >= 2)) { s.records = Object.fromEntries(Object.entries(s.records).map(([k, v]) => [toOriginal(k), v])); s.favorites = s.favorites.map(toOriginal); }
  if (!(raw.layouts >= 3)) { s.records = Object.fromEntries(Object.entries(s.records).map(([k, v]) => [short(k), v])); s.favorites = [...new Set(s.favorites.map((c) => { const p = parseCode(c); return formatCode(p.lap ? { ...p, lap: near(+(/\/(\d{2,3})S\b/.exec(c.toUpperCase())?.[1] ?? p.lap) * 1.5) } : p); }))]; }
  if (!(raw.layouts >= 4)) s.records = Object.fromEntries(Object.entries(s.records).map(([k, v]) => [/^TOUR\/[^|]*$/.test(k) ? `${k}|old` : k, v]));   // the same tour code runs through other worlds now
  if (!(raw.layouts >= 4)) s.favorites = [...new Set(s.favorites.map((c) => formatCode(parseCode(c))))];   // every world has one look since 0.101.0, so a code no longer names one
  return s;
}

/** How far everybody in a save has come. */
const come = (s) => (s?.players ?? []).reduce((a, p) => a + (+p?.earned || 0) + (+p?.xp || 0), 0);
export class SaveStore {
  /** copy(n, kind, value): also keeps every save somewhere else, such as on disk. */
  constructor(storage, copy = () => {}) { this.st = storage; this.copy = copy; }
  /** A save that is there but cannot be read is set aside before anything can be written over it. */
  load(n) { let raw = null; try { raw = this.st.getItem(KEY(n)); const s = raw ? normalise(JSON.parse(raw)) : null; if (s) return s; } catch { /* set aside below */ } if (raw && raw !== 'null') try { this.st.setItem(`${KEY(n)}/unread`, raw); } catch { /* no room */ } return null; }
  has(n) { try { const r = this.st.getItem(KEY(n)); return !!r && r !== 'null'; } catch { return false; } }
  /** Saves the browser has lost, from the copies on disk. Slots that hold something stay as they are. Returns the numbers of those brought back. */
  restore(all) { const back = []; (Array.isArray(all) ? all : []).slice(0, SLOTS).forEach((c, n) => { if (this.has(n) || !normalise(c?.save)) return; try { this.st.setItem(KEY(n), JSON.stringify(c.save)); if (c.league) this.st.setItem(LEAGUE(n), JSON.stringify(c.league)); back.push(n); } catch { /* no room */ } }); return back; }
  /** A save that was played on in another browser since: the copy on disk is newer than the one here, and nobody in it has come less far. It takes its place, and the one from here is set aside. */
  renew(n, c) { const mine = this.load(n), got = mine && normalise(c?.save); if (!got || !(c.save.updated > (mine.updated ?? 0)) || come(c.save) < come(mine)) return false; try { const was = this.st.getItem(KEY(n)); try { this.st.setItem(`${KEY(n)}/older`, was); } catch { return false; } this.st.setItem(KEY(n), JSON.stringify(c.save)); if (c.league) this.st.setItem(LEAGUE(n), JSON.stringify(c.league)); return true; } catch { return false; } }
  write(n, save) { try { const was = JSON.parse(this.st.getItem(KEY(n)) ?? 'null'); if (was?.updated && JSON.stringify({ ...was, updated: 0 }) === JSON.stringify({ ...save, updated: 0 })) { save.updated = was.updated; return true; } } catch { /* written anew below */ } save.updated = Date.now(); try {   /* a window that only closes does not make its save the newest */ this.st.setItem(KEY(n), JSON.stringify(save)); this.copy(n, 'slot', save); return true; } catch { return false; } }
  /** The basketball season of a slot. It has a place of its own, because it is far bigger than the rest of a save. */
  loadLeague(n) { try { return this.st.getItem(LEAGUE(n)); } catch { return null; } }
  writeLeague(n, league) { try { this.st.setItem(LEAGUE(n), JSON.stringify(league)); this.copy(n, 'league', league); return true; } catch { return false; } }
  dropLeague(n) { try { this.st.removeItem(LEAGUE(n)); this.copy(n, 'league', null); } catch { /* nothing stored */ } }
  /** The birds of every slot move into the list (flock.js), before one is opened. Their own date stays, because nothing was played. */
  gather(flock) { for (let n = 0; n < SLOTS; n++) { const s = this.load(n); if (!s) continue; const was = JSON.stringify(s.players.map((p) => p.id)); flock.take(s); if (JSON.stringify(s.players.map((p) => p.id)) !== was) try { this.st.setItem(KEY(n), JSON.stringify(s)); } catch { /* no room: they come along when the slot is opened */ } } }
  erase(n) { try { this.st.removeItem(KEY(n)); this.st.removeItem(LEAGUE(n)); this.copy(n, 'slot', null); this.copy(n, 'league', null); } catch { /* nothing stored */ } }
}
export const exportSave = (save) => `FGP1.${btoa(encodeURIComponent(JSON.stringify(save)))}`;
export function importSave(text) { try { const [tag, body] = text.trim().split('.'); return tag === 'FGP1' ? normalise(JSON.parse(decodeURIComponent(atob(body)))) : null; } catch { return null; } }
export function toggleFavorite(save, code) { const i = save.favorites.indexOf(code); if (i >= 0) save.favorites.splice(i, 1); else save.favorites.unshift(code); return i < 0; }
