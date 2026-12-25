// Who speaks with a computer voice, and whose voice it started from. Only characters that never had a recording are in here: a main character never gets one of these.
//   v: VCTK corpus (CC BY 4.0). z: Voice Zero (public domain). a: Alba MacKenna (CC BY 4.0). d: Unmute Voice Donation Project (public domain). Changed: trimmed, levelled, some made higher, lower, faster or slower. See docs/11-voices.md.
//   key: [sample, half tones up or down, pace, name, what they are like]
export const ROLES = {
  n0: ['d/Hillbilly_Jim', -3, 0.98, 'Passer-by', 'Raspy local'], n1: ['v/p300', 0, 1.02, 'Passer-by', 'Cheerful'], n2: ['v/p259', -1, 0.96, 'Passer-by', 'Warm and slow'], n3: ['v/p333', -1, 0.97, 'Passer-by', 'Laid back'],
  n4: ['v/p248', 0, 1, 'Passer-by', 'Bright and quick'], n5: ['v/p246', -1, 1, 'Passer-by', 'Dry'], n6: ['d/Midlands_Bedfordshire_Dialect', 1, 1, 'Passer-by', 'Chatty'], n7: ['v/p294', -1, 0.98, 'Passer-by', 'Easy-going'],
  'x-goldie': ['a/announcer', 0, 1.02, 'Goldie', 'Hosts whatever Rex cannot, and enjoys it far too much'], 'x-biscuit': ['v/p334', 3, 1.05, 'Biscuit', 'Goldie\'s sidekick, never read a book'],
  'x-tower': ['v/p360', -1, 1.03, 'The Tower', 'Calls the race from up high'], 'x-scoop': ['v/p305', 0, 1.05, 'Scoop', 'Pit lane reporter, no shame'], 'x-wrench': ['v/p345', -2, 0.97, 'Wrench', 'Crew chief, has seen it all'], 'x-gavel': ['v/p226', 1, 0.97, 'Gavel', 'Steward, loves a rule'],
  'x-ada': ['v/p228', 0, 1.04, 'Driver', 'Quick, sharp, never sorry'], 'x-bea': ['v/p244', 1, 1.03, 'Driver', 'Cheerful until somebody touches the car'], 'x-cleo': ['v/p267', -1, 1, 'Driver', 'Proud and a little grand'],
  'x-abe': ['v/p232', -1, 1.02, 'Driver', 'Slow to anger, and then not slow at all'], 'x-buck': ['v/p251', -2, 1, 'Driver', 'Rough and loud'], 'x-cyrus': ['v/p273', 1, 1.04, 'Driver', 'Smooth, thinks the cameras are on'],
  'x-hank': ['v/p311', -1, 1.06, 'Hank Honker', 'Calls every sport as if his house were on it'], 'x-birdie': ['v/p330', 0, 1.03, 'Birdie Malone', 'Sat beside Hank for years, knows why it went wrong'],
  'x-roz': ['v/p310', 0, 1.07, 'Roz Ripple', 'Quick, bright, never misses a play'], 'x-duke': ['v/p326', -1, 1.01, 'Duke Dabble', 'Played everything once, and will tell you about it'], 'x-horn': ['v/p363', -2, 0.98, 'The Horn', 'The voice in the rafters'],
  'x-static': ['z/bill_boerst', -1, 1.02, 'Static', 'Pirate radio, broadcasts from a boat nobody can find'], 'x-moth': ['z/caro_davy', 1, 1.04, 'Moth', 'Pirate radio, repeats everything anybody tells her'],
};
/** Voices invented from a description with a bigger model in the studio, never on the player's computer: all their lines come recorded. Nobody real sounds like this. */
export const STUDIO = { 'x-baroness': ['The Baroness', 'Owns the Fibbing Parlor, adores a good liar'], 'x-tuck': ['Tuck', 'Her stagehand, close to fainting'] };
const MORE = 'p227 p228 p230 p231 p232 p233 p234 p236 p240 p241 p244 p246 p247 p248 p251 p253 p257 p258 p260 p261 p262 p263 p264 p265 p266 p267 p269 p270 p271 p272 p273 p275 p277 p278 p279 p280 p282 p283 p284 p285 p286 p287 p288 p292 p294 p297 p301 p303 p314 p318 p323 p329 p336 p339 p341 p343 p351 p364 p374 p376'.split(' ');
/** Voices for whoever else opens a beak: enough for every racing driver to have their own. */
export const EXTRAS = Object.fromEntries(MORE.map((p, i) => [`e${i}`, [`v/${p}`, [0, -1, 1][i % 3], 1, 'Driver', '']]));
export const MOODS = ['excited', 'angry', 'sad', 'whisper'];
