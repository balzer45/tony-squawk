// The shape, face, colours and voice of a created flamingo. Plain data, so saves can check it without any 3D code. Looks only: nothing here changes how a bird runs or how big a target it is.
/** How far a slider can go at all. Only the voice uses all of it. */
export const MOST = 2;
/** How far each part of the body may go, so that whatever comes out still has long legs, a long curved neck and a hooked beak. Anything not named here runs from -1 to 1. Variety comes from colours, patterns, hair and faces. */
const RANGE = {
  chest: [-1, 0.7], belly: [-1, 0.6], length: [-0.7, 1], hump: [0, 0.5], wings: [-0.6, 1], wingW: [-1, 0.8], hips: [-1, 0.8], posture: [-0.7, 1], tailW: [-1, 0.8],
  neck: [-0.3, 1], neckW: [-1, 0.4], neckBend: [-0.3, 1], neckBase: [-1, 0.6], neckTop: [-1, 0.5], neckLean: [-0.7, 0.8], crop: [0, 0.5],
  head: [-0.8, 0.5], skullW: [-0.8, 0.6], skullH: [-0.8, 0.7], cheeks: [0, 0.8], chin: [0, 0.6],
  beak: [-0.4, 1], beakW: [-0.8, 0.6], beakH: [-0.5, 1], hook: [-0.2, 1], beakUp: [-1, 0.3], jaw: [0, 0.6], eye: [-0.8, 0.9],
  leg: [-0.3, 1], legW: [-1, 0.5], thigh: [-1, 0.7], foot: [-1, 0.7], stance: [-0.8, 0.8], shinW: [-1, 0.7],
};
/** Sliders have 0 as a standard flamingo, and start there where there is nothing to take away. [name, low end, high end, one-sided?] */
export const SLIDERS = {
  body: { chest: ['Chest', 'Narrow', 'Broad'], belly: ['Belly', 'Trim', 'Round'], length: ['Body length', 'Short', 'Long'], posture: ['Posture', 'Hunched', 'Proud'], wings: ['Wings', 'Small', 'Large'], tail: ['Tail size', 'Stubby', 'Grand'], tailUp: ['Tail angle', 'Low', 'High'], tailW: ['Tail width', 'Narrow', 'Wide'], hips: ['Hips', 'Slim', 'Wide'], hump: ['Back', 'Smooth', 'Humped', true], wingY: ['Wing position', 'Low', 'High'], wingRest: ['Wing rest', 'Tucked in', 'Held out'], wingW: ['Wing thickness', 'Thin', 'Fluffy'], bib: ['Chest patch', 'Small', 'Large'] },
  neck: { neck: ['Neck length', 'Short', 'Long'], neckW: ['Neck thickness', 'Slender', 'Thick'], neckBend: ['Neck curve', 'Straight', 'Swooping'], neckBase: ['Shoulders', 'Sloped', 'Heavy'], neckTop: ['Upper neck', 'Thin', 'Thick'], neckLean: ['Neck lean', 'Back', 'Forward'], crop: ['Throat', 'Smooth', 'Bulging', true], ruff: ['Neck ruff', 'None', 'Fluffy', true] },
  head: { head: ['Head size', 'Small', 'Large'], skullW: ['Head width', 'Narrow', 'Wide'], skullH: ['Crown height', 'Flat', 'Tall'], skullL: ['Head length', 'Short', 'Long'], tuftSize: ['Hair size', 'Small', 'Big'], tuftAt: ['Hairline', 'Back', 'Forward'], tuftTilt: ['Hair angle', 'Swept back', 'Swept forward'], cheeks: ['Cheeks', 'Smooth', 'Puffed', true], chin: ['Chin', 'None', 'Double', true], nod: ['Head tilt', 'Bowed', 'Haughty'] },
  beak: { beak: ['Beak length', 'Short', 'Long'], beakW: ['Beak width', 'Fine', 'Wide'], beakH: ['Beak depth', 'Thin', 'Deep'], hook: ['Hook', 'Slight', 'Fierce'], beakUp: ['Beak angle', 'Drooping', 'Upturned'], beakAt: ['Beak height', 'Low', 'High'], nib: ['Beak tip', 'Small', 'Large'], beakBend: ['Beak curve', 'Dished', 'Roman'], jaw: ['Lower bill', 'Hidden', 'Jutting', true], nostril: ['Nostrils', 'None', 'Flared', true] },
  eyes: { eye: ['Eye size', 'Small', 'Large'], eyeGap: ['Eye position', 'Forward', 'Back'], eyeUp: ['Eye height', 'Low', 'High'], pupil: ['Pupil', 'Pinpoint', 'Huge'], lid: ['Eyelids', 'Wide awake', 'Half asleep', true], brow: ['Eyebrows', 'None', 'Bushy', true], browTilt: ['Brow angle', 'Worried', 'Angry'], browUp: ['Brow height', 'Low', 'Raised'], browW: ['Brow length', 'Short', 'Long'], eyeH: ['Eye shape', 'Narrow', 'Tall'], eyeTilt: ['Eye tilt', 'Droopy', 'Sly'], pupilUp: ['Gaze', 'Down', 'Up'], lash: ['Eyelashes', 'None', 'Long', true], bags: ['Eye bags', 'Rested', 'Up all night', true] },
  legs: { leg: ['Leg length', 'Short', 'Long'], legW: ['Leg thickness', 'Skinny', 'Sturdy'], thigh: ['Thighs', 'Lean', 'Mighty'], knee: ['Knees', 'Neat', 'Knobbly'], foot: ['Feet', 'Dainty', 'Huge'], stance: ['Stance', 'Together', 'Wide'], shinW: ['Shins', 'Thin', 'Thick'], ankle: ['Ankles', 'None', 'Knobbly', true], toes: ['Toe length', 'Short', 'Long'], web: ['Webbing', 'Narrow', 'Broad'], toeOut: ['Feet point', 'Inwards', 'Outwards'], spur: ['Heel spurs', 'None', 'Long', true] },
  voice: { voice: ['Squawk pitch', 'Deep', 'Shrill'], rasp: ['Squawk length', 'Short', 'Drawn out'], wobble: ['Warble', 'Steady', 'Wobbly', true], husk: ['Husk', 'Clear', 'Smoky', true] },
};
export const SECTIONS = { body: 'Body', neck: 'Neck', head: 'Head', beak: 'Beak', eyes: 'Eyes', legs: 'Legs', colour: 'Colours', voice: 'Voice' };
/** Things picked from a list. The first of each is the standard flamingo. */
export const KINDS = {
  tailKind: { in: 'body', name: 'Tail', of: { short: 'Short', plume: 'Long plume', peacock: 'Peacock fan', curl: 'Curled up', fork: 'Swallow fork', fan: 'Turkey fan', puff: 'Cotton puff', ribbon: 'Streamers' } },
  coat: { in: 'body', name: 'Back markings', of: { none: 'None', speckles: 'Speckles', saddle: 'Saddle', stripes: 'Stripes', chevrons: 'Chevrons', stars: 'Stars', flowers: 'Flower power', spine: 'Ridge of plumes' } },
  wingKind: { in: 'body', name: 'Wing feathers', of: { plain: 'Plain', layered: 'Layered', long: 'Long primaries', barred: 'Barred', spotted: 'Spotted', shoulder: 'Painted shoulders', fringed: 'Fringed' } },
  neckKind: { in: 'neck', name: 'Neck pattern', of: { plain: 'Plain', ring: 'One ring', rings: 'Three rings', stripes: 'Striped', dipped: 'Dipped top', collar: 'Collar', fade: 'Rainbow' } },
  bill: { in: 'beak', name: 'Beak pattern', of: { dipped: 'Dipped tip', solid: 'One colour', band: 'Band', bands: 'Two bands', freckled: 'Freckled', bridge: 'Painted bridge' } },
  legKind: { in: 'legs', name: 'Leg pattern', of: { plain: 'Plain', stockings: 'Stockings', shorts: 'Painted thighs', odd: 'Odd pair', harlequin: 'Harlequin', bands: 'Leg bands' } },
  tuft: { in: 'head', name: 'Hair', of: { none: 'None', quiff: 'Quiff', mohawk: 'Mohawk', afro: 'Afro', spikes: 'Spikes', curl: 'Kiss curl', pom: 'Pompom', bun: 'Top knot', fringe: 'Fringe', mullet: 'Mullet', plumes: 'Three plumes', pigtails: 'Pigtails', buns: 'Space buns', beehive: 'Beehive', bowl: 'Bowl cut', flattop: 'Flat top', locs: 'Locs', wave: 'Surfer wave', comb: 'Rooster comb', flame: 'Flame', palm: 'Palm tree', crest: 'Fan crest' } },
  mark: { in: 'head', name: 'Face markings', of: { none: 'None', blush: 'Blush', freckles: 'Freckles', spot: 'Beauty spot', scar: 'Scar', stripes: 'War paint', tear: 'Teardrop', star: 'Star', heart: 'Heart', bolt: 'Lightning bolt', clown: 'Clown dots', whiskers: 'Whiskers', moustache: 'Moustache', goatee: 'Goatee', mask: 'Bandit mask', sun: 'Sunburst' } },
  eyes: { in: 'eyes', name: 'Eye style', of: { button: 'Button', wide: 'Wide', cat: 'Cat', ring: 'Ringed', starry: 'Starry', heart: 'Hearts', goat: 'Goat', hypno: 'Hypnotic', robot: 'Robot', owl: 'Owl' } },
};
export const COLOURS = { cBody: 'Feathers', cTip: 'Feather tips', cAccent: 'Trim and pattern', cBeak: 'Beak', cNib: 'Beak tip', cEye: 'Eyes', cLegs: 'Legs', cTuft: 'Hair', cMark: 'Face markings', cNeck: 'Neck', cHead: 'Head', cWing: 'Wings', cWingTip: 'Wing tips', cTail: 'Tail', cBrow: 'Eyebrows', cLid: 'Eyelids', cKnee: 'Knees', cFoot: 'Feet', cCoat: 'Back markings', cNeckP: 'Neck pattern', cLegP: 'Leg pattern', cWingP: 'Wing pattern' };
export const DYES = ['#ff3f97', '#ff8fb8', '#ffc9dc', '#ff6b5e', '#e0243a', '#8c1c12', '#ff8416', '#ffb46a', '#ffc61a', '#ffe93d', '#fff3d1', '#a4e32a', '#4fae3a', '#1f6a3c', '#38e0b0', '#0fb8ae', '#8fd0ff', '#19b8ff', '#2f6bff', '#22307a', '#9a45ff', '#c9a0ff', '#5b2a7d', '#d64fe0', '#7a4a2e', '#c8945a', '#ffffff', '#b9c0d4', '#5a6070', '#1c1a22',
  '#ffe0ea', '#ff5fc8', '#c21868', '#ff3b3b', '#b8412a', '#5a1a14', '#ff5a14', '#ffcf9a', '#d99a2b', '#f7f06a', '#e8e0b8', '#d2ff6a', '#8fae1f', '#6b7430', '#0f4a3a', '#7ff5c0', '#5ff0df', '#0a7a86', '#c4ecff', '#5a8cff', '#12205a', '#6a5cff', '#b06bff', '#ecd9ff', '#8a2a8f', '#ff9ef0', '#4a2a1a', '#a87a5a', '#dfe6f2', '#8a90a0'];

const FLAT = Object.assign({}, ...Object.values(SLIDERS));
/** The least and the most a slider takes. */
export const rangeOf = (k) => RANGE[k] ?? (k in SLIDERS.voice ? [FLAT[k][3] ? 0 : -MOST, MOST] : [FLAT[k][3] ? 0 : -1, 1]);
/** Accepts anything and returns a form holding only real settings that differ from the standard bird. */
export function cleanForm(raw) {
  const out = {}; if (!raw || typeof raw !== 'object') return out;
  for (const k of Object.keys(FLAT)) { const v = raw[k]; if (typeof v !== 'number' || !Number.isFinite(v)) continue; const [lo, hi] = rangeOf(k), n = Math.round(Math.min(hi, Math.max(lo, v)) * 100) / 100; if (n) out[k] = n; }
  for (const [k, d] of Object.entries(KINDS)) if (typeof raw[k] === 'string' && Object.hasOwn(d.of, raw[k]) && raw[k] !== Object.keys(d.of)[0]) out[k] = raw[k];
  for (const k of Object.keys(COLOURS)) if (typeof raw[k] === 'string' && /^#[0-9a-f]{6}$/i.test(raw[k])) out[k] = raw[k].toLowerCase();
  return out;
}
const TRUNK = ['chest', 'belly', 'length', 'posture', 'hips', 'hump', 'wingY', 'wingRest', 'wingW', 'bib', ...Object.keys(SLIDERS.neck), 'leg', 'legW', 'thigh', 'stance', 'spur'];
/** The same bird with its wildest settings held back. 'trunk': body, neck and legs only, for games where a ball or a club has to fit in its wings. 'all': also head and feet, for shooters, where what you see has to be what you can hit. */
export function tamed(form, how) { if (!how) return form; const out = { ...form }; for (const k of how === 'all' ? Object.keys(FLAT) : TRUNK) if (Math.abs(out[k] ?? 0) > 1) out[k] = Math.sign(out[k]); return out; }
/** Settings that belong to one tab of the creator. */
export const keysIn = (section) => (section === 'colour' ? Object.keys(COLOURS) : [...Object.keys(SLIDERS[section] ?? {}), ...Object.keys(KINDS).filter((k) => KINDS[k].in === section)]);

export const TEMPLATES = {
  classic: ['Classic', {}],
  chonk: ['Chonk', { chest: 0.9, belly: 1, length: 0.3, neck: -0.45, neckW: 0.8, head: 0.3, leg: -0.7, legW: 0.7, thigh: 0.8, foot: 0.5, eyes: 'wide', eye: 0.4, mark: 'blush', tuft: 'curl', voice: -0.5 }],
  duchess: ['Duchess', { chest: -0.5, belly: -0.3, posture: 0.7, neck: 0.9, neckW: -0.5, neckBend: 0.7, head: -0.1, beak: -0.2, leg: 0.6, legW: -0.4, stance: -0.6, eyes: 'cat', eye: 0.5, lid: 0.35, tuft: 'plumes', mark: 'spot', tailKind: 'plume', cEye: '#0fb8ae', voice: 0.4 }],
  bruiser: ['Bruiser', { chest: 1, belly: -0.1, posture: -0.3, neck: -0.5, neckW: 1, neckBase: 1, head: -0.2, beak: -0.3, beakH: 0.8, hook: 0.9, leg: -0.2, legW: 0.8, thigh: 1, stance: 0.8, eyes: 'ring', brow: 0.9, browTilt: 0.9, tuft: 'mohawk', mark: 'scar', voice: -1 }],
  buzzard: ['Buzzard', { chest: -0.2, posture: -0.9, neck: 0.4, neckBend: 1, neckW: -0.3, skullH: -0.5, skullL: 0.6, beak: 0.7, hook: 1, beakUp: -0.6, eyes: 'cat', eye: -0.1, brow: 0.7, browTilt: 0.7, wings: 0.8, cEye: '#ffe93d', voice: -0.3, rasp: 0.9 }],
  hatchling: ['Hatchling', { chest: 0.2, belly: 0.5, length: -0.7, neck: -0.9, neckW: 0.2, head: 1, beak: -0.7, leg: -1, legW: 0.1, foot: 0.7, wings: -0.6, tail: -0.6, eyes: 'starry', eye: 0.9, pupil: 0.5, mark: 'blush', tuft: 'curl', voice: 1, rasp: -0.6 }],
  disco: ['Disco king', { chest: 0.3, coat: 'stars', legKind: 'stockings', posture: 0.5, neck: 0.2, head: 0.1, leg: 0.4, stance: 0.4, tuft: 'afro', tuftSize: 0.5, eyes: 'wide', lid: 0.45, brow: 0.5, tailKind: 'peacock', cTuft: '#1c1a22' }],
  stilts: ['Stilts', { chest: -0.8, belly: -0.7, length: -0.3, neck: 1, neckW: -0.8, neckBend: -0.5, head: -0.4, beak: 0.5, beakW: -0.5, leg: 1, legW: -0.8, knee: 1, foot: 0.4, eyes: 'wide', eye: 0.6, pupil: -0.6, browTilt: -0.8, brow: 0.4, tuft: 'spikes', voice: 0.7 }],
  diva: ['Diva', { chest: 0.4, hips: 0.7, posture: 0.6, neck: 0.5, neckBend: 0.6, ruff: 0.9, nod: 0.5, eyes: 'wide', eye: 0.5, lash: 1, lid: 0.3, eyeTilt: 0.5, brow: 0.3, browUp: 0.8, tuft: 'beehive', mark: 'spot', tailKind: 'ribbon', cLid: '#0fb8ae', voice: 0.3, wobble: 0.8 }],
  professor: ['Professor', { chest: -0.4, hump: 0.7, neckLean: 0.8, neckTop: -0.3, nod: -0.3, skullH: 0.6, beak: 0.3, beakBend: 0.6, eyes: 'ring', bags: 0.7, brow: 1, browUp: 0.3, browW: 0.6, tuft: 'locs', mark: 'goatee', leg: -0.2, toeOut: 0.7, cBrow: '#ffffff', cMark: '#ffffff', cTuft: '#ffffff', voice: -0.2, husk: 0.6 }],
  bandit: ['Bandit', { chest: -0.2, length: 0.2, posture: -0.4, wingRest: -0.6, neck: 0.1, cheeks: 0.3, beakW: -0.3, eyes: 'cat', eyeTilt: 0.8, eyeH: -0.4, pupil: -0.3, brow: 0.5, browTilt: 0.6, mark: 'mask', tuft: 'wave', tailKind: 'fork', legW: -0.2, cMark: '#1c1a22', voice: -0.3, husk: 0.8 }],
  rooster: ['Rooster', { chest: 1, belly: 0.2, posture: 1, tail: 0.7, tailUp: 0.8, wingRest: 0.5, neck: -0.2, neckBase: 0.8, ruff: 0.7, crop: 0.7, nod: 0.6, beak: -0.4, jaw: 0.5, eye: 0.3, tuft: 'comb', tailKind: 'fan', spur: 1, stance: 0.4, cTuft: '#e0243a', voice: 0.6, rasp: 1 }],
  owl: ['Night owl', { chest: 0.3, belly: 0.6, length: -0.4, neck: -0.7, neckW: 0.9, head: 0.7, skullW: 0.7, beak: -1, hook: 0.6, eyes: 'owl', eye: 1, eyeGap: -0.9, browTilt: 0.8, brow: 0.7, wings: 0.5, wingW: 0.8, leg: -0.6, tuft: 'crest', tailKind: 'fan', cEye: '#ffc61a', voice: -0.7, wobble: 0.5 }],
  islander: ['Islander', { belly: 0.4, hips: 0.3, wingRest: 0.7, wingY: -0.4, neckLean: -0.4, cheeks: 0.7, lid: 0.4, eyes: 'wide', eye: 0.2, brow: 0.2, tuft: 'palm', mark: 'sun', web: 0.7, toeOut: 0.5, tailKind: 'puff', cTuft: '#4fae3a', voice: -0.2, rasp: 0.6 }],
  automaton: ['Automaton', { chest: 0.2, belly: -0.6, posture: 0.4, neckBend: -1, neckTop: 0.4, head: 0.2, skullH: 0.5, beakBend: -0.6, eyes: 'robot', eye: 0.6, tuft: 'flattop', mark: 'bolt', knee: 1, ankle: 1, legW: -0.3, cBody: '#b9c0d4', cTuft: '#5a6070', cKnee: '#ff8416', cEye: '#5ff0df', cLegs: '#5a6070', voice: -0.6, rasp: -0.6 }],
  bobble: ['Bobblehead', { head: 2, legKind: 'odd', coat: 'flowers', eye: 1.4, pupil: 0.6, beak: -0.4, neck: -0.4, neckW: -0.6, chest: -0.7, belly: -0.4, length: -0.8, leg: -0.8, foot: 0.9, wings: -0.6, eyes: 'starry', mark: 'freckles', tuft: 'quiff', tuftSize: 0.5, voice: 1.4 }],
  tower: ['Skyscraper', { neck: 2, neckKind: 'rings', legKind: 'bands', neckBend: -0.6, neckW: -0.5, leg: 2, legW: -0.5, knee: 1.6, head: -0.5, belly: 0.6, foot: 1.5, eyes: 'wide', eye: 0.9, pupil: -1, brow: 0.6, browUp: 1.5, tuft: 'palm', voice: -1.6, rasp: 1.2 }],
  beachball: ['Beach ball', { chest: 2, coat: 'stripes', neckKind: 'stripes', belly: 2, length: 0.4, neck: -1, neckW: 1.2, head: -0.3, leg: -1.4, legW: 0.6, foot: 1.2, wings: -1.4, tail: -1, cheeks: 1.6, tuft: 'curl', tailKind: 'puff', voice: 1.8, rasp: -1 }],
  snorkel: ['Great beak', { beak: 2, bill: 'bands', wingKind: 'barred', beakW: 1.3, beakH: 1.2, hook: 1.5, jaw: 1.6, nostril: 2, nod: 0.6, brow: 2, browTilt: 1.2, eye: -0.6, eyes: 'wide', tail: 1.8, tailUp: 0.8, tailKind: 'fan', tuft: 'spikes', tuftSize: 1.4, voice: -2, husk: 1.4 }],
  sage: ['Old sage', { chest: -0.3, belly: 0.3, hump: 0.5, posture: -0.5, neck: 0.3, neckLean: 0.5, nod: -0.4, chin: 0.6, beak: 0.5, beakBend: 0.4, nostril: 0.6, eyes: 'goat', lid: 0.55, bags: 1, brow: 1, browTilt: -0.7, browW: 1, mark: 'whiskers', knee: 0.8, toes: 0.6, cBrow: '#ffffff', voice: -0.8, rasp: 0.5, wobble: 1 }],
};
for (const T of Object.values(TEMPLATES)) T[1] = cleanForm(T[1]);
/** A whole new bird. Sliders lean towards the middle and stay within a flamingo's reach; half of them are some kind of pink. */
const PINKS = ['#ff3f97', '#ff8fb8', '#ffc9dc', '#ff6b5e', '#ff5fc8', '#ff9ef0', '#ffb46a', '#ffe0ea'];
export function randomForm(rnd = Math.random) {
  const f = {}; for (const [k, d] of Object.entries(FLAT)) { const v = rnd() * 2 - 1, w = v * Math.abs(v) ** 0.6; const [lo, hi] = rangeOf(k); f[k] = d[3] ? (rnd() < 0.45 ? 0 : Math.abs(w) * hi) : w < 0 ? -w * lo : w * hi; }
  for (const [k, d] of Object.entries(KINDS)) { const o = Object.keys(d.of); f[k] = rnd() < 0.3 ? o[0] : o[Math.floor(rnd() * o.length)]; }
  for (const k of Object.keys(COLOURS)) if (rnd() < (k === 'cBody' ? 1 : 0.6)) f[k] = DYES[Math.floor(rnd() * DYES.length)]; if (rnd() < 0.5) f.cBody = PINKS[Math.floor(rnd() * PINKS.length)]; if (f.cTip && rnd() < 0.5) delete f.cTip;
  return cleanForm(f);
}
export const NAMES = ['Jeans', 'Corduroy', 'Polyester', 'Paisley', 'Velvet', 'Bell Bottom', 'Lava', 'Macrame', 'Tie-Dye', 'Sequin', 'Fondue', 'Mustang', 'Sideburns', 'Shagpile', 'Boogie', 'Tang', 'Kazoo', 'Pet Rock', 'Sir Legs', 'Marmalade', 'Gravy', 'Big Wade', 'Noodle', 'Plankton', 'Fringe', 'Waterbed', 'Denim', 'Fuzzy Dice', 'Cadillac', 'Moon Pie', 'Doctor Wade', 'Turnpike', 'Velour', 'Kaftan', 'Hot Pants', 'Lady Stilts', 'Casserole', 'Eight-Track', 'Disco Ruth', 'Pinball', 'Wah-Wah', 'Cheddar', 'Biscuit', 'Tumbleweed', 'Sundance', 'Postcard', 'Captain Shins', 'Kneecap'];
