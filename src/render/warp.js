// Lightspeed: what a player sees between two worlds of a Grand Tour. The race holds the bird still for WARP seconds (track/tour.js); here it sprints down a winding tunnel of light
// that turns from the colours of the old world into those of the new one, while the new world grows at the far end until it fills the view. One for each pane.
// Nothing is faked at either end. The portal you run into shows this very tunnel, seen by your own camera (peek), so going in changes nothing. The hole at the far end is a hole: the next world
// itself is drawn first, from exactly where you will come out, and the tunnel is laid over it (reveal, over). By the last moment the tunnel's camera is the one you race on with.
// Same rules as everywhere: colours drift and nothing flashes. The streaks are thin, long and out of step with each other, so no patch of the screen blinks.
import { flurry } from './flurry.js';
import * as THREE from 'three';
import { clamp, damp, lerp } from '../core/math.js';
import { WARP, takePortal } from '../track/tour.js';
import { ChaseCamera } from './ChaseCamera.js';
import { curlCamera } from './moments.js';
import * as TSL from './tsl/index.js';

const linear = (c) => { c = new THREE.Color(c); return new THREE.Vector3(c.r, c.g, c.b); }, ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const R = 17, LONG = 700, MID = 4;
/** The tunnel winds: everything in it is pushed sideways the same way, more the further off it is. Around the bird it is straight. */
const BEND = 'uniform float uNow,uWind,uFlare,uWall; vec3 bend(vec3 p){ float k=max(p.z,0.)/700.; k*=k*uWind; p.xy=mix(p.xy,vec2(p.x*1.36,(p.y-4.)*1.36+13.5),uFlare*pow(clamp(1.-p.z/140.,0.,1.),2.)*step(.5,uWall)); return p+vec3(sin(uNow*.9+k*2.6)*330.*k, cos(uNow*.7+k*2.1)*190.*k, 0.); }';
const LIB = `uniform vec3 uFrom[5], uTo[5]; uniform float uMix, uRun, uStretch, uFade, uNow, uFrom_, uTo_; float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  vec3 pick(vec3 c[5], float x){ x=fract(x)*5.; int i=int(x); float f=smoothstep(0.,1.,fract(x)); vec3 a=i==0?c[0]:i==1?c[1]:i==2?c[2]:i==3?c[3]:c[4], b=i==0?c[1]:i==1?c[2]:i==2?c[3]:i==3?c[4]:c[0]; return mix(a,b,f); }
  vec3 to(float x){ return mix(pick(uFrom,x),pick(uTo,x),uMix); }`;
/** How far along the jump is, from 0 to 1. */
export const jumped = (warp) => clamp(1 - warp / WARP, 0, 1);
/** Where the end of the tunnel is, in metres ahead of the bird. It passes the bird and then the camera shortly before the jump is over. */
export const windowAt = (p) => -14 + 636 * (1 - ease(0.45, 1, p)) ** 1.6;
/** From here on the next world is really there, behind the end of the tunnel. */
export const OPEN = 0.42;
/** How far short of the way out the bird still is, in metres, with this many seconds to go. It arrives at the speed it leaves with. */
export const short = (left, speed) => 14 * (1 - Math.exp((-speed * Math.max(0, left)) / 14));
const M = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0), P0 = new THREE.Vector3(), Q0 = new THREE.Quaternion();
const frame = (m, x, y, z, psi) => m.compose(P0.set(x, y, z), Q0.setFromAxisAngle(UP, psi), ONE);
/** The way out of a leg, as a place: the middle of the portal's foot. */
const doorOf = (track) => { const c = track.sample(track.goal); return frame(new THREE.Matrix4(), c.x, c.y, c.z, c.psi); };

export class Warp {
  constructor() {
    const five = () => ({ value: Array.from({ length: 5 }, () => new THREE.Vector3()) }), U = (this.u = { uNow: { value: 0 }, uRun: { value: 0 }, uMix: { value: 0 }, uStretch: { value: 0 }, uFade: { value: 1 }, uWind: { value: 1 }, uFrom: five(), uTo: five(), uFlare: { value: 1 }, uFrom_: { value: -1e4 }, uTo_: { value: 1e4 }, uOpen: { value: 0 }, uHole: { value: new THREE.Vector3() }, uInv: { value: new THREE.Matrix4() } });
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(70, 1, 0.1, 1400); this.x = 0; this.stride = 0; this.leg = -1;
    this.out = new THREE.PerspectiveCamera(70, 1, 0.1, 1400); this.eye = new ChaseCamera(); this.place = new THREE.Matrix4(); this.first = { p: new THREE.Vector3(), q: new THREE.Quaternion() }; this.last = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xc9a0ff, 2.2)); const key = new THREE.DirectionalLight(0xffffff, 2); key.position.set(-5, 12, -8); this.scene.add(key);
    this.scene.add(flurry());
    // The node twin of the tunnel's three shaders, taken only when the node materials are loaded. Every number the GLSL reads is a node
    // here too, pointed at the very object the game writes, so one write paints both backends and neither can lag the other.
    const N = TSL.usable() ? TSL.tunnelNodes(U) : null;
    const mat = (wall, frag, o = {}) => N ? (wall ? TSL.warpWall({ ...N, uWall: wall }) : TSL.warpRoad(N)) : new THREE.ShaderMaterial({ uniforms: { ...U, uWall: { value: wall } }, ...o, vertexShader: `${BEND} varying vec2 vU; varying vec3 vL,vW; void main(){ vU=uv; vL=position; vec3 p=bend(vL); vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: `${LIB} varying vec2 vU; varying vec3 vL,vW; ${frag.replace('main(){', 'main(){ if(vL.z<uFrom_||vL.z>uTo_) discard;')}` });
    const add = (m, order) => { m.frustumCulled = false; m.renderOrder = order; this.scene.add(m); return m; };
    // The wall: slow clouds of colour, and four layers of light streaming past at different speeds. At the start they are stars, then they stretch.
    const wall = new THREE.CylinderGeometry(R, R, LONG + 40, 72, 90, true).rotateX(Math.PI / 2).translate(0, MID, LONG / 2 - 20);
    add(new THREE.Mesh(wall, mat(1, `void main(){ float a=atan(vL.y-${MID}.,vL.x)/6.2832+.5, z=vL.z, far=smoothstep(30.,560.,z); vec3 col=vec3(0.);
      float cloud=.5+.5*sin(6.2832*(a*2.+z*.0042+uRun*.0011)+2.*sin(6.2832*a+z*.006+uNow*.5)); vec3 deep=to(a+z*.0009+uNow*.03); col+=deep*deep*(.03+.75*cloud*cloud*cloud);
      for(int j=0;j<4;j++){ float f=float(j), n=34.+f*27., c=a*n+f*.37, id=floor(c), h=hash(vec2(id,f)), gap=150.+90.*h, s=fract((z+uRun*(.7+.6*h))/gap+h*7.), len=mix(.012,.62,uStretch)*(.5+.5*h);
        float body=smoothstep(0.,len*.25,s)*smoothstep(len,len*.35,s), w=mix(.16,.34,far), core=smoothstep(w,0.,abs(fract(c)-.5-.25*(h-.5)));
        col+=(to(h+f*.21+uNow*.02)*.95+.22)*body*core*(.45+.55*h)*(1.-far*.85)*1.25; }
      col=mix(col,to(uNow*.05+.1)*1.15+.22,pow(far,1.6)*.92); gl_FragColor=vec4(col*uFade,1.); }`, { side: THREE.BackSide })), 0);
    // Under the feet: a ribbon of light, bright at the sides.
    const road = new THREE.PlaneGeometry(11, 460, 10, 90).rotateX(-Math.PI / 2).translate(0, 0, 200);
    add(new THREE.Mesh(road, mat(0, `void main(){ float x=abs(vL.x)/5.5, z=vL.z; float side=smoothstep(.1,0.,abs(x-.9)), lane=smoothstep(.035,0.,abs(x-.32))*(.8+.2*sin((z+uRun)*.02));
      vec3 c=to(z*.002+uRun*.0006); gl_FragColor=vec4((c*(.16+1.1*side+.7*lane)+.25*side)*uFade, (.45+.5*side+.3*lane)*smoothstep(430.,200.,z)); }`, { transparent: true, depthWrite: false })), 1);
    // The end of the tunnel: light in the colours of the next world, which clears once that world is there, and a rim that stays.
    this.disc = add(new THREE.Mesh(new THREE.CircleGeometry(R, 72).rotateY(Math.PI), N ? TSL.warpDisc(N) : new THREE.ShaderMaterial({ uniforms: { ...U, uWall: { value: 0 } }, transparent: true, side: THREE.DoubleSide,
      vertexShader: `${BEND} varying vec3 vL; void main(){ vL=position; vec4 w=modelMatrix*vec4(0.,0.,0.,1.); gl_Position=projectionMatrix*viewMatrix*vec4(bend(w.xyz)+position,1.); }`,
      fragmentShader: `${LIB} uniform float uOpen; varying vec3 vL; void main(){ float r=length(vL.xy)/${R}., a=atan(vL.y,vL.x)/6.2832; vec3 rim=to(a*2.+uNow*.08)*1.1+.15, light=to(uNow*.05+.1)*1.15+.22; float edge=smoothstep(.86,.97,r);
        gl_FragColor=vec4(mix(light,rim,edge),max(1.-uOpen,edge)*smoothstep(1.,.985,r)); }` })), 2);
    // Laid over the next world, everything outside the hole starts again from nothing: black, and as far away as can be.
    this.blank = add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), N ? TSL.warpBlank(N) : new THREE.ShaderMaterial({ uniforms: U, depthFunc: THREE.AlwaysDepth, vertexShader: 'varying vec3 vD; uniform mat4 uInv; void main(){ vec4 a=uInv*vec4(position.xy,-1.,1.), b=uInv*vec4(position.xy,1.,1.); vD=b.xyz/b.w-a.xyz/a.w; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `varying vec3 vD; uniform vec3 uHole; void main(){ vec3 e=uHole-cameraPosition; if(e.z<=0.) discard; if(vD.z>0.){ vec2 q=vD.xy*(e.z/vD.z)-e.xy; if(length(q)<${R}.*.99) discard; } gl_FragDepth=1.; gl_FragColor=vec4(0.,0.,0.,1.); }` })), -9); this.blank.visible = false;
  }
  /** Get ready for the jump out of leg - 1. a, b: the road it leaves and the road it comes out on. */
  begin(leg, a, b, from, to) {
    this.leg = leg; this.x = 0; this.in = false; this.a = a; this.b = b; this.door = doorOf(a); this.p = 0; const U = this.u; U.uRun.value = 0; U.uNow.value = leg * 5.3; from.ink.forEach((c, i) => U.uFrom.value[i].copy(linear(c))); to.ink.forEach((c, i) => U.uTo.value[i].copy(linear(c))); this.still();
  }
  /** As it is before anybody is in it. */
  still() { const U = this.u; U.uStretch.value = 0; U.uMix.value = 0; U.uWind.value = 1; U.uFade.value = 0.75; U.uFlare.value = 1; U.uOpen.value = 0; U.uTo_.value = 1e4; U.uFrom_.value = 0; this.blank.visible = false; this.disc.position.set(0, MID, windowAt(0)); }
  /** What the portal shows to `cam`, which is still in the world before it: the tunnel, from the same place. Gives the camera for it. */
  peek(cam, dt) { this.u.uNow.value += dt; const c = this.cam; cam.updateMatrixWorld(); M.copy(this.door).invert().multiply(cam.matrixWorld).decompose(c.position, c.quaternion, c.scale); c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse); c.updateMatrixWorld(); return c; }
  /** Going in. r: the bird; chase: the camera of its pane, still where it was a moment ago. */
  enter(r, track, chase) {
    this.in = true; this.u.uFrom_.value = -1e4; const inv = M.copy(this.door).invert(), b = new THREE.Vector3(r.x, r.y, r.z).applyMatrix4(inv); this.x = this.x0 = b.x; this.y0 = b.y; this.z0 = b.z; this.psi0 = Math.atan2(Math.sin(r.psi - Math.atan2(this.door.elements[8], this.door.elements[10])), Math.cos(r.psi - Math.atan2(this.door.elements[8], this.door.elements[10])));
    const c = chase.cam; c.updateMatrixWorld(); new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld).decompose(this.first.p, this.first.q, P0); this.fov0 = c.fov;
    // Where and how the race will put the bird down is settled already, so it can be asked now.
    const f = (this.exit = { ...r, warp: 0 }); takePortal(f, track); f.speed = Math.max(1, Math.hypot(f.vx, f.vz)); f.way = [f.vx / f.speed, f.vz / f.speed]; const ahead = this.b.sample(3), here = this.b.sample(0); f.rise = (ahead.y - here.y) / 3;
  }
  /** v: the bird. Returns it as it is in the tunnel, for the model. steer lets the player lean and drift a little on the way. calm: no roll, less zoom. */
  update(v, dt, { steer = 0, calm = false } = {}) {
    const p = (this.p = jumped(v.warp)), U = this.u, rush = ease(0, 0.3, p) * (1 - 0.45 * ease(0.75, 1, p)), into = 1 - ease(0, 0.3, p), out = 1 - ease(0.72, 0.95, p); this.calm = calm; this.left = Math.max(0, v.warp);
    U.uNow.value += dt * (calm ? 0.5 : 1); U.uRun.value += dt * (48 + (calm ? 132 : 312) * rush); U.uStretch.value = ease(0.02, 0.32, p); U.uMix.value = ease(0.2, 0.75, p); U.uWind.value = 1 - ease(0.5, 0.95, p); U.uFade.value = 0.75 + 0.25 * ease(0, 0.2, p); U.uFlare.value = 1 - ease(0, 0.35, p);
    this.disc.position.set(0, MID, windowAt(p)); this.x = damp(this.x, -steer * 3.4, 5, dt); this.stride += dt * 3.6; U.uOpen.value = ease(OPEN, 0.6, p); U.uTo_.value = p >= OPEN ? windowAt(p) : 1e4; if (p >= OPEN) this.stand();
    const x = this.x * out, y = this.y0 * into + 0.12 * Math.sin(p * Math.PI), z = this.z0 * into, psi = this.psi0 * into + clamp((-steer * 3.4 - this.x) * 0.12, -0.4, 0.4) * (1 - into) * out; this.at = x;
    const o = { ...v, x, y, z, psi, vx: 0, vz: 48, vy: 0, fwd: 48, speed: 48, stride: this.stride, grounded: true, surface: 0 };
    if (!this.landed) return o; const q = new THREE.Vector3(x, y, z).applyMatrix4(this.place), e = this.exit; return { ...o, x: q.x, y: q.y, z: q.z, psi: e.psi + psi, vx: e.vx, vz: e.vz };   // the end of the tunnel has gone by: it is in the next world already
  }
  /** Is the next world to be drawn? */
  get open() { return this.p >= OPEN; }
  get landed() { return this.open && windowAt(this.p) <= 0; }
  /** Where the tunnel stands in the next world for now, so that it ends exactly where the bird comes out. */
  stand() { const e = this.exit, d = short(this.left, e.speed); this.here = { ...e, x: e.x - e.way[0] * d, y: e.y - e.rise * d, z: e.z - e.way[1] * d }; frame(this.place, this.here.x, this.here.y, this.here.z, e.psi); }
  /** chase: the camera the pane had, and will have again. */
  aim(chase, aspect, wide) {
    const p = this.p, swing = Math.sin(p * Math.PI), c = this.cam, back = 7.6 + (this.calm ? 1 : 3.2) * swing, i = 1 - ease(0, 0.3, p), o = ease(0.55, 0.97, p), x = this.at;
    c.position.set(x * 0.45, 3.9 - 0.7 * swing, -back); c.up.set(this.calm ? 0 : 0.3 * Math.sin(p * Math.PI * 2) * swing, 1, 0); c.lookAt(x * 0.3, lerp(1.9, 2.6, swing), 5); c.position.lerp(this.first.p, i); c.quaternion.slerp(this.first.q, i);
    if (o > 0) { // the camera as it will be in the first moment out there
      const e = this.exit, y = this.eye; y.mode = chase.mode; y.shake = 0; y.fov = chase.fov; y.snap(); y.update(e, 0, { aspect, wide }); curlCamera(this.b, y.cam, e.s, y.at); y.cam.updateMatrixWorld(); frame(M, e.x, e.y, e.z, e.psi).invert().multiply(y.cam.matrixWorld).decompose(this.last.p, this.last.q, P0); c.position.lerp(this.last.p, o); c.quaternion.slerp(this.last.q, o);
    }
    c.fov = Math.min(112, chase.fov + (this.calm ? 6 : wide ? 20 : 30) * ease(0, 0.28, p) * (1 - ease(0.55, 0.97, p))); c.aspect = aspect; c.updateProjectionMatrix(); c.scale.set(1, 1, 1); c.updateMatrixWorld(); if (!this.open) return c;
    const w = this.out; M.multiplyMatrices(this.place, c.matrixWorld).decompose(w.position, w.quaternion, w.scale); w.projectionMatrix.copy(c.projectionMatrix); w.projectionMatrixInverse.copy(c.projectionMatrixInverse); w.fov = c.fov; w.aspect = aspect; w.updateMatrixWorld(); return w;
  }
  /** Draw the tunnel over the next world, which has just been drawn into the same place. */
  over(r) {
    if (windowAt(this.p) < this.cam.position.z) return; const c = this.cam, U = this.u, was = r.autoClear; c.projectionMatrix.copy(this.out.projectionMatrix); c.projectionMatrixInverse.copy(this.out.projectionMatrixInverse); U.uInv.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse);
    const z = windowAt(this.p), k = (Math.max(z, 0) / 700) ** 2 * U.uWind.value, n = U.uNow.value; U.uHole.value.set(Math.sin(n * 0.9 + k * 2.6) * 330 * k, MID + Math.cos(n * 0.7 + k * 2.1) * 190 * k, z); this.blank.visible = true; r.autoClear = false; try { r.render(this.scene, c); } finally { r.autoClear = was; this.blank.visible = false; }
  }
}
