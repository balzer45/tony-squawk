/** Two teams share these colours in every game that has them. */
export const TEAMS = ['#ff3f97', '#35c4ff'], TEAM_NAMES = ['Pink', 'Blue'];
/** The colour and the name of a side. In a league they are the club's (s.clubs), otherwise pink and blue. short: three letters for small boxes. */
export const hue = (s, t) => s.clubs?.[t]?.color ?? TEAMS[t], sideName = (s, t) => s.clubs?.[t]?.nick ?? TEAM_NAMES[t], sideShort = (s, t) => s.clubs?.[t]?.short ?? TEAM_NAMES[t];
const parts = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), hex = (L) => `#${L.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`, light = (h) => parts(h).map((v) => (v / 255) ** 2.2).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
/** A club's colour as it is worn and written in a match: light enough to read on the dark panels. */
export const bright = (h) => { for (let i = 0; i < 20 && light(h) < 0.2; i++) h = hex(parts(h).map((v) => v + (255 - v) * 0.08)); return h; };
/** The same colour, dark enough for white letters on it. */
export const deep = (h) => { for (let i = 0; i < 20 && light(h) > 0.22; i++) h = hex(parts(h).map((v) => v * 0.92)); return h; };
/** Dark letters on light colours, light ones on dark. */
export const inkOn = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return r * 0.3 + g * 0.59 + b * 0.11 > 118 ? '#2a0d3f' : '#fff3d1'; };
