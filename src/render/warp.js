// Lightspeed: what a player sees between two worlds of a Grand Tour. The race holds the bird still for WARP seconds (track/tour.js); here it sprints down a winding tunnel of light
// that turns from the colours of the old world into those of the new one, while the new world grows at the far end until it fills the view. One for each pane.
// Same rules as everywhere: colours drift and nothing flashes. The streaks are thin, long and out of step with each other, so no patch of the screen blinks.
import { flurry } from './flurry.js';
import * as THREE from 'three';
import { clamp, damp, lerp } from '../core/math.js';
import { WARP } from '../track/tour.js';

const linear = (c) => { c = new THREE.Color(c); return new THREE.Vector3(c.r, c.g, c.b); }, ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const R = 17, LONG = 700, MID = 4;
/** The tunnel winds: everything in it is pushed sideways the same way, more the further off it is. Around the bird it is straight. */
const BEND = 'uniform float uNow,uWind; vec3 bend(vec3 p){ float k=max(p.z,0.)/700.; k*=k*uWind; return p+vec3(sin(uNow*.9+k*2.6)*330.*k, cos(uNow*.7+k*2.1)*190.*k, 0.); }';
const LIB = `uniform vec3 uFrom[5], uTo[5]; uniform float uMix, uRun, uStretch, uFade, uNow; float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  vec3 pick(vec3 c[5], float x){ x=fract(x)*5.; int i=int(x); float f=smoothstep(0.,1.,fract(x)); vec3 a=i==0?c[0]:i==1?c[1]:i==2?c[2]:i==3?c[3]:c[4], b=i==0?c[1]:i==1?c[2]:i==2?c[3]:i==3?c[4]:c[0]; return mix(a,b,f); }
  vec3 to(float x){ return mix(pick(uFrom,x),pick(uTo,x),uMix); }`;
/** How far along the jump is, from 0 to 1. */
export const jumped = (warp) => clamp(1 - warp / WARP, 0, 1);
/** Where the window to the next world is, in metres ahead of the bird. */
export const windowAt = (p) => 2.5 + 620 * (1 - ease(0.45, 1, p)) ** 1.6;

export class Warp {
  constructor() {
    const five = () => ({ value: Array.from({ length: 5 }, () => new THREE.Vector3()) }), U = (this.u = { uNow: { value: 0 }, uRun: { value: 0 }, uMix: { value: 0 }, uStretch: { value: 0 }, uFade: { value: 1 }, uWind: { value: 1 }, uFrom: five(), uTo: five(), tPic: { value: null }, uLook: { value: new THREE.Matrix4() }, uTurn: { value: 0 } });
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(70, 1, 0.1, 1400); this.x = 0; this.stride = 0; this.leg = -1;
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xc9a0ff, 2.2)); const key = new THREE.DirectionalLight(0xffffff, 2); key.position.set(-5, 12, -8); this.scene.add(key);
    this.scene.add(flurry());
    const mat = (vary, frag, o = {}) => new THREE.ShaderMaterial({ uniforms: U, ...o, vertexShader: `${BEND} varying vec2 vU; varying vec3 vL,vW; void main(){ vU=uv; vL=${vary}; vec3 p=bend(vL); vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: `${LIB} varying vec2 vU; varying vec3 vL,vW; ${frag}` });
    const add = (m, order) => { m.frustumCulled = false; m.renderOrder = order; this.scene.add(m); return m; };
    // The wall: slow clouds of colour, and four layers of light streaming past at different speeds. At the start they are stars, then they stretch.
    const wall = new THREE.CylinderGeometry(R, R, LONG + 40, 72, 90, true).rotateX(Math.PI / 2).translate(0, MID, LONG / 2 - 20);
    add(new THREE.Mesh(wall, mat('position', `void main(){ float a=atan(vL.y-${MID}.,vL.x)/6.2832+.5, z=vL.z, far=smoothstep(30.,560.,z); vec3 col=vec3(0.);
      float cloud=.5+.5*sin(6.2832*(a*2.+z*.0042+uRun*.0011)+2.*sin(6.2832*a+z*.006+uNow*.5)); vec3 deep=to(a+z*.0009+uNow*.03); col+=deep*deep*(.03+.75*cloud*cloud*cloud);
      for(int j=0;j<4;j++){ float f=float(j), n=34.+f*27., c=a*n+f*.37, id=floor(c), h=hash(vec2(id,f)), gap=150.+90.*h, s=fract((z+uRun*(.7+.6*h))/gap+h*7.), len=mix(.012,.62,uStretch)*(.5+.5*h);
        float body=smoothstep(0.,len*.25,s)*smoothstep(len,len*.35,s), w=mix(.16,.34,far), core=smoothstep(w,0.,abs(fract(c)-.5-.25*(h-.5)));
        col+=(to(h+f*.21+uNow*.02)*.95+.22)*body*core*(.45+.55*h)*(1.-far*.85)*1.25; }
      col=mix(col,to(uNow*.05+.1)*1.15+.22,pow(far,1.6)*.92); gl_FragColor=vec4(col*uFade,1.); }`, { side: THREE.BackSide })), 0);
    // Under the feet: a ribbon of light, bright at the sides.
    const road = new THREE.PlaneGeometry(11, 460, 10, 90).rotateX(-Math.PI / 2).translate(0, 0, 200);
    add(new THREE.Mesh(road, mat('position', `void main(){ float x=abs(vL.x)/5.5, z=vL.z; float side=smoothstep(.1,0.,abs(x-.9)), lane=smoothstep(.035,0.,abs(x-.32))*(.8+.2*sin((z+uRun)*.02));
      vec3 c=to(z*.002+uRun*.0006); gl_FragColor=vec4((c*(.16+1.1*side+.7*lane)+.25*side)*uFade, (.45+.5*side+.3*lane)*smoothstep(430.,200.,z)); }`, { transparent: true, depthWrite: false })), 1);
    // The next world, seen through the end. The picture is looked up by direction, as in a portal, so it is already where it will be when the bird bursts through.
    this.disc = add(new THREE.Mesh(new THREE.CircleGeometry(R, 72).rotateY(Math.PI), new THREE.ShaderMaterial({ uniforms: U, transparent: true,
      vertexShader: `${BEND} varying vec3 vL,vW; void main(){ vL=position; vec4 w=modelMatrix*vec4(0.,0.,0.,1.); vec3 p=bend(w.xyz)+position; vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `${LIB} uniform sampler2D tPic; uniform mat4 uLook; uniform float uTurn; varying vec3 vL,vW; void main(){ float r=length(vL.xy)/${R}., a=atan(vL.y,vL.x)/6.2832; vec3 d=normalize(vW-cameraPosition); float cs=cos(uTurn), sn=sin(uTurn); d=vec3(d.x*cs+d.z*sn,d.y,d.z*cs-d.x*sn);
        vec4 q=uLook*vec4(d,0.); vec2 uv=clamp(q.xy/max(q.w,.05)*.5+.5,.002,.998); vec3 pic=texture2D(tPic,uv).rgb, rim=to(a*2.+uNow*.08)*1.1+.15; gl_FragColor=vec4(mix(pic,rim,smoothstep(.86,.97,r)),smoothstep(1.,.985,r)); }` })), 2);
  }
  /** view: what lookInto() saw in the next world. */
  begin(leg, from, to, view) {
    this.leg = leg; this.x = 0; this.u.uRun.value = 0; this.u.uNow.value = leg * 5.3; from.ink.forEach((c, i) => this.u.uFrom.value[i].copy(linear(c))); to.ink.forEach((c, i) => this.u.uTo.value[i].copy(linear(c)));
    this.u.tPic.value = view?.pic.texture ?? null; this.disc.visible = !!view; if (view) { this.u.uLook.value.copy(view.to); this.u.uTurn.value = view.psi; } this.look = to;
  }
  /** v: the bird. Returns it as it is in the tunnel, for the model. steer lets the player lean and drift a little on the way. calm: no roll, less zoom. */
  update(v, dt, { steer = 0, calm = false } = {}) {
    const p = (this.p = jumped(v.warp)), U = this.u, rush = ease(0, 0.3, p) * (1 - 0.45 * ease(0.75, 1, p)); this.calm = calm;
    U.uNow.value += dt * (calm ? 0.5 : 1); U.uRun.value += dt * (30 + (calm ? 150 : 330) * rush); U.uStretch.value = ease(0.02, 0.32, p); U.uMix.value = ease(0.2, 0.75, p); U.uWind.value = 1 - ease(0.5, 0.95, p); U.uFade.value = 0.75 + 0.25 * ease(0, 0.2, p);
    this.disc.position.set(0, MID, windowAt(p)); this.x = damp(this.x, -steer * 3.4 * (1 - ease(0.7, 0.95, p)), 5, dt); this.stride += dt * 3.6;
    return { ...v, x: this.x, y: 0.12 * Math.sin(p * Math.PI), z: 0, psi: clamp((-steer * 3.4 - this.x) * 0.12, -0.4, 0.4) * (1 - p), vx: 0, vz: 48, vy: 0, fwd: 48, speed: 48, stride: this.stride, grounded: true, surface: 0 };
  }
  /** chase: the camera the pane had, and will have again. */
  aim(chase, aspect, wide) {
    const p = this.p, swing = Math.sin(p * Math.PI), c = this.cam, back = 7.6 + (this.calm ? 1 : 3.2) * swing; c.position.set(this.x * 0.45, 3.9 - 0.7 * swing, -back); c.up.set(this.calm ? 0 : 0.3 * Math.sin(p * Math.PI * 2) * swing, 1, 0); c.lookAt(this.x * 0.3, lerp(1.9, 2.6, swing), 5);
    c.fov = clamp(chase.fov, 40, 80) + (this.calm ? 6 : wide ? 20 : 30) * ease(0, 0.28, p) * (1 - ease(0.55, 1, p)); c.aspect = aspect; c.updateProjectionMatrix(); return c;
  }
}
