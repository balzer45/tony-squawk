// The recorded soundtrack: long pieces for the menus, and one for each art style to race to. Files are in data/music, made with Suno and Google Gemini.
// data/music/list.json names the files there are. A piece may have several versions: reef, reef-2. They take turns.
// Whatever has no recording is played by the synthesised band instead: see songs.js.
import { yule } from '../core/season.js';
export const TUNES = {
  theme: { name: 'Tony Squawk Theme', feel: 'Funk rock', menu: true }, lounge: { name: 'Pink Lagoon Lounge', feel: 'Exotica', menu: true }, boa: { name: 'Feather Boa Nights', feel: 'Disco', menu: true }, shuffle: { name: 'Shrimp Buck Shuffle', feel: 'Boogaloo', menu: true },
  migration: { name: 'Moonlit Migration', feel: 'Cosmic synths', menu: true }, boulevard: { name: 'Barefoot Boulevard', feel: 'Soul', menu: true }, waltz: { name: 'One-Legged Waltz', feel: 'Fairground waltz', menu: true }, cruise: { name: 'Sunday Beak Cruise', feel: 'Beach pop', menu: true },
  marmalade: { name: 'Marmalade Feathers', feel: 'Sitar psych', menu: true }, longway: { name: 'Long Way to the Lagoon', feel: 'Afrobeat', menu: true },
  // The five newest worlds, composed for them by tools/worldmusic.py, by the key of the world.
  dawn: { name: 'Breakfast Is Running Away', feel: 'Herd drums and low horns' }, garden: { name: 'Taller Than the Tulips', feel: 'Garden party' }, cavern: { name: 'Light Comes Out Sideways', feel: 'Crystal electro' }, bazaar: { name: 'Haggle at Full Speed', feel: 'Night market reel' }, metro: { name: 'Top Floor, Please', feel: 'Rooftop swing' },
  // One for each art style, by the key of the style.
  liquid: { name: 'Melting Point', feel: 'Psychedelic rock' }, blacklight: { name: 'Ultraviolet Getaway', feel: 'Electro funk' }, poster: { name: 'Front Row Eruption', feel: 'Fuzz rock' }, opart: { name: 'Zigzag Alley', feel: 'Spy jazz' },
  glass: { name: 'Cathedral Sprint', feel: 'Prog rock' }, space: { name: 'Rings of Shrimpsea', feel: 'Space rock' }, inferno: { name: 'Flamingötterdämmerung', feel: 'Opera overture' }, comic: { name: 'Dogfight Swing', feel: 'Big band' },
  popup: { name: 'Paper Parade', feel: 'Toy orchestra' }, arcade: { name: 'Insert Beak', feel: 'Chiptune' }, woodblock: { name: 'Ink and Thunder', feel: 'Taiko funk' }, oils: { name: 'Wet Paint Waltzing', feel: 'Gypsy jazz' },
  mirror: { name: 'A Ball the Size of a Moon', feel: 'Disco' }, reef: { name: 'Down Where It Glows', feel: 'Underwater dub' }, blueprint: { name: 'Drawn While You Run', feel: 'Krautrock' }, woolly: { name: 'Knit One, Sprint Two', feel: 'Bluegrass' },
  // A map of 0.59.0 can have a tune of its own, by the key of the map: heard there in its home style. Made with Google Gemini. The others play the tune of their style.
  temple: { name: "Jaguar's Throttle", feel: 'Latin funk' }, casino: { name: 'Double Down at Midnight', feel: 'Big band swing' }, clouds: { name: 'Where The Wind Climbs', feel: 'Airy orchestra' }, swamp: { name: "Gator's Midnight Stomp", feel: 'Swamp blues' }, toys: { name: 'Clockwork Carnival Parade', feel: 'Toy parade' },
  blossom: { name: 'Sun Drenched Matsuri', feel: 'Festival funk' }, sunken: { name: 'Trench Tide', feel: 'Deep dub' }, moon: { name: 'Sea of Tranquility', feel: 'Moog space rock' }, works: { name: 'The Noon Hour Invention', feel: 'Victorian machine room' }, candy: { name: 'Saturday Morning Candy', feel: 'Bubblegum funk' },
  // Songs of the two kinds of motor racing.
  oval: { name: 'Four Wide at Sundown', feel: 'Southern rock' }, draft: { name: 'Rubbing Is Racing', feel: 'Boogie rock' }, apex: { name: 'Two Tenths Up', feel: 'Orchestral electronica' }, lights: { name: 'Five Red Lights', feel: 'Synth rock' },
  // More for the minigames, so that a night of them never sounds the same.
  buzzers: { name: 'Wings on Your Buzzers', feel: 'Game show funk' }, ticktock: { name: 'Tick, Tock, Flamingo', feel: 'Pizzicato' }, breakneck: { name: 'Breakneck Boardwalk', feel: 'Surf rock' }, polka: { name: 'Banana Peel Polka', feel: 'Polka ska' }, elevator: { name: 'Velvet Elevator', feel: 'Seventies soul' }, orbit: { name: 'Slow Orbit', feel: 'Ambient' },
  fourth: { name: 'Fourth and Feathers', feel: 'Marching funk' }, knuckle: { name: 'Knuckle Feathers', feel: 'Stoner rock' }, hammock: { name: 'Hammock Weather', feel: 'Rocksteady' }, claws: { name: 'Dirt Under the Claws', feel: 'Country rock' },
  // the night at Feathermoor Manor, composed for it by tools/fowlmusic.py
  manor: { name: 'The Last Waltz at Feathermoor', feel: 'Haunted waltz' }, cellar: { name: 'Something in the Cellar', feel: 'Tiptoe bassoon' }, seance: { name: 'Is Anybody There?', feel: 'Theremin and celesta' }, butler: { name: 'The Butler\'s Tango', feel: 'Tango' }, gallery: { name: 'Five Portraits', feel: 'Midnight swing' }, dawnrun: { name: 'Run for the Door', feel: 'Galop' },
};
/** Old carols in new clothes, for the menus at Christmas only: see core/season.js. */
export const CAROLS = {
  sleigh: { name: 'Winter Street Party', feel: 'Jingle Bells as funk' }, mistletoe: { name: 'Operation Mistletoe', feel: 'God Rest Ye Merry Gentlemen as spy surf' }, tinsel: { name: 'Tinsel on the Dance Floor', feel: 'Deck the Halls as disco' }, hush: { name: 'Embers by the Hearth', feel: 'Silent Night as late soul' },
  // real recordings of old carols by the bands of the United States Air Force, which belong to everybody (public domain; arranged by members of the bands), from Wikimedia Commons. Some are sung.
  wenceslas: { name: 'Good King Wenceslas and His Merry Band', feel: 'Airmen of Note, big band' }, tannenbaum: { name: 'O Christmas Tree', feel: 'Airmen of Note, big band' }, joyful: { name: 'Joy to the World', feel: 'The Diplomats, jazz' },
  merry: { name: 'We Wish You a Merry Christmas', feel: 'Starlifter and Roots in Blue' }, gentlemen: { name: 'God Rest Ye Merry Gentlemen', feel: 'Starlifter and Roots in Blue' }, noel: { name: 'The First Noel', feel: 'Starlifter and Roots in Blue' },
};
const MOOD = {
  rush: ['breakneck', 'arcade', 'candy', 'temple', 'poster', 'blacklight', 'woodblock', 'comic'], silly: ['polka', 'toys', 'popup', 'shuffle', 'woolly', 'oils', 'waltz', 'candy'], groove: ['elevator', 'boa', 'mirror', 'boulevard', 'longway', 'shuffle', 'casino', 'blossom'],
  drift: ['orbit', 'migration', 'moon', 'space', 'reef', 'liquid', 'glass', 'clouds'], sneak: ['ticktock', 'opart', 'casino', 'swamp', 'sunken', 'works', 'oils', 'marmalade'], beach: ['hammock', 'cruise', 'lounge', 'boulevard', 'clouds', 'waltz', 'reef', 'marmalade'],
  show: ['buzzers', 'ticktock', 'boulevard', 'cruise', 'casino', 'marmalade', 'opart'], stadium: ['fourth', 'longway', 'temple', 'poster', 'blossom', 'shuffle', 'boa', 'comic', 'swamp'], smash: ['knuckle', 'poster', 'swamp', 'woodblock', 'blacklight', 'temple', 'blueprint'], rock: ['claws', 'oval', 'draft', 'swamp', 'woolly', 'poster', 'temple'], grand: ['apex', 'lights', 'blueprint', 'glass', 'blacklight', 'space', 'mirror', 'arcade'],
  fowl: ['manor', 'cellar', 'seance', 'butler', 'gallery', 'dawnrun'],
};
/** The songs of every minigame, by what it feels like to play. Beak Ops and Flockdown have their own thrash, and Flamingo-Go and Sit-Flamin-Go need the band, which can stop on the beat. World on Fire keeps its opera to itself. */
export const OWN = Object.fromEntries(Object.entries({
  rush: 'hotTiles hotEgg skipBeak redLight sink walls trail bonk racks jams pump jail peck', silly: 'bumperNest herd bowl bounce stack draw doodle chain', groove: 'paintPond kingNest tees flock', drift: 'rollOut longShot clock echo', sneak: 'cups path count who lies', beach: 'shrimpStorm fishing golf cargo snow', show: 'quiz kingdom quip nest acro',
  stadium: 'flamingoal hoops decathlon baseball flootball tennis soccer', smash: 'brawl', rock: 'flockcar', grand: 'formula',
  fowl: 'fowl',
}).flatMap(([m, ids]) => ids.split(' ').map((id) => [id, MOOD[m]])));
/** What else fits a race track: its own song comes first, these the next times. Opera has no relatives. */
export const KIN = {
  liquid: ['marmalade', 'orbit'], blacklight: ['boa', 'lights'], poster: ['knuckle', 'breakneck'], opart: ['ticktock', 'casino'], glass: ['apex', 'space'], space: ['orbit', 'moon'], comic: ['casino', 'buzzers'], popup: ['polka', 'toys'], arcade: ['lights', 'candy'], woodblock: ['blossom', 'temple'], oils: ['waltz', 'ticktock'], mirror: ['boa', 'elevator'],
  reef: ['orbit', 'sunken'], blueprint: ['works', 'lights'], woolly: ['claws', 'polka'], temple: ['longway', 'woodblock'], casino: ['buzzers', 'opart'], clouds: ['glass', 'orbit'], swamp: ['claws', 'knuckle'], toys: ['popup', 'polka'], blossom: ['woodblock', 'longway'], sunken: ['reef', 'orbit'], moon: ['space', 'migration'], works: ['blueprint', 'ticktock'], candy: ['arcade', 'breakneck'],
  dawn: ['temple', 'longway'], garden: ['blossom', 'waltz'], cavern: ['glass', 'orbit'], bazaar: ['oils', 'marmalade'], metro: ['boulevard', 'casino'],
};
const bags = {}; let lately = [];
/** The next song of a minigame: all of its songs once, in any order, before one comes back, and none that was on just now in another game. there: whether it is recorded. */
export function ownTune(id, there = () => true, rand = Math.random) {
  const L = (OWN[id] ?? []).filter(there); if (!L.length) return null; const B = (bags[id] ??= []); if (!B.some((k) => L.includes(k))) { B.length = 0; B.push(...L); for (let i = B.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [B[i], B[j]] = [B[j], B[i]]; } }
  const fresh = B.findIndex((k) => L.includes(k) && !lately.includes(k)), at = fresh < 0 ? B.findIndex((k) => L.includes(k)) : fresh, [key] = B.splice(at, 1); lately = [key, ...lately].slice(0, 3); return key;
}
/** The soundtrack album: every piece once, in the order it is meant to be heard. A day in five sides: up with the sun, into the race, through the night, once through a haunted house, and out to the stars. */
export const SIDES = [
  ['Up with the sun', ['theme', 'cruise', 'shuffle', 'temple', 'woolly', 'popup', 'garden', 'candy', 'boulevard', 'hammock', 'lounge', 'oval', 'polka']],
  ['Both feet running', ['arcade', 'dawn', 'toys', 'works', 'opart', 'oils', 'bazaar', 'comic', 'swamp', 'poster', 'marmalade', 'ticktock', 'draft', 'breakneck', 'claws', 'knuckle', 'fourth']],
  ['One leg in the disco', ['boa', 'blacklight', 'casino', 'metro', 'mirror', 'elevator', 'longway', 'woodblock', 'blossom', 'buzzers', 'cavern', 'blueprint', 'migration', 'lights']],
  ['A night at Feathermoor', ['manor', 'gallery', 'cellar', 'butler', 'seance', 'dawnrun']],
  ['To the stars and home', ['reef', 'sunken', 'clouds', 'glass', 'liquid', 'inferno', 'space', 'orbit', 'moon', 'apex', 'waltz']],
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
  constructor({ dir = 'data/music/', open, make = (url) => new Audio(url), rand = Math.random, season = yule } = {}) {
    this.season = season; this.noel = [];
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
    /* at Christmas the carols take the place of all of it, the theme too; only the album, picked by hand, still plays the rest */
    if (this.season()) { if (!this.noel.length) { this.noel = Object.keys(CAROLS).filter((k) => this.has(k)); for (let i = this.noel.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [this.noel[i], this.noel[j]] = [this.noel[j], this.noel[i]]; } if (this.noel.length > 1 && this.noel.at(-1) === this.sung) this.noel.reverse(); } if (this.noel.length) { this.sung = this.noel.pop(); return this.take(this.sung); } }
    if (this.first && this.has('theme')) { this.first = false; this.last = 'theme'; return this.take('theme'); } this.first = false;
    if (!this.bag.length) { this.bag = MENU_TUNES.filter((k) => this.has(k)); for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; } if (this.bag.length > 1 && this.bag.at(-1) === this.last) this.bag.reverse(); }
    if (!this.bag.length) return null; this.last = this.bag.pop(); return this.take(this.last);
  }
  /** Play the album in the menus from this piece on. null: back to the usual mix, once the piece that is on has ended. */
  playAlbum(key) { if (!key) { this.album = null; return; } if (!this.has(key)) return; this.drop('menu'); this.first = false; this.album = this.last = key; if (this.ctx) this.put('menu', this.take(key)); }
  /** The song of a race track, or one of its relatives when it was on the last time. */
  road(key) { const L = [key, ...(KIN[key] ?? [])].filter((k) => this.has(k)); if (L.length < 2) return key; const n = ((this.roads ??= {})[key] = (this.roads[key] ?? -1) + 1); return L[n % L.length]; }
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
