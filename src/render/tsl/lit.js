// What shiny things reflect, as nodes: the sky of the place you are in, laid on a material's gloss only.
// The GLSL world did this by patching THREE.ShaderChunk.lights_fragment_maps once for the whole game (finish.js): `#ifndef GLOSS_ONLY
// irradiance += getIBLIrradiance(...)`, so any material shine() marks keeps the gloss its environment adds and loses the extra brightness. That is a
// rule of the game: reflections may polish a bird, never make it easier to see, so no graphics setting gives a player an edge.
// A WebGPU renderer has no ShaderChunk and no global chunk surgery, so this file keeps the same promise the other way round: three still adds the gloss, and the sky's DIFFUSE light is taken out of a marked material, material by material.
import { EnvironmentNode, AnalyticLightNode, NodeUpdateType } from 'three/webgpu';
// three reads a light once per frame. The game sets the lights anew for every view of a split screen (one player in a dark hall, one in the
// sun), so a light is read again for every picture, as WebGLRenderer does. Without this all views wear the first view's light.
AnalyticLightNode.prototype.getUpdateType = () => NodeUpdateType.RENDER;
/** A lit node material that takes its scene's environment, with the sky's brightness kept OUT of it: exactly what the GLSL's `#ifndef GLOSS_ONLY`
 *  did. Only a material shine() marked gets reflections at all in the GLSL world, and those reflect gloss without the sky's diffuse light; this is
 *  what a twin calls when its GLSL half is such a material. A material that is not marked has no environment node, so this is a no-op for it. */
export function litOnly(mat) {
  if (!mat || !mat.isNodeMaterial || !isGlossy(mat)) return mat;
  const setup = mat.setupEnvironment;
  mat.setupEnvironment = function (builder) {
    const node = setup.call(this, builder);
    return node && node.isLightingNode === true && isGlossy(mat) ?   // asked as the shader is built: a car's inSky() takes the mark off again
      new GlossEnvironment(node.envNode ?? node._pmremNode ?? null) : node;
  };
  mat.needsUpdate = true;
  return mat;
}
/** An EnvironmentNode for a marked material: the same environment, whose diffuse irradiance is multiplied to nothing. `envNode` is what three
 *  wraps, and what the material's own envMapIntensity and roughness still scale, so every gloss the GLSL had is kept. */
class GlossEnvironment extends EnvironmentNode {
  constructor(envNode) { super(envNode); }
  setup(builder) {
    const context = builder.context, before = context.irradiance;
    // three adds `envNode.context(irradiance).mul(PI).mul(envMapIntensity)` to this accumulator. A sink is put here for the length of this one
    // material's setup, so the addition goes nowhere; the radiance (the gloss) goes where it always did.
    if (before && typeof before.addAssign === 'function') context.irradiance = { addAssign: () => {}, add: (n) => n };
    try { return super.setup(builder); } finally { if (before) context.irradiance = before; }
  }
}
/** Whether a material has been marked by shine(): the one name both backends read. */
export const isGlossy = (mat) => !!(mat && mat.userData && mat.userData.glossOnly);
/** Whether an environment's brightness is ever added to a material that must not get any. */
export const glossKept = (mat) => !!(mat && mat.isNodeMaterial && !isGlossy(mat));
/** The twin of shine(): mark a lit node material as one that reflects, and keep the sky's brightness out of it. This is what every node twin
 *  whose GLSL half calls shine() returns, so gloss is added and the picture is never lightened. */
export const shineNode = (mat) => { markShiny(mat); return litOnly(mat); };
/** Mark a node material whose GLSL half is shine()d, so litOnly() keeps its gloss and drops the sky's brightness. Callers do this in the same breath
 *  as building the twin: `markShiny(litOnly(mat))`. */
export const markShiny = (mat) => { if (mat) mat.userData = { ...mat.userData, glossOnly: true }; return mat; };
export default { litOnly, isGlossy, markShiny, GlossEnvironment };
