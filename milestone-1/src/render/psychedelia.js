// The 1970s liquid-light look. Everything reads two shared uniforms, so one switch calms the whole game.
// Rules: colours drift, never flash; the road is darker than its kerbs; the screen centre is never warped.
import * as THREE from 'three';

export const TRIP = { uTime: { value: 0 }, uTrip: { value: 1 } };
export function advanceTrip(dt, level) {
  TRIP.uTrip.value += (level - TRIP.uTrip.value) * Math.min(1, dt * 3);
  TRIP.uTime.value += dt * (0.25 + 0.75 * TRIP.uTrip.value);
}

export const GLSL = /* glsl */`
uniform float uTime; uniform float uTrip;
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
// Poster-ink wheel: tangerine, hot pink, violet, teal, marigold.
vec3 ink(float t){
  t = fract(t) * 5.0; float i = floor(t), f = smoothstep(0.15, 0.85, fract(t));
  vec3 c0=vec3(1.0,.42,.0), c1=vec3(1.0,.10,.52), c2=vec3(.42,.09,.82), c3=vec3(.0,.72,.68), c4=vec3(1.0,.78,.05);
  vec3 a = i<1.?c0:i<2.?c1:i<3.?c2:i<4.?c3:c4, b = i<1.?c1:i<2.?c2:i<3.?c3:i<4.?c4:c0;
  return lin(mix(a,b,f));
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
// Oil-on-water: noise displaced by noise.
float liquid(vec2 p, float t){ vec2 q=vec2(fbm(p+t*.13), fbm(p+vec2(5.2,1.3)-t*.11)); return fbm(p+3.2*q+t*.05); }
// Flower-power tile: petals inside rings.
float flower(vec2 p, float petals, float spin){ vec2 c=fract(p)-.5; float r=length(c), a=atan(c.y,c.x)+spin; return r - (.27+.11*cos(a*petals)); }
`;

const bind = (sh) => { sh.uniforms.uTime = TRIP.uTime; sh.uniforms.uTrip = TRIP.uTrip; };

/** Patch a lit three.js material so pattern colours still receive light, fog and shadows. */
export function patch(mat, key, { vertHead = '', vert = '', fragHead = '', frag }) {
  mat.onBeforeCompile = (sh) => {
    bind(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${vertHead}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${vert}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${GLSL}\n${fragHead}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${frag}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * glow;');
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

export const KIND = { asphalt: 0, sand: 1, lagoon: 2, boardwalk: 3, ice: 4, mud: 5, kerb: 6, wall: 7, skirt: 8, ramp: 9, plain: 10 };

export function trackMaterial() {
  return patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), 'track', {
    vertHead: 'attribute vec4 aTrk; varying vec4 vTrk; varying vec3 vW;', vert: 'vTrk = aTrk; vW = position;',
    fragHead: 'varying vec4 vTrk; varying vec3 vW;',
    frag: /* glsl */`
      float s=vTrk.x, d=vTrk.y, h=vTrk.w; int k=int(vTrk.z+.5); float glow=.12; vec3 c=diffuseColor.rgb;
      float far = 1. - smoothstep(60., 220., length(vW - cameraPosition));   // fade fine patterns before they shimmer
      if(k==0){ // op-art waves running down a dark road
        float w = sin(s*.42 + 2.6*sin(d*.36 + s*.045) - uTime*1.6);
        float band = smoothstep(-.18,.18,w);
        vec3 deep=mix(lin(vec3(.17,.07,.31)), lin(vec3(.10,.10,.34)), .5+.5*sin(s*.01));
        c = mix(deep, mix(deep, ink(s*.0016+uTime*.03), .46), mix(.5,band,far));
      } else if(k==1){ // sand: golden contour lines
        float n=liquid(vW.xz*.05,uTime); c=mix(lin(vec3(.93,.56,.10)), lin(vec3(.99,.80,.28)), mix(.5,smoothstep(.4,.6,fract(n*9.)),far));
      } else if(k==2){ // lagoon: oil on water
        float n=liquid(vW.xz*.07,uTime*2.); c=mix(lin(vec3(.0,.42,.62)), lin(vec3(.25,.95,.85)), mix(.5,smoothstep(.35,.65,fract(n*6.-uTime*.1)),far)); glow=.3;
      } else if(k==3){ // boardwalk: chunky rainbow planks
        c=ink(floor(s*.5)*.2)*.62; c*=.8+.2*step(.12,fract(s*.5));
      } else if(k==4){ c=lin(vec3(.72,.86,1.)); c=mix(c, ink(noise(vW.xz*.3)+uTime*.05),.25);
      } else if(k==5){ // run-off: paisley mud
        vec2 p=vW.xz*.22; p+=.35*vec2(sin(p.y*2.+uTime*.4),cos(p.x*2.)); float f=flower(p,2.,hash(floor(p))*6.28);
        c=mix(lin(vec3(.25,.12,.10)), lin(vec3(.48,.26,.10)), mix(.4,smoothstep(.03,-.03,f)*.9 + smoothstep(.03,.0,abs(f-.06))*.6,far));
      } else if(k==6){ // kerbs: brightest thing on the ground, so the edge always reads
        c=mix(vec3(1.), ink(s*.012 - uTime*.12), step(.5,fract(s*.125))); glow=.75;
      } else if(k==7){ // barriers: travelling rainbow
        c=ink(s*.006 + vW.y*.09 - uTime*.08); glow=.42;
        if(vColor.r>.9 && vColor.g<.3) { c=mix(vec3(1.), lin(vec3(1.,.1,.2)), step(.5,fract(s*.16))); glow=.8; } // corner warning
      } else if(k==8){ c=ink(floor(vW.y*.7 + s*.01)*.2+.4)*.55;
      } else if(k==9){ float ch=fract((s - abs(d)*.7)*.22 - uTime*.5); c=mix(lin(vec3(.10,.05,.2)), lin(vec3(1.,.78,.05)), smoothstep(.45,.5,ch)); glow=.5; }
      diffuseColor.rgb=c;`,
  });
}

export function groundMaterial() {
  return patch(new THREE.MeshStandardMaterial({ roughness: 1 }), 'ground', {
    vertHead: 'varying vec3 vW;', vert: 'vW=(modelMatrix*vec4(position,1.)).xyz;', fragHead: 'varying vec3 vW;',
    frag: /* glsl */`
      float glow=.14, dist=length(vW-cameraPosition);
      float n=liquid(vW.xz*.008,uTime*.5); float bands=fract(n*7.-uTime*.03);
      vec3 c=mix(ink(floor(n*7.-uTime*.03)*.2+.1), ink(floor(n*7.-uTime*.03)*.2+.3), smoothstep(.86,1.,bands))*.62;
      float f=flower(vW.xz*.045,6.,uTime*.15); float near=1.-smoothstep(90.,260.,dist);
      c=mix(c, ink(hash(floor(vW.xz*.045))+uTime*.02), smoothstep(.02,-.02,f)*near*.85);
      vec2 q=fract(vW.xz*.045)-.5; c=mix(c, lin(vec3(1.,.93,.6)), smoothstep(.11,.09,length(q))*near);
      diffuseColor.rgb=c;`,
  });
}

/** Scenery: concentric bands that crawl up the object. */
export function propMaterial(shift, scale = 0.35, glowAmt = 0.25) {
  return patch(new THREE.MeshStandardMaterial({ roughness: 0.7 }), `prop${shift}/${scale}/${glowAmt}`, {
    vertHead: 'varying vec3 vL; varying float vId;', vert: 'vL=position; vId=0.; \n#ifdef USE_INSTANCING\n vId=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071);\n#endif',
    fragHead: 'varying vec3 vL; varying float vId;',
    frag: `float glow=${glowAmt.toFixed(2)}; float r=length(vL.xz)*${scale.toFixed(2)}+vL.y*${(scale * 0.8).toFixed(2)}+.3*sin(atan(vL.z,vL.x)*3.+uTime*.6)*${scale.toFixed(2)}; diffuseColor.rgb=ink(floor((r-uTime*.12)*3.)*.2+vId+${shift.toFixed(2)});`,
  });
}

/** Tie-dye spiral mixed into the racer's own colour, which stays dominant so rivals are recognisable. */
export function plumage(color) {
  return patch(new THREE.MeshStandardMaterial({ color, roughness: 0.6 }), 'plumage', {
    vertHead: 'varying vec3 vL; varying vec3 vVN;', vert: 'vL=position; vVN=normalMatrix*normal;', fragHead: 'varying vec3 vL; varying vec3 vVN;',
    frag: `float a=atan(vL.y,vL.z), r=length(vL.yz); float sw=.5+.5*sin(a*3.+r*9.-uTime*1.2);
      float rim=pow(1.-abs(normalize(vVN).z),2.5); float glow=.22+rim*.9;
      diffuseColor.rgb=mix(diffuseColor.rgb, ink(sw*.4+uTime*.05), sw*.38*uTrip);
      diffuseColor.rgb=mix(diffuseColor.rgb, vec3(1.,.95,.8), rim*.55);`,
  });
}

export function makeSky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...TRIP },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `${GLSL} varying vec3 vD; void main(){
      vec3 v=normalize(vD); float up=clamp(v.y,0.,1.);
      vec2 p=v.xz/(.35+up)*1.3; float n=liquid(p,uTime);
      float t=n*2.2+uTime*.025; vec3 c=ink(t); float line=abs(fract(n*8.-uTime*.06)-.5);
      c=mix(c, c*.35, smoothstep(.09,.02,line)*.7);
      // Poster sun: scalloped rings on the horizon
      vec3 sd=normalize(vec3(.45,.30,.84)); float ang=acos(clamp(dot(v,sd),-1.,1.));
      vec3 e=normalize(cross(sd,vec3(0,1,0))), g=cross(e,sd); float az=atan(dot(v,g),dot(v,e));
      float R=ang*(1.+.09*cos(az*12.+uTime*.35)); float ring=floor(R*17.-uTime*.25);
      vec3 sun=ink(ring*.2); c=mix(c,sun,smoothstep(.44,.42,R)); c=mix(c,lin(vec3(1.,.93,.6)),smoothstep(.105,.095,R));
      float ray=smoothstep(.0,.25,sin(az*12.-uTime*.2)); c=mix(c,mix(c,lin(vec3(1.,.55,.1)),.45),ray*smoothstep(1.1,.42,R)*step(.43,R));
      c=mix(lin(vec3(1.,.50,.36)), c, smoothstep(-.02,.16,v.y));
      gl_FragColor=vec4(c*.86,1.); }`,
  }));
  m.frustumCulled = false; m.renderOrder = -10;
  return m;
}

/** Six-band rainbow ribbon that hangs in the air behind a runner. */
export class RainbowTrail {
  constructor(n = 44) {
    this.n = n; this.pts = []; this.t = 0;
    const g = new THREE.BufferGeometry(), idx = [], uv = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { uv.set([i / (n - 1), 0, i / (n - 1), 1], i * 4); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 6), 3);
    g.setAttribute('position', this.pos); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    this.u = { ...TRIP, uPow: { value: 0 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `${GLSL} varying vec2 vU; uniform float uPow; void main(){ float b=floor(vU.y*5.); float edge=smoothstep(0.,.08,vU.y)*smoothstep(1.,.92,vU.y);
        gl_FragColor=vec4(ink(b*.2+.02)*1.15, uPow*edge*pow(1.-vU.x,1.3)*smoothstep(0.,.07,vU.x)); }`,
    }));
    this.mesh.frustumCulled = false;
  }
  update(f, dt) {
    this.t += dt;
    const p = { x: f.x, y: f.y + 1.45, z: f.z, r: f.psi };
    const last = this.pts[0];
    if (last && Math.hypot(p.x - last.x, p.z - last.z) > 12) this.pts.length = 0;
    if (!this.pts.length || this.t > 1 / 60) { this.pts.unshift(p); this.t = 0; if (this.pts.length > this.n) this.pts.pop(); }
    const want = f.boosting ? 0.85 : f.drift.mode === 'drift' ? 0.6 : f.speed > 20 ? 0.32 : 0;
    this.u.uPow.value += (want * (0.45 + 0.55 * TRIP.uTrip.value) - this.u.uPow.value) * Math.min(1, dt * 5);
    this.mesh.visible = this.u.uPow.value > 0.03 && this.pts.length > 3;   // a collapsed ribbon draws as stray dashes
    for (let i = 0; i < this.n; i++) {
      const q = this.pts[Math.min(i, this.pts.length - 1)], w = 0.42 + i * 0.012, wob = Math.sin(i * 0.35 - TRIP.uTime.value * 5) * 0.012 * i * TRIP.uTrip.value;
      const c = Math.cos(q.r) * w, s = Math.sin(q.r) * w;
      this.pos.setXYZ(i * 2, q.x + c, q.y + wob, q.z - s); this.pos.setXYZ(i * 2 + 1, q.x - c, q.y + wob, q.z + s);
    }
    this.pos.needsUpdate = true;
  }
}

/** Scene -> melt/echo per pane -> canvas. Effects fade in toward pane edges only. */
export class TripPost {
  constructor(renderer) {
    this.r = renderer;
    const o = { type: THREE.HalfFloatType };
    this.scene = new THREE.WebGLRenderTarget(2, 2, { ...o, samples: 4 });
    this.a = new THREE.WebGLRenderTarget(2, 2, { ...o, depthBuffer: false }); this.b = this.a.clone();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const vs = 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }';
    this.mat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, vertexShader: vs,
      uniforms: { ...TRIP, tNow: { value: null }, tPrev: { value: null }, uRect: { value: new THREE.Vector4() }, uRush: { value: 0 } },
      fragmentShader: `${GLSL} varying vec2 vU; uniform sampler2D tNow,tPrev; uniform vec4 uRect; uniform float uRush;
        vec2 at(vec2 u){ return uRect.xy + clamp(u,.002,.998)*uRect.zw; }
        void main(){ vec2 c=vU-.5; float e=smoothstep(.22,.62,length(c*vec2(1.,.9))); float amt=e*uTrip;
          vec2 melt=vec2(sin(vU.y*9.+uTime*1.1)+sin(vU.y*17.-uTime*.7)*.5, cos(vU.x*8.-uTime*.9))*.011*amt;
          vec2 u=vU+melt; vec2 ca=c*(.004+.014*uRush)*amt;
          vec3 now=vec3(texture2D(tNow,at(u+ca)).r, texture2D(tNow,at(u)).g, texture2D(tNow,at(u-ca)).b);
          vec3 old=texture2D(tPrev,at(.5+c*(.985-.012*uRush))).rgb;
          vec3 col=mix(now, max(now*.75,old), clamp((.42+.3*uRush)*amt,0.,.72));
          float l=dot(col,vec3(.3,.6,.1)); col=mix(vec3(l),col,1.+.22*uTrip);
          gl_FragColor=vec4(max(col,0.),1.); }`,
    });
    this.copy = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, vertexShader: vs, uniforms: { ...TRIP, tNow: { value: null } },
      fragmentShader: `${GLSL} varying vec2 vU; uniform sampler2D tNow; void main(){ vec3 c=texture2D(tNow,vU).rgb;
        c+=(hash(vU*917.+fract(uTime))-.5)*.018*c; gl_FragColor=vec4(min(c,1.),1.);\n#include <colorspace_fragment>\n}`,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false;
    this.qs = new THREE.Scene(); this.qs.add(this.quad);
  }
  resize(w, h) { this.w = w; this.h = h; for (const t of [this.scene, this.a, this.b]) t.setSize(w, h); }
  /** panes: [{ x, y, w, h (0..1, origin bottom-left), camera, rush, before }] */
  render(world, panes) {
    const { r, w, h } = this, set = (t, p) => { t.viewport.set(p.x * w, p.y * h, p.w * w, p.h * h); t.scissor.copy(t.viewport); t.scissorTest = true; };
    for (const p of panes) { set(this.scene, p); r.setRenderTarget(this.scene); p.before?.(); r.render(world, p.camera); }
    this.quad.material = this.mat;
    for (const p of panes) {
      set(this.a, p); const u = this.mat.uniforms;
      u.tNow.value = this.scene.texture; u.tPrev.value = this.b.texture; u.uRect.value.set(p.x, p.y, p.w, p.h); u.uRush.value = p.rush;
      r.setRenderTarget(this.a); r.render(this.qs, this.cam);
    }
    r.setRenderTarget(null); this.quad.material = this.copy; this.copy.uniforms.tNow.value = this.a.texture; r.render(this.qs, this.cam);
    [this.a, this.b] = [this.b, this.a];
  }
}
