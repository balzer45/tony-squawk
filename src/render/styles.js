// Art styles. A biome brings colours and scenery; a style decides how they are drawn. Any style works on any biome.
import * as THREE from 'three';
import { BIOMES, STYLES } from '../core/data.js';

export const STYLE_KEYS = Object.keys(STYLES);                       // order = uStyle in the shaders
/** 'map', null or an unknown name all mean the biome's own style. */
export const styleFor = (biome, style) => (Object.hasOwn(STYLES, style ?? '') ? style : BIOMES[biome].style);

const hsl = { h: 0, s: 0, l: 0 };
function grade(hex, sat, light) { const c = new THREE.Color(hex); c.getHSL(hsl); return c.setHSL(hsl.h, Math.min(1, hsl.s * sat), Math.min(0.92, hsl.l * light)); }

/** Everything the renderer needs for one biome drawn in one style. */
/** One clear, bright colour that stands for a look, for words and lines on the screen. */
export function emblem(look) { const h = {}, best = look.ink.map((c) => ({ ...c.getHSL(h) })).sort((a, b) => b.s * (1 - Math.abs(b.l - 0.5)) - a.s * (1 - Math.abs(a.l - 0.5)))[0]; return `#${new THREE.Color().setHSL(best.h, Math.max(0.6, best.s), 0.64).getHexString()}`; }
export function lookOf(biome, style) {
  const b = BIOMES[biome], key = styleFor(biome, style), s = STYLES[key], mix = (hex) => new THREE.Color(hex).lerp(new THREE.Color(s.fog), s.fogMix), own = s.own;   // own: colours a style brings along itself; the map keeps a say in them
  const ink = b.ink.map((c, i) => { const q = grade(c, s.inkSat, s.inkLight); return own ? q.lerp(new THREE.Color(own.ink[i]), own.mix) : q; });
  return {
    key, index: STYLE_KEYS.indexOf(key), ink, horizon: own ? new THREE.Color(own.horizon) : mix(b.horizon), fog: mix(b.fog),
    road: (own?.road ?? b.road).map((c) => new THREE.Color(c)), skyDim: Math.min(1, b.skyDim * s.skyDim), sun: b.sun, hemi: b.hemi, light: b.light * s.light,
  };
}
