// How finely the picture is drawn. The rule for everything in here: a setting may only make the same picture coarser. Nobody sees less, more or farther than anybody else:
// no setting touches how far you see, fog, smoke, bushes, cover, shadows being there, the field of view, or the rules, which run on a clock of their own.

/** res: share of the sharpest picture. smooth: samples per edge pixel. shadow: share of the shadow map's width. */
export const PRESETS = { high: { res: 1, smooth: 4, shadow: 1 }, medium: { res: 0.85, smooth: 2, shadow: 0.5 }, low: { res: 0.7, smooth: 0, shadow: 0.5 } };
export const CHOICES = { res: [1, 0.85, 0.7, 0.6], smooth: [4, 2, 0], shadow: [1, 0.5] };
export const FLOOR = 0.6, SHARPEST = 1.5;   // never blurrier than this, by choice or by itself: a bird far away has to stay visible for everybody
const Q = { ...PRESETS.high, turn: 0 };
/** Which preset these settings are, or 'custom'. */
export const presetOf = (s) => Object.keys(PRESETS).find((k) => Object.keys(CHOICES).every((c) => PRESETS[k][c] === s[c])) ?? 'custom';
/** Fills in what is missing and drops anything that is not on the list, so an edited settings file cannot ask for more, or less, than the screen offers. */
export function cleanQuality(s) { for (const k in CHOICES) if (!CHOICES[k].includes(s[k])) s[k] = PRESETS.high[k]; return s; }
export function setQuality(s) { let changed = false; for (const k in CHOICES) if (Q[k] !== s[k]) { Q[k] = s[k]; changed = true; } if (changed) Q.turn++; }
/** Screen pixels per page pixel. auto: what the frame rate guard allows, 1 or less. */
export const pixelsFor = (device, auto = 1) => Math.min(device, SHARPEST) * Math.max(FLOOR, Q.res * auto);
/** Called before a scene is drawn: brings its shadow maps in line when the setting has changed since. */
export function tune(scene) {
  if (scene.userData.tuned === Q.turn) return; scene.userData.tuned = Q.turn;
  scene.traverse((o) => { if (!o.isLight || !o.castShadow || !o.shadow) return; const full = (o.userData.shadowSize ??= o.shadow.mapSize.x), n = Math.max(512, full * Q.shadow); if (o.shadow.mapSize.x !== n) { o.shadow.mapSize.set(n, n); o.shadow.map?.dispose(); o.shadow.map = null; } });
}
export const samples = () => Q.smooth;
/** The graphics chip the browser draws with, in plain words. soft: no chip at all, the processor draws everything. */
export function chipOf(gl) {
  const x = gl.getExtension('WEBGL_debug_renderer_info'), raw = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
  return nameChip(raw);
}
export function nameChip(raw) {
  const inner = /^ANGLE \((.*)\)$/.exec(raw)?.[1], part = inner ? inner.split(', ')[1] ?? inner : raw;
  const name = part.replace(/^ANGLE Metal Renderer: /, '').replace(/ ?\(0x[0-9a-f]+\)/gi, '').replace(/ (Direct3D|OpenGL|vs_|D3D)\S*.*$/, '').replace(/^Mesa /, '').replace(/\/PCIe.*$| ?\((TM|R)\)/gi, '').replace(/, or similar$/, '').trim();
  return { name: name || 'unknown', soft: /swiftshader|llvmpipe|softpipe|software|basic render/i.test(raw) };
}
