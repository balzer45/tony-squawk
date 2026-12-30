// How finely the picture is drawn, and how much beauty goes on top. The rule for everything in here: nobody sees less, more or farther than anybody else.
// A setting may draw the same picture coarser, or add gloss, glow and soft shade to it. No setting touches how far you see, fog, smoke, bushes, cover, shadows being there, how bright a bird is,
// the field of view, or the rules, which run on a clock of their own.

/** res: share of the sharpest picture. upscale: to the screen's own size with AMD FSR 1 (2) or a sharp cubic (1) instead of the browser's stretch (0). sharpen: how much crisper. smooth: samples per edge pixel. polish: clean edges inside patterns too.
 *  shadow: width of the shadow map against the usual one. contact: soft shade where things meet. shine: reflections of the sky. bloom: glow. shafts: light streaming from the sun. fine: grain and gloss in the ground. aniso: sharpness of textures seen at a slant. */
export const PRESETS = {
  ultra: { res: 1, upscale: 1, sharpen: 1, smooth: 8, polish: 1, shadow: 2, contact: 2, shine: 2, bloom: 1, shafts: 1, fine: 1, aniso: 16 },
  high: { res: 1, upscale: 1, sharpen: 1, smooth: 4, polish: 1, shadow: 1, contact: 1, shine: 1, bloom: 1, shafts: 1, fine: 1, aniso: 8 },
  medium: { res: 0.85, upscale: 1, sharpen: 1, smooth: 2, polish: 1, shadow: 0.5, contact: 0, shine: 1, bloom: 1, shafts: 0, fine: 0, aniso: 4 },
  low: { res: 0.7, upscale: 1, sharpen: 1, smooth: 0, polish: 1, shadow: 0.5, contact: 0, shine: 0, bloom: 0, shafts: 0, fine: 0, aniso: 1 },
  mobile: { res: 1, upscale: 1, sharpen: 1, smooth: 0, polish: 1, shadow: 0.5, contact: 0, shine: 0, bloom: 0.5, shafts: 0, fine: 0, aniso: 4 },   // a small screen has few points, so it can afford all of them; the costly extras hardly show on it
  potato: { res: 0.6, upscale: 1, sharpen: 1, smooth: 0, polish: 1, shadow: 0.25, contact: 0, shine: 0, bloom: 0, shafts: 0, fine: 0, aniso: 1 },   // lightest possible scene and shadows, kept clean with cubic upscaling and edge polish
  superSadPotato: { res: 0.6, upscale: 0, sharpen: 0, smooth: 0, polish: 0, shadow: 0.25, contact: 0, shine: 0, bloom: 0, shafts: 0, fine: 0, aniso: 1 },   // zero post-upscale/edge passes and smaller canvas for Celeron/4GB laptops
};
export const CHOICES = { res: [1, 0.85, 0.7, 0.6], upscale: [2, 1, 0], sharpen: [2, 1, 0], smooth: [8, 4, 2, 0], polish: [1, 0], shadow: [2, 1, 0.5, 0.25], contact: [2, 1, 0], shine: [2, 1, 0], bloom: [1, 0.5, 0], shafts: [1, 0], fine: [1, 0], aniso: [16, 8, 4, 1] };
/** A matter of taste, not of speed, so presets leave these alone. film: bright colours roll off softly instead of clipping. frame: corners a touch darker. edge: of shadows. cars: how the two car games look, realistic (src/motor/photo.js) or as they always did. */
export const LOOKS = { film: [1, 0], colour: ['natural', 'vivid', 'soft'], frame: [1, 0], grain: [1, 0], edge: ['soft', 'crisp'], cars: ['real', 'classic'] };
export const PLAIN = { film: 1, colour: 'natural', frame: 1, grain: 1, edge: 'soft', cars: 'real' };
export const FLOOR = 0.6, SHARPEST = 2;   // never blurrier than this, by choice or by itself: a bird far away has to stay visible for everybody
export const Q = { ...PRESETS.high, ...PLAIN, turn: 0 };
/** Which preset these settings are, or 'custom'. */
export const presetOf = (s) => Object.keys(PRESETS).find((k) => Object.keys(CHOICES).every((c) => PRESETS[k][c] === s[c])) ?? 'custom';
/** Fills in what is missing and drops anything that is not on the list, so an edited settings file cannot ask for more, or less, than the screen offers. What is missing comes from the preset nearest to the sharpness, so an older, slower computer is not handed the heavy extras. */
export function cleanQuality(s) {
  const near = PRESETS[!CHOICES.res.includes(s.res) || s.res >= 1 ? 'high' : s.res >= 0.85 ? 'medium' : s.res >= 0.7 ? 'low' : 'potato']; for (const k in CHOICES) if (!CHOICES[k].includes(s[k])) s[k] = near[k]; for (const k in LOOKS) if (!LOOKS[k].includes(s[k])) s[k] = k === 'cars' && (near === PRESETS.low || near === PRESETS.potato) ? 'classic' : PLAIN[k]; return s;
}
export function setQuality(s) { let changed = false; for (const k of [...Object.keys(CHOICES), ...Object.keys(LOOKS)]) if (s[k] !== undefined && Q[k] !== s[k]) { Q[k] = s[k]; changed = true; } if (changed) Q.turn++; }
/** Screen pixels per page pixel that are really drawn. auto: what the frame rate guard allows, 1 or less. */
export const pixelsFor = (device, auto = 1) => Math.min(device, SHARPEST) * Math.max(FLOOR, Q.res * auto);
/** Screen pixels per page pixel of the finished picture, after upscaling. */
export const canvasFor = (device, auto = 1) => (Q.upscale ? Math.min(device, SHARPEST) : pixelsFor(device, auto));
/** Called before a scene is drawn: finds its sun and its sky, and brings shadows and textures in line when a setting has changed since. */
export function tune(scene) {
  const U = scene.userData; if (U.tuned === Q.turn) return; U.tuned = Q.turn; U.suns = []; U.sky = null;
  scene.traverse((o) => {
    if (o.userData.sky) U.sky = o;
    for (const m of o.material ? [].concat(o.material) : []) { for (const k of ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'bumpMap', 'metalnessMap']) { const t = m[k]; if (!t?.image?.width || t.isRenderTargetTexture || t.anisotropy === Q.aniso) continue; t.anisotropy = Q.aniso; t.needsUpdate = true; } const tx = m.userData?.anisoTex; if (tx && !tx.isRenderTargetTexture && tx.anisotropy !== Q.aniso) { tx.anisotropy = Q.aniso; tx.needsUpdate = true; } }
    if (!o.isLight || !o.castShadow || !o.shadow) return; U.suns.push(o); const full = (o.userData.shadowSize ??= o.shadow.mapSize.x), n = Math.min(4096, Math.max(512, full * Q.shadow)); if (o.shadow.mapSize.x !== n) { o.shadow.mapSize.set(n, n); o.shadow.map?.dispose(); o.shadow.map = null; } o.shadow.radius = Q.edge === 'soft' ? 1.35 * Math.max(1, Q.shadow) : 0.8;
  });
}
export const samples = () => Q.smooth;
/** The graphics chip the browser draws with, in plain words. soft: no chip at all, the processor draws everything. */
export function chipOf(gl) {
  const x = gl && gl.getExtension ? gl.getExtension('WEBGL_debug_renderer_info') : null; const raw = gl && gl.getParameter ? String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '') : (window.__game?.backend?.adapter || '');
  return nameChip(raw);
}
export function nameChip(raw) {
  const inner = /^ANGLE \((.*)\)$/.exec(raw)?.[1], part = inner ? inner.split(', ')[1] ?? inner : raw;
  const name = part.replace(/^ANGLE Metal Renderer: /, '').replace(/ ?\(0x[0-9a-f]+\)/gi, '').replace(/ (Direct3D|OpenGL|vs_|D3D)\S*.*$/, '').replace(/^Mesa /, '').replace(/\/PCIe.*$| ?\((TM|R)\)/gi, '').replace(/, or similar$/, '').trim();
  return { name: name || 'unknown', soft: /swiftshader|llvmpipe|softpipe|software|basic render/i.test(raw) };
}

