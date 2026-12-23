// Weapons, attachments and loadouts for the shooters. Plain numbers, no rendering; guns.js builds what they look like.
/** dmg near and far, near and far range, seconds between shots, magazine, seconds to reload, spread hip and aimed, kick, foot speed, aimed field of view, seconds to aim. near: how close rivals like to be. */
export const GUNS = {
  ak: { name: 'AK-47', kind: 'Assault rifle', dmg: [23, 17], range: [18, 40], every: 0.105, mag: 30, reload: 2.1, spread: [0.05, 0.006], kick: 0.0125, move: 0.95, fov: 44, ads: 0.22, auto: true, near: 16 },
  m16: { name: 'M16', kind: 'Three-round burst rifle', dmg: [27, 21], range: [22, 48], every: 0.066, burst: 3, gap: 0.27, mag: 30, reload: 1.9, spread: [0.046, 0.004], kick: 0.0105, move: 0.97, fov: 42, ads: 0.22, near: 19 },
  fal: { name: 'FN FAL', kind: 'Battle rifle', dmg: [43, 35], range: [26, 56], every: 0.19, mag: 20, reload: 2.2, spread: [0.055, 0.004], kick: 0.023, move: 0.93, fov: 40, ads: 0.25, near: 21 },
  garand: { name: 'M1 Garand', kind: 'Battle rifle', dmg: [50, 42], range: [28, 60], every: 0.25, mag: 8, reload: 1.6, spread: [0.058, 0.004], kick: 0.028, move: 0.95, fov: 42, ads: 0.24, near: 20, ping: true },
  mp5: { name: 'MP5', kind: 'Submachine gun', dmg: [18, 10], range: [11, 24], every: 0.075, mag: 32, reload: 1.7, spread: [0.038, 0.011], kick: 0.0075, move: 1.08, fov: 50, ads: 0.16, auto: true, near: 9 },
  mac10: { name: 'MAC-10', kind: 'Submachine gun', dmg: [16, 8], range: [8, 18], every: 0.052, mag: 32, reload: 1.5, spread: [0.047, 0.018], kick: 0.009, move: 1.12, fov: 52, ads: 0.14, auto: true, near: 7 },
  thompson: { name: 'Thompson', kind: 'Submachine gun', dmg: [20, 11], range: [10, 24], every: 0.086, mag: 30, reload: 1.95, spread: [0.042, 0.012], kick: 0.0095, move: 1.03, fov: 50, ads: 0.18, auto: true, near: 10 },
  p90: { name: 'P90', kind: 'Submachine gun', dmg: [15, 10], range: [13, 27], every: 0.066, mag: 50, reload: 2.3, spread: [0.036, 0.012], kick: 0.0062, move: 1.05, fov: 50, ads: 0.17, auto: true, near: 11 },
  pump: { name: 'M870', kind: 'Shotgun', dmg: [16, 3], range: [7, 19], every: 0.78, mag: 7, reload: 2.7, spread: [0.075, 0.055], kick: 0.05, move: 1, fov: 52, ads: 0.2, pellets: 8, near: 5 },
  db: { name: 'Double barrel', kind: 'Shotgun', dmg: [18, 2], range: [5, 14], every: 0.24, mag: 2, reload: 1.75, spread: [0.1, 0.075], kick: 0.06, move: 1.05, fov: 54, ads: 0.17, pellets: 10, near: 4 },
  m24: { name: 'M24', kind: 'Sniper rifle', dmg: [96, 96], range: [90, 91], every: 1.25, mag: 5, reload: 2.8, spread: [0.09, 0], kick: 0.055, move: 0.92, fov: 17, ads: 0.34, scope: true, near: 27 },
  svd: { name: 'Dragunov', kind: 'Sniper rifle', dmg: [56, 56], range: [90, 91], every: 0.36, mag: 10, reload: 2.4, spread: [0.08, 0.001], kick: 0.034, move: 0.93, fov: 22, ads: 0.3, scope: true, near: 25 },
  m249: { name: 'M249', kind: 'Light machine gun', dmg: [18, 14], range: [22, 46], every: 0.09, mag: 75, reload: 4.2, spread: [0.075, 0.011], kick: 0.0095, move: 0.84, fov: 46, ads: 0.36, auto: true, near: 18 },
  m1911: { name: 'M1911', kind: 'Pistol', dmg: [30, 18], range: [12, 26], every: 0.17, mag: 8, reload: 1.35, spread: [0.032, 0.008], kick: 0.021, move: 1.08, fov: 52, ads: 0.13, near: 10 },
  python: { name: 'Python', kind: 'Revolver', dmg: [56, 38], range: [14, 30], every: 0.36, mag: 6, reload: 2, spread: [0.036, 0.005], kick: 0.045, move: 1.08, fov: 50, ads: 0.15, near: 11 },
  // Found or earned, never picked: these run dry.
  rpg: { name: 'RPG-7', kind: 'Rocket launcher', dmg: [0, 0], range: [80, 90], every: 0.9, mag: 1, reload: 2, spread: [0.03, 0.003], kick: 0.05, move: 0.9, fov: 48, ads: 0.3, near: 18, rocket: true, spare: 4 },
  mini: { name: 'M134 minigun', kind: 'Six barrels', dmg: [15, 11], range: [22, 46], every: 0.05, mag: 150, reload: 5, spread: [0.06, 0.028], kick: 0.003, move: 0.74, fov: 56, ads: 0.4, auto: true, near: 14, spare: 0 },
  beak: { name: 'Beak', kind: 'Nothing but a beak', dmg: [0, 0], range: [2, 3], every: 0.4, mag: 1, reload: 1, spread: [0, 0], kick: 0, move: 1.2, fov: 66, ads: 0.2, near: 0.5, melee: true },
};
export const MAINS = ['ak', 'm16', 'fal', 'garand', 'mp5', 'mac10', 'thompson', 'p90', 'pump', 'db', 'm24', 'svd', 'm249'], SIDES = ['m1911', 'python'];
/** Sprays or snaps: guns with a trigger the AI has to tap. */
export const isScoped = (id) => !!GUNS[id].scope;

/** Four places to fit something. Every part gives something up, except the ones that come with the gun. */
export const PARTS = {
  sight: { label: 'Sight', parts: { iron: { name: 'Iron sights' }, dot: { name: 'Red dot', note: 'Clear view, quicker to aim', ads: 0.86, optic: true }, holo: { name: 'Holographic', note: 'A little closer, big ring', fov: 0.88, optic: true }, x4: { name: '4x scope', note: 'Reaches far, slower to aim', zoom: 24, ads: 1.25, near: 1.35 } } },
  barrel: { label: 'Barrel', parts: { none: { name: 'Standard barrel' }, long: { name: 'Long barrel', note: 'Hits hard further out, a bit heavier', range: 1.28, move: 0.97 }, quiet: { name: 'Suppressor', note: 'Shots stay off the enemy radar, less range', range: 0.84, quiet: true }, brake: { name: 'Muzzle brake', note: 'Much less kick, wider from the hip', kick: 0.7, hip: 1.12 } } },
  grip: { label: 'Grip', parts: { none: { name: 'No grip' }, fore: { name: 'Foregrip', note: 'Steadier in long bursts', kick: 0.82, bloom: 0.6 }, laser: { name: 'Laser', note: 'Tight shots from the hip', hip: 0.58 }, bipod: { name: 'Bipod', note: 'Rock steady crouched or prone, slower on foot', move: 0.96, bipod: true }, stock: { name: 'Light stock', note: 'Faster on foot and to aim, kicks more', move: 1.06, ads: 0.88, kick: 1.15 } } },
  mag: { label: 'Magazine', parts: { std: { name: 'Standard magazine' }, ext: { name: 'Extended magazine', note: 'More rounds, slower to reload', mag: 1.45, reload: 1.14 }, fast: { name: 'Quick-draw magazine', note: 'Reloads in two thirds of the time', reload: 0.66 }, hollow: { name: 'Hollow points', note: 'More damage up close, less far off', near: 0.95, close: 1.13, far: 0.88 } } },
};
export const SLOTS = Object.keys(PARTS);
/** Which parts go on a gun, the plain one first. */
export function fits(id, slot) {
  const all = Object.keys(PARTS[slot].parts); if (slot === 'sight') return GUNS[id].scope ? ['iron', 'dot'] : GUNS[id].pellets ? ['iron', 'dot', 'holo'] : all;
  if (slot === 'mag' && id === 'db') return ['std', 'fast', 'hollow']; if (slot === 'barrel' && id === 'db') return ['none', 'long']; if (slot === 'grip' && id === 'db') return ['none', 'stock', 'laser']; return all;
}
export const partName = (id, slot, part) => (slot === 'sight' && part === 'iron' && GUNS[id].scope ? 'Its own scope' : PARTS[slot].parts[part].name);

const made = new Map();
/** A gun with its parts on. parts: 'sight,barrel,grip,mag'. The same combination is only worked out once. */
export function tuned(id, parts) {
  if (!parts || parts === 'iron,none,none,std') return GUNS[id]; const key = `${id},${parts}`; let G = made.get(key); if (G) return G;
  G = { ...GUNS[id], dmg: [...GUNS[id].dmg], range: [...GUNS[id].range], spread: [...GUNS[id].spread], base: id, parts: {} };
  parts.split(',').forEach((k, i) => {
    if (i > 3) { G.dmg = G.dmg.map((v) => v * (1 + 0.05 * +k[1])); return; }   // the fifth part is how rare it is
    const p = PARTS[SLOTS[i]].parts[k]; if (!p) return; G.parts[SLOTS[i]] = k; for (const f of ['ads', 'fov', 'move', 'kick', 'reload']) if (p[f]) G[f] *= p[f]; if (p.range && !G.scope) G.range = G.range.map((v) => v * p.range); if (p.hip) G.spread[0] *= p.hip; if (p.near) G.near *= p.near; if (p.mag) G.mag = Math.round(G.mag * p.mag); if (p.close) { G.dmg[0] *= p.close; G.dmg[1] *= p.far; }
    if (p.range > 1 && G.pellets) G.spread = G.spread.map((v) => v * 0.82); if (p.zoom) { G.fov = p.zoom; G.scope = true; } if (p.optic && G.scope && GUNS[id].scope) { G.scope = false; G.fov = 40; G.near *= 0.7; } if (p.quiet) G.quiet = true; if (p.bipod) G.bipod = true; if (p.bloom) G.bloom = p.bloom;
  });
  made.set(key, G); return G;
}

// ---------- what R1 throws
export const LOBS = {
  frag: { name: 'Grenade', note: 'Goes off after two seconds', fuse: 1.9, color: '#7d9150' }, sauce: { name: 'Hot sauce', note: 'Bursts where it lands and burns for six seconds', fuse: 3, burst: true, color: '#ff6a2a' },
  disco: { name: 'Disco ball', note: 'Blinds anyone looking at it', fuse: 1.3, color: '#cfe8ff' }, mine: { name: 'Nest mine', note: 'Sits still until an enemy walks past', fuse: 90, mine: true, color: '#ffd21f' },
};

// ---------- killstreaks. at: kills without dying. L1 calls the newest one in.
export const STREAKS = {
  radar: { name: 'Radar', at: 3, note: 'Shows every enemy for 12 seconds', icon: '◎' }, jam: { name: 'Jammer', at: 3, note: 'Enemy radar and sights go fuzzy for 15 seconds', icon: '≋' }, supply: { name: 'Supply drop', at: 4, note: 'A crate with something special lands by you', icon: '▣' },
  strike: { name: 'Airstrike', at: 5, note: 'Six bombs on the thickest crowd of enemies', icon: '✸' }, gulls: { name: 'Angry gulls', at: 5, note: 'Four gulls hunt down four enemies', icon: '∨' }, sentry: { name: 'Sentry gun', at: 6, note: 'Guards the spot where you put it', icon: '╦' },
  gunship: { name: 'Gunship goose', at: 7, note: 'Circles overhead and shoots for 20 seconds', icon: '✈' }, plates: { name: 'Team armour', at: 8, note: 'Armour plates for your whole side', icon: '⛨' }, carpet: { name: 'Carpet bombing', at: 10, note: 'A wall of bombs sweeps the whole map', icon: '☄' },
};
export const PACKS = { strike: { name: 'Strike', list: ['radar', 'strike', 'gunship', 'carpet'] }, support: { name: 'Support', list: ['radar', 'supply', 'sentry', 'plates'] }, chaos: { name: 'Chaos', list: ['jam', 'gulls', 'gunship', 'carpet'] } };

// ---------- loadouts: six each, all of them yours to change
export const KITS = [
  { name: 'Assault', main: 'ak', sight: 'dot', barrel: 'none', grip: 'fore', mag: 'std', side: 'm1911', lob: 'frag', pack: 'strike' }, { name: 'Rusher', main: 'mp5', sight: 'iron', barrel: 'none', grip: 'laser', mag: 'fast', side: 'python', lob: 'disco', pack: 'strike' },
  { name: 'Breacher', main: 'pump', sight: 'iron', barrel: 'long', grip: 'stock', mag: 'std', side: 'python', lob: 'sauce', pack: 'chaos' }, { name: 'Marksman', main: 'm24', sight: 'iron', barrel: 'quiet', grip: 'bipod', mag: 'std', side: 'm1911', lob: 'mine', pack: 'support' },
  { name: 'Heavy', main: 'm249', sight: 'holo', barrel: 'brake', grip: 'bipod', mag: 'std', side: 'm1911', lob: 'frag', pack: 'support' }, { name: 'Trooper', main: 'm16', sight: 'x4', barrel: 'long', grip: 'none', mag: 'ext', side: 'm1911', lob: 'frag', pack: 'chaos' },
];
export const partsOf = (kit) => SLOTS.map((k) => kit[k]).join(',');
/** One loadout from anywhere (a save, another computer), with anything odd put right. */
export function cleanKit(raw, i) {
  const d = KITS[i], pick = (v, list, or) => (list.includes(v) ? v : or), main = pick(raw?.main, MAINS, d.main), k = { name: d.name, main }; for (const s of SLOTS) { const L = fits(main, s); k[s] = pick(raw?.[s], L, main === d.main && L.includes(d[s]) ? d[s] : L[0]); }
  return { ...k, side: pick(raw?.side, SIDES, d.side), lob: pick(raw?.lob, Object.keys(LOBS), d.lob), pack: pick(raw?.pack, Object.keys(PACKS), d.pack) };
}
export const cleanKits = (list) => KITS.map((_, i) => cleanKit(Array.isArray(list) ? list[i] : null, i));
/** What a rival turns up with. Better ones bring better-chosen parts. */
export function rivalKits(r, skill) {
  const gun = () => { const g = r.pick(MAINS); return GUNS[g].scope && r.chance(0.55) ? r.pick(MAINS) : g; }, one = (i) => { const k = { name: KITS[i].name, main: gun() }; for (const s of SLOTS) k[s] = r.chance(0.25 + 0.6 * skill) ? r.pick(fits(k.main, s)) : fits(k.main, s)[0]; return { ...k, side: r.pick(SIDES), lob: r.pick(['frag', 'frag', 'sauce', 'disco', 'mine']), pack: r.pick(Object.keys(PACKS)) }; }; return KITS.map((_, i) => one(i));
}
/** Five plain numbers from 0 to 1 for the loadout screen. */
export function gauges(G) { const shots = G.pellets ?? 1, per = G.burst ? (G.burst - 1) * G.every + G.gap + G.every : G.every, rate = (G.burst ?? 1) / per; return { Damage: Math.min(1, ((G.dmg[0] * shots) / 100) ** 0.6), Range: Math.min(1, G.range[1] / 70), 'Fire rate': Math.min(1, rate / 18), Control: Math.max(0.05, 1 - (G.kick * Math.min(rate, 9)) / 0.16), Speed: Math.max(0.05, (G.move - 0.75) / 0.42), Magazine: Math.min(1, G.mag / 80) }; }
