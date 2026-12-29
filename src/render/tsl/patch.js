// The lit-material patch as nodes: the twin of patch() in psychedelia.js, for a lit material that is not one of the three the world is built
// from. It gives the material the ink wheel, the grain, and a pattern written as nodes, and it keeps everything a lit material needs:
// light, fog, shadows and reflections. The GLSL patch() strings a shader together; this one writes the same three things as nodes:
//   the pattern becomes the surface colour,
//   its glow is added to the light the surface gives off (totalEmissiveRadiance in the GLSL),
//   and the grain both lightens the colour and calms the gloss (gFine and gGloss in the GLSL).
// A build gets the shared look and returns { color, glow, rough }; anything it leaves out keeps the material's own value.
import { Fn, float } from 'three/tsl';
import { lookOf } from './ink.js';
import { shineNode } from './lit.js';

/** Patch a MeshStandardNodeMaterial so a pattern still receives light, fog and shadows. */
export function patchNode(mat, L, build) {
  // A function can hand back one node, so the colour goes back as a colour and the glow is folded into it: the pattern writes the same
  // colour twice, which the shader compiler folds away, and no struct has to be unwrapped.
  const color = Fn(() => build(L).color)();
  const glow = Fn(() => build(L).glow ?? float(0))();
  const rough = Fn(() => build(L).rough ?? float(mat.roughness ?? 0.85))();
  mat.colorNode = color; mat.emissiveNode = color.mul(glow); mat.roughnessNode = rough;
  return shineNode(mat);
}

/** patchNode with the game's own colours. */
export const patchTSL = (mat, build) => patchNode(mat, lookOf(), build);

export default { patchNode, patchTSL };
