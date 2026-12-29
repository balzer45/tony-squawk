// Tools for sculpting the wonders: shapes made from formulas, merged into a few big meshes, all painted by one material that knows every art style.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLSL, TRIP, patch } from '../psychedelia.js';
import { SKIN_WONDER } from '../skins.js';
import * as TSL from '../tsl/index.js';

/** What a surface is made of. The material below draws each one, then the art style has its say. */
export const K = { plain: 0, bands: 1, glass: 2, water: 3, lava: 4, windows: 5, neon: 6, bone: 7, velvet: 8, ice: 9, gold: 10, wing: 11, checker: 12, rock: 13, dye: 14, lamp: 15, flesh: 16, crust: 17, mirror: 18, bob: 19, ring: 20 };

/** haze: how much of the fog it takes. melt: it dissolves before the camera can touch it, for things that fly low over the road (true), or only right in front of it, for what stands on the road ('near'). */
export function wonderMaterial(haze = 0.5, melt = false) {
  if (TSL.usable()) return TSL.wonder(haze, melt);   // the node twin draws the core styles; a style of skins.js keeps its surface colour, as its sky keeps the poster sky
  const m = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), `wonder${haze}${melt ? `melt${melt}` : ''}`, {
    vertHead: 'attribute vec4 aW; varying vec4 vK; varying vec3 vW; uniform float uTime;',
    vert: /* glsl */`vK=aW; float ph=0.; vec3 org=vec3(0.);
      #ifdef USE_INSTANCING
        ph=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071)*6.283;
      #endif
      int kk=int(aW.z+.5);
      if(kk==11) transformed.y+=abs(position.x)*(.12+.42*sin(uTime*1.7+ph-abs(position.x)*.10));                      // wings beat, tips a little behind
      if(kk==16) transformed+=vec3(sin(uTime*.7+aW.x*.35),.5*sin(uTime*.9+aW.x*.5),cos(uTime*.6+aW.x*.4))*.035*aW.x*aW.x*.1;    // tentacles sway more towards the tip
      if(kk==19) transformed.y+=.22*sin(uTime*2.+ph)*smoothstep(.6,1.6,position.y);
      vec4 wp=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        wp=instanceMatrix*wp;
      #endif
      vW=(modelMatrix*wp).xyz;`,
    fragHead: `varying vec4 vK; varying vec3 vW; ${SKIN_WONDER}`,
    frag: /* glsl */`
      ${melt ? `if(smoothstep(${melt === 'near' ? '3.,6.' : '7.,15.'},length(vW-cameraPosition))<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard;` : ''} float glow=vK.w; int k=int(vK.z+.5); vec2 q=vK.xy; vec3 t=diffuseColor.rgb, c=t; bool own=false;   // own: lights itself, so styles leave it alone
      float far=1.-smoothstep(140.,480.,length(vW-cameraPosition));
      if(k==1){ float b=q.x-uTime*.10; c=mix(ink(floor(b)*.2+.1),ink(floor(b)*.2+.3),.35*fract(b)); }
      else if(k==2){ vec3 p=pane(q); c=ink(p.y+q.x*.01)*(1.25-.6*p.z)*t; c=mix(c,vec3(.004,.003,.01),lead(p.x,.045)); own=true; }
      else if(k==3){ float n=liquid(vec2(q.x*.22,q.y*1.3-uTime*.10),uTime*.8), foam=t.r; c=mix(lin(vec3(.0,.30,.52)),lin(vec3(.10,.86,.86)),smoothstep(.30,.66,n)); c=mix(c,ink(q.y*.12+.55),.16);
        c=mix(c,vec3(1.,1.,.97),smoothstep(.62,.40,noise(vec2(q.x*.9,q.y*5.))+.55-foam*1.15)); }
      else if(k==4){ float n=fbm(vec2(q.x*1.6,q.y*.55+uTime*.45)); c=blaze(.40+.95*n); own=true; }
      else if(k==5){ vec2 g=floor(q), f=abs(fract(q)-.5); float w=step(f.x,.30)*step(f.y,.33), h=hash(g+floor(t.r*40.)); vec3 wall=uStyle==3?mix(SOOT*3.,CHALK*.75,bar(q.y*.25+.6*sin(q.x*.5))):t; float lit=step(.42,h);
        c=mix(wall,mix(vec3(.02,.018,.045),mix(lin(vec3(1.,.80,.42)),ink(h*3.),.55),lit),w*mix(.25,1.,far)); glow+=w*lit*.75*far; own=uStyle!=1||w>.5; }
      else if(k==6||k==20){ if(k==20&&smoothstep(8.,17.,length(vW-cameraPosition))<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard;   // launch rings melt away before they sweep across the picture
        c=ink(q.x+uTime*.025)*1.15; own=true; }
      else if(k==7||k==13){ float n=fbm(q*1.3); c=t*(.62+.62*n); c=mix(c,t*.22,wire(q.x+.9*n,.06)*.6); if(k==13) c=mix(c,ink(floor(q.y*.8+n*1.5)*.2),.42); }
      else if(k==8){ float f=.5+.5*sin(q.x*6.2832+.7*sin(q.y*2.)); c=t*(.20+.95*f*f); own=uStyle!=1; }
      else if(k==9){ float n=noise(q*1.7); vec3 v=normalize(vW-cameraPosition); c=mix(lin(vec3(.16,.42,.95)),lin(vec3(.80,.96,1.)),smoothstep(.1,.95,n*.6+.45*(1.-abs(v.y)))); c=mix(c,ink(n*.8+q.y*.05),.34)*t; }
      else if(k==10){ c=lin(vec3(1.,.68,.17))*(.55+.60*pow(.5+.5*sin(q.x*6.2832),2.)); }
      else if(k==12){ float a=bar(q.x*.5),b=bar(q.y*.5); c=mix(uStyle==3?SOOT:ink(.35)*.30, uStyle==3?CHALK:t, a+b-2.*a*b); own=true; }
      else if(k==14||k==11||k==19){ c=ink(q.x)*t; }
      else if(k==15){ own=true; }
      else if(k==16){ vec2 g=vec2(q.x*1.1,q.y*8.); float d=length(fract(g)-.5); c=mix(ink(.32+q.x*.012),ink(.55),.5+.5*sin(q.x*.5)); c=mix(c,lin(vec3(1.,.86,.70)),smoothstep(.34,.30,d)*step(.5,fract(q.y+.25))); }
      else if(k==17){ vec3 p=pane(q); float hot=.62+.30*sin(uTime*.5+p.y*30.); c=t*(.5+.7*p.y)*(1.1-.5*p.z); float l=lead(p.x,.05); c=mix(c,uStyle==4?ink(p.y):blaze(.42+.35*hot),l*.9); glow+=l*.75; own=true; }
      else if(k==18){ vec2 g=floor(q); vec3 v=normalize(vW-cameraPosition); float h=hash(g), s=.5+.5*sin(h*40.+v.x*7.+v.y*9.+v.z*5.); c=mix(vec3(.16,.15,.22),mix(vec3(1.),ink(h+.2),.65),s*s); vec2 f=abs(fract(q)-.5); c*=1.-.75*step(.44,max(f.x,f.y))*far; glow+=.35*s; own=true; }
      if(!own){
        if(uStyle>7) skinWonder(k,q,far,c,glow);
        else if(uStyle==1){ float w=max(wire(q.x,.09),wire(q.y,.09)); vec3 n=c/(max(c.r,max(c.g,c.b))+.05); if(k==9||k==7||k==13) n=mix(n,ink(floor(q.x+.5)*.2+floor(q.y+.5)*.13),.8); c=mix(VELVET+n*.10,n,w); glow=.15+glow*.4+w*.85; }
        else if(uStyle==2){ float m=step(.5,fract(q.x*.5+.35*sin(q.y*1.7))); c=mix(c*.62,c*1.08,m); c=mix(c,PRESS,wire(q.x*.5+.35*sin(q.y*1.7),.07)*far); }
        else if(uStyle==7){ float n=fbm(q*.55), a=fwidth(n)*1.5+.004; c=mix(c*.70,c*1.06,smoothstep(.45-a,.45+a,n)); glow=min(glow,.3); }
        else if(uStyle==3){ vec3 hotc=uInk[1]; float m=bar(q.x*.5+.6*sin(q.y*.9)); c=k==10||k==8?mix(SOOT,hotc,m*.9+.1):mix(SOOT*1.5,CHALK*.95,m); }
        else if(uStyle==4){ vec3 p=pane(q*.8+3.); c=mix(c,ink(p.y),.35)*(1.2-.5*p.z); c=mix(c,vec3(.004,.003,.01),lead(p.x,.045)*mix(.4,1.,far)); glow=max(glow,.25); }
        else if(uStyle==5){ c=mix(c,ink(fbm(q*.5)*1.6),.30); c+=stars(q*3.,.10)*far*.6; glow=max(glow,.18); }
        else if(uStyle==6){ float n=fbm(q*.9+vec2(0.,uTime*.05)); c=mix(c*.55,blaze(.46+.6*(n-.4)),smoothstep(.55,.70,n)*.7); glow+=smoothstep(.55,.70,n)*.35; }
      }
      diffuseColor.rgb=c;`,
  });
  const base = m.onBeforeCompile;   // giants stand clear of the haze, or they would be grey shapes
  m.onBeforeCompile = (sh) => { base(sh); sh.vertexShader = sh.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>\n#ifdef USE_FOG\n vFogDepth*=${haze.toFixed(2)};\n#endif`); };
  return m;
}

/** Light you can see through. mode 0: a beam fading along v. 1: aurora. 2: a glass bubble. 3: a whirl of fire. 4: a soft sheet of spray. */
export function veil(mode, { hue = 0, power = 1 } = {}) {
  if (TSL.usable()) return TSL.veil(mode, { hue, power });
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: mode === 2 ? THREE.NormalBlending : THREE.AdditiveBlending, uniforms: { ...TRIP, uHue: { value: hue }, uPow: { value: power } },
    vertexShader: 'varying vec2 vU; varying vec3 vN,vV; varying float vFar; uniform float uTime; void main(){ vU=uv; vec3 p=position; ' + (mode === 1 ? 'p.xz+=vec2(sin(uv.x*9.+uTime*.22),cos(uv.x*7.-uTime*.18))*14.*(.4+uv.y); ' : mode === 3 ? 'float a=uTime*.5+p.y*.05; p.xz+=vec2(sin(a),cos(a*.8))*p.y*.10; ' : '') + 'vec4 w=modelMatrix*vec4(p,1.); vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); vFar=length(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',   // vFar: a sheet the camera flies through thins out first, or it would wash over the whole picture for a blink
    fragmentShader: `${GLSL} varying vec2 vU; varying vec3 vN,vV; varying float vFar; uniform float uHue,uPow; void main(){ vec3 c=ink(uHue+uTime*.01); float a=1.; float f=abs(dot(normalize(vN),normalize(vV)));
      ${['a=pow(1.-vU.y,1.4)*smoothstep(0.,.75,f)*.5;', 'float n=fbm(vec2(vU.x*13.,uTime*.05)), r=.55+.45*noise(vec2(vU.x*70.,uTime*.25)); a=smoothstep(0.,.12,vU.y)*pow(1.-vU.y,1.6)*smoothstep(.28,.62,n)*r*smoothstep(0.,.1,vU.x)*smoothstep(1.,.9,vU.x)*.95; c=mix(ink(uHue+.05),ink(uHue+.45),smoothstep(.05,.7,vU.y+n*.2));', 'float r=pow(1.-f,2.4); c=mix(vec3(.80,.92,1.),ink(uHue+vU.y*.5),.35); a=.07+.75*r;', 'float n=fbm(vec2(vU.x*6.+vU.y*5.-uTime*.55,vU.y*4.-uTime*.35)); a=smoothstep(.36,.62,n)*smoothstep(0.,.05,vU.y)*smoothstep(1.,.55,vU.y)*smoothstep(.05,.8,f)*.75; c=blaze(.30+.62*n);', 'float n=noise(vec2(vU.x*9.,vU.y*5.+uTime*.8)); a=smoothstep(.25,.75,n)*pow(1.-vU.y,1.5)*smoothstep(.05,.9,f)*.6; c=mix(vec3(.8,.96,1.),ink(uHue+.5),.35);'][mode]}
      if(uStyle==3) c=mix(c,vec3(dot(c,vec3(.33))),.8); gl_FragColor=vec4(c*uPow,clamp(a,0.,1.)*smoothstep(3.,16.,vFar)); }`,
  });
}

const col = new THREE.Color(), V = (p) => new THREE.Vector3(...p), UP = new THREE.Vector3(0, 1, 0);
export class Sculpt {
  constructor() { this.parts = []; }
  /** Take any three.js geometry. o: at, rot, scale, color, glow, and su/sv to stretch its pattern. */
  put(g, kind, { at = [0, 0, 0], rot = [0, 0, 0], scale = 1, color = 0xffffff, glow = 0.12, su = 1, sv = 1, u0 = 0 } = {}) {
    if (rot.some(Boolean) || scale !== 1 || at.some(Boolean)) g.applyMatrix4(new THREE.Matrix4().compose(V(at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V([].concat(scale, scale, scale).slice(0, 3))));
    const n = g.attributes.position.count, w = new Float32Array(n * 4), c = new Float32Array(n * 3), uv = g.attributes.uv; col.set(color);
    for (let i = 0; i < n; i++) { w.set([u0 + (uv ? uv.getX(i) : 0) * su, (uv ? uv.getY(i) : 0) * sv, kind, glow], i * 4); c.set([col.r, col.g, col.b], i * 3); }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); g.morphAttributes = {};
    g.setAttribute('aW', new THREE.BufferAttribute(w, 4)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i)); g.clearGroups(); this.parts.push(g); return this;
  }
  /** A skin over a grid. fn(u, v) gives [x, y, z], or [x, y, z, shade] to tint a point (shade 0..1 becomes the red of its colour, which water reads as foam). */
  sheet(nu, nv, fn, kind, { su = 1, sv = 1, flat = false, ...o } = {}) {
    const p = [], uv = [], idx = [], shade = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = fn(i / nu, j / nv); p.push(q[0], q[1], q[2]); shade.push(q[3]); uv.push((i / nu) * su, (j / nv) * sv); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); if (flat) g = g.toNonIndexed(); g.computeVertexNormals(); this.put(g, kind, o);
    if (shade.some((x) => x !== undefined)) { const c = g.attributes.color; shade.forEach((x, i) => c.setX(i, x ?? 0)); } return this;
  }
  /** A pipe along points. r: a number or fn(0..1). Pattern u is metres along divided by per. */
  tube(pts, r, kind, { seg = 8, closed = false, per = 1, sv = 1, ...o } = {}) {
    const P = pts.map(V), n = P.length, R = typeof r === 'function' ? r : () => r, T = P.map((_, i) => { const a = P[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]; return b.clone().sub(a).normalize(); });
    let N = new THREE.Vector3().crossVectors(T[0], Math.abs(T[0].y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP).normalize(); const rings = [], len = [0];
    for (let i = 0; i < n; i++) { N = N.clone().addScaledVector(T[i], -N.dot(T[i])).normalize(); rings.push([N, new THREE.Vector3().crossVectors(T[i], N)]); if (i) len.push(len[i - 1] + P[i].distanceTo(P[i - 1])); }
    const m = closed ? n : n - 1, total = len.at(-1) || 1; this.sheet(m, seg, (u, v) => { const f = Math.round(u * m), i = f % n, a = v * Math.PI * 2, [x, y] = rings[i], w = R(f / m); return P[i].clone().addScaledVector(x, Math.cos(a) * w).addScaledVector(y, Math.sin(a) * w).toArray(); }, kind, { su: total / per, sv, ...o }); return this;
  }
  box(w, h, d, at, kind, o = {}) { return this.put(new THREE.BoxGeometry(w, h, d), kind, { at, ...o }); }
  ball(r, at, kind, o = {}) { return this.put(new THREE.SphereGeometry(r, o.seg ?? 18, o.rows ?? 12), kind, { at, ...o }); }
  cone(r0, r1, h, at, kind, o = {}) { return this.put(new THREE.CylinderGeometry(r1, r0, h, o.seg ?? 12, o.rows ?? 1).translate(0, h / 2, 0), kind, { at, ...o }); }
  lathe(pts, at, kind, o = {}) { return this.put(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), o.seg ?? 28), kind, { at, ...o }); }
  ring(R, r, at, kind, o = {}) { return this.put(new THREE.TorusGeometry(R, r, o.seg ?? 8, o.rows ?? 64), kind, { at, ...o }); }
  geometry() { const g = mergeGeometries(this.parts); this.parts.forEach((p) => p.dispose()); this.parts = []; g.computeBoundingSphere(); return g; }
  mesh(mat) { const m = new THREE.Mesh(this.geometry(), mat); return m; }
  instanced(mat, n) { const m = new THREE.InstancedMesh(this.geometry(), mat, n); m.frustumCulled = false; return m; }
}

const m4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), eul = new THREE.Euler();
/** Place one copy. turn is about the vertical; pitch and roll follow. */
export const setAt = (im, i, [x, y, z], turn = 0, s = 1, pitch = 0, roll = 0) => { im.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y, z), quat.setFromEuler(eul.set(pitch, turn, roll, 'YXZ')), new THREE.Vector3(s, s, s))); };
/** A tongue of flame standing on y = 0. */
export const flameShape = (r, h) => new THREE.LatheGeometry([[0.5, 0], [0.9, 0.08], [1, 0.2], [0.86, 0.4], [0.6, 0.62], [0.3, 0.84], [0.02, 1]].map(([x, y]) => new THREE.Vector2(x * r, y * h)), 14);

/** The flamingo itself, as architecture. Stands on y = 0 facing +z, about 100 tall before scaling. Returns where the wings join. */
export function statue(S, { kind = K.dye, color = 0xffffff, leg = K.dye, tail = true, oneLeg = false, glow = 0.15 } = {}) {
  const o = { kind, color, glow };
  S.sheet(26, 18, (u, v) => { const a = u * Math.PI, b = v * Math.PI * 2, w = Math.sin(a) ** 0.8, z = Math.cos(a); return [15 * w * Math.cos(b), 49 + 14 * w * Math.sin(b) - z * z * 3 - (z < 0 ? z * 7 : 0), z * 27]; }, kind, { ...o, su: 5, sv: 3 });
  const neck = Array.from({ length: 30 }, (_, i) => { const t = i / 29; return [0, 54 + 40 * t + 5 * Math.sin(t * Math.PI), 21 + 15 * Math.sin(t * Math.PI * 1.02) - 17 * Math.sin(t * Math.PI * 2) * 0.55 * t - 10 * t]; });
  S.tube(neck, (t) => 7.5 - 4 * t ** 0.6, kind, { ...o, seg: 14, per: 9, sv: 2 }); const [, hy, hz] = neck.at(-1);
  S.ball(6.2, [0, hy + 1, hz + 1.5], kind, { ...o, scale: [0.9, 0.9, 1.15], su: 2, sv: 1, at: [0, hy + 1, hz + 1.5] });
  S.tube([[0, hy + 0.6, hz + 6], [0, hy + 0.4, hz + 11], [0, hy - 1.6, hz + 15], [0, hy - 5.6, hz + 17]], (t) => 3.7 * (1 - t) ** 0.55 + 0.2, K.plain, { seg: 10, color: 0xfff0d0, per: 6, glow }); S.tube([[0, hy - 1.2, hz + 14.6], [0, hy - 3.6, hz + 16.4], [0, hy - 7.4, hz + 17]], (t) => 2.7 * (1 - t) ** 0.6 + 0.1, K.plain, { seg: 10, color: 0x18141f, per: 6 });
  for (const x of [-1, 1]) { S.ball(1.35, [x * 5, hy + 2.4, hz + 4.4], K.lamp, { color: 0xffe14d, glow: 0.7 }); S.ball(0.75, [x * 5.7, hy + 2.5, hz + 5], K.plain, { color: 0x0a0810 }); }
  for (const x of [-1, 1]) { const up = oneLeg && x > 0; S.tube(up ? [[x * 6, 40, 2], [x * 6, 28, 13], [x * 6, 25, -2], [x * 6, 20, -4]] : [[x * 6, 40, 0], [x * 6, 21, -4], [x * 6, 2, 1]], (t) => 2.3 - 0.8 * t + (Math.abs(t - 0.5) < 0.12 ? 0.7 : 0), leg, { color, seg: 9, per: 6, u0: 0.35, glow }); if (!up) S.put(new THREE.ConeGeometry(6, 3, 3).rotateY(Math.PI), leg, { at: [x * 6, 1.5, 4], u0: 0.35, glow, color }); }
  if (tail) for (let i = -3; i <= 3; i++) S.tube([[i * 1.5, 54, -23], [i * 3.4, 60 - Math.abs(i), -34], [i * 5, 62 - Math.abs(i) * 2.5, -43]], (t) => 3 * Math.sin((t * 0.9 + 0.1) * Math.PI) + 0.3, kind, { ...o, seg: 7, per: 9 });
  return { shoulder: [13, 56, 8], head: [0, hy, hz] };
}
/** A wing hanging from its shoulder at the origin, pointing along +x. */
export function wing(S, len, kind = K.dye, o = {}) { for (let i = 0; i < 8; i++) { const a = -0.15 - i * 0.16, l = len * (1 - i * 0.075); S.tube([[0, 0, -i * 0.05 * len], [Math.cos(a) * l * 0.5, Math.sin(a) * l * 0.42 + len * 0.06, -i * 0.055 * len], [Math.cos(a) * l, Math.sin(a) * l, -i * 0.06 * len]], (t) => len * (0.075 * Math.sin((t * 0.85 + 0.15) * Math.PI) + 0.008), kind, { seg: 6, per: 6, u0: i * 0.06, ...o }); } }
