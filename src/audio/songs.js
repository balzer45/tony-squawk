// The soundtrack, as data. Every song is a loop of 4-bar sections; Band.js plays it with synthesised instruments.
//
// chords: one [root, kind] per bar, repeating. root is in semitones above the key note.
// drums:  16 steps per line. k kick, s snare, h hat, o open hat, p clap, c cowbell, t low hand drum, i high hand drum, m shaker, T timpani, B bass drum, C crash.
// bass:   16 steps, semitones above the bar's chord root. Notes are "pitch:length in steps", dots are rests.
// chord:  16 steps, x = play the bar's chord. lead / solo: 64 or 128 steps (4 or 8 bars), semitones above the key note.
// form:   which layers play in each 4-bar section: d drums, D the other drum pattern (drums2), b bass, B the other bass line (c and d), c chords, l lead, s solo, p pad.
// Optional: pad and fill swap those sounds, crash opens each section, home ties the song to one map or game.
export const KINDS = { min: [0, 3, 7], maj: [0, 4, 7], min7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], dom7: [0, 4, 7, 10], nine: [0, 4, 10, 14], sus: [0, 5, 7], power: [0, 7, 12] };

export const SONGS = {
  wah: {
    name: 'Wah-Wah Wetland', feel: 'Funk', key: 82.41, bpm: 104, last: 128, gain: 1,
    chords: [[0, 'min7'], [0, 'min7'], [5, 'min7'], [3, 'maj7']],
    drums: { k: 'x.......x.x.....', s: '....x.......x..x', h: 'xxxxxxxxxxxxxx.x', o: '..............x.' },
    bass: { inst: 'saw', a: '0:2 . . 0:2 . . 10:2 . . . 12:2 . 7:2 . . 10', b: '0:2 . . 0 . 3 5:2 . . 6 7:2 . 10:2 . 12 10' },
    chord: { inst: 'wah', a: '..x..xx...x..x..' },
    lead: { inst: 'clav', a: '. . 12 . 15 . 12 . . . 10 . 12:2 . . . | . . . . . . . . 7 . 10 . 12 . 15 . | . . 17 . 15 . 12 . . . 10 . 12:2 . . . | 15 . 12 . 10 . 7 . 3 . 5 . 7:2 . . .' },
    solo: { inst: 'brass', a: '12:3 . . 12 . . 15:4 . . . . . . . . . | . . . . 10:2 . 12:2 . 7:4 . . . . . . . | 17:3 . . 17 . . 19:4 . . . . . . . . . | 15:2 . 14:2 . 10:2 . 7:6 . . . . . . . . .' },
    form: ['dbc', 'dbcl', 'dbcs', 'dbcl', 'db', 'dbcs'],
  },
  disco: {
    name: 'Disco Beaktrix', feel: 'Disco', key: 55, bpm: 122, last: 136, gain: 0.45,
    chords: [[0, 'min7'], [5, 'min7'], [10, 'maj'], [3, 'maj7']],
    drums: { k: 'x...x...x...x...', p: '....x.......x...', o: '..x...x...x...x.', h: 'x.xxx.xxx.xxx.xx', m: 'xxxxxxxxxxxxxxxx' },
    bass: { inst: 'round', a: '0:2 . 12:2 . 0:2 . 12:2 . 0:2 . 12:2 . 0 0 12:2 .', b: '0:2 . 12:2 . 0:2 . 12 10 0:2 . 12:2 . 7:2 . 10:2 .' },
    chord: { inst: 'clean', a: 'x..x..x...x.x...' },
    lead: { inst: 'strings', a: '24:6 . . . . . 22:2 . 19:8 . . . . . . . | 17:6 . . . . . 19:2 . 20:8 . . . . . . . | 22:6 . . . . . 20:2 . 17:8 . . . . . . . | 19:4 . . . 15:4 . . . 22:8 . . . . . . .' },
    solo: { inst: 'brass', a: '12 . 12 . . 15 . 12 . . 19:3 . . . . . | 17 . 17 . . 20 . 17 . . 24:3 . . . . . | 22 . 22 . . 17 . 14 . . 17:3 . . . . . | 19:2 . 15:2 . 19:2 . 22:2 . 24:6 . . . . . . .' },
    form: ['dbc', 'dbcl', 'dbcls', 'dbp', 'dbcs', 'dbcl'],
  },
  motorik: {
    name: 'Autobahn Lagoon', feel: 'Krautrock', key: 73.42, bpm: 132, last: 146, gain: 0.44,
    chords: [[0, 'sus'], [0, 'sus'], [0, 'maj'], [0, 'maj'], [10, 'maj'], [10, 'maj'], [5, 'sus'], [5, 'maj']],
    drums: { k: 'x...x.x.x...x.x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', m: '..x...x...x...x.' },
    bass: { inst: 'round', a: '0:2 . 0:2 . 0:2 . 0:2 . 0:2 . 0:2 . 0:2 . 0:2 .', b: '0:2 . 0:2 . 0:2 . 0:2 . 0:2 . 0:2 . 7:2 . 12:2 .' },
    chord: { inst: 'organ', a: 'x.......x.....x.' },
    lead: { inst: 'arp', a: '0 7 12 14 16 14 12 7 0 7 12 14 19 14 12 7 | 0 7 12 14 16 14 12 7 0 7 12 14 19 14 12 7 | 10 14 17 22 14 17 22 26 10 14 17 22 14 17 22 26 | 5 9 12 17 9 12 17 21 5 9 12 17 9 12 17 24' },
    solo: { inst: 'moog', a: '12:8 . . . . . . . 16:4 . . . 14:4 . . . | 12:12 . . . . . . . . . . . 7:4 . . . | 10:8 . . . . . . . 14:4 . . . 17:4 . . . | 16:4 . . . 14:4 . . . 12:8 . . . . . . .' },
    form: ['dbl', 'dbcl', 'dbls', 'dbcls', 'dbp', 'dbcl'],
  },
  raga: {
    name: 'Raga of the Reeds', feel: 'Sitar psych', key: 65.41, bpm: 98, last: 118, gain: 0.5,
    chords: [[0, 'power'], [0, 'power'], [1, 'maj'], [0, 'power']],
    drums: { t: 'x..x..x.x..x..x.', i: '..x.xx.x..x.xx.x', k: 'x.......x.......', m: 'x.x.x.x.x.x.x.x.' },
    bass: { inst: 'round', a: '0:6 . . . . . . . 0:3 . . 7:3 . . 12:2 .', b: '0:4 . . . 0:2 . 7:2 . 12:4 . . . 7:4 . . .' },
    chord: { inst: 'drone', a: 'x...............' },
    lead: { inst: 'sitar', a: '24:2 . 25:2 . 28:4 . . . 25 . 24:2 . 22 . 20 . | 19:6 . . . . . 20 . 22 . 24:4 . . . . . | 25:2 . 28:2 . 29:4 . . . 28 . 25:2 . 29:2 . 28:2 . | 25 . 24 . 22 . 20 . 19:2 . 16:2 . 24:4 . . .' },
    solo: { inst: 'flute', a: '12:6 . . . . . 13:2 . 16:6 . . . . . . . | 19:4 . . . 20:2 . 19:2 . 16:6 . . . . . . . | 17:4 . . . 20:4 . . . 25:6 . . . . . . . | 24:3 . . 22:3 . . 20:2 . 19:6 . . . . . . .' },
    form: ['dbc', 'dbcl', 'dbcs', 'dbcl', 'dc', 'dbcls'],
  },
  fuzz: {
    name: 'Fuzzbeak', feel: 'Heavy rock', key: 82.41, bpm: 116, last: 132, gain: 0.76,
    chords: [[0, 'power'], [0, 'power'], [3, 'power'], [5, 'power']],
    drums: { k: 'x..x..x.x.x...x.', s: '....x.......x...', o: 'x...x...x...x...', h: '..x...x...x...x.' },
    bass: { inst: 'saw', a: '0:2 . . 0 3:2 . 5:2 . 0:2 . . 10 12:2 . 10:2 .', b: '0:2 . . 0 3:2 . 5:2 . 6:2 . 5:2 . 3:2 . 0:2 .' },
    chord: { inst: 'fuzz', a: 'x..x..x.x.......' },
    lead: { inst: 'fuzzlead', a: '12:2 . . 12 15:2 . 17:2 . 12:2 . . 10 12:4 . . . | 12:2 . . 12 15:2 . 17:2 . 18:2 . 17:2 . 15:4 . . . | 15:2 . . 15 17:2 . 19:2 . 22:4 . . . 19:4 . . . | 17:2 . 19:2 . 17:2 . 15:2 . 12:6 . . . . . . .' },
    solo: { inst: 'organlead', a: '24:3 . . 22:3 . . 19:4 . . . 17 . 19 . . . | 24:3 . . 27:3 . . 24:4 . . . 22 . 19 . . . | 27:4 . . . 29:4 . . . 27:4 . . . 22:4 . . . | 24 . 22 . 19 . 17 . 15 . 17 . 19:4 . . .' },
    form: ['dbc', 'dbcl', 'dbcs', 'dbcl', 'db', 'dbcls'],
  },
  moon: {
    name: 'Moon Over Shrimpsea', feel: 'Space rock', key: 73.42, bpm: 110, last: 126, gain: 0.95,
    chords: [[0, 'min7'], [8, 'maj7'], [3, 'maj'], [10, 'maj']],
    drums: { k: 'x.....x.x.......', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx', c: '................' },
    bass: { inst: 'saw', a: '0:2 . 0 0 12:2 . 0:2 . 0 0 0:2 . 10:2 . 12:2 .', b: '0:2 . 0 0 12:2 . 0:2 . 7 7 7:2 . 0:2 . 12:2 .' },
    chord: { inst: 'pad', a: 'x...............' },
    lead: { inst: 'arp', a: '12 15 19 24 19 15 12 15 22 15 19 24 19 15 12 10 | 8 12 15 20 15 12 8 12 19 12 15 20 24 20 15 12 | 15 19 22 27 22 19 15 19 22 19 15 27 22 19 15 14 | 10 14 17 22 17 14 10 14 17 22 26 22 17 14 10 14' },
    solo: { inst: 'moog', a: '24:6 . . . . . 22:2 . 19:8 . . . . . . . | 20:6 . . . . . 19:2 . 15:8 . . . . . . . | 22:4 . . . 27:4 . . . 26:4 . . . 22:4 . . . | 17:4 . . . 22:4 . . . 26:8 . . . . . . .' },
    form: ['dbl', 'dbcl', 'dbcs', 'dbcls', 'cl', 'dbcs'],
  },
  dub: {
    name: 'Mudbank Dub', feel: 'Dub reggae', key: 49, bpm: 146, last: 164, gain: 0.56,
    chords: [[0, 'min7'], [0, 'min7'], [5, 'min'], [7, 'min7']],
    drums: { k: '........x.......', s: '........x.......', h: 'x...x.x.x...x.x.', i: '..............x.' },
    bass: { inst: 'round', a: '0:4 . . . . . 0:2 . 7:3 . . . 10:3 . . .', b: '12:4 . . . . . 10:2 . 7:4 . . . 3:2 . 5:2 .' },
    chord: { inst: 'skank', a: '....x.......x...' },
    lead: { inst: 'melodica', a: '. . . . 24:4 . . . 22:2 . 19:6 . . . . . | . . . . . . . . 15:3 . . . 17:3 . . . | . . . . 20:4 . . . 24:2 . 20:6 . . . . . | 19:4 . . . 17:4 . . . 14:4 . . . . . . .' },
    solo: { inst: 'brass', a: '12:3 . . . 12:3 . . . 15:3 . . . 12:3 . . . | . . . . . . . . . . . . . . . . | 17:3 . . . 17:3 . . . 20:3 . . . 17:3 . . . | . . . . 14:3 . . . 12:3 . . . 10:3 . . .' },
    form: ['dbc', 'dbcl', 'dbcs', 'dbcl', 'db', 'dbcs'],
  },
  boogaloo: {
    name: 'Plumage Boogaloo', feel: 'Latin soul', key: 65.41, bpm: 118, last: 134, gain: 0.52,
    chords: [[0, 'dom7'], [0, 'dom7'], [5, 'dom7'], [7, 'dom7']],
    drums: { c: 'x...x...x...x.x.', t: '......xx......xx', i: 'x.x..x..x.x..x..', p: '...x..x...x.x...', k: 'x.......x.......', m: 'x.xxx.xxx.xxx.xx' },
    bass: { inst: 'round', a: '0:3 . . 7:3 . . 12:2 . . . 0:2 . 7:2 . 10:2 .', b: '0:3 . . 4:3 . . 7:2 . . . 10:2 . 9:2 . 7:2 .' },
    chord: { inst: 'piano', a: 'x.xx.x.xx.x.xx.x' },
    lead: { inst: 'organlead', a: '19 . 22 . 19 . 16 . . . 12 . 16:2 . . . | 19 . 22 . 24:4 . . . 22 . 19 . . . . . | 21 . 24 . 21 . 17 . . . 15 . 17:2 . . . | 23 . 26 . 23 . 19 . 17:2 . 14:2 . 12:2 . . .' },
    solo: { inst: 'brass', a: '12 . . 12 . . 16:4 . . . . . 12 . 10 . | 12 . . 12 . . 19:4 . . . . . . . . . | 17 . . 17 . . 21:4 . . . . . 17 . 15 . | 14 . . 17 . . 19 . . 23 . . 24:4 . . .' },
    form: ['dbc', 'dbcl', 'dbcs', 'dbcl', 'dc', 'dbcls'],
  },
  surf: {
    name: 'Surfbird Saturday', feel: 'Surf rock', key: 82.41, bpm: 158, last: 174, gain: 0.72,
    chords: [[0, 'min'], [0, 'min'], [5, 'min'], [7, 'maj'], [0, 'min'], [8, 'maj'], [7, 'maj'], [7, 'dom7']],
    drums: { k: 'x.....x.x.......', s: '....x.x.....x...', o: 'x.......x.......', h: '..x.x.x...x.x.x.' }, drums2: { k: 'x...x...x...x...', T: 'x.xxx.xxx.xxx.xx', s: '....x.......x..x' },
    bass: { inst: 'round', a: '0:2 . 0:2 . 7:2 . 0:2 . 12:2 . 0:2 . 7:2 . 0:2 .', b: '0:2 . 0:2 . 4:2 . 4:2 . 5:2 . 5:2 . 7:2 . 7:2 .' },
    chord: { inst: 'clean', a: '..x...x...x...x.' },
    lead: { inst: 'twang', a: '12 12 12 12 15 15 14 14 12 12 12 12 7:2 . 7:2 . | 12 12 14 14 15 15 17 17 19:4 . . . 18:2 . 19:2 . | 20 20 20 20 19 19 17 17 15 15 17 17 14:2 . 15:2 . | 11 11 14 14 17 17 19 19 23:4 . . . 19:4 . . .' },
    solo: { inst: 'organlead', a: '24:4 . . . 27:2 . 26:2 . 24:4 . . . 19:4 . . . | 24:3 . . 26:3 . . 27:2 . 31:8 . . . . . . . | 29:4 . . . 27:2 . 26:2 . 27:4 . . . 24:4 . . . | 23:3 . . 26:3 . . 29:2 . 31:8 . . . . . . .' },
    form: ['dbl', 'dbcl', 'dbcs', 'dbcl', 'Db', 'dbcls'],
  },
  afro: {
    name: 'Lagos Lagoon', feel: 'Afrobeat', key: 73.42, bpm: 114, last: 130, gain: 0.72,
    chords: [[0, 'min7'], [0, 'min7'], [0, 'min7'], [5, 'min7']],
    drums: { k: 'x..x...x..x.x...', s: '..x..x.x..x....x', h: 'x.xxx.x.x.xxx.x.', m: 'x.x.x.x.x.x.x.x.', c: 'x..x..x...x.x...' }, drums2: { t: 'x..x..x.x..x..x.', i: '..x..x.x..xx.x.x', m: 'xxx.xxx.xxx.xxx.', c: 'x..x..x...x.x...' },
    bass: { inst: 'saw', a: '0 . . 0 . . 3 . 5:2 . . 3 . 0 . 10', b: '0 . . 0 . . 7 . 10:2 . . 7 . 5 3 .' },
    chord: { inst: 'clean', a: '.xx..x.xx..x.xx.' },
    lead: { inst: 'brass', a: '12:2 . . 12 . 15 . . 17:3 . . 15 . 12 . . | . . . . . . . . . . . . . . . . | 19:2 . . 19 . 17 . . 15:3 . . 17 . 12 . . | 10:2 . . 12 . 15 . . 12:6 . . . . . . .' },
    solo: { inst: 'organlead', a: '. . 24 . 22 . 24 . 27:2 . 24 . 22 . 19 . | 17 . 19 . 22:3 . . 19 . 17 . 15 . 12 . . | . . 24 . 27 . 29 . 31:4 . . . 29 . 27 . | 29 . 27 . 24 . 22 . 24:4 . . . . . . .' },
    form: ['Db', 'dbc', 'dbcl', 'dbcs', 'Dbc', 'dbcls'],
  },
  glam: {
    name: 'Glitterbeak', feel: 'Glam stomp', key: 55, bpm: 128, last: 142, gain: 0.7,
    chords: [[0, 'power'], [0, 'power'], [5, 'power'], [7, 'power'], [0, 'power'], [10, 'power'], [5, 'power'], [7, 'power']],
    drums: { k: 'x..x..x.x..x..x.', p: '....x.......x...', s: '....x.......x...', t: 'x..x..x.x..x..x.' }, drums2: { k: 'x...x...x...x...', p: '..x.x.x...x.x.xx', T: 'x...x...x...x...' },
    bass: { inst: 'saw', a: '0:3 . . 0:3 . . 0:2 . 0:3 . . 0:3 . . 7:2 .', b: '0:3 . . 0:3 . . 3:2 . 5:3 . . 5:3 . . 6:2 .' },
    chord: { inst: 'fuzz', a: 'x..x..x.x.......' },
    lead: { inst: 'fuzzlead', a: '24:3 . . 24:3 . . 27:2 . 29:4 . . . 27:4 . . . | 24:3 . . 22:3 . . 24:2 . 24:8 . . . . . . . | 29:3 . . 29:3 . . 31:2 . 33:4 . . . 31:4 . . . | 31:3 . . 29:3 . . 27:2 . 26:8 . . . . . . .' },
    solo: { inst: 'brass', a: '. . . . 24:2 . 24:2 . . . . . 27:2 . 24:2 . | . . . . 24:2 . 24:2 . . . 22:2 . 24:4 . . . | . . . . 29:2 . 29:2 . . . . . 33:2 . 29:2 . | . . 31:2 . 31:2 . 29:2 . 31:8 . . . . . . .' },
    form: ['D', 'dbc', 'dbcl', 'dbcs', 'Dbl', 'dbcls'],
  },
  cosmic: {
    name: 'Midnight Migration', feel: 'Cosmic disco', key: 55, bpm: 126, last: 140, gain: 0.62,
    chords: [[0, 'min7'], [0, 'min7'], [8, 'maj7'], [8, 'maj7'], [3, 'maj'], [3, 'maj'], [10, 'maj'], [7, 'min7']],
    drums: { k: 'x...x...x...x...', p: '....x.......x...', o: '..x...x...x...x.', h: 'x.xxx.xxx.xxx.xx' }, drums2: { k: 'x...x...x...x...', m: 'xxxxxxxxxxxxxxxx' },
    bass: { inst: 'pulse', a: '0 0 12 0 0 12 0 12 0 0 12 0 7 7 10 10', b: '0 0 12 0 0 12 0 12 0 0 12 0 5 7 12 7' },
    chord: { inst: 'pad', a: 'x...............' },
    lead: { inst: 'arp', a: '24 27 31 36 31 27 24 27 34 27 31 36 34 31 27 24 | 24 27 31 36 31 27 24 27 38 27 31 36 34 31 27 24 | 32 36 39 43 39 36 32 36 44 36 39 43 39 36 32 31 | 32 36 39 43 39 36 32 36 46 36 39 43 39 36 32 31 | 27 31 34 39 34 31 27 31 38 31 34 39 34 31 27 31 | 27 31 34 39 34 31 27 31 41 31 34 39 34 31 27 31 | 22 26 29 34 29 26 22 26 38 26 29 34 38 34 29 26 | 31 34 38 41 38 34 31 34 43 34 38 41 38 34 31 29' },
    solo: { inst: 'moog', a: '36:12 . . . . . . . . . . . 34:4 . . . | 31:12 . . . . . . . . . . . 34:4 . . . | 36:8 . . . . . . . 39:8 . . . . . . . | 43:12 . . . . . . . . . . . 41:4 . . . | 39:12 . . . . . . . . . . . 38:4 . . . | 34:12 . . . . . . . . . . . 31:4 . . . | 34:6 . . . . . 38:6 . . . . . 41:4 . . . | 38:8 . . . . . . . 34:8 . . . . . . .' },
    form: ['Db', 'dbl', 'dbcl', 'dbcs', 'Dcl', 'dbcls'],
  },
  western: {
    name: 'The Good, the Bad and the Pink', feel: 'Spaghetti western', key: 73.42, bpm: 134, last: 150, gain: 0.8, pad: 'choir', crash: 'C',
    chords: [[0, 'min'], [0, 'min'], [10, 'maj'], [0, 'min'], [3, 'maj'], [10, 'maj'], [8, 'maj'], [7, 'maj']],
    drums: { k: 'x.......x.......', i: 'x.xxx.xxx.xxx.xx', s: '....x.......x...' }, drums2: { T: 'x.....x.x.....x.', B: 'x...............' },
    bass: { inst: 'round', a: '0:4 . . . 7:4 . . . 0:4 . . . 7:4 . . .', b: '0:4 . . . 7:4 . . . 12:4 . . . 10:2 . 7:2 .' },
    chord: { inst: 'strum', a: 'x.xxx.xxx.xxx.xx' },
    lead: { inst: 'whistle', a: '24:2 . 31:2 . 36:8 . . . . . . . 34:2 . 31:2 . | 36:12 . . . . . . . . . . . . . . . | 34:2 . 31:2 . 29:8 . . . . . . . 27:2 . 29:2 . | 31:12 . . . . . . . . . . . . . . . | 27:2 . 34:2 . 39:8 . . . . . . . 38:2 . 34:2 . | 38:10 . . . . . . . . . 34:2 . 32:2 . 34:2 . | 36:6 . . . . . 34:2 . 32:4 . . . 27:4 . . . | 31:14 . . . . . . . . . . . . . . .' },
    solo: { inst: 'twang', a: '12:6 . . . . . 12 14 15:4 . . . 14:4 . . . | 12:4 . . . 7:12 . . . . . . . . . . . | 10:6 . . . . . 10 12 14:4 . . . 10:4 . . . | 12:14 . . . . . . . . . . . . . . . | 15:6 . . . . . 15 17 19:4 . . . 15:4 . . . | 14:4 . . . 10:12 . . . . . . . . . . . | 8:4 . . . 12:4 . . . 15:4 . . . 20:4 . . . | 19:6 . . . . . 17:2 . 11:8 . . . . . . .' },
    form: ['Dl', 'dbc', 'dbcl', 'dbcs', 'dbcpl', 'Dbps', 'dbcpls'],
  },
  prog: {
    name: 'In the Court of the Pink King', feel: 'Prog rock', key: 73.42, bpm: 122, last: 138, gain: 0.72, pad: 'mello', crash: 'C',
    chords: [[0, 'min'], [0, 'min'], [10, 'maj'], [8, 'maj7'], [5, 'min'], [3, 'maj'], [1, 'maj'], [7, 'maj']],
    drums: { k: 'x..x..x..x..x...', s: '......x.....x.x.', h: 'x..x..x..x..x.x.', c: 'x..x..x..x..x.x.' }, drums2: { T: 'x..x..x..x..x.x.', B: 'x...............' },
    bass: { inst: 'saw', a: '0:3 . . 12:3 . . 10:3 . . 7:3 . . 5:2 . 3:2 .', b: '0:3 . . 7:3 . . 12:3 . . 10:3 . . 6:2 . 5:2 .' },
    chord: { inst: 'organ', a: 'x..x..x..x..x.x.' },
    lead: { inst: 'moog', a: '24 27 31 27 31 36 31 36 39 36 31 27 26:2 . 24:2 . | 24 27 31 27 31 36 31 36 39 38 36 34 31:2 . 29:2 . | 22 26 29 26 29 34 29 34 38 34 29 26 24:2 . 22:2 . | 20 24 27 24 27 31 27 32 36 32 27 24 22:2 . 19:2 .' },
    solo: { inst: 'mello', a: '36:9 . . . . . . . . 34:3 . . 31:4 . . . | 27:12 . . . . . . . . . . . 29:4 . . . | 34:9 . . . . . . . . 31:3 . . 29:4 . . . | 31:14 . . . . . . . . . . . . . . . | 32:9 . . . . . . . . 36:3 . . 41:4 . . . | 39:12 . . . . . . . . . . . 34:4 . . . | 37:9 . . . . . . . . 36:3 . . 32:4 . . . | 35:8 . . . . . . . 38:8 . . . . . . .' },
    form: ['dbc', 'dbcl', 'dbcps', 'Dps', 'dbcl', 'dbcpls'],
  },
  bluegrass: {
    name: 'Bayou Banjo Breakdown', feel: 'Bluegrass', key: 98, bpm: 142, last: 160, gain: 0.8,
    chords: [[0, 'maj'], [0, 'maj'], [5, 'maj'], [0, 'maj'], [0, 'maj'], [10, 'maj'], [7, 'maj'], [0, 'maj']],
    drums: { k: 'x.......x.......', m: '..x...x...x...x.', p: '....x.......x...' }, drums2: { k: 'x...x...x...x...', p: '....x..x....x.xx', i: 'x.xxx.xxx.xxx.xx' },
    bass: { inst: 'round', a: '0:4 . . . 7:4 . . . 0:4 . . . 7:4 . . .', b: '0:4 . . . 7:4 . . . 0:2 . 2:2 . 4:2 . 5:2 .' },
    chord: { inst: 'strum', a: '..x...x...x...x.' },
    lead: { inst: 'banjo', a: '12 19 24 16 19 24 12 19 24 16 19 24 14 15 16 19 | 12 19 24 16 19 24 12 19 24 21 24 19 16 15 14 12 | 17 21 24 17 21 24 17 21 29 24 21 17 19 20 21 24 | 12 19 24 16 19 24 14 15 16 19 21 24 19 16 14 12 | 12 19 24 28 24 19 12 19 24 28 31 28 24 22 19 16 | 10 17 22 14 17 22 10 17 26 22 17 14 10 14 17 22 | 7 14 19 11 14 19 23 19 26 23 19 17 14 11 14 17 | 12 16 19 24 19 16 12 16 19 24 28 24 12:4 . . .' },
    solo: { inst: 'fiddle', a: '24:2 . 26 28 31:4 . . . 28 26 24 21 19:4 . . . | 24 26 28 31 33:2 . 31:2 . 28:4 . . . 26:2 . 24:2 . | 29:2 . 31 33 36:4 . . . 33 31 29 26 24:4 . . . | 28:2 . 26:2 . 24:2 . 21:2 . 24:8 . . . . . . .' },
    form: ['Dl', 'dbcl', 'dbcs', 'dbcl', 'Dbs', 'dbcls'],
  },
  tiki: {
    name: 'Tiki Torch Tango', feel: 'Exotica', key: 65.41, bpm: 108, last: 124, gain: 0.95,
    chords: [[0, 'min7'], [5, 'dom7'], [10, 'maj7'], [3, 'maj7'], [8, 'maj7'], [1, 'maj7'], [7, 'dom7'], [7, 'dom7']],
    drums: { k: 'x.....x...x.....', i: 'x..x..x...x.x...', t: '......x.......xx', m: 'x.x.x.x.x.x.x.x.' }, drums2: { t: 'x..x..x.x..x..x.', i: '..xx.x.x..xx.x.x' },
    bass: { inst: 'round', a: '0:3 . . 7:3 . . 12:2 . 0:3 . . 7:3 . . 7:2 .', b: '0:3 . . 7:3 . . 10:2 . 12:3 . . 10:3 . . 7:2 .' },
    chord: { inst: 'piano', a: 'x..x..x.....x...' },
    lead: { inst: 'vibes', a: '27:3 . . 31:3 . . 34:6 . . . . . 31:2 . 29:2 . | 33:3 . . 29:3 . . 27:6 . . . . . 24:4 . . . | 26:3 . . 29:3 . . 33:6 . . . . . 29:2 . 26:2 . | 31:3 . . 34:3 . . 38:8 . . . . . . . . . | 36:3 . . 34:3 . . 31:6 . . . . . 27:4 . . . | 29:3 . . 32:3 . . 36:6 . . . . . 32:4 . . . | 35:3 . . 31:3 . . 29:6 . . . . . 26:4 . . . | 31:4 . . . 29:4 . . . 26:4 . . . 23:4 . . .' },
    solo: { inst: 'flute', a: '36:6 . . . . . 34 36 39:6 . . . . . . . | 36:4 . . . 33:4 . . . 31:6 . . . . . . . | 34:6 . . . . . 33 34 38:6 . . . . . . . | 34:4 . . . 31:4 . . . 26:6 . . . . . . . | 32:6 . . . . . 31 32 36:6 . . . . . . . | 41:4 . . . 39:4 . . . 36:6 . . . . . . . | 35:6 . . . . . 38 35 31:6 . . . . . . . | 29:4 . . . 31:4 . . . 35:6 . . . . . . .' },
    form: ['Db', 'dbcl', 'dbcs', 'dbcl', 'Dbl', 'dbcls'],
  },
  // Beak Ops' own song. Drop-tuned riffs on two guitars, double kick, and a breakdown that everybody feels in the floor.
  thrash: {
    name: 'Talons of War', feel: 'Thrash metal', home: 'ops', key: 41.2, bpm: 196, last: 212, gain: 0.8, fill: 'S', crash: 'C',
    chords: [[0, 'power']],
    drums: { K: 'x.xxx.xxx.xxx.xx', S: '....x.......x...', r: 'x...x...x...x...' }, drums2: { K: 'x..x..x.....x..x', S: '........x.......', C: 'x.......x.......' },
    bass: { inst: 'chug', a: '0 0 0 . 0 0 0 . 13:2 . 0 0 12:2 . 0 0', b: '0 0 0 . 0 0 0 . 6:2 . 5:2 . 3:2 . 1:2 .', c: '0:2 . . 0 . . 1:2 . 0:4 . . . . 0 0 0', d: '0:2 . . 0 . . 3:2 . 6:4 . . . 5:2 . 1:2 .' },
    chord: { inst: 'crunch', a: 'x.......x.......' },
    lead: { inst: 'crunchlead', a: '24:6 . . . . . 25:2 . 24:4 . . . 22:4 . . . | 24:6 . . . . . 27:2 . 30:4 . . . 29:4 . . . | 24:6 . . . . . 25:2 . 24:4 . . . 19:4 . . . | 18:4 . . . 19:4 . . . 22:4 . . . 23:4 . . .' },
    solo: { inst: 'shred', a: '36 39 43 39 36 39 43 39 48 43 39 43 48 43 39 43 | 37 41 44 41 37 41 44 41 49 44 41 44 49 44 41 44 | 48 47 45 43 42 43 45 47 48 46 43 42 41 39 37 36 | 36 37 39 41 42 43 45 47 48:4 . . . 51:4 . . . | 48 43 39 36 48 43 39 36 51 46 43 39 51 46 43 39 | 53 48 44 41 53 48 44 41 54 51 48 42 54 51 48 42 | 55:6 . . . . . 54:2 . 53:2 . 51:2 . 48:4 . . . | 47 48 47 45 43 42 43 42 41 39 37 36 36:4 . . .' },
    form: ['Db', 'DB', 'db', 'dbl', 'dbs', 'dbs', 'DBc', 'dbl', 'DBcl', 'dbcs'],
  },
  // World War Two's own song: a big band on a shuffle, a whole platoon whistling, and brass that answers back.
  swing: {
    name: 'Sing, Squawk, Swing', feel: 'Big band', home: 'war', key: 58.27, bpm: 142, last: 160, gain: 0.7,
    chords: [[0, 'maj'], [0, 'dom7'], [5, 'maj'], [5, 'min'], [0, 'maj'], [9, 'dom7'], [2, 'dom7'], [7, 'dom7']],
    drums: { k: 'x...x...x...x...', s: '....x......xx..x', o: 'x...x..xx...x..x', h: '....x.......x...' },
    bass: { inst: 'round', a: '0:3 . . . 4:3 . . . 7:3 . . . 9:3 . . .', b: '0:3 . . 0 4:3 . . 7 9:3 . . 9 7:3 . . 4' },
    chord: { inst: 'piano', a: '...x...x..x....x' },
    lead: { inst: 'whistle', a: '24:3 . . 24 28:3 . . 31 28:4 . . . 24:3 . . 24 | 28:3 . . 31 34:6 . . . . . 31:2 . 28:4 . . . | 29:3 . . 29 33:3 . . 36 33:4 . . . 29:3 . . 29 | 32:3 . . 36 32:6 . . . . . 29:2 . 29:4 . . . | 31:3 . . 31 28:3 . . 24 28:3 . . 31 36:4 . . . | 33:3 . . 31 28:4 . . . 25:4 . . . 21:4 . . . | 26:3 . . 30 33:4 . . . 36:3 . . 33 30:4 . . . | 31:6 . . . . . 29:2 . 26:4 . . . 23:4 . . .' },
    solo: { inst: 'brass', a: '12 . . 12 . . 16 . . 19:3 . . . . . . | 12 . . 12 . . 16 . . 22:3 . . . . . . | 17 . . 17 . . 21 . . 24:3 . . . . . . | 17 . . 17 . . 20 . . 24:3 . . . . . . | 19 . . 19 . . 16 . . 12:3 . . . . . . | 21 . . 21 . . 19 . . 25:3 . . . . . . | 26 . . 24 . . 21 . . 18:3 . . . . . . | 19 . . 19 . . 23 . . 26:3 . . . . 23:2 .' },
    form: ['dbcl', 'dbcl', 'dbcs', 'dbcs', 'dbcl', 'dbcl', 'db', 'dbs', 'dbcls', 'dbcls'],
  },
  // World on Fire's own song: a choir chanting over timpani, horns answering, and a soprano on top. Eight-bar melodies.
  opera: {
    name: 'Flamingötterdämmerung', feel: 'Opera', home: 'fire', key: 73.42, bpm: 138, last: 158, gain: 0.5, pad: 'choir', fill: 'T', crash: 'C',
    chords: [[0, 'min'], [8, 'maj'], [5, 'min'], [7, 'dom7'], [0, 'min'], [3, 'maj'], [1, 'maj'], [7, 'dom7']],
    drums: { B: 'x.......x.......', T: 'x.....x.x...x.xx' },
    bass: { inst: 'cellos', a: '0 . 0 0 0 . 0 0 0 . 0 0 0 . 0 0', b: '0 . 0 0 7 . 7 7 12 . 12 12 7 . 7 7' },
    chord: { inst: 'chant', a: 'x..xx.x.x..xx...' },
    lead: { inst: 'soprano', a: '31:8 . . . . . . . 29:2 . 27:2 . 26:2 . 27:2 . | 32:8 . . . . . . . 31:2 . 29:2 . 27:4 . . . | 29:6 . . . . . 31:2 . 32:4 . . . 34:4 . . . | 35:12 . . . . . . . . . . . 31:4 . . . | 36:10 . . . . . . . . . 34:2 . 32:2 . 31:2 . | 34:8 . . . . . . . 32:2 . 31:2 . 29:2 . 27:2 . | 32:6 . . . . . 29:2 . 25:8 . . . . . . . | 26:4 . . . 29:4 . . . 31:4 . . . 35:4 . . .' },
    solo: { inst: 'horns', a: '12:3 . . 12 12:2 . 15:2 . 19:6 . . . . . 17:2 . | 20:6 . . . . . 19:2 . 17:2 . 15:2 . 12:4 . . . | 17:3 . . 17 17:2 . 20:2 . 24:6 . . . . . 22:2 . | 19:8 . . . . . . . 23:8 . . . . . . . | 24:3 . . 24 24:2 . 22:2 . 19:6 . . . . . 15:2 . | 22:6 . . . . . 19:2 . 22:2 . 24:2 . 27:4 . . . | 25:8 . . . . . . . 20:4 . . . 17:4 . . . | 14:4 . . . 17:4 . . . 19:4 . . . 23:4 . . .' },
    form: ['dbc', 'dbcs', 'dbcl', 'dbcl', 'dbs', 'dbcs', 'pl', 'bpl', 'dbcpls', 'dbcpls'],
  },
};
/** Loudness trims, measured so no song jumps out of the shuffle. The battle track is meant to. */
export const TRIM = { surf: 0.63, western: 0.57, bluegrass: 0.66, tiki: 0.52, afro: 1.25, cosmic: 1.3, thrash: 1.35 };
export const SONG_KEYS = Object.keys(SONGS);
/** Songs that belong to one map stay out of the shuffle, so they keep their impact. */
export const SHUFFLE = SONG_KEYS.filter((k) => !SONGS[k].home);

/** "12:3 . . 7" -> [[12,3],null,null,[7,1]]. Bars are separated by |. */
export const parseLine = (line) => line.replaceAll('|', ' ').trim().split(/\s+/).map((x) => { if (x === '.') return null; const [pitch, steps = 1] = x.split(':').map(Number); return [pitch, steps]; });
const compiled = new Map();
function compile(id) {
  if (!compiled.has(id)) { const S = SONGS[id]; compiled.set(id, { ...S, bassA: parseLine(S.bass.a), bassB: parseLine(S.bass.b), bassC: S.bass.c && parseLine(S.bass.c), bassD: S.bass.d && parseLine(S.bass.d), leadN: parseLine(S.lead.a), soloN: parseLine(S.solo.a) }); }
  return compiled.get(id);
}
export const songLength = (id) => SONGS[id].form.length * 64;
/** Everything that starts on one sixteenth-note step: [{ part, inst, hz | drum, steps, vel }]. Pure, so tests can walk a whole song. */
export function notesAt(id, step) {
  const S = compile(id), n = step % songLength(id), layers = S.form[Math.floor(n / 64)], i = n % 16, bar = Math.floor(n / 16), out = [], hz = (semi) => S.key * 2 ** (semi / 12);
  const [root, kind] = S.chords[bar % S.chords.length];
  const beat = layers.includes('d') ? S.drums : layers.includes('D') ? S.drums2 : null;
  if (beat) for (const [drum, line] of Object.entries(beat)) if (line[i] === 'x') out.push({ part: 'drum', drum, vel: i % 4 ? 0.75 : 1 });
  if (beat && n % 64 >= 60) out.push({ part: 'drum', drum: S.fill ?? 's', vel: 0.35 + (n % 4) * 0.12 });               // fill into the next section
  if (S.crash && n % 64 === 0) out.push({ part: 'drum', drum: S.crash, vel: beat ? 1 : 0.4 });
  if (/b/i.test(layers)) { const alt = layers.includes('B'), b = (bar % 4 === 3 ? (alt ? S.bassD : S.bassB) : alt ? S.bassC : S.bassA)[i]; if (b) out.push({ part: 'bass', inst: S.bass.inst, hz: hz(root + b[0]), steps: b[1], vel: 1 }); }
  if (layers.includes('c') && S.chord.a[i] === 'x') out.push({ part: 'chord', inst: S.chord.inst, hz: KINDS[kind].map((k) => hz(root + k + 24)), steps: S.chord.a.indexOf('x', i + 1) < 0 ? 16 - i : S.chord.a.indexOf('x', i + 1) - i, vel: 1, step: n });
  if (layers.includes('p') && i === 0) out.push({ part: 'chord', inst: S.pad ?? 'pad', hz: KINDS[kind].map((k) => hz(root + k + 24)), steps: 16, vel: 0.8 });
  for (const [flag, notes, inst] of [['l', S.leadN, S.lead.inst], ['s', S.soloN, S.solo.inst]]) if (layers.includes(flag)) { const m = notes[n % notes.length]; if (m) out.push({ part: 'lead', inst, hz: hz(m[0] + 12), steps: m[1], vel: 1 }); }
  return out;
}
