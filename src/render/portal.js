// The portals of a Grand Tour. Looking into one shows the tunnel of light you are about to run down (render/warp.js), drawn for each pane by its own camera, so the view shifts as you move,
// like a window, and running in changes nothing. From far off it is a swirl in the colours of the next world. Same rules as everywhere: colours drift, nothing flashes, hoops over the road stand 30 m apart.
import * as THREE from 'three';
import { PORTAL } from '../track/tour.js';
import { TRIP } from './psychedelia.js';
import * as TSL from './tsl/index.js';

const linear = (c) => { c = new THREE.Color(c); return new THREE.Vector3(c.r, c.g, c.b); }, TAU = Math.PI * 2;
/** How far off the tunnel begins to show in the opening, in metres. */
export const NEAR = 420;
const LIB = /* glsl */`uniform float uTime; uniform vec3 uTo[5];
  vec3 to(float x){ x=fract(x)*5.; int i=int(x); float f=smoothstep(0.,1.,fract(x)); vec3 a=i==0?uTo[0]:i==1?uTo[1]:i==2?uTo[2]:i==3?uTo[3]:uTo[4], b=i==0?uTo[1]:i==1?uTo[2]:i==2?uTo[3]:i==3?uTo[4]:uTo[0]; return mix(a,b,f); }`;
/** The five bodies, by name, so the node twin knows which one it is drawing without reading a shader string. */
const BODY = { rim: 1, stones: 2, pane: 3, glow: 4, beam: 5 };
const glow = (which, uniforms, body, o = {}) => {
  if (TSL.usable()) {   // the node twin of the shader below, body for body (see render/tsl/wonder.js's portalGlow)
    const wheel = TSL.inkWheel(uniforms.uTo);
    // The pane shows the tunnel's own picture when there is one (the render target and the screen rectangle it was drawn in).
    // The pane shows the tunnel's own picture when there is one: the render target (read as a texture node) and the screen rectangle it was
    // drawn in, both the game's own objects, so it follows them frame by frame.
    // The tunnel's picture arrives after the portal is built (Session.js writes it each frame), so the node follows the game's own object instead
    // of being made from a picture that is not there yet: it is there on the frame it is drawn.
    const tun = uniforms.tTun ?? null, rect = uniforms.uRect?.value ?? null, nearU = uniforms.uNear ? TSL.clock(uniforms.uNear) : null;
    return TSL.portal(which, { uTo: wheel, tun: tun ? TSL.texturedFollowing(tun) : null, rect: rect ? TSL.vec4Of(rect) : null, near: nearU });
  }
  return new THREE.ShaderMaterial({ uniforms: { uTime: TRIP.uTime, ...uniforms }, ...o,
  vertexShader: 'varying vec2 vU; varying vec3 vP,vN,vL; void main(){ vU=uv; vL=position; vec4 p=vec4(position,1.); vec3 n=normal;\n#ifdef USE_INSTANCING\n p=instanceMatrix*p; n=mat3(instanceMatrix)*n;\n#endif\n vec4 w=modelMatrix*p; vP=w.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: `${LIB} varying vec2 vU; varying vec3 vP,vN,vL; ${body}` });
};

/** Look once at the place where a bird comes out. That gets the whole world onto the graphics chip, so there is no hitch when somebody arrives. */
function warm(world, post) {
  const c = world.track.sample(4), back = world.track.sample(world.track.L - 5), cam = new THREE.PerspectiveCamera(100, 1, 0.1, 1400);
  cam.position.set(back.x, back.y + 4.6, back.z); cam.lookAt(back.x + Math.sin(c.psi) * 30, back.y + 6.5, back.z + Math.cos(c.psi) * 30); cam.updateMatrixWorld(); world.focus({ x: c.x, y: c.y, z: c.z }, cam); post.photo(world.scene, cam, 256, world.look).dispose();
}

export class Portal {
  /** Standing across `track` at s. look: the world on the other side. out: a way out; otherwise it is the back of the one you came out of. */
  constructor(track, s, look, out) {
    const c = track.sample(s), g = (this.group = new THREE.Group()), uTo = { value: look.ink.map(linear) }, R = PORTAL.r; this.spin = []; this.pane = { tTun: { value: null }, uRect: { value: new THREE.Vector4(0, 0, 1, 1) }, uNear: { value: 0 } };
    g.position.set(c.x, c.y + PORTAL.up, c.z); g.rotation.y = c.psi;
    const rim = glow('rim', { uTo }, 'void main(){ float a=vU.x*3.+vU.y*.5-uTime*.05, r=abs(dot(normalize(vN),normalize(cameraPosition-vP))); gl_FragColor=vec4(to(a)*(.75+.5*r)+pow(1.-r,3.)*.35, 1.); }');
    g.add(new THREE.Mesh(new THREE.TorusGeometry(R, 1.5, 20, 96), rim)); const thin = new THREE.Mesh(new THREE.TorusGeometry(R + 4.2, 0.35, 10, 96), rim); g.add(thin);
    // Stones drift round the rim, no two the same size.
    const n = 22, stones = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), glow('stones', { uTo }, 'void main(){ float l=.45+.55*max(0.,dot(normalize(vN),normalize(vec3(.4,.8,-.3)))); gl_FragColor=vec4(to(vP.y*.012+uTime*.03)*l*1.15,1.); }'), n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, r = R + 6.5 + 2.4 * Math.sin(i * 2.7), k = 0.7 + 0.9 * Math.abs(Math.sin(i * 1.9)); o.position.set(Math.cos(a) * r, Math.sin(a) * r, Math.sin(i * 4.1) * 2.5); o.rotation.set(i, i * 2, 0); o.scale.set(k * 0.8, k * 1.6, k * 0.8); o.updateMatrix(); stones.setMatrixAt(i, o.matrix); }
    stones.computeBoundingSphere(); g.add(stones); this.spin.push([stones, 0.07]);
    const swirl = 'float r=length(vL.xy)/23., a=atan(vL.y,vL.x)/6.2832; float arm=.5+.5*sin(6.2832*(a*3.+r*1.6-uTime*.05)); vec3 ring=to(r*.6+a*2.-uTime*.03)*(.55+.6*arm);';
    const pane = new THREE.Mesh(new THREE.CircleGeometry(R, 72), out
      ? glow('pane', { uTo, ...this.pane }, `uniform sampler2D tTun; uniform vec4 uRect; uniform float uNear; void main(){ ${swirl}
          vec3 tun=texture2D(tTun,(gl_FragCoord.xy-uRect.xy)/uRect.zw).rgb; gl_FragColor=vec4(mix(ring,tun,uNear*smoothstep(1.,.9,r)),1.); }`)
      : glow('glow', { uTo }, `void main(){ ${swirl} gl_FragColor=vec4(ring*mix(.45,1.,r),.92); }`, { transparent: true }));
    if (out) pane.rotation.y = Math.PI; g.add(pane);                            // each pane shows only the side you can come at it from
    if (!out) return;
    const hoops = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.02, 8, 80), rim, 3), inv = new THREE.Matrix4();
    g.updateMatrixWorld(); inv.copy(g.matrixWorld).invert();
    for (let i = 0; i < 3; i++) { const p = track.sample(s - 30 * (i + 1)); o.position.set(p.x, p.y + PORTAL.up - i, p.z); o.rotation.set(0, p.psi, 0); o.scale.setScalar(R + 1 - i); o.updateMatrix(); hoops.setMatrixAt(i, o.matrix.clone().premultiply(inv)); }
    hoops.computeBoundingSphere(); g.add(hoops);
    // A beam straight up, so everyone can see from far off where the road is going.
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.55, R * 0.8, 300, 40, 1, true).translate(0, 150 + R * 0.6, 0), glow('beam', { uTo }, 'void main(){ float f=abs(dot(normalize(vN),normalize(cameraPosition-vP))); gl_FragColor=vec4(to(vU.y*.8-uTime*.03),pow(f,1.6)*.30*pow(1.-vU.y,1.5)); }', { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); g.add(beam);
  }
  update(dt) { for (const [m, v] of this.spin) m.rotation.z += v * dt; }
}

/** Every world of the tour, with its portals in place. world.door is the way out of it. */
export function hangPortals(worlds, legs, post) {
  if (post) worlds.forEach((w, k) => { if (k) warm(w, post); });
  worlds.forEach((w, k) => {
    w.portals = []; const add = (p) => { w.portals.push(p); w.scene.add(p.group); };
    w.door = null; if (worlds[k + 1]) add((w.door = new Portal(legs[k], legs[k].goal, worlds[k + 1].look, true))); if (k) add(new Portal(legs[k], 0, worlds[k - 1].look, false));
  });
}
