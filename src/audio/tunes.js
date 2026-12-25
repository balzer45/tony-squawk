// The recorded soundtrack: long pieces for the menus, and one for each art style to race to. Files are in data/music, made with Suno and Google Gemini.
// data/music/list.json names the files there are. A piece may have several versions: reef, reef-2. They take turns.
// Whatever has no recording is played by the synthesised band instead: see songs.js.
export const TUNES = {
  theme: { name: 'Tony Squawk Theme', feel: 'Funk rock', menu: true }, lounge: { name: 'Pink Lagoon Lounge', feel: 'Exotica', menu: true }, boa: { name: 'Feather Boa Nights', feel: 'Disco', menu: true }, shuffle: { name: 'Shrimp Buck Shuffle', feel: 'Boogaloo', menu: true },
  migration: { name: 'Moonlit Migration', feel: 'Cosmic synths', menu: true }, boulevard: { name: 'Barefoot Boulevard', feel: 'Soul', menu: true }, waltz: { name: 'One-Legged Waltz', feel: 'Fairground waltz', menu: true }, cruise: { name: 'Sunday Beak Cruise', feel: 'Beach pop', menu: true },
  marmalade: { name: 'Marmalade Feathers', feel: 'Sitar psych', menu: true }, longway: { name: 'Long Way to the Lagoon', feel: 'Afrobeat', menu: true },
  // One for each art style, by the key of the style.
  liquid: { name: 'Melting Point', feel: 'Psychedelic rock' }, blacklight: { name: 'Ultraviolet Getaway', feel: 'Electro funk' }, poster: { name: 'Front Row Eruption', feel: 'Fuzz rock' }, opart: { name: 'Zigzag Alley', feel: 'Spy jazz' },
  glass: { name: 'Cathedral Sprint', feel: 'Prog rock' }, space: { name: 'Rings of Shrimpsea', feel: 'Space rock' }, inferno: { name: 'Flamingötterdämmerung', feel: 'Opera overture' }, comic: { name: 'Dogfight Swing', feel: 'Big band' },
  popup: { name: 'Paper Parade', feel: 'Toy orchestra' }, arcade: { name: 'Insert Beak', feel: 'Chiptune' }, woodblock: { name: 'Ink and Thunder', feel: 'Taiko funk' }, oils: { name: 'Wet Paint Waltzing', feel: 'Gypsy jazz' },
  mirror: { name: 'A Ball the Size of a Moon', feel: 'Disco' }, reef: { name: 'Down Where It Glows', feel: 'Underwater dub' }, blueprint: { name: 'Drawn While You Run', feel: 'Krautrock' }, woolly: { name: 'Knit One, Sprint Two', feel: 'Bluegrass' },
  // A map of 0.59.0 can have a tune of its own, by the key of the map: heard there in its home style. Made with Google Gemini. The others play the tune of their style.
  temple: { name: "Jaguar's Throttle", feel: 'Latin funk' }, casino: { name: 'Double Down at Midnight', feel: 'Big band swing' }, clouds: { name: 'Where The Wind Climbs', feel: 'Airy orchestra' }, swamp: { name: "Gator's Midnight Stomp", feel: 'Swamp blues' }, toys: { name: 'Clockwork Carnival Parade', feel: 'Toy parade' },
  blossom: { name: 'Sun Drenched Matsuri', feel: 'Festival funk' }, sunken: { name: 'Trench Tide', feel: 'Deep dub' }, moon: { name: 'Sea of Tranquility', feel: 'Moog space rock' }, works: { name: 'The Noon Hour Invention', feel: 'Victorian machine room' }, candy: { name: 'Saturday Morning Candy', feel: 'Bubblegum funk' },
  // Songs of single minigames: the two kinds of motor racing.
  oval: { name: 'Four Wide at Sundown', feel: 'Southern rock' }, draft: { name: 'Rubbing Is Racing', feel: 'Boogie rock' },
};
const MOOD = {
  rush: ['arcade', 'candy', 'temple', 'poster', 'blacklight', 'woodblock', 'comic'], silly: ['toys', 'popup', 'shuffle', 'woolly', 'oils', 'waltz', 'candy'], groove: ['boa', 'mirror', 'boulevard', 'longway', 'shuffle', 'casino', 'blossom'],
  drift: ['migration', 'moon', 'space', 'reef', 'liquid', 'glass', 'clouds'], sneak: ['opart', 'casino', 'swamp', 'sunken', 'works', 'oils', 'marmalade'], beach: ['cruise', 'lounge', 'boulevard', 'clouds', 'waltz', 'reef', 'marmalade'],
  stadium: ['longway', 'temple', 'poster', 'blossom', 'shuffle', 'boa', 'comic', 'swamp'], smash: ['poster', 'swamp', 'woodblock', 'blacklight', 'temple', 'blueprint'], rock: ['oval', 'draft', 'swamp', 'woolly', 'poster', 'temple'], grand: ['blueprint', 'glass', 'blacklight', 'space', 'mirror', 'arcade'],
};
/** The songs of every minigame, by what it feels like to play. Beak Ops and Flockdown have their own thrash, and Flamingo-Go and Sit-Flamin-Go need the band, which can stop on the beat. World on Fire keeps its opera to itself. */
export const OWN = Object.fromEntries(Object.entries({
  rush: 'hotTiles hotEgg skipBeak redLight sink walls trail bonk pump jail', silly: 'bumperNest herd bowl bounce stack draw', groove: 'paintPond kingNest', drift: 'rollOut longShot clock echo', sneak: 'cups path count who', beach: 'shrimpStorm fishing golf cargo snow kingdom quiz',
  stadium: 'flamingoal hoops decathlon baseball flootball', smash: 'brawl', rock: 'flockcar', grand: 'formula',
}).flatMap(([m, ids]) => ids.split(' ').map((id) => [id, MOOD[m]])));
const bags = {}; let lately = [];
/** The next song of a minigame: all of its songs once, in any order, before one comes back, and none that was on just now in another game. there: whether it is recorded. */
export function ownTune(id, there = () => true, rand = Math.random) {
  const L = (OWN[id] ?? []).filter(there); if (!L.length) return null; const B = (bags[id] ??= []); if (!B.some((k) => L.includes(k))) { B.length = 0; B.push(...L); for (let i = B.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [B[i], B[j]] = [B[j], B[i]]; } }
  const fresh = B.findIndex((k) => L.includes(k) && !lately.includes(k)), at = fresh < 0 ? B.findIndex((k) => L.includes(k)) : fresh, [key] = B.splice(at, 1); lately = [key, ...lately].slice(0, 3); return key;
}
/** The soundtrack album: every piece once, in the order it is meant to be heard. A day in four sides: up with the sun, into the race, through the night, and out to the stars. */
export const SIDES = [
  ['Up with the sun', ['theme', 'cruise', 'shuffle', 'temple', 'woolly', 'popup', 'candy', 'boulevard', 'lounge', 'oval']],
  ['Both feet running', ['arcade', 'toys', 'works', 'opart', 'oils', 'comic', 'swamp', 'poster', 'marmalade', 'draft']],
  ['One leg in the disco', ['boa', 'blacklight', 'casino', 'mirror', 'longway', 'woodblock', 'blossom', 'blueprint', 'migration']],
  ['To the stars and home', ['reef', 'sunken', 'clouds', 'glass', 'liquid', 'inferno', 'space', 'moon', 'waltz']],
];
export const ALBUM = SIDES.flatMap(([, L]) => L);
export const MENU_TUNES = Object.keys(TUNES).filter((k) => TUNES[k].menu);
/** Two maps are tied to a kind of music, whatever style they are drawn in: World on Fire is always opera, the war always swings. */
export const HOMES = { opera: 'inferno', swing: 'comic' };
/** How loud a recording is played, next to the band. Every file is levelled to the same loudness first: see tools/music.mjs. */
const LOUD = { menu: 0.52, race: 0.62 }, FADE = 0.35;

/** Two players: one for the menus, which picks up where it left off, and one for the race. */
export class Jukebox {
  /** out: { menu, race }, where each is heard. open(file) gives a url and make(url) a player: tests pass their own. */
  constructor({ dir = 'data/music/', open, make = (url) => new Audio(url), rand = Math.random } = {}) {
    this.dir = dir; this.make = make; this.rand = rand; this.have = []; this.bag = []; this.turn = {}; this.menu = null; this.race = null; this.key = null; this.first = true; this.album = null;
    this.open = open ?? (async (f) => URL.createObjectURL(await (await fetch(`${dir}${f}.mp3`)).blob()));   // the whole file at once, so that it can start over without asking the server again
  }
  async load() { try { const r = await fetch(`${this.dir}list.json`); if (r.ok) this.have = await r.json(); } catch { /* no recordings: the band plays */ } }
  plug(ctx, out) { this.ctx = ctx; this.out = out; }
  /** Every recording of a piece. */
  takes(key) { return this.have.filter((f) => f === key || (f.startsWith(`${key}-`) && /^\d+$/.test(f.slice(key.length + 1)))); }
  has(key) { return this.takes(key).length > 0; }
  /** The next version of a piece: they take turns, starting anywhere. */
  take(key) { const all = this.takes(key); if (!all.length) return null; const n = (this.turn[key] = (this.turn[key] ?? Math.floor(this.rand() * all.length)) + 1); return all[n % all.length]; }
  /** The next piece for the menus. The theme opens the show, then every piece plays once before any comes back. */
  nextMenu() {
    if (this.album) { const n = ALBUM.length, i = ALBUM.indexOf(this.album); for (let k = 1; k <= n; k++) { const key = ALBUM[(i + k) % n]; if (this.has(key)) { this.album = this.last = key; this.onAlbum?.(); return this.take(key); } } }
    if (this.first && this.has('theme')) { this.first = false; this.last = 'theme'; return this.take('theme'); } this.first = false;
    if (!this.bag.length) { this.bag = MENU_TUNES.filter((k) => this.has(k)); for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; } if (this.bag.length > 1 && this.bag.at(-1) === this.last) this.bag.reverse(); }
    if (!this.bag.length) return null; this.last = this.bag.pop(); return this.take(this.last);
  }
  /** Play the album in the menus from this piece on. null: back to the usual mix, once the piece that is on has ended. */
  playAlbum(key) { if (!key) { this.album = null; return; } if (!this.has(key)) return; this.drop('menu'); this.first = false; this.album = this.last = key; if (this.ctx) this.put('menu', this.take(key)); }
  /** What to race to. null: nothing recorded, so the band plays. */
  cue(key, more = null) { this.drop('race'); this.more = more; this.over = false; this.key = key && this.has(key) ? key : null; return this.key; }
  put(slot, file) {
    const P = (this[slot] = { file, on: false, el: null }); P.vol = this.ctx.createGain(); P.vol.gain.value = 0; P.vol.connect(this.out[slot]);
    this.open(file).then((url) => { if (this[slot] !== P) return URL.revokeObjectURL?.(url); P.url = url; P.el = this.make(url); this.ctx.createMediaElementSource(P.el).connect(P.vol); P.el.addEventListener('ended', () => { if (this[slot] === P) { this.drop(slot); if (slot === 'race') this.over = true; } }); if (P.on) this.start(P); }).catch(() => { P.lost = true; });
  }
  start(P) { if (P.el) { P.el.play()?.catch?.(() => { P.on = false; }); } }   // refused until somebody has pressed something: the next frame asks again
  drop(slot) { const P = this[slot]; this[slot] = null; if (!P) return; P.vol.gain.setTargetAtTime(0, this.ctx.currentTime, FADE / 3); setTimeout(() => { P.el?.pause(); P.vol.disconnect(); if (P.url) URL.revokeObjectURL?.(P.url); }, FADE * 2000); }
  /** Called every frame. on: null, 'menu' or 'race'. hurry: the last lap. */
  frame(on, hurry) {
    if (!this.ctx || !this.have.length) return; const now = this.ctx.currentTime;
    if (on === 'menu' && !this.menu) { const f = this.nextMenu(); if (f) this.put('menu', f); } if (on === 'race' && this.key && !this.race) { if (this.over && this.more) { const k = this.more(); if (k && this.has(k)) this.key = k; } this.over = false; this.put('race', this.take(this.key)); }
    for (const slot of ['menu', 'race']) {
      const P = this[slot]; if (!P) continue; const want = on === slot && this.ctx.state !== 'suspended';
      if (want && !P.on) { P.on = true; P.vol.gain.setTargetAtTime(LOUD[slot], now, FADE); this.start(P); }
      else if (!want && P.on) { P.on = false; P.off = now; P.vol.gain.setTargetAtTime(0, now, FADE / 3); }
      if (!P.on && P.el && !P.el.paused && now - P.off > FADE) P.el.pause();
      if (slot === 'race' && P.el) { const r = hurry ? 1.07 : 1; if (P.el.playbackRate !== r) { P.el.preservesPitch = false; P.el.playbackRate = r; } }   // faster and a little higher, like the band
    }
  }
}
