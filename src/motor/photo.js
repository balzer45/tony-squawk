// The realistic look of the car games: light from the whole sky, paint, rubber, asphalt with stones in it, lamps, hot brakes, and bodies that move on their springs.
// It lies beside the look they had before (Options, Car games) and shows exactly the same cars, road and weather.
// Nothing smears when the view moves: only the ground right beside the camera and the spokes of a fast wheel blur, and each does it in its own surface.
import * as THREE from 'three';
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import * as TSL from '../render/tsl/index.js';
import { Q } from '../render/quality.js';
import { SUN } from '../render/finish.js';
import { many } from '../party/setkit.js';
import { CARS } from './cars.js';
import { LAMPS, share, wheelMats } from './carModel.js';

const { PI, sin, cos, abs, min, max, hypot } = Math, HIDE = new THREE.Matrix4().makeScale(0, 0, 0), M = new THREE.Matrix4(), N = new THREE.Matrix4(), C = new THREE.Color();
/** The number this look has among the art styles (psychedelia.js, finish.js). */
export const REAL = 98;
export const realistic = () => Q.cars === 'real';

// ---------- surfaces: slope (r, g), how light a spot is (b), how rough (a). They tile, and are made once.
const SIZE = 512, made = {};
function relief(name, height, slope) {
  if (made[name]) { if (made[name].anisotropy !== Q.aniso) { made[name].anisotropy = Q.aniso; made[name].needsUpdate = true; } return made[name]; }
  const h = height(), d = new Uint8Array(SIZE * SIZE * 4), at = (x, y) => h[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const i = (y * SIZE + x) * 4, v = at(x, y); d[i] = clamp(128 + (at(x - 1, y) - at(x + 1, y)) * slope, 0, 255); d[i + 1] = clamp(128 + (at(x, y - 1) - at(x, y + 1)) * slope, 0, 255); d[i + 2] = clamp(v * 255, 0, 255); d[i + 3] = clamp(255 - v * 150, 0, 255); }
  const t = new THREE.DataTexture(d, SIZE, SIZE, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Q.aniso; t.needsUpdate = true; return (made[name] = t);
}
/** Stones of every size, pressed into tar. */
const stones = () => relief('stones', () => { const h = new Float32Array(SIZE * SIZE).fill(0.12), r = makeRng('stones'); for (let n = 0; n < 9000; n++) { const X = r.range(0, SIZE), Y = r.range(0, SIZE), R = 2 + r.next() ** 2 * 6, top = r.range(0.35, 1), flat = r.range(0.6, 1.4); for (let y = Math.floor(-R); y <= R; y++) for (let x = Math.floor(-R); x <= R; x++) { const q = (x * x * flat + y * y / flat) / (R * R); if (q >= 1) continue; const i = ((Math.floor(Y + y) + SIZE) % SIZE) * SIZE + ((Math.floor(X + x) + SIZE) % SIZE); h[i] = max(h[i], top * Math.sqrt(1 - q)); } } return h; }, 210);
/** Blades that lie across one another. */
const blades = () => relief('blades', () => { const h = new Float32Array(SIZE * SIZE).fill(0.1), r = makeRng('blades'); for (let n = 0; n < 15000; n++) { let x = r.range(0, SIZE), y = r.range(0, SIZE); const a = r.range(0, PI * 2), l = r.int(9, 26), top = r.range(0.35, 1); for (let k = 0; k < l; k++) { const i = ((Math.floor(y) + SIZE) % SIZE) * SIZE + ((Math.floor(x) + SIZE) % SIZE); h[i] = max(h[i], top * (0.45 + 0.55 * (k / l))); x += cos(a + k * 0.03); y += sin(a + k * 0.03); } } return h; }, 130);

/** A spray of leaves, or of needles, with nothing between them. */
const spray = (fir) => {
  const key = fir ? 'fir' : 'leaf'; if (made[key]) { if (made[key].anisotropy !== Q.aniso) { made[key].anisotropy = Q.aniso; made[key].needsUpdate = true; } return made[key]; }
  const n = 256, d = new Uint8Array(n * n * 4), r = makeRng(key); for (let i = 0; i < n * n; i++) d.set([70, 74, 62, 0], i * 4);
  const leaf = (X, Y, a, l, w, v) => { for (let y = Math.floor(-l); y <= l; y++) for (let x = Math.floor(-l); x <= l; x++) { const u = x * cos(a) + y * sin(a), q = -x * sin(a) + y * cos(a); if ((u / l) ** 2 + (q / w) ** 2 > 1) continue; const i = Math.floor(X + x), j = Math.floor(Y + y); if (i < 1 || j < 1 || i > n - 2 || j > n - 2) continue; const k = (j * n + i) * 4, g = v * (1 - 0.25 * abs(q / w)); d[k] = g; d[k + 1] = g; d[k + 2] = g * 0.86; d[k + 3] = 255; } };
  if (fir) for (let k = 0; k < 900; k++) { const u = r.next(), side = r.chance(0.5) ? 1 : -1, len = (1 - u) * 100 + 14, t = r.next(); leaf(128 + side * t * len, 14 + u * 222 + t * 26, side * (0.45 + r.range(-0.3, 0.3)), r.range(9, 17), 2, r.range(90, 235)); }
  else for (let k = 0; k < 520; k++) { const a = r.range(0, PI * 2), q = Math.sqrt(r.next()) * (92 + 26 * sin(a * 5 + 1)); leaf(128 + cos(a) * q, 128 + sin(a) * q, r.range(0, PI), r.range(7, 12), r.range(3.6, 5.6), 95 + 150 * r.next()); }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Q.aniso; t.needsUpdate = true; return (made[key] = t);
};
/** A crown of such sprays round the trunk. Every spray is lit as if it were part of a round crown. */
function crown(fir) {
  const P = [], N0 = [], U = [], I = [], r = makeRng('crown'), a = new THREE.Vector3(), b = new THREE.Vector3(), o = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), card = (c, x, y, w, h, light) => { const k = P.length / 3; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(c.x + x.x * s * w + y.x * t * h, c.y + x.y * s * w + y.y * t * h, c.z + x.z * s * w + y.z * t * h); const n = light(P.at(-3), P.at(-2), P.at(-1)); N0.push(n.x, n.y, n.z); U.push((s + 1) / 2, (t + 1) / 2); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  if (fir) for (let tier = 0; tier < 6; tier++) for (let i = 0; i < 4; i++) { const w = (i / 4) * PI * 2 + tier * 0.7, R = 2.9 * (1 - tier / 7), y = 3 + tier * 1.35, c = new THREE.Vector3(cos(w) * R * 0.45, y, sin(w) * R * 0.45); a.set(-sin(w), 0, cos(w)); b.set(-cos(w) * 0.72, 0.7, -sin(w) * 0.72); card(c, a, b, R * 0.8, R * 0.62 + 0.45, (px, py, pz) => o.set(px, 1.1, pz).normalize().clone()); }
  else for (let i = 0; i < 26; i++) { const y = 1 - ((i + 0.5) / 26) * 1.75, q = Math.sqrt(max(0, 1 - y * y)), w = i * 2.39996, c = new THREE.Vector3(cos(w) * q * 2.05, 5.7 + y * 1.75, sin(w) * q * 2.05); o.set(cos(w) * q, y, sin(w) * q); a.crossVectors(abs(o.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : up, o).normalize(); b.crossVectors(o, a); const z = r.range(-0.7, 0.7), a2 = a.clone().applyAxisAngle(o, z).applyAxisAngle(b, r.range(-0.6, 0.6)), b2 = b.clone().applyAxisAngle(o, z).applyAxisAngle(a, r.range(-0.6, 0.6)), k = r.range(1.35, 1.8); card(c, a2, b2, k, k, (px, py, pz) => o.set(px, py - 5.3, pz).normalize().clone()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N0, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}

/** What every pane of glass on this computer shares: how far the ground goes by while the shutter is open (metres, x and z), and the clock. */
const GO = { value: new THREE.Vector2() }, CLOCK = { value: 0 };
/** Soft random patches. One look into a small picture of dice instead of four sums: the whole road, the grass and the clouds are made of this, so it has to be cheap. */
const dice = () => made.dice ??= (() => { const r = makeRng('dice'), t = new THREE.DataTexture(Uint8Array.from({ length: 256 * 256 }, () => r.int(0, 255)), 256, 256, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
const NOISE = 'uniform sampler2D tDice; float ph(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.); } float pn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return textureLod(tDice,(i+f+.5)/256.,0.).r; }';
const taps = () => (Q.fine ? 4 : 2);
/** A lit material that also knows where it is in the world. color, rough, bend: lines of shader. bend may set `slope`, metres of rise in x and z. */
function dress(m, name, tex, { color = '', rough = '', bend = '', head = '', uniforms = {} } = {}) {
  const n = taps(); m.userData.layer = { soil: 4, leaves: 3, wall: 2, curb: 2, line: 2 }[name] ?? 3;
  // The node twin of the six bodies below (render/tsl/photo.js's photoSurface()): the same grain, the same colour, the same roughness.
  if (TSL.usable()) { const uTone = uniforms.uTone?.value ?? new THREE.Vector2(0, 0), uWet = uniforms.uWet?.value ?? 0; return TSL.photoSurface(name, { source: m, grainTex: tex, diceTex: dice(), uClock: TSL.clock(CLOCK), uTone, wet: uWet }); }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tGrain: { value: tex }, tDice: { value: dice() }, uGo: GO, uClock: CLOCK, ...uniforms });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec2 vTr;').replace('#include <begin_vertex>', `#include <begin_vertex>
vec4 wq=vec4(position,1.);
#ifdef USE_INSTANCING
 wq=instanceMatrix*wq;
#endif
vW=(modelMatrix*wq).xyz; vTr=uv;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; varying vec2 vTr; uniform sampler2D tGrain; uniform vec2 uGo; uniform float uClock; ${NOISE} ${head}
vec4 grain(vec2 p, float k){ vec2 u=p*k, dx=dFdx(u), dy=dFdy(u), v=uGo*k*smoothstep(38.,5.,distance(vW,cameraPosition)); if(dot(v,v)<1e-4) return textureGrad(tGrain,u,dx,dy); vec4 s=vec4(0.); for(int i=0;i<${n};i++) s+=textureGrad(tGrain,u+v*((float(i)+.5)/${n}.-.5),dx+v/${n}.,dy); return s/${n}.; } vec4 still(vec2 p, float k){ return texture2D(tGrain,p*k); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 slope=vec3(0.); float gloss=1., px=max(length(dFdx(vW)),length(dFdy(vW))); { ${color} }`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n{ ${rough} }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ ${bend} normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,slope.z,slope.y)); }`);
  }; m.customProgramCacheKey = () => `photo-${name}-${n}`; return m;
}

// ---------- the sky, as bright as a sky is
const SKY = { day: ['#1f5fb4', '#9cc3e6', 0.36, 1, 1], damp: ['#74879b', '#bcc9d4', 0.85, 0.12, 0.8], rain: ['#4b5764', '#8b97a2', 1, 0, 0.55], night: ['#03060f', '#131a30', 0.3, 0, 1] };
function skyMesh(kind) {
  if (TSL.usable()) return TSL.photoSky(kind, SKY[kind], SUN, dice());   // the node twin of the sky below: the same clouds and the same night
  const P = SKY[kind], lin = (c) => ({ value: new THREE.Color(c) }), m = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTop: lin(P[0]), uLow: lin(P[1]), uMuch: { value: P[2] }, uSun: { value: P[3] }, uLit: { value: P[4] }, uNight: { value: kind === 'night' ? 1 : 0 }, uT: { value: 0 }, tDice: { value: dice() }, uAt: { value: SUN } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uTop,uLow,uAt; uniform float uMuch,uSun,uLit,uNight,uT; ${NOISE} float fbm(vec2 p,int n){ float s=0.,a=.5; for(int i=0;i<n;i++){ s+=a*pn(p); p=mat2(1.62,1.18,-1.18,1.62)*p+17.; a*=.5; } return s; }
      void main(){ vec3 v=normalize(vD); float up=max(v.y,0.), s=max(dot(v,uAt),0.); vec3 c=mix(uLow,uTop,1.-exp(-up*3.4)); c=mix(c,vec3(1.,.93,.82)*dot(uLow,vec3(.33))*1.5,exp(-up*13.)*(.25+.55*pow(s,4.))*(1.-uNight)); c+=vec3(1.,.82,.58)*(pow(s,7.)*.13+pow(s,90.)*.5)*uSun;
        vec2 p=v.xz/(up+.16)*.85+uT*.0035; float k=fbm(p*1.25,6), lo=1.-uMuch*.66, d=smoothstep(lo,lo+.22,k)*smoothstep(.015,.2,up), th=fbm(p*1.25+uAt.xz*.16,3)+.055; float lit=clamp(.62+(k-th)*2.6+.2*(1.-d),.25,1.25); vec3 cl=mix(uLow*.62,vec3(1.,.98,.95)*1.22*uLit,lit)*(1.-uNight*.93); c=mix(c,cl,d*.9);
        c+=vec3(1.,.9,.74)*pow(s,5200.)*42.*uSun*(1.-d*.92); if(uNight>.5){ vec2 q=floor(v.xz/(abs(v.y)+.3)*230.); c+=step(.9968,ph(q))*(1.-d)*vec3(.7,.78,1.)*.8*smoothstep(.06,.3,up); c+=vec3(.12,.10,.12)*exp(-up*8.); } gl_FragColor=vec4(c,1.); }` }));
  m.frustumCulled = false; m.renderOrder = 9;   /* last, where nothing stands in front of it: clouds nobody sees cost nothing */
  m.userData.sky = true; m.userData.fog = P[1]; return m;
}
/** What everything mirrors: this sky with its sun, a dark line of trees and stands, barriers, and the ground. Turned once into a picture for every roughness (Surroundings in finish.js). */
function around(sky, kind, ground) {
  const S = new THREE.Scene(), own = [], keep = (g, m) => { const o = new THREE.Mesh(g, m); own.push(g, m); return o; }, flat = (c, k) => { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); m.color.set(c).multiplyScalar(k); return m; }, lit = { day: 1, damp: 0.78, rain: 0.52, night: 0.26 }[kind], dome = new THREE.Mesh(sky.geometry, sky.material); dome.frustumCulled = false; S.add(dome);
  const earth = keep(new THREE.CircleGeometry(700, 40).rotateX(-PI / 2), flat(ground, 0.72 * lit)), road = keep(new THREE.CircleGeometry(22, 32).rotateX(-PI / 2), flat('#44464c', 0.74 * lit)), wall = keep(new THREE.CylinderGeometry(34, 34, 2.4, 48, 1, true), flat('#d8dce4', 0.95 * lit)), stands = keep(new THREE.CylinderGeometry(135, 120, 22, 48, 1, true), flat('#566074', 0.78 * lit)), hedge = keep(new THREE.CylinderGeometry(300, 300, 36, 60, 1, true), flat('#2c3a2c', 0.7 * lit)), haze = keep(new THREE.CylinderGeometry(480, 480, 75, 48, 1, true), flat(SKY[kind][1], 0.92 * lit));
  earth.position.y = -1.2; road.position.y = -1.08; wall.position.y = 0.1; stands.position.y = 8; hedge.position.y = 11; haze.position.y = 26; S.add(earth, road, wall, stands, hedge, haze);
  if (kind === 'day') { const sun = keep(new THREE.SphereGeometry(13, 16, 12), new THREE.MeshBasicMaterial()), halo = keep(new THREE.SphereGeometry(36, 16, 12), flat('#ffe8c4', 4.5)); sun.material.color.setRGB(68, 58, 44); sun.position.copy(SUN).multiplyScalar(650); halo.position.copy(SUN).multiplyScalar(670); S.add(halo, sun); }
  if (kind === 'damp') { const glow = keep(new THREE.SphereGeometry(52, 16, 12), flat('#eef4fb', 2.4)); glow.position.copy(SUN).multiplyScalar(640); S.add(glow); }
  if (kind === 'night') for (let i = 0; i < 16; i++) { const lamp = keep(new THREE.PlaneGeometry(15, 5.5), flat('#fff3dc', 28)); lamp.position.set(sin(i / 16 * PI * 2) * 88, 40 + (i % 3) * 5, cos(i / 16 * PI * 2) * 88); lamp.lookAt(0, 0, 0); S.add(lamp); }
  S.userData.own = own; return S;
}
const LIGHT = { day: ['#cfe0f6', '#77705f', 0.5, '#fff0d6', 4.3, 1.24, 1.06], damp: ['#e2eaf2', '#84867f', 0.7, '#ffffff', 1.15, 1.2, 1.1], rain: ['#cdd6e0', '#74797c', 0.7, '#ffffff', 0.52, 1.38, 1.24], night: ['#8c9cd0', '#3c3b46', 0.42, '#fff1dc', 3.1, 1.15, 1.2] };

// ---------- shade under the tires and chassis, and smoke
const soft = (w, d, k) => [new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), TSL.usable() ? TSL.photoShade({ kind: 'soft', k }) : new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 vU; void main(){ vec2 q=(vU-.5)*2.; float r=length(q*vec2(1.06,.94)), core=smoothstep(.64,.12,r), halo=smoothstep(1.,.14,abs(q.x))*smoothstep(1.,.12,abs(q.y)); gl_FragColor=vec4(0.,0.,0.,clamp(core*.58+halo*.42,0.,1.)*${k}); }` })];
const underCar = (grand) => [new THREE.PlaneGeometry(grand ? 2.46 : 2.58, grand ? 5.96 : 5.46).rotateX(-PI / 2), TSL.usable() ? TSL.photoShade({ kind: 'body', grand }) : new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5,
  vertexShader: 'attribute float lift; varying vec2 vP; varying float vL; void main(){ vP=position.xz; vL=lift; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
  fragmentShader: grand
    ? 'varying vec2 vP; varying float vL; float box(vec2 p,vec2 b,float s){ vec2 d=abs(p)-b; return 1.-smoothstep(-s,s,max(d.x,d.y)); } void main(){ float sp=.22+max(0.,vL)*1.4, fl=box(vP-vec2(0.,-.42),vec2(.78,1.38),sp), ns=box(vP-vec2(0.,1.72),vec2(mix(.28,.12,clamp((vP.y-.8)/1.85,0.,1.)),.92),sp*.85), fw=box(vP-vec2(0.,2.43),vec2(.91,.24),sp*.75)*.72, rw=box(vP-vec2(0.,-2.16),vec2(.53,.36),sp*.8)*.74; float a=max(max(fl*.9,ns*.78),max(fw,rw))*clamp(1.-vL*1.85,.35,1.06); gl_FragColor=vec4(0.,0.,0.,a*.86); }'
    : 'varying vec2 vP; varying float vL; void main(){ float sp=.24+max(0.,vL)*1.4, corner=length(max(abs(vP)-vec2(.76,2.14),0.))-.22, body=1.-smoothstep(-sp,sp,corner), core=1.-smoothstep(-.18,.28,max(abs(vP.x)-.72,abs(vP.y)-1.95)); float a=(body*.56+core*.44)*clamp(1.-vL*1.85,.35,1.06); gl_FragColor=vec4(0.,0.,0.,a*.88); }' })];
/** Smoke as smoke is: uneven, thick in the middle, lighter where the sun gets at it. The same size and strength as the plain kind. */
export const SMOKE = ['attribute vec4 tone; attribute float size; uniform float uH; varying vec4 vT; varying float vS; void main(){ vT=tone; vS=fract(float(gl_VertexID)*.618034); vec4 m=modelViewMatrix*vec4(position,1.); vT.a*=smoothstep(.6,3.,-m.z); gl_PointSize=min(size*uH/max(-m.z,.1)*projectionMatrix[1][1]*.5,360.); gl_Position=projectionMatrix*m; }',
  `varying vec4 vT; varying float vS; ${NOISE} void main(){ vec2 q=(gl_PointCoord-.5)*2.; float a=vS*6.283, d=length(q); vec2 r=mat2(cos(a),-sin(a),sin(a),cos(a))*q; float n=pn(r*2.1+vS*40.)*.6+pn(r*5.3+vS*90.)*.4, k=smoothstep(1.,.15,d+(n-.5)*.75); gl_FragColor=vec4(vT.rgb*(.62+.5*n-.22*q.y),vT.a*k*(.55+.6*n)); }`];

/** Everything the set needs for this look. T: the track, sky: day, damp, rain or night. */
export function photoKit({ T, scene, sky, wet = 0, n, ground = '#6f7f58' }) {
  const kind = T.kind, grand = kind === 'grand', L = LIGHT[sky], heat = new Float32Array(n * 4), rides = [], lum = (c) => { C.set(c); return C.r * 0.3 + C.g * 0.6 + C.b * 0.1; };
  const dome = skyMesh(sky); scene.userData.photo = { exposure: L[6] }; scene.userData.around = around(dome, sky, ground); scene.environmentIntensity = L[5];
  const turning = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 1), glowing = new THREE.InstancedBufferAttribute(new Float32Array(n * 12), 3), clearance = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  const patch = many(scene, ...soft(grand ? 0.68 : 0.56, grand ? 1.02 : 0.92, 0.86), n * 4, false), [cGeo, cMat] = underCar(grand); cGeo.setAttribute('lift', clearance); const chassis = many(scene, cGeo, cMat, n, false); patch.renderOrder = 2; chassis.renderOrder = 2;
  /* lamps: [x, y, z, width, height] in the car, looking back or ahead */
  const { rear: REAR, front: FRONT } = LAMPS[kind], bulb = () => new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const rear = many(scene, new THREE.BoxGeometry(1, 1, 0.02), bulb(), n * REAR.length, false), front = FRONT.length ? many(scene, new THREE.BoxGeometry(1, 1, 0.02), bulb(), n * FRONT.length, false) : null; for (const m of [rear, front]) if (m) for (let i = 0; i < m.count; i++) m.setColorAt(i, C.setRGB(0, 0, 0));
  const dim = sky === 'day' ? 0 : 1, all = [patch, chassis, rear, front].filter(Boolean);
  const kit = {
    dome, light: L, smoke: SMOKE, wheels(geo) { const g = share(geo); g.setAttribute('turning', turning); g.setAttribute('heat', glowing); return [g, wheelMats(kind, true)]; },
    // ---- the ground
    road(m, base, dark) { const a = lum(base), b = lum(dark); m.map = null; m.metalness = 0; m.roughness = 0.92; return dress(m, `road-${wet > 0}`, stones(), { uniforms: { uTone: { value: new THREE.Vector2(a, b) }, uWet: { value: wet } }, head: 'uniform vec2 uTone; uniform float uWet; float rub,pool,marb; vec4 G;', color: `
#ifdef USE_COLOR
 rub=clamp((uTone.x-dot(vColor.rgb,vec3(.3,.6,.1)))/max(uTone.x-uTone.y,.001),0.,1.);
#else
 rub=.12;
#endif
 G=grain(vW.xz,.64); vec4 G2=still(vW.zx+7.3,.18); vec2 P=vW.xz; float lane=vTr.x*46., streak=pn(vec2(lane,vTr.y*.35))*.6+pn(vec2(lane*2.7,vTr.y*.9))*.4; rub*=.52+.78*streak;
        marb=clamp((1.-rub*1.4)*smoothstep(.12,.38,rub)*smoothstep(.64,.82,pn(P*4.4)*.65+G.b*.35),0.,1.);
        vec3 tar=vec3(min(uTone.x,.27))*(uTone.x>.2?vec3(1.03,1.,.94):vec3(1.,1.,1.03));
        float joint=uTone.x>.22?smoothstep(.022,.0,abs(fract(vTr.y*.65)-.5))*(1.-smoothstep(.04,.18,px)):0.;
        float patchy=(pn(P*.045)-.5)*.34+(pn(P*.31)-.5)*.2+(pn(P*1.9)-.5)*.12; tar*=(1.+patchy)*(.60+.74*G.b+.3*(G2.b-.45))*(1.-joint*.36);
        tar=mix(tar,vec3(.018,.018,.021)*(.76+.52*G.b),clamp(rub*.94,0.,.92)); tar=mix(tar,vec3(.014),marb*.7);
        pool=uWet>0.?smoothstep(.62,.68,pn(P*.13)*.58+pn(P*.47+3.)*.34+pn(P*2.1)*.08+uWet*.10-rub*.14)*min(1.,uWet*2.4):0.; tar*=1.-.52*min(1.,uWet*1.5); tar=mix(tar,tar*.45,pool); diffuseColor.rgb=tar;`,
      rough: 'roughnessFactor=mix(mix(.82,.98,G.a),.38+.22*G.a,clamp(rub,0.,1.)); roughnessFactor=mix(roughnessFactor,.96,marb); roughnessFactor=mix(roughnessFactor,.38+.24*G.a,min(1.,uWet*1.5)); roughnessFactor=mix(roughnessFactor,.03,pool);',
      bend: 'float far=1.-smoothstep(.06,.32,px); slope.xy=(G.rg-.502)*1.22*far*(1.-pool)*(1.-.48*clamp(rub,0.,1.)); if(pool>0.){ vec2 w=vW.xz*5.; slope.xy+=pool*(vec2(pn(w+uClock*3.),pn(w.yx-uClock*2.7))-.5)*.035*(uWet+.2); }' }); },
    soil(m) { m.roughness = 1; return dress(m, 'soil', blades(), { head: 'vec4 G; float stony;', color: 'vec2 P=vW.xz; vec3 c=diffuseColor.rgb; stony=smoothstep(.0,.10,(c.r-c.g)/max(c.r,.001)+.02); G=grain(P,.44); vec4 G2=still(P.yx+3.,.09); float mow=(1.-stony)*sin((P.x*.78+P.y*.62)*.52)*.055, rake=stony*sin(vTr.x*26.+pn(P*.4)*2.)*.07; float a=(pn(P*.021)-.5)*.56+(pn(P*.09)-.5)*.4+(pn(P*.6+3.)-.5)*.25+mow+rake; c*=mix(vec3(.62,.66,.52),vec3(.74),stony); c*=(1.+a)*(.46+1.05*G.b+.35*(G2.b-.4)); c=mix(c,c*vec3(1.35,1.1,.6),clamp(.3+(pn(P*.035+9.)-.5)*1.5,0.,.7)*(1.-stony)); diffuseColor.rgb=c;', rough: 'roughnessFactor=mix(.82+.16*G.a,.93+.07*G.a,stony);', bend: 'float far=1.-smoothstep(.08,.45,px); slope.xy=(G.rg-.502)*(1.35+.35*stony)*far;' }); },
    curb(m) { m.roughness = 0.62; return dress(m, 'curb', stones(), { head: 'vec4 G; float worn,scuff,tooth;', color: 'G=grain(vW.xz,.52); tooth=sin(vTr.y*37.699); float n=pn(vW.xz*1.7)*.55+pn(vW.xz*7.)*.45, apex=1.-smoothstep(.05,.82,vTr.x); worn=smoothstep(.48,.74,n+(G.b-.5)*.35+apex*.18); scuff=apex*smoothstep(.36,.68,pn(vec2(vTr.x*4.,vTr.y*2.4)+vW.xz*.18)); diffuseColor.rgb*=(.82+.22*G.b)*(.93+.07*tooth); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.235,.23)*(.65+.6*G.b),worn*.72); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.035,.04),scuff*.78);', rough: 'roughnessFactor=clamp(mix(.34,.88,max(worn,scuff))+(G.a-.5)*.18,.22,.98);', bend: 'slope.xy=(G.rg-.502)*.75+vec2(0.,cos(vTr.y*37.699)*.18)*(1.-smoothstep(.05,.24,px));' }); },
    line(m) { return dress(m, 'line', stones(), { head: 'vec4 G; float worn;', color: 'G=grain(vW.xz,.62); worn=smoothstep(.50,.78,pn(vW.xz*2.3)*.6+pn(vW.xz*11.)*.25+G.b*.22); diffuseColor.rgb*=.74+.2*G.b; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10),worn*.78);', rough: 'roughnessFactor=.48+.42*worn;', bend: 'slope.xy=(G.rg-.502)*.6;' }); },
    wall(m) { return dress(m, 'wall', stones(), { head: 'vec4 G;', color: 'vec2 q=vec2(vW.x+vW.z,vW.y); G=grain(q,.3); float run=pn(vec2(q.x*.9,q.y*.25))*.6+pn(vec2(q.x*4.,q.y*.6))*.4, rub=smoothstep(.65,.18,vW.y-floor(vW.y))*smoothstep(.56,.82,pn(q*1.8)); diffuseColor.rgb*=(.72+.36*G.b)*(1.-.38*smoothstep(.45,.85,run))*(1.-rub*.45); diffuseColor.rgb*=1.-.25*pn(vec2(q.x*.05,2.));', rough: 'roughnessFactor=.58+.36*G.a;' }); },
    leaves(m) { return dress(m, 'leaves', blades(), { head: 'vec4 G;', color: 'vec2 q=vW.xz*.8+vW.y*vec2(.63,.41); G=grain(q,.34); diffuseColor.rgb*=vec3(.66,.68,.58)*(.32+1.3*G.b)*(.8+.4*pn(vW.xz*.6+vW.y));', rough: 'roughnessFactor=.8;', bend: 'slope.xy=(G.rg-.502)*2.4;' }); },
    /** Foliage for a kind of tree: [its shape, its material]. Palms and cactuses keep theirs. */
    tree(fir) { const sprayTex = spray(fir), m = new THREE.MeshStandardMaterial({ map: sprayTex, alphaTest: 0.42, roughness: 0.85, side: THREE.DoubleSide }); if (!TSL.usable()) dress(m, `spray${fir ? '-fir' : ''}`, blades(), { color: 'float cover=clamp((diffuseColor.a-.42)/max(fwidth(diffuseColor.a),.02)+.5,0.,1.); diffuseColor.a=cover; diffuseColor.rgb*=vec3(1.0,1.02,.86)*(.75+.5*pn(vW.xz*.23+vW.y*.4))*(.55+.45*smoothstep(-.6,.7,normalize(vNormal).y));', bend: 'normal=normalize(vNormal);' }); return [crown(fir), TSL.usable() ? TSL.photoLeaf(sprayTex, { diceTex: dice() }) : m]; },
    // ---- the cars
    /** Moves a body on its springs. Gives [roll, pitch, height]: the nose goes down on the brakes and up under power, and the body leans out of a bend. */
    ride(i, b, sp, dt) {
      const R = (rides[i] ??= { x: [0, 0, 0], v: [0, 0, 0] }), lon = b.lon ?? 0, lat = b.lat ?? 0, bump = min(0.2, b.rough ?? 0), want = grand ? [clamp(lat * 0.0065, -0.028, 0.028), clamp(-lon * 0.0062, -0.017, 0.026), -0.012 * min(1, (sp / 80) ** 2)] : [clamp(lat * 0.034, -0.085, 0.085), clamp(-lon * 0.036, -0.036, 0.05), -0.02 * min(1, (sp / 80) ** 2)], k = grand ? 420 : 130, damping = grand ? 26 : 11;
      for (let left = min(dt, 0.1); left > 1e-5; left -= 1 / 120) { const h = min(left, 1 / 120); for (let q = 0; q < 3; q++) { R.v[q] += ((want[q] - R.x[q]) * k - R.v[q] * damping) * h; R.x[q] += R.v[q] * h; } } if (bump) { const t = CLOCK.value; R.v[1] += sin(t * 47 + i) * bump * 0.6 * dt * 60 * 0.05; R.v[2] += sin(t * 39 + i * 2) * bump * 0.4 * dt * 60 * 0.05; } return R.x;
    },
    /** One wheel: q its number, m where it stands (its turning does not matter). */
    wheel(q, m, b, sp, dt, y, x, z) {
      const v = turning.array, front = q % 4 < 2, brake = b.brk ?? 0, spinSp = sp + (!front && (b.skid ?? 0) > 0.35 && (b.thr ?? 0) > 0.55 ? (b.skid ?? 0) * 32 : 0), want = clamp((spinSp - 11) / 25, 0, 1); v[q] = b.lock && front ? 0 : want; heat[q] += (brake > 0.05 ? brake * min(1, sp / 45) * (front ? 1.15 : 0.7) * dt * 1.9 : 0) - heat[q] * dt * (0.55 + sp * 0.006); heat[q] = clamp(heat[q], 0, 1); const h = max(0, heat[q] - 0.24) / 0.76; glowing.setXYZ(q, h * h * 6.2 + h * 1.5, h * h * 2.1, h * h * h * 0.44); N.makeTranslation(x, 0.018, z); return h;
    },
    ground(q, base) { patch.setMatrixAt(q, M.multiplyMatrices(base, N)); },
    chassis(i, base, lift = 0) { clearance.array[i] = lift; N.makeTranslation(0, 0.024, 0); chassis.setMatrixAt(i, M.multiplyMatrices(base, N)); },
    lamps(i, body, b) {
      const stop = clamp(((b.brk ?? 0) - 0.05) / 0.22, 0, 1), regen = grand && !stop && (wet > 0.15 || ((b.thr ?? 1) < 0.12 && (b.speed ?? 0) > 42)) && sin(CLOCK.value * 28 + i * 1.7) > 0 ? 1 : 0, back = grand ? 0.18 + dim * 0.42 + max(stop * 3.6, regen * 2.6) : 0.22 + dim * 0.58 + stop * 3.4;
      REAR.forEach(([x, y, z, w, h], k) => { M.makeScale(w, h, 1).setPosition(x, y, z); rear.setMatrixAt(i * REAR.length + k, M.premultiply(body)); const r = grand && k > 0 && !stop && !dim ? back * 0.35 : back; rear.setColorAt(i * REAR.length + k, C.setRGB(r, r * 0.02, r * 0.012)); });
      FRONT.forEach(([x, y, z, w, h, turn], k) => { M.makeRotationY(turn).scale(new THREE.Vector3(w, h, 1)).setPosition(x, y, z); front.setMatrixAt(i * FRONT.length + k, M.premultiply(body)); const l = 1.25 + dim * 3.4; front.setColorAt(i * FRONT.length + k, C.setRGB(l, l * 0.95, l * 0.82)); });
    },
    hide(i) { chassis.setMatrixAt(i, HIDE); for (let k = 0; k < 4; k++) { patch.setMatrixAt(i * 4 + k, HIDE); } for (let k = 0; k < REAR.length; k++) rear.setMatrixAt(i * REAR.length + k, HIDE); for (let k = 0; k < FRONT.length; k++) front.setMatrixAt(i * FRONT.length + k, HIDE); },
    /** Once a frame, after the cars. */
    update(time) { CLOCK.value = time % 1000; if (dome.material.uniforms) dome.material.uniforms.uT.value = time; else dome.material.userData.tick?.(time); turning.needsUpdate = glowing.needsUpdate = clearance.needsUpdate = true; for (const m of all) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } },
    /** Before a view is drawn. seat: whose view. The shutter is open for a hundredth of a second. */
    before(seat, still) { const k = still ? 0 : 0.01; GO.value.set((seat.vx ?? 0) * k, (seat.vz ?? 0) * k); if (GO.value.length() < 0.06) GO.value.set(0, 0); },
    /** How far sideways a car slides, 0 to 1, from the way it points and the way it goes. */
    slide(b, v) { const sp = v.speed; if (sp < 6) return 0; const a = Math.atan2(b.vx, b.vz) - v.psi; return clamp((abs(Math.atan2(sin(a), cos(a))) - 0.11) / 0.3, 0, 1); },
    /** Everything the venue is made of takes its light from the sky too. Birds keep the light they always had. */
    settle(root) { root.traverse((o) => { for (const m of o.material ? [].concat(o.material) : []) if ((m.defines && 'GLOSS_ONLY' in m.defines) || m.userData?.glossOnly) { delete m.defines?.GLOSS_ONLY; m.userData && (m.userData.glossOnly = false); m.envMapIntensity = L[5]; m.needsUpdate = true; } }); },
    /** What is nearest is drawn first, so that nothing is painted twice. */
    order(root) { root.traverse((o) => { const m = o.material; if (!m?.userData?.layer || m.transparent) return; o.renderOrder = m.userData.layer; }); }, dice: { value: dice() },
    dispose() { GO.value.set(0, 0); for (const o of scene.userData.around?.userData?.own ?? []) o.dispose(); scene.environment = null; delete scene.userData.around; delete scene.userData.photo; },
  };
  void hypot; void T; return kit;
}
