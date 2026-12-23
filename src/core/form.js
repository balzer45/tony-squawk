// The shape, face, colours and voice of a created flamingo. Plain data, so saves can check it without any 3D code. Looks only: nothing here changes how a bird runs or how big a target it is.
/** Sliders run from -1 to 1 with 0 as a standard flamingo, or from 0 to 1 where there is nothing to take away. [name, low end, high end, one-sided?] */
export const SLIDERS = {
  body: { chest: ['Chest', 'Narrow', 'Broad'], belly: ['Belly', 'Trim', 'Round'], length: ['Body length', 'Short', 'Long'], posture: ['Posture', 'Hunched', 'Proud'], wings: ['Wings', 'Small', 'Large'], tail: ['Tail size', 'Stubby', 'Grand'], tailUp: ['Tail angle', 'Low', 'High'] },
  neck: { neck: ['Neck length', 'Short', 'Long'], neckW: ['Neck thickness', 'Slender', 'Thick'], neckBend: ['Neck curve', 'Straight', 'Swooping'], neckBase: ['Shoulders', 'Sloped', 'Heavy'] },
  head: { head: ['Head size', 'Small', 'Large'], skullW: ['Head width', 'Narrow', 'Wide'], skullH: ['Crown height', 'Flat', 'Tall'], skullL: ['Head length', 'Short', 'Long'], tuftSize: ['Hair size', 'Small', 'Big'] },
  beak: { beak: ['Beak length', 'Short', 'Long'], beakW: ['Beak width', 'Fine', 'Wide'], beakH: ['Beak depth', 'Thin', 'Deep'], hook: ['Hook', 'Slight', 'Fierce'], beakUp: ['Beak angle', 'Drooping', 'Upturned'] },
  eyes: { eye: ['Eye size', 'Small', 'Large'], eyeGap: ['Eye position', 'Forward', 'Back'], eyeUp: ['Eye height', 'Low', 'High'], pupil: ['Pupil', 'Pinpoint', 'Huge'], lid: ['Eyelids', 'Wide awake', 'Half asleep', true], brow: ['Eyebrows', 'None', 'Bushy', true], browTilt: ['Brow angle', 'Worried', 'Angry'] },
  legs: { leg: ['Leg length', 'Short', 'Long'], legW: ['Leg thickness', 'Skinny', 'Sturdy'], thigh: ['Thighs', 'Lean', 'Mighty'], knee: ['Knees', 'Neat', 'Knobbly'], foot: ['Feet', 'Dainty', 'Huge'], stance: ['Stance', 'Together', 'Wide'] },
  voice: { voice: ['Squawk pitch', 'Deep', 'Shrill'], rasp: ['Squawk length', 'Short', 'Drawn out'] },
};
export const SECTIONS = { body: 'Body', neck: 'Neck', head: 'Head', beak: 'Beak', eyes: 'Eyes', legs: 'Legs', colour: 'Colours', voice: 'Voice' };
/** Things picked from a list. The first of each is the standard flamingo. */
export const KINDS = {
  tailKind: { in: 'body', name: 'Tail', of: { short: 'Short', plume: 'Long plume', peacock: 'Peacock fan', curl: 'Curled up' } },
  tuft: { in: 'head', name: 'Hair', of: { none: 'None', quiff: 'Quiff', mohawk: 'Mohawk', afro: 'Afro', spikes: 'Spikes', curl: 'Kiss curl', pom: 'Pompom', bun: 'Top knot', fringe: 'Fringe', mullet: 'Mullet', plumes: 'Three plumes' } },
  mark: { in: 'head', name: 'Face markings', of: { none: 'None', blush: 'Blush', freckles: 'Freckles', spot: 'Beauty spot', scar: 'Scar', stripes: 'War paint', tear: 'Teardrop', star: 'Star' } },
  eyes: { in: 'eyes', name: 'Eye style', of: { button: 'Button', wide: 'Wide', cat: 'Cat', ring: 'Ringed', starry: 'Starry' } },
};
export const COLOURS = { cBody: 'Feathers', cTip: 'Feather tips', cAccent: 'Trim and pattern', cBeak: 'Beak', cNib: 'Beak tip', cEye: 'Eyes', cLegs: 'Legs', cTuft: 'Hair', cMark: 'Face markings' };
export const DYES = ['#ff3f97', '#ff8fb8', '#ffc9dc', '#ff6b5e', '#e0243a', '#8c1c12', '#ff8416', '#ffb46a', '#ffc61a', '#ffe93d', '#fff3d1', '#a4e32a', '#4fae3a', '#1f6a3c', '#38e0b0', '#0fb8ae', '#8fd0ff', '#19b8ff', '#2f6bff', '#22307a', '#9a45ff', '#c9a0ff', '#5b2a7d', '#d64fe0', '#7a4a2e', '#c8945a', '#ffffff', '#b9c0d4', '#5a6070', '#1c1a22'];

const FLAT = Object.assign({}, ...Object.values(SLIDERS));
/** Accepts anything and returns a form holding only real settings that differ from the standard bird. */
export function cleanForm(raw) {
  const out = {}; if (!raw || typeof raw !== 'object') return out;
  for (const [k, d] of Object.entries(FLAT)) { const v = raw[k]; if (typeof v !== 'number' || !Number.isFinite(v)) continue; const n = Math.round(Math.min(1, Math.max(d[3] ? 0 : -1, v)) * 100) / 100; if (n) out[k] = n; }
  for (const [k, d] of Object.entries(KINDS)) if (typeof raw[k] === 'string' && Object.hasOwn(d.of, raw[k]) && raw[k] !== Object.keys(d.of)[0]) out[k] = raw[k];
  for (const k of Object.keys(COLOURS)) if (typeof raw[k] === 'string' && /^#[0-9a-f]{6}$/i.test(raw[k])) out[k] = raw[k].toLowerCase();
  return out;
}
/** Settings that belong to one tab of the creator. */
export const keysIn = (section) => (section === 'colour' ? Object.keys(COLOURS) : [...Object.keys(SLIDERS[section] ?? {}), ...Object.keys(KINDS).filter((k) => KINDS[k].in === section)]);

export const TEMPLATES = {
  classic: ['Classic', {}],
  chonk: ['Chonk', { chest: 0.9, belly: 1, length: 0.3, neck: -0.45, neckW: 0.8, head: 0.3, leg: -0.7, legW: 0.7, thigh: 0.8, foot: 0.5, eyes: 'wide', eye: 0.4, mark: 'blush', tuft: 'curl', voice: -0.5 }],
  duchess: ['Duchess', { chest: -0.5, belly: -0.3, posture: 0.7, neck: 0.9, neckW: -0.5, neckBend: 0.7, head: -0.1, beak: -0.2, leg: 0.6, legW: -0.4, stance: -0.6, eyes: 'cat', eye: 0.5, lid: 0.35, tuft: 'plumes', mark: 'spot', tailKind: 'plume', cEye: '#0fb8ae', voice: 0.4 }],
  bruiser: ['Bruiser', { chest: 1, belly: -0.1, posture: -0.3, neck: -0.5, neckW: 1, neckBase: 1, head: -0.2, beak: -0.3, beakH: 0.8, hook: 0.9, leg: -0.2, legW: 0.8, thigh: 1, stance: 0.8, eyes: 'ring', brow: 0.9, browTilt: 0.9, tuft: 'mohawk', mark: 'scar', voice: -1 }],
  buzzard: ['Buzzard', { chest: -0.2, posture: -0.9, neck: 0.4, neckBend: 1, neckW: -0.3, skullH: -0.5, skullL: 0.6, beak: 0.7, hook: 1, beakUp: -0.6, eyes: 'cat', eye: -0.1, brow: 0.7, browTilt: 0.7, wings: 0.8, cEye: '#ffe93d', voice: -0.3, rasp: 0.9 }],
  hatchling: ['Hatchling', { chest: 0.2, belly: 0.5, length: -0.7, neck: -0.9, neckW: 0.2, head: 1, beak: -0.7, leg: -1, legW: 0.1, foot: 0.7, wings: -0.6, tail: -0.6, eyes: 'starry', eye: 0.9, pupil: 0.5, mark: 'blush', tuft: 'curl', voice: 1, rasp: -0.6 }],
  disco: ['Disco king', { chest: 0.3, posture: 0.5, neck: 0.2, head: 0.1, leg: 0.4, stance: 0.4, tuft: 'afro', tuftSize: 0.5, eyes: 'wide', lid: 0.45, brow: 0.5, tailKind: 'peacock', cTuft: '#1c1a22' }],
  stilts: ['Stilts', { chest: -0.8, belly: -0.7, length: -0.3, neck: 1, neckW: -0.8, neckBend: -0.5, head: -0.4, beak: 0.5, beakW: -0.5, leg: 1, legW: -0.8, knee: 1, foot: 0.4, eyes: 'wide', eye: 0.6, pupil: -0.6, browTilt: -0.8, brow: 0.4, tuft: 'spikes', voice: 0.7 }],
};
/** A whole new bird. Sliders lean towards the middle, so most results still look like somebody's cousin. */
export function randomForm(rnd = Math.random) {
  const f = {}; for (const [k, d] of Object.entries(FLAT)) { const v = rnd() * 2 - 1, w = v * Math.abs(v) ** 0.6; f[k] = d[3] ? (rnd() < 0.45 ? 0 : Math.abs(w)) : w; }
  for (const [k, d] of Object.entries(KINDS)) { const o = Object.keys(d.of); f[k] = rnd() < 0.3 ? o[0] : o[Math.floor(rnd() * o.length)]; }
  for (const k of Object.keys(COLOURS)) if (rnd() < (k === 'cBody' ? 1 : 0.6)) f[k] = DYES[Math.floor(rnd() * DYES.length)]; if (f.cTip && rnd() < 0.5) delete f.cTip;
  return cleanForm(f);
}
export const NAMES = ['Jeans', 'Corduroy', 'Polyester', 'Paisley', 'Velvet', 'Bell Bottom', 'Lava', 'Macrame', 'Tie-Dye', 'Sequin', 'Fondue', 'Mustang', 'Sideburns', 'Shagpile', 'Boogie', 'Tang', 'Kazoo', 'Pet Rock', 'Sir Legs', 'Marmalade', 'Gravy', 'Big Wade', 'Noodle', 'Plankton'];
