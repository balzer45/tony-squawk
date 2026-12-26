// The avalanche of the frozen world, drawn. src/track/snow.js holds the rules: when it goes, how deep the snow lies, where the ice rides. Everything here is worked out from the same numbers, so what you see is what carries you.
// Same rules as everywhere: colours drift, nothing flashes, nothing covers the camera.
import * as THREE from 'three';
import { clamp, lerp, mod, smoothstep } from '../core/math.js';
import { BLOCK, KICK, SLIDE, SWELLS, blocksOf, lipOf, rampAt } from '../track/snow.js';
import { GLSL, TRIP } from './psychedelia.js';
import { K, Sculpt, setAt, wonderMaterial } from './wonders/kit.js';

const PI = Math.PI, HIDE = [0, -200, 0], WIDE = 64;                             // WIDE: metres from the snow's edge on the road to the ridge
/** The mountain, y metres out from the edge of the road: how high it stands there. */
const climb = (y) => 0.3 * y + 0.021 * y * y;

/** Snow that moves. The mesh lies on road and slope; the shader lifts it by the depth of the snow there at this moment. */
function snowMaterial(len, side, uAge) {
  const m = wonderMaterial(0.7), base = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (sh) => {
    base(sh); Object.assign(sh.uniforms, { uAge, uLen: { value: len } });
    const rules = `attribute vec2 aSW; attribute vec3 aT,aB; varying vec4 vSnow; uniform float uAge,uLen;
      float sn(vec2 p){ return sin(p.x*1.7+sin(p.y*1.3))*.5+sin(p.y*2.1+p.x*.6+1.3*sin(p.x*.9))*.5; }
      float ageOf(vec2 q){ return uAge-q.x/${SLIDE.v.toFixed(1)}+.05*sn(q.yx*vec2(.5,.16)); }
      float crestOf(float a){ float c=0.,k; ${SWELLS.map(([at, w, h]) => `k=(a-${at.toFixed(2)})/${w.toFixed(2)}; c+=${h.toFixed(2)}*exp(-k*k);`).join(' ')} return smoothstep(0.,.2,a)*c; }
      float deep(vec2 q){ float a=ageOf(q), w=q.y-.5-.45*sn(vec2(q.x*.5,3.)); if(a<=0.||a>=${SLIDE.gone.toFixed(1)}||w<=0.) return 0.;
        float ends=smoothstep(0.,16.,q.x)*smoothstep(uLen,uLen-16.,q.x), up=smoothstep(16.,40.,w), body=(.2+.6*smoothstep(0.,4.,w)+.9*up)*smoothstep(0.,.3,a)*(1.-smoothstep(${SLIDE.flow.toFixed(1)},${SLIDE.gone.toFixed(1)},a));
        float roll=q.x-(uAge*34.), lumps=.10*sn(vec2(roll*.55,q.y*.8))+.07*sn(vec2(roll*1.3,q.y*1.9)), c=crestOf(a)*mix(.3,9.,smoothstep(2.,17.,w))*(1.-.5*up);
        return ends*(body*(1.+lumps*smoothstep(1.,5.,w)*1.6)+c*(1.+.22*sn(vec2(q.x*.42+uAge*3.,q.y*.5)))); }\n`;
    sh.vertexShader = rules + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `float d0=deep(aSW), dS=(deep(aSW+vec2(.6,0.))-d0)/.6, dW=(deep(aSW+vec2(0.,.6))-d0)/.6; vec3 objectNormal=normalize(normal-aT*dS-aB*dW);\n#ifdef USE_TANGENT\n vec3 objectTangent=vec3(tangent.xyz);\n#endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n float age0=ageOf(aSW), lean=crestOf(age0)*smoothstep(4.,17.,aSW.y)*(1.-smoothstep(18.,30.,aSW.y)); transformed+=normal*(d0+.03)-aB*lean*2.6*smoothstep(1.,6.,d0); vSnow=vec4(aSW,age0,d0);`);
    sh.fragmentShader = `varying vec4 vSnow; uniform float uAge;\n` + sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n if(vSnow.w<.05) discard;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        { float go=1.-smoothstep(${(SLIDE.flow - 0.3).toFixed(1)},${(SLIDE.flow + 0.5).toFixed(1)},vSnow.z), run=vSnow.x-uAge*34., st=smoothstep(.35,.75,noise(vec2(run*.10,vSnow.y*1.5)));
          vec3 cold=vec3(.30,.52,.95), rest=vec3(.42,.50,.68); if(uStyle==1){ cold=vec3(.02,.10,.30); rest=vec3(.04,.06,.12); } vec3 snow=mix(cold,vec3(1.),st); float crest=smoothstep(1.4,5.,vSnow.w); snow=mix(snow,mix(vec3(.62,.80,1.),vec3(1.),smoothstep(.3,.7,noise(vec2(run*.35,vSnow.y*.6)))),crest*.8);
          float on=smoothstep(2.2,2.8,vSnow.y)*smoothstep(9.6,9.,vSnow.y), ch=fract((vSnow.x-uAge*26.+abs(vSnow.y-5.9)*1.1)/13.), arrow=smoothstep(.0,.04,ch)*smoothstep(.34,.30,ch)*on*go*smoothstep(.45,.8,vSnow.z);
          diffuseColor.rgb*=mix(rest*(.88+.12*noise(vSnow.xy*.9)),snow,go); diffuseColor.rgb=mix(diffuseColor.rgb,mix(ink(.55),vec3(.0,.42,.62),.7),arrow*.95); }`);
  };
  m.customProgramCacheKey = () => `${key ? key() : ''}/avalanche/${len.toFixed(1)}`; return m;
}

/** Clouds of powder: soft round puffs that thin out before they reach the camera. */
function powder(n) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage), how = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aAt', at); g.setAttribute('aHow', how);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...TRIP },
    vertexShader: 'attribute vec4 aAt; attribute vec2 aHow; varying vec2 vP; varying float vA,vR; void main(){ vP=position.xy; vR=aHow.y; vec4 q=modelViewMatrix*vec4(aAt.xyz,1.); vA=aHow.x*smoothstep(9.,24.,-q.z-aAt.w*.4); q.xy+=position.xy*aAt.w; gl_Position=projectionMatrix*q; }',
    fragmentShader: `${GLSL} varying vec2 vP; varying float vA,vR; void main(){ float r=length(vP); if(r>1.||vA<.01) discard; float n=fbm(vP*1.6+vR*17.+vec2(0.,uTime*.12)), a=smoothstep(1.,.25,r+.75*(n-.5))*vA; float top=smoothstep(-.8,.7,vP.y+.6*(n-.5)); vec3 c=mix(vec3(.55,.70,.98),vec3(1.),top); c=mix(c,ink(.55+vR*.1),.08); if(uStyle==1) c=mix(vec3(.05,.10,.22),vec3(.55,.85,1.),top*n*1.5); if(uStyle==3) c=vec3(mix(.55,1.,top)); gl_FragColor=vec4(c,a); }`,
  })); m.frustumCulled = false; m.renderOrder = 3; return { m, at, how, n };
}

export function avalanche(m, q) {
  const { S, rng } = m, k = q.side, len = q.s1 - q.s0, half = m.wide(q.s0), n = Math.ceil(len / 3.4), f = rng.range(0, 6), index = m.track.moments.indexOf(q);
  const ends = (x) => smoothstep(0, 30, x) * smoothstep(len, len - 30, x), foot = half + 0.4;
  /** Height of road or mountain x metres along and w metres in from the edge of the snow. */
  const ground = (x, w) => { const y = w + SLIDE.edge - foot; if (y <= 0) return 0; const rough = smoothstep(4, 22, y), rib = Math.abs(Math.sin(x * 0.045 + f + 0.5 * Math.sin(y * 0.09))) ; return climb(y) * ends(x) * (1 + 0.16 * rough * Math.sin(x * 0.06 + f)) + rough * (2.6 * rib + 1.1 * Math.sin(x * 0.17 + y * 0.21 + f)) * ends(x) - 0.12; };
  const at = (x, w, up = 0) => m.P(q.s0 + clamp(x, 0.01, len - 0.01), k * (w + SLIDE.edge), ground(x, w) + up);

  // the mountain: a face of old snow with ribs of rock in it, a ridge that hangs over, and forest where the slide never goes
  S.sheet(n, 18, (u, v) => at(u * len, foot - SLIDE.edge + v ** 1.25 * (WIDE + SLIDE.edge - foot), v === 0 ? -1.2 : 0), K.plain, { color: 0xdfeaff, su: len / 16, sv: 5, glow: 0.22 });
  S.sheet(n, 5, (u, v) => { const p = at(u * len, WIDE + v * 7); p[1] = lerp(p[1], -5, v ** 0.7); return p; }, K.rock, { color: 0x7f97bd, su: len / 12, sv: 6, glow: 0.15 });
  S.sheet(n, 8, (u, v) => { const x = u * len, a = v * PI * 1.25, r = (2.6 + 1.3 * Math.sin(x * 0.11 + f) + 0.8 * Math.sin(x * 0.31)) * ends(x), p = at(x, WIDE - 1 - 3.4 * Math.sin(a) * ends(x)); p[1] = at(x, WIDE - 1)[1] + r * (1 - Math.cos(a)) * 0.8 - 0.4; return p; }, K.plain, { color: 0xffffff, su: len / 10, sv: 2, glow: 0.35 });
  for (let i = 0; i < 9; i++) { const x = lerp(30, len - 30, (i + rng.range(0.2, 0.8)) / 9), w = rng.range(38, 56), h = rng.range(5, 10), p = at(x, w, -2.5); S.put(new THREE.DodecahedronGeometry(1, 0), K.rock, { at: [p[0], p[1] + h * 0.35, p[2]], rot: [rng.range(-0.4, 0.4), rng.range(0, 6), rng.range(-0.3, 0.3)], scale: [h * 0.7, h, h * 0.6], color: 0x6f86ab, su: 3, sv: 3, glow: 0.15 }); }
  for (let i = 0; i < 26; i++) { const e = i % 2 ? rng.range(2, 26) : len - rng.range(2, 26), p = at(e, rng.range(24, 50)), z = rng.range(0.8, 1.5); S.cone(2.9 * z, 0, 4.4 * z, [p[0], p[1] + 1.2 * z, p[2]], K.plain, { color: 0x2a6f63, seg: 7, glow: 0.18 }).cone(2.3 * z, 0, 4 * z, [p[0], p[1] + 3.8 * z, p[2]], K.plain, { color: 0x3a8576, seg: 7, glow: 0.2 }).cone(1.5 * z, 0, 3 * z, [p[0], p[1] + 6.3 * z, p[2]], K.plain, { color: 0xf4faff, seg: 7, glow: 0.35 }); }

  // the ramp, always there: packed snow with painted arrows, so the snowy half is worth a thought even when the slope is quiet
  const lip = lipOf(q), dAt = (v) => lerp(KICK.from - 0.6, KICK.to + 0.6, v), ramp = (u, v) => { const s = lip - KICK.len * (1 - u); return m.P(s, k * dAt(v), rampAt(q, s, k * dAt(v)) + 0.05); };
  S.sheet(12, 12, ramp, K.lamp, { color: 0xeaf4ff, su: 2, sv: 2, glow: 0.2 }); S.sheet(1, 12, (u, v) => { const p = ramp(1, v); p[1] = lerp(p[1], p[1] - rampAt(q, lip, k * dAt(v)) - 0.4, u); return p; }, K.ice, { su: 1, sv: 3, glow: 0.4 });
  for (let j = 0; j < 3; j++) S.sheet(3, 12, (u, v) => { const b = v * 2 - 1, s = lip - 9 + j * 3 + u * 1.1 - Math.abs(b) * 1.5, d = k * (6 + b * 2.7); return m.P(s, d, rampAt(q, s, d) + 0.12); }, K.neon, { su: 0, u0: 0.55, glow: 0.9 });
  for (const w of [KICK.from - 1, KICK.to + 1]) { const p = m.P(lip, k * w, 0); S.cone(0.16, 0.16, 4.6, p, K.bands, { seg: 6, sv: 4, glow: 0.5 }).put(new THREE.ConeGeometry(0.75, 1.9, 4).rotateZ(-PI / 2), K.neon, { at: [p[0], p[1] + 4.1, p[2]], rot: [0, m.track.sample(lip).psi - PI / 2, 0], u0: 0.55, su: 0, glow: 1 }); }

  // the snow that moves: one skin over road and slope, closer together where the birds are
  const uAge = { value: -99 }, G = new Sculpt(), rows = 34, W = (v) => (v < 0.6 ? (v / 0.6) * 18 : 18 + ((v - 0.6) / 0.4) ** 1.3 * (WIDE - 19)), cols = Math.ceil(len / 1.7);
  G.sheet(cols, rows, (u, v) => at(u * len, W(v)), K.lamp, { color: 0xffffff, su: len / 7, sv: 6, glow: 0.42 }); const g = G.geometry(), N = (cols + 1) * (rows + 1), sw = new Float32Array(N * 2), T = new Float32Array(N * 3), B = new Float32Array(N * 3), nor = g.attributes.normal;
  for (let i = 0, c = 0; i <= cols; i++) for (let j = 0; j <= rows; j++, c++) { const s = q.s0 + (i / cols) * len, a = m.track.sample(s).psi; sw.set([(i / cols) * len, W(j / rows)], c * 2); T.set([Math.sin(a), 0, Math.cos(a)], c * 3); B.set([-Math.cos(a) * k, 0, Math.sin(a) * k], c * 3); if (nor.getY(c) < 0) nor.setXYZ(c, -nor.getX(c), -nor.getY(c), -nor.getZ(c)); }
  g.setAttribute('aSW', new THREE.BufferAttribute(sw, 2)); g.setAttribute('aT', new THREE.BufferAttribute(T, 3)); g.setAttribute('aB', new THREE.BufferAttribute(B, 3));
  const flow = new THREE.Mesh(g, snowMaterial(len, k, uAge)); flow.frustumCulled = false; flow.receiveShadow = true; m.group.add(flow);

  // a crack that runs along under the ridge before it goes
  const C = new Sculpt(); C.sheet(cols, 1, (u, v) => { const x = lerp(20, len - 20, u), z = WIDE - 8 + 1.8 * Math.sin(x * 0.21 + f) + 1.2 * Math.sin(x * 0.53); return at(x, z + (v - 0.5) * (1.6 + 0.8 * Math.sin(x * 0.7)), 0.5); }, K.plain, { color: 0x1c3f8a, glow: 0.1 }); const crack = C.mesh(m.near); crack.frustumCulled = false; m.group.add(crack); const cuts = crack.geometry.index.count / cols;
  // the warning: arrows glide over the half of the road that is about to go
  const sign = new Sculpt().sheet(cols, 4, (u, v) => m.P(q.s0 + Math.min(lerp(-64, len, u), len - KICK.back - KICK.len), k * lerp(1.6, half - 6.2, v), 0.09), K.plain, {}).geometry(); { const uv = new Float32Array((cols + 1) * 5 * 2); let c = 0; for (let i = 0; i <= cols; i++) for (let j = 0; j <= 4; j++) uv.set([lerp(-64, len, i / cols), j / 4], c++ * 2); sign.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  const warn = new THREE.Mesh(sign, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...TRIP, uAge }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `${GLSL} varying vec2 vU; uniform float uAge; void main(){ float a=uAge-max(vU.x,0.)/${SLIDE.v.toFixed(1)}, on=smoothstep(-64.,-40.,vU.x)*smoothstep(-${(SLIDE.warn + 0.1).toFixed(1)},-${(SLIDE.warn - 0.5).toFixed(1)},uAge)*(1.-smoothstep(-.1,.05,a)), x=abs(vU.y-.5)*2., c=fract((vU.x-uAge*14.+x*5.)/15.), e=fwidth(vU.x)/15.+.01; float ar=smoothstep(0.,e,c)*smoothstep(.34+e,.34,c)*smoothstep(1.,.93,x), ed=smoothstep(.93,.96,x); gl_FragColor=vec4(mix(vec3(.80,.97,1.),ink(.55),.15),on*(.20+.72*max(ar,ed))); }` })); warn.frustumCulled = false; warn.renderOrder = 1; m.group.add(warn);

  // ice that rides along, chunks that tumble in front of the crest, powder over it all
  const ice = new Sculpt().put(new THREE.IcosahedronGeometry(BLOCK.r, 0), K.ice, { su: 2, sv: 2, glow: 0.5, color: 0x9fd4ff }).put(new THREE.IcosahedronGeometry(BLOCK.r * 0.55, 0), K.ice, { at: [0.8, 0.7, 0.3], glow: 0.6, color: 0xc8e8ff }).instanced(m.near, BLOCK.n); ice.castShadow = true; m.group.add(ice);
  const NC = 54, chunks = new Sculpt().put(new THREE.DodecahedronGeometry(1, 0), K.lamp, { color: 0xe6f1ff, glow: 0.2 }).instanced(m.mat, NC), L = Array.from({ length: NC }, () => ({ w: rng.range(9, 46), a: rng.range(-0.02, 0.5), z: rng.range(0.4, 1.5), v: rng.range(1.6, 3.4), r: rng.range(0, 9) })); m.group.add(chunks);
  const cloud = powder(72), Q = Array.from({ length: 72 }, (_, i) => ({ w: 11 + 44 * ((i * 0.618) % 1), a: 0.05 + 1.5 * rng.next() ** 1.4, z: rng.range(4.5, 9), up: rng.range(1, 7), r: rng.next() })); m.group.add(cloud.m);
  m.ticks.push((time, dt, eyes) => {
    let e = m.slides?.find((o) => o.i === index), t = e ? time - e.t - SLIDE.warn : -99;
    if (!m.slides) { const c = 13; e = { i: index, t: Math.floor(time / c) * c, leg: 0 }; t = mod(time, c) - SLIDE.warn; }   // a picture without a race: it goes by itself
    const end = SLIDE.gone + len / SLIDE.v, on = t > -SLIDE.warn && t < end; uAge.value = t; flow.visible = on && t > 0; warn.visible = on && t < len / SLIDE.v; cloud.m.visible = chunks.visible = on && t > -0.2 && t < len / SLIDE.v + 2.2; ice.visible = flow.visible;
    crack.visible = on && t < len / SLIDE.v; if (crack.visible) crack.geometry.setDrawRange(0, Math.floor(cols * smoothstep(-SLIDE.warn, -0.1, t)) * cuts); if (!on) return;
    const front = t * SLIDE.v, near = Math.abs(m.gap(eyes, q.s0 + clamp(front, 0, len)));
    if (ice.visible) { const list = blocksOf(q, e, time); for (let j = 0; j < BLOCK.n; j++) { const b = list.find((o) => o.j === j); if (!b) { setAt(ice, j, HIDE, 0, 0.01); continue; } setAt(ice, j, m.P(b.s, b.d, 0.75 + BLOCK.r * 0.55 + 0.12 * Math.sin(b.x * 0.4)), j * 2 + m.track.sample(b.s).psi, 0.25 + 0.75 * b.k, b.x / BLOCK.r * 0.35, 0.3 * j); } ice.instanceMatrix.needsUpdate = true; }
    if (chunks.visible) { L.forEach((o, i) => { const x = front - (o.a - 0.12) * SLIDE.v, live = x > 6 && x < len - 6, h = Math.abs(Math.sin(t * o.v + o.r)); setAt(chunks, i, live ? at(x, o.w, 1 + (o.w < 24 ? 5.5 * smoothstep(5, 17, o.w) : 2) * smoothstep(0.55, 0.2, o.a) + 2.6 * h) : HIDE, o.r + t, live ? o.z : 0.01, t * 5 + o.r, i); }); chunks.instanceMatrix.needsUpdate = true;
      Q.forEach((o, i) => { const x = front - (o.a - 0.1) * SLIDE.v, live = x > 4 && x < len - 2, p = live ? at(x, o.w + 1.5 * o.a, 2 + o.up * (0.6 + o.a) + (o.w < 22 ? 3.5 : 0.5)) : HIDE; cloud.at.setXYZW(i, p[0], p[1], p[2], o.z * (0.7 + 0.8 * o.a)); cloud.how.setXY(i, live ? 0.62 * smoothstep(0.02, 0.2, o.a) * smoothstep(1.55, 0.7, o.a) * smoothstep(4, 24, x) * smoothstep(len, len - 26, x) : 0, o.r); }); cloud.at.needsUpdate = cloud.how.needsUpdate = true; }
    if (near < 60 && t > 0 && front < len + 20) { m.shook = Math.max(m.shook ?? 0, 0.1); if (Math.random() < dt * 30) m.spray(at(clamp(front - 4, 4, len - 4), 1 + Math.random() * 9, 1), 3, 0xffffff, 8, 4); } else if (near < 90 && t < 0) m.shook = Math.max(m.shook ?? 0, 0.05);
  });
}
