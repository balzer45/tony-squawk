// What the resort is made of: brick, boards, cut stone, plaster, rock, shingles, planks, asphalt. Drawn once as small tiles with their own bumps and gloss, and laid over everything by where it stands in the world,
// so no house needs corners unwrapped. And a sky like the one over southern California.
import * as THREE from 'three';
import { shine, SUN } from '../render/finish.js';
import { yule } from '../core/season.js';
import * as TSL from '../render/tsl/index.js';

/** The materials, in the order of the tiles. Each: metres a tile covers. */
export const KIND = { paint: 0, brick: 1, boards: 2, stone: 3, plaster: 4, rock: 5, shingle: 6, planks: 7, leaf: 8, asphalt: 9, pavers: 10, slabs: 11, grass: 12, panel: 13, dirt: 14, thatch: 15, glass: 16, metal: 17, water: 18 };
const SPAN = [4, 3.2, 3.2, 7, 5, 15, 4.4, 3.6, 3.5, 6, 3.4, 9.6, 5, 6, 7, 3], N = 256, LAYERS = 16;
const hyp = Math.hypot, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Noise that repeats at the edges of a tile. */
const LAT = (() => { let s = 12345; return Float32Array.from({ length: 4096 }, () => (s = (s * 16807) % 2147483647) / 2147483647); })();
const lat = (i, j, k) => LAT[(i * 73 + j * 179 + k * 311) & 4095];
const noise = (x, y, p, k = 0) => { x *= p; y *= p; const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), w = (q) => (q >= 0 && q < p ? q : ((q % p) + p) % p); return mix(mix(lat(w(i), w(j), k), lat(w(i + 1), w(j), k), u), mix(lat(w(i), w(j + 1), k), lat(w(i + 1), w(j + 1), k), u), v); };
const fbm = (x, y, p, k = 0, o = 4) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y, p, k + i * 7); t += a; a *= 0.5; p *= 2; } return s / t; };
/** Bricks in a running bond: how deep in the joint, and which brick. */
const bond = (x, y, nx, ny, gap, shift = 0.5) => { const r = Math.floor(y * ny), u = x * nx + (r % 2) * shift, c = Math.floor(u), fx = u - c, fy = y * ny - r, d = Math.min(Math.min(fx, 1 - fx) / nx, Math.min(fy, 1 - fy) / ny); return [step(gap * 0.4, gap, d), lat(((c % nx) + nx) % nx, r, 5), fx, fy]; };
/** Each tile: (x, y in 0..1) => [height, shade around 1, gloss 0..1, joint 0..1]. */
const TILE = [
  (x, y) => { const n = fbm(x, y, 6); return [n * 0.04, 0.97 + n * 0.06, 0.3, 0]; },
  (x, y) => { const [b, r] = bond(x, y, 8, 24, 0.0042), n = fbm(x, y, 20, 3); return [b * 0.7 + n * 0.16, (0.8 + r * 0.36) * (0.9 + n * 0.2), 0.08, 1 - b]; },
  (x, y) => { const f = (y * 16) % 1, n = noise(x, y, 4) * 0.4 + noise(x * 1, y, 64, 9) * 0.2; return [(1 - f) * 0.6 + n * 0.04, (0.94 + n * 0.1) * (f > 0.9 ? 0.62 : 1), 0.22, 0]; },
  (x, y) => { const [b, r, u, v] = bond(x, y, 6, 10, 0.007, 0.37), n = fbm(x, y, 12, 4); return [b * 0.6 + n * 0.34 + (u - 0.5) * (r - 0.5) * 0.12 + (v - 0.5) * 0.02, (0.76 + r * 0.42) * (0.84 + n * 0.32), 0.06, (1 - b) * 0.7]; },
  (x, y) => { const n = fbm(x, y, 40, 2, 3), m = fbm(x, y, 3, 8); return [n * 0.22, 0.93 + m * 0.12 + n * 0.02, 0.05, 0]; },
  (x, y) => { const a = fbm(x, y, 4, 1, 5), r = Math.abs(fbm(x, y, 5, 40, 4) - 0.5) * 2, l = fbm(x * 1, (y * 1) % 1, 9, 21, 4), c = step(0.0, 0.16, r); return [a * 1.5 + c * 0.5 + l * 0.35, (0.62 + a * 0.5 + l * 0.26) * (0.72 + 0.28 * c), 0.04, 0]; },
  (x, y) => { const r = Math.floor(y * 14), u = x * 11 + (r % 2) * 0.5 + lat(r, 3, 9) * 0.2, c = Math.floor(u), f = (y * 14) % 1, q = lat(((c % 11) + 11) % 11, r, 14), g = Math.min(u - c, 1 - u + c); return [(1 - f) * 0.7 + step(0, 0.05, g) * 0.24, (0.72 + q * 0.46) * (f > 0.88 ? 0.55 : 1) * (g < 0.04 ? 0.7 : 1), 0.1, 0]; },
  (x, y) => { const u = x * 10, c = Math.floor(u), f = u - c, q = lat(c, 1, 17), g = step(0.0, 0.06, Math.min(f, 1 - f)), w = noise(x + q, y * 0.5 + q, 30, 6) * 0.5 + fbm(x, y * 1, 5, 11) * 0.5, e = noise(x, y, 80, c) * 0.3; return [g * 0.6 + w * 0.12, (0.78 + q * 0.3 + w * 0.16 - e * 0.1) * (0.45 + 0.55 * g), 0.12, 0]; },
  (x, y) => { const a = noise(x, y, 26, 1), b = noise(x, y, 44, 5), c = fbm(x, y, 7, 9); return [a * 0.9 + b * 0.6, 0.42 + a * 0.5 + b * 0.32 + c * 0.24, 0.16, 0]; },
  (x, y) => { const a = noise(x, y, 100, 2), b = noise(x, y, 128, 6), m = fbm(x, y, 3, 13); return [a * 0.32 + b * 0.2, 0.82 + (a - 0.5) * 0.3 + (b > 0.86 ? 0.22 : 0) + m * 0.16, 0.06, 0]; },
  (x, y) => { const h = Math.floor(x * 8) + Math.floor(y * 8), a = h % 2 ? [x * 16, y * 8] : [x * 8, y * 16], i = Math.floor(a[0]), j = Math.floor(a[1]), fx = a[0] - i, fy = a[1] - j, w = h % 2 ? [2, 1] : [1, 2], d = Math.min(Math.min(fx, 1 - fx) * (h % 2 ? 0.5 : 1), Math.min(fy, 1 - fy) * (h % 2 ? 1 : 0.5)), b = step(0.02, 0.07, d), r = lat(i, j, 23 + w[0]), n = fbm(x, y, 24, 3); return [b * 0.5 + n * 0.12, (0.76 + r * 0.4) * (0.9 + n * 0.2), 0.14, 1 - b]; },
  (x, y) => { const f = Math.min((x * 3) % 1, 1 - ((x * 3) % 1), (y * 3) % 1, 1 - ((y * 3) % 1)), b = step(0.006, 0.02, f), r = lat(Math.floor(x * 3), Math.floor(y * 3), 31), n = fbm(x, y, 5, 3, 5), e = noise(x, y, 120, 4); return [b * 0.4 + e * 0.1, (0.9 + r * 0.08 + (n - 0.5) * 0.24 + (e - 0.5) * 0.08) * (0.8 + 0.2 * b), 0.1, 0]; },
  (x, y) => { const a = noise(x, y, 90, 1), b = noise(x, y, 60, 7), c = fbm(x, y, 5, 3); return [a * 0.7 + b * 0.4, 0.5 + a * 0.42 + b * 0.2 + c * 0.32, 0.05, 0]; },
  (x, y) => { const f = Math.min((x * 4) % 1, 1 - ((x * 4) % 1), (y * 2) % 1, 1 - ((y * 2) % 1)), b = step(0.004, 0.016, f), n = fbm(x, y, 4, 5); return [b * 0.3, (0.95 + n * 0.08) * (0.7 + 0.3 * b), 0.55, 0]; },
  (x, y) => { const a = fbm(x, y, 9, 2, 5), b = noise(x, y, 110, 3); return [a * 0.6 + b * 0.2, 0.74 + a * 0.44 + (b - 0.5) * 0.16, 0.03, 0]; },
  (x, y) => { const a = noise(x, y * 0.25, 128, 3), b = noise(x, y * 0.5, 64, 6), f = (y * 5 + noise(x, 0.5, 24, 2) * 0.35) % 1; return [a * 0.6 + (1 - f) * 0.5, (0.6 + a * 0.4 + b * 0.24) * (f > 0.86 ? 0.6 : 1), 0.04, 0]; },
];
const BUMP = [0.4, 1.3, 1.1, 1.8, 0.9, 5, 1.6, 1.3, 2.2, 1.1, 1.1, 0.9, 1.8, 0.7, 1.6, 1.8];
let tiles = null;
/** All tiles in one stack: shade, slope across, slope up, gloss and joint in one. */
function stack() {
  if (tiles) return tiles; const D = new Uint8Array(N * N * 4 * LAYERS), h = new Float32Array(N * N), s = new Float32Array(N * N), g = new Float32Array(N * N);
  for (let k = 0; k < LAYERS; k++) { const f = TILE[k]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const [a, b, c, d] = f((i + 0.5) / N, (j + 0.5) / N), o = j * N + i; h[o] = a; s[o] = b; g[o] = d > 0.5 ? 0.5 + d * 0.5 : c * 0.5; }
    const e = BUMP[k] * 1.6; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * N + i, q = (k * N * N + o) * 4, dx = (h[j * N + ((i + N - 1) % N)] - h[j * N + ((i + 1) % N)]) * e, dy = (h[((j + N - 1) % N) * N + i] - h[((j + 1) % N) * N + i]) * e; D[q] = clamp(s[o] * 0.6) * 255; D[q + 1] = clamp(dx * 0.5 + 0.5) * 255; D[q + 2] = clamp(dy * 0.5 + 0.5) * 255; D[q + 3] = g[o] * 255; } }
  tiles = new THREE.DataArrayTexture(D, N, N, LAYERS); Object.assign(tiles, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true }); return tiles;
}
const CLOCK = { value: 0 }, FROST = { value: 0 }; /** How dark it is, 0..1: windows light up by it. */ export const NIGHT = { value: 0 };
/** The pictures of light on the castle during the fireworks. */
export const CASTLE_LIGHT = { at: { value: new THREE.Vector3(4 * 1.6, -78.5 * 1.6, 46) }, on: { value: 0 }, t: { value: 0 }, a: { value: new THREE.Color('#4a8aff') }, b: { value: new THREE.Color('#ff5ab0') } };
export const wind = (t) => { CLOCK.value = t; };
/** Leaves right in front of the camera thin out, so no branch ever hides you or the path. */
export const PART = 'if(length(vViewPosition)<6.5&&smoothstep(2.6,6.5,length(vViewPosition))<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard;';
/** The same for anything else that may come between you and the camera: guests, bands, carts, trunks. */
export function thin(mat) { if (mat.isNodeMaterial) return TSL.thin(mat); const was = mat.onBeforeCompile, key = mat.customProgramCacheKey?.bind(mat); mat.onBeforeCompile = (s, r) => { was?.call(mat, s, r); s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>\n${PART}`); }; mat.customProgramCacheKey = () => `${key?.() ?? ''}/thin`; return mat; }
/** Lays the tiles over a lit material. The geometry says what each part is made of: aKind, a number from KIND, per corner or per copy. kind: one for all instead. round: shapes with bent sides. */
export function real(mat, { kind = null, round = false, frost = 1, part = false } = {}) {
  const T = stack();
  if (TSL.usable()) {   // the node twin reads the same stack of pictures, a tile by the kind its own corner carries
    TSL.realTiles(T); TSL.realFrost(yule() ? 1 : 0); TSL.realClock(CLOCK, NIGHT, CASTLE_LIGHT);
    const m = TSL.real({ kind, round, frost, part, flat: mat.flatShading }); m.color = mat.color; m.envMap = mat.envMap; m.envMapIntensity = mat.envMapIntensity; m.side = mat.side ?? m.side;
    // Coplanar paving relies on the same depth bias and vertex colours as the original material.
    m.vertexColors = mat.vertexColors; m.polygonOffset = mat.polygonOffset; m.polygonOffsetFactor = mat.polygonOffsetFactor; m.polygonOffsetUnits = mat.polygonOffsetUnits; return m;
  }
  mat.customProgramCacheKey = () => `real/${kind}/${round}/${frost}/${part}`;
  mat.onBeforeCompile = (s) => {
    s.uniforms.tTiles = { value: T }; s.uniforms.uSpan = { value: SPAN }; s.uniforms.uNow = CLOCK; FROST.value = yule() ? 1 : 0; s.uniforms.uFrost = FROST; s.uniforms.uNight = NIGHT; s.uniforms.uCast = CASTLE_LIGHT.at; s.uniforms.uCastOn = CASTLE_LIGHT.on; s.uniforms.uCastT = CASTLE_LIGHT.t; s.uniforms.uCastA = CASTLE_LIGHT.a; s.uniforms.uCastB = CASTLE_LIGHT.b;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${kind === null ? 'attribute float aKind;' : ''} varying vec3 vAt, vUp; flat varying float vKind; uniform float uNow;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vKind=${kind === null ? 'aKind' : `${kind}.`}; { vec4 q=vec4(transformed,1.); vec3 n=normal;
        #ifdef USE_INSTANCING
          q=instanceMatrix*q; mat3 im=mat3(instanceMatrix); n/=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])); n=im*n;
        #endif
        vAt=(modelMatrix*q).xyz; vUp=normalize(mat3(modelMatrix)*n); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n precision highp sampler2DArray; uniform sampler2DArray tTiles; uniform float uSpan[16], uNow, uFrost, uNight, uCastOn, uCastT; uniform vec3 uCast, uCastA, uCastB; varying vec3 vAt, vUp; flat varying float vKind; vec3 rT, rB; vec4 rTile; float rGloss; int rK;
      float rh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float rn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(rh(i),rh(i+vec2(1.,0.)),f.x),mix(rh(i+vec2(0.,1.)),rh(i+1.),f.x),f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        rK=int(vKind+.5); ${part ? '' : 'if(rK==8)'}{ ${PART} } vec3 rN=normalize(vUp), rA=abs(rN); rTile=vec4(.6,.5,.5,.1); rT=vec3(1.,0.,0.); rB=vec3(0.,1.,0.);
        #ifdef FLAT_SHADED
          rN=normalize(cross(dFdx(vAt),dFdy(vAt))); rA=abs(rN);
        #endif
        { vec2 q; if(rA.y>.72){ q=vAt.xz; rT=vec3(1.,0.,0.); rB=vec3(0.,0.,1.); } else { ${round ? 'if(true)' : 'if(rK==5)'}{ if(rA.x>rA.z){ rT=vec3(0.,0.,1.); q=vec2(vAt.z,vAt.y); } else { rT=vec3(1.,0.,0.); q=vec2(vAt.x,vAt.y); } } else { rT=normalize(vec3(rN.z,0.,-rN.x)); q=vec2(dot(vAt.xz,rT.xz),vAt.y); } rB=normalize(cross(rN,rT)); if(rB.y<0.) rB=-rB; }
          if(rK<16){ float sp=uSpan[rK]; vec2 u=q/sp; rTile=texture(tTiles,vec3(u,float(rK)));
            if(rK==5||rK==8||rK==12||rK==14||rK==9||rK==4){ vec4 b=texture(tTiles,vec3(u.yx*.31+.37,float(rK))); rTile=mix(rTile,b,rK==5?.5:.34); }   // a second, larger layer, so nothing repeats like wallpaper
            float joint=step(.5,rTile.a)*(rTile.a-.5)*2.; rGloss=rTile.a<.5?rTile.a*2.:.04; diffuseColor.rgb*=rTile.r*1.6667; vec3 mortar=vec3(.42,.39,.35); diffuseColor.rgb=mix(diffuseColor.rgb,mortar*(.4+.9*dot(diffuseColor.rgb,vec3(.33))/.3),joint*.42*(1.-smoothstep(14.,60.,length(vViewPosition)))); }
          float big=rn(vAt.xz*.11+vAt.y*.07)*.6+rn(vAt.xz*.43+vAt.y*.31)*.4; diffuseColor.rgb*=.9+.2*big;   // sun, rain and years
          if(rA.y<.6&&rK!=8&&rK!=16) diffuseColor.rgb*=mix(.74,1.,smoothstep(0.,1.5,vAt.y+big*.5));
          if(rK==16){ rGloss=.95; float cur=smoothstep(.35,.75,rn(floor(vAt.xz*.31)+floor(vAt.y*.2))); diffuseColor.rgb=mix(vec3(.018,.022,.028),vec3(.11,.095,.075),cur*.5); } else if(rK==18){ rGloss=.97; float dep=rn(vAt.xz*.06); diffuseColor.rgb*=.8+.4*dep; } else if(rK==17) rGloss=.72; else if(rK==0) rGloss=.42;
          float cold=uFrost*step(vAt.x,3000.)*${frost.toFixed(2)}*smoothstep(.55,.85,rN.y)*smoothstep(.40,.62,rn(vAt.xz*.55)*.55+rn(vAt.xz*2.3)*.3+rn(vAt.xz*9.)*.15); if(rK!=16&&rK!=17&&rK!=18&&rK!=8){ diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.88,.96),cold*.9); rGloss*=1.-cold*.6; }
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if(rK==16&&uNight>.01){ float w=rh(floor(vAt.xz*.4)+floor(vAt.y*.28)*7.3); totalEmissiveRadiance+=mix(vec3(1.,.62,.27),vec3(1.,.8,.52),rh(vec2(w,3.1)))*step(.4,w)*(.35+.4*w)*uNight*(.8+.2*rn(vAt.xy*3.+vAt.z)); }
        if(uCastOn>.01&&abs(vUp.y)<.75){ float d=length(vAt.xz-uCast.xy); if(d<uCast.z&&vAt.y<45.){ vec2 q=vec2(atan(vAt.x-uCast.x,vAt.z-uCast.y)*9.,vAt.y*.34); float k=mod(floor(uCastT/9.),3.), f; if(k<.5) f=.5+.5*sin(q.y*2.+sin(q.x*.9+uCastT)*1.8-uCastT*2.4); else if(k<1.5) f=smoothstep(.35,.6,rn(q*1.1+vec2(uCastT*.5,-uCastT*.9))); else f=step(.5,fract(q.x*.28+q.y*.22-uCastT*.25)); totalEmissiveRadiance+=mix(uCastA,uCastB,f)*(.25+.75*f)*uCastOn*.55*(1.-smoothstep(uCast.z*.7,uCast.z,d))*(rTile.r*1.2); } }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(1.,.08,rGloss);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n if(rK<16){ vec2 e=(rTile.gb-.5)*2.; vec3 wn=inverseTransformDirection(normal,viewMatrix); normal=normalize((viewMatrix*vec4(normalize(wn+rT*e.x+rB*e.y),0.)).xyz); }
        else if(rK==18){ vec2 p=vAt.xz, a=vec2(uNow*.5,uNow*.32), e=vec2(.09,0.); float fade=1./(1.+length(vViewPosition)*.02);
          #define RIP(q) (rn((q)*.7+a)*.5+rn((q)*1.9-a*1.3)*.28+rn((q)*5.1+a.yx*2.)*.12)
          float h0=RIP(p); vec2 g=vec2(RIP(p+e.xy)-h0,RIP(p+e.yx)-h0)*1.5*fade; normal=normalize((viewMatrix*vec4(normalize(vec3(-g.x,1.,-g.y)),0.)).xyz); }`);
  }; return mat;
}
export const stuff = (o = {}, k) => real(shine(new THREE.MeshStandardMaterial({ color: '#ffffff', ...o }), 0.9), k);

/** A clear winter afternoon: deep blue overhead, pale at the horizon, and a few high clouds that drift. */
export function realSky(mesh) {
  mesh.material.dispose();
  if (TSL.usable()) { const n = TSL.realSky(SUN, CLOCK, NIGHT); mesh.material = n.m; mesh.onBeforeRender = () => n.sync(); return; }
  mesh.material = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uNow: CLOCK, uNight: NIGHT, uSun: { value: SUN } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w; }',
    fragmentShader: `varying vec3 vD; uniform float uNow, uNight; uniform vec3 uSun; float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); } float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y); }
      float f(vec2 p){ float s=0., a=.5; for(int i=0;i<6;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
      void main(){ vec3 v=normalize(vD); float up=max(v.y,0.), s=max(dot(v,uSun),0.); vec3 c=mix(vec3(.50,.66,.84),vec3(.085,.235,.56),1.-exp(-up*3.4)); c=mix(c,vec3(.80,.83,.86),exp(-up*11.)*.62);
        c+=vec3(1.,.82,.58)*(pow(s,7.)*.10+pow(s,60.)*.28); 
        if(v.y>.015){ vec2 p=v.xz/(v.y+.16)*1.15+vec2(uNow*.0035,uNow*.0012); float d=f(p*vec2(1.,1.5)+f(p*.7)*1.1), k=smoothstep(.50,.78,d)*smoothstep(.015,.2,v.y), t=f(p*1.02+uSun.xz*.09); vec3 lit=mix(vec3(.60,.66,.75),vec3(1.12,1.08,1.02),clamp((d-t)*3.2+.62,0.,1.)); c=mix(c,lit+vec3(1.,.8,.55)*pow(s,10.)*.25,k*.82); }
        c=mix(c,vec3(9.,8.,6.4),smoothstep(.99955,.99982,dot(v,uSun))); if(v.y<0.) c=mix(c,vec3(.52,.55,.56),smoothstep(0.,-.06,v.y));
        if(uNight>.004){ float low=exp(-up*5.); vec3 k=mix(vec3(.006,.010,.030),vec3(.050,.042,.075),low)+vec3(.09,.045,.02)*exp(-up*16.); vec2 g=v.y>.02?v.xz/(v.y+.35)*46.:vec2(0.); vec2 i=floor(g), f2=fract(g)-.5; float r=h(i), tw=.7+.3*sin(uNow*2.+r*60.); vec2 o=vec2(h(i+7.1),h(i+3.7))*.6-.3; k+=vec3(.9,.95,1.)*step(.86,r)*smoothstep(.11,.0,length(f2-o))*tw*(r-.8)*6.*smoothstep(.02,.25,v.y);
          float m=dot(v,uSun); k+=vec3(.95,.97,1.)*1.5*smoothstep(.99935,.99955,m)*(.75+.25*n(v.xy*190.))+vec3(.12,.15,.22)*pow(max(m,0.),180.)*.8; float dusk=4.*uNight*(1.-uNight); c=mix(c,k,uNight)+vec3(.62,.23,.10)*dusk*.5*exp(-up*4.)*(.4+.6*pow(s,2.)); } gl_FragColor=vec4(c,1.); }` });
}
