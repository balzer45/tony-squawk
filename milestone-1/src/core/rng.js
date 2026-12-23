// Deterministic RNG. Same string in, same track out.
export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

export function makeRng(key) {
  let a = hashString(String(key));
  const next = () => { // mulberry32
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + (hi - lo) * next(),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    chance: (p) => next() < p,
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    /** Independent sub-stream: adding draws to one feature never changes another. */
    fork: (label) => makeRng(`${key}/${label}`),
  };
}

const A = ['PINK', 'SALTY', 'TURBO', 'MUDDY', 'NEON', 'SPICY', 'WILD', 'LUCKY', 'SWIFT', 'SUNNY'];
const B = ['LAGOON', 'FEATHER', 'SHRIMP', 'STRIDE', 'BEAK', 'MARSH', 'KRILL', 'TALON', 'WING', 'DELTA'];
export function randomSeedName() {
  const p = (x) => x[Math.floor(Math.random() * x.length)];
  return `${p(A)}-${p(B)}-${Math.floor(Math.random() * 900 + 100)}`;
}
