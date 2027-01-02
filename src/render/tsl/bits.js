// The small parts every ported material in Phase 3 needs, written once so the same rule is not written twice and cannot drift:
//   fogged()   the scene's haze on a material built as nodes, with the numbers the GLSL worlds give their Fog;
//   clocked()  one number kept up to date by the game every frame, so a material reads the same clock the GLSL does;
//   thinning() the leaves and guests that stand between the camera and the path, dropped exactly as the GLSL drops them;
//   instanced() the instance matrix of a mesh drawn many times over, or nothing when it is drawn once;
//   shadeOf()  a depth material for the shadow pass, so a bird that bends is shaded by the shape it really has;
//   pointAt()  where a point's own sprite is being read, on the backend that is drawing it (gl_PointCoord has no twin in WebGPU).
// All of it is nodes: nothing here compiles GLSL, and nothing here draws by itself.
import { Fn, output, reference, float, smoothstep, abs, length, positionView, fog, positionGeometry, normalGeometry, attribute, referenceAttribute, vec2, vec3, vec4, mat3, screenCoordinate, screenSize, screenDPR, pointUV, uv, varying, transformNormalToView, faceDirection } from 'three/tsl';
import { NodeMaterial } from 'three/webgpu';
import * as THREE from 'three';
import { dither, cut } from './ink.js';

/** The near and far of the scene's haze. The GLSL has none: each world sets them on its own Fog, and the node side reads the same numbers
 *  here, so both backends lose the horizon at the same distance. */
export const FOG = { near: 190, far: 780 };
/** Tell the node materials how far the place they are drawn in sees. Called by whoever sets scene.fog. */
export const fogRange = (near, far) => { if (near > 0 && far > near) { FOG.near = near; FOG.far = far; } };

/** The haze, as the shader stage applies it: the fog colour mixed in by how far the spot is, from the same two numbers. k is how much
 *  of it the thing takes: at a half it is as grey at 400 as the rest is at 200, so a giant that would stand grey in it comes through. Set the result on material.outputNode, with fog: false on the
 *  material so the scene's own fog is not laid on twice. */
export function fogged(color, k = 1) {
  return Fn((builder) => {   // the fog of the scene it is drawn in, as three gives the GLSL: a board has its own far, and a scene with none gets none
    const f = builder.scene?.fog, ref = (name, type) => reference(name, type, f);
    if (f?.isFog) return fog(ref('color', 'color'), smoothstep(ref('near', 'float'), ref('far', 'float'), abs(positionView.z).mul(k)));
    if (builder.scene && builder.renderer?.isWebGPURenderer) return output;
    // No scene yet (a probe, a test). The near and far stay plain numbers: a number times a node, worked out at build time, folds to nothing.
    return fog(color, smoothstep(FOG.near / k, FOG.far / k, abs(positionView.z)));
  })();
}

/** One uniform, kept on the game's clock. The GLSL reads an object like TRIP.uTime; a node material cannot point at a plain number, so a
 *  set asks for a number of its own and the caller writes it each frame, beside the write to the GLSL uniform. */
export const clocked = (value = 0) => ({ value });
/** Copy the game's seconds into a clocked uniform, beside the GLSL write, so the two can never show different times. */
export const tick = (u, seconds) => { u.value = seconds; };

/** The matrix of the copy being drawn, or null when the mesh is drawn once. The GLSL reaches it under #ifdef USE_INSTANCING, and so does
 *  this: whether a mesh is instanced is settled when the shader is built, not per pixel. */
const copyMatrix = referenceAttribute('instanceMatrix', 'mat4');
export const instanced = (builder) => (builder.object?.isInstancedMesh === true ? copyMatrix : null);
/** A bent spot, put where its copy stands. bend takes the spot in the shape's own space and gives it back moved, as the GLSL's
 *  begin_vertex does before the copy's matrix is applied. */
export const placed = (bend, builder) => { const p = bend(positionGeometry, normalGeometry), M = instanced(builder); return M ? M.mul(p) : p; };
/** A bent spot and the copy's matrix in one node, for a material's positionNode: the spot is placed where its copy stands, so a bird drawn
 *  many times over stands in the right place. The caller writes the whole chain, so the shader has one place for it. */
export const placedFn = (bend) => Fn((builder) => { const M = instanced(builder), p = bend(M); return M ? M.mul(p) : p; })();
/** The same for a normal, ready for a material's normalNode: bent in the shape's own space, turned by the copy's matrix, and then seen from the
 *  camera, which is how three reads a normalNode. Left in the shape's space, a thing would be lit from a side that swings with the camera. A
 *  sheet seen from behind is turned round, as the GLSL does. */
export const placedNormal = (bend) => varying(Fn((builder) => { const n = bend(normalGeometry), M = instanced(builder); return transformNormalToView(M ? mat3(M).mul(n) : n); })(), 'vBentNormal').normalize().mul(faceDirection);

/** Which pixels of a leaf or a guest are left out, exactly as the GLSL has it: only within 6.5 m, about half of them, on a steady pattern
 *  that does not crawl as the camera moves. part skips the check for a surface that is never in the way (real.js's `part`). */
export function thinning(part = false) {
  return Fn(() => { if (!part) cut(inTheWay()); })();
}
/** Is this pixel one of those? For a material that leaves out only some of its parts. */
export const inTheWay = () => { const near = positionView.length(); return near.lessThan(6.5).and(smoothstep(2.6, 6.5, near).lessThanEqual(dither(screenCoordinate))); };

/** A depth material for the shadow pass: the same spot a bent bird or car draws with, and no more. bent(p, n) gives the moved spot, as
 *  the GLSL's begin_vertex patch does. Built as a NodeMaterial wearing the depth material's own name, so the WebGL bridge draws it now and
 *  WebGPURenderer takes it for the shadow pass later, where the GLSL's MeshDepthMaterial with RGBA packing did the same job. `depthNode`
 *  is kept off, so the depth the shadow map wants is the one it writes by itself. */
export function shadeOf(bent) {
  const m = new NodeMaterial();
  m.isNodeMaterial = true; m.type = 'MeshDepthMaterial';
  // bent is a promise of a node, made where the builder is known: the depth material's spot is worked out once, then put where its copy
  // stands. A function is called here, not by Fn, so a nested Fn is not left uninvoked.
  m.positionNode = Fn((builder) => { const p = typeof bent === 'function' ? bent() : bent, M = instanced(builder); return M ? M.mul(p) : p; })();
  m.fragmentNode = vec4(1);   // the shader writes its depth into the output of the vertex stage, as depth_frag does
  m.depthNode = null;
  return m;
}

/** A quad the game lays on the ground or across the view, at the size and turn the GLSL's own `PlaneGeometry` had: the two must be the same
 *  shape, or a shadow under a car would be the wrong size on one backend. */
export const quadGeometry = (w = 1, h = 1) => new THREE.PlaneGeometry(w, h);

/** A spot of a quad put where its copy stands, as the GLSL's `projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.)` did. The quad
 *  is already turned flat on the ground by its own geometry, so a copy's lean about the other two axes is not taken: only its place, and its
 *  size along the ground. A mesh drawn once is left where its geometry put it. */
export const flatSpot = (builder) => {
  const p = positionGeometry, M = instanced(builder);
  if (!M) return p;
  const sx = length(vec3(M.element(0).x, M.element(1).x, M.element(2).x)), sy = length(vec3(M.element(0).y, M.element(1).y, M.element(2).y));
  return vec3(M.element(3).x.add(p.x.mul(sx)), M.element(3).y.add(p.y.mul(sy)), M.element(3).z);
};

/** Where a point's own sprite is being read, 0..1 across it and away from its corner (three's pointUV, `vec2(gl_PointCoord.x, 1 - gl_PointCoord.y)`),
 *  for the backend drawing. A WebGL bridge draws a point as a sprite and answers with gl_PointCoord itself, exactly as the GLSL did. A WebGPU
 *  renderer draws a point as one pixel and has no gl_PointCoord at all: the shader is handed 0.5, the middle of the sprite, so the pattern reads
 *  as a solid dot instead of a shader WGSL refuses ("unresolved value gl_PointCoord"). The choice is made as the shader is built, from the
 *  renderer, so the branch the other backend does not draw is never written out. */
export const pointAt = Fn(({ renderer, object }) => (object && !object.isPoints ? uv() : renderer.backend.isWebGPUBackend ? vec2(0.5) : pointUV));

/** Flecks that keep their size. A WebGPURenderer draws every THREE.Points one pixel wide, on both of its backends, so sparks, dust, petals and
 *  snow shrank to specks there. This draws the same flecks as small squares turned to the eye, one copy per fleck: `at` is where they stand
 *  (the caller keeps writing it), `more` what else each one carries. The material is a PointsNodeMaterial whose place is `spot` and whose
 *  sizeNode comes from `pixels()`. A Sprite, not a Mesh, so that whoever measures or hides a scene's solid things goes on passing it by. */
export function flecks(at, more, material) {
  const g = new THREE.InstancedBufferGeometry(), copy = (a) => (a.isInstancedBufferAttribute ? a : new THREE.InstancedBufferAttribute(a.array, a.itemSize));
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('spot', copy(at)); for (const k in more) g.setAttribute(k, copy(more[k])); g.instanceCount = at.count;
  const m = new THREE.Sprite(material); m.geometry = g; m.count = at.count; m.frustumCulled = false; m.userData.flecks = true; return m;
}
/** Where a fleck stands: its own `spot`, or the point's place when a set still draws Points. */
export const spot = Fn(({ object }) => (object?.userData?.flecks ? attribute('spot', 'vec3') : positionGeometry))();
/** A gl_PointSize, in pixels of the picture being drawn, as a PointsNodeMaterial's sizeNode, which three multiplies by the screen's own scale. */
export const pixels = (n) => n.div(screenDPR);

/** `gl_FragCoord` as the GLSL read it: physical pixels, y measured up from the bottom of the target being drawn. The hashed thinning of a
 *  leaf or a guest and the ordered dither of a beam are read from exactly this, so the same pixels are left out on both backends. */
export const fragAt = () => vec2(screenCoordinate.x, screenY.sub(screenCoordinate.y));
/** The GLSL's one number for a pixel: `fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))`. */
export const pixelHash = () => dither(fragAt());
