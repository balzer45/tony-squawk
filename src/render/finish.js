// What makes the picture beautiful after the scene itself is drawn: contact shade, glow, sun shafts, film tones, clean edges and upscaling. And the reflections that shiny things get from the sky.
// All of it is light on top of the same picture. Nothing here hides anything or lets anybody see farther: see quality.js.
import * as THREE from 'three';
import { Q } from './quality.js';

/** How much of each effect an art style can take, in the order of styles.json: glow, contact shade, sun shafts, fine grain in the ground. Flat print stays flat. */
const TASTE = [[0.5, 1, 0.8, 1], [0.8, 0.5, 0, 0.7], [0, 0.45, 0, 0], [0, 0.7, 0, 0], [0.4, 0.8, 0.5, 0.5], [0.6, 0.9, 0, 1], [0.6, 0.9, 0.5, 1], [0, 0.45, 0, 0], [0.18, 1, 0.4, 0.5], [0.35, 1, 0.8, 0.8], [0, 0.35, 0, 0], [0.25, 0.8, 0.5, 0.6], [0.6, 0.8, 0.4, 0.3], [0.5, 1, 0.9, 0.7], [0.25, 0.25, 0, 0], [0.2, 1, 0.4, 0], [0.2, 0.55, 0.5, 0.2], [0.85, 0.7, 0, 0.3], [0.45, 0.8, 0.4, 0.3], [0.55, 0.8, 0.2, 0]];
export const tasteOf = (style) => (style === 98 ? PHOTO : TASTE[style] ?? TASTE[0]);
/** The realistic car games: a little glow round lamps and sun glints, strong shade where a tire stands on the road. */
export const PHOTO = [0.3, 1, 0.35, 1];
/** Where every painted sky has its sun. */
export const SUN = new THREE.Vector3(0.45, 0.30, 0.84).normalize();

const VS = 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }';
const pass = (uniforms, fragmentShader, more) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])), fragmentShader: `varying vec2 vU; ${fragmentShader}`, ...more });
const half = (more) => new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false, ...more });

export class Finish {
  constructor(r, quad, qs, cam, depth, light, floatOK = true, rg = true) {
    Object.assign(this, { r, quad, qs, cam, depth }); this.v = new THREE.Vector3(); this.w = this.h = 2;
    const one = { format: rg && floatOK ? THREE.RGFormat : THREE.RGBAFormat, type: floatOK ? THREE.HalfFloatType : THREE.UnsignedByteType }; this.aoA = half(one); this.aoB = half(one); this.mips = Array.from({ length: 5 }, () => half(light)); this.ldrA = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false }); this.ldrB = this.ldrA.clone();
    const v4 = () => new THREE.Vector4(), v2 = () => new THREE.Vector2(), m4 = () => new THREE.Matrix4();
    // Contact shade (scalable ambient obscurance): how much of the space right above a point is taken up by something else. From depth alone, at half size.
    this.ao = pass({ tDepth: null, uRect: v4(), uInv: m4(), uPx: v2(), uSpan: 1, uN: 8 }, `uniform highp sampler2D tDepth; uniform vec4 uRect; uniform mat4 uInv; uniform vec2 uPx; uniform float uSpan; uniform int uN;
      vec3 pos(vec2 u){ vec2 q=uPx/uRect.zw; u=(floor(clamp(u,.001,.999)/q+.25)+.5)*q;   // the middle of the pixel the depth belongs to, or flat ground would shade itself. The quarter keeps points on a border from falling either way
        float d=texture2D(tDepth,uRect.xy+u*uRect.zw).r; vec4 p=uInv*vec4(vec3(u,d)*2.-1.,1.); return p.xyz/p.w; }
      void main(){ float raw=texture2D(tDepth,uRect.xy+vU*uRect.zw).r; if(raw>=.999999){ gl_FragColor=vec4(1.,1e4,0.,1.); return; }
        vec3 P=pos(vU); float z=-P.z, fade=smoothstep(110.,45.,z); if(fade<=0.){ gl_FragColor=vec4(1.,z,0.,1.); return; }
        vec2 e=uPx/uRect.zw; vec3 l=P-pos(vU-vec2(e.x,0.)), r=pos(vU+vec2(e.x,0.))-P, b=P-pos(vU-vec2(0.,e.y)), t=pos(vU+vec2(0.,e.y))-P; vec3 N=normalize(cross(abs(l.z)<abs(r.z)?l:r, abs(b.z)<abs(t.z)?b:t));
        float R=.55+.012*z, px=clamp(R*uSpan/z,3.,110.), turn=6.28318*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), sum=0.;
        for(int i=0;i<16;i++){ if(i>=uN) break; float a=(float(i)+.5)/float(uN), k=a*18.85+turn; vec3 v=pos(vU+vec2(cos(k),sin(k))*a*px*e)-P; float vv=dot(v,v), vn=dot(v,N)-.02-.003*z; float f=max(R*R-vv,0.)/(R*R); sum+=f*f*f*max(vn,0.)/(.02*R+vv)*R; }
        gl_FragColor=vec4(mix(1.,clamp(1.-2.6*sum/float(uN),0.,1.),fade),z,0.,1.); }`);
    this.aoSoft = pass({ tNow: null, uPx: v2(), uRect: v4() }, `uniform sampler2D tNow; uniform vec2 uPx; uniform vec4 uRect; void main(){ vec2 at=uRect.xy+vU*uRect.zw, lo=uRect.xy+uPx*.5, hi=uRect.xy+uRect.zw-uPx*.5; float z=texture2D(tNow,at).g, s=0., w=0.;
        for(int y=0;y<4;y++) for(int x=0;x<4;x++){ vec2 q=texture2D(tNow,clamp(at+(vec2(x,y)-1.5)*uPx,lo,hi)).rg; float k=max(1e-3,1.-abs(q.g-z)/(.12+.03*z)); s+=q.r*k; w+=k; } gl_FragColor=vec4(s/w,z,0.,1.); }`);
    // Glow: the bright parts shrink step by step and grow back, adding up on the way. Wide and soft without the ghosts a single wide blur leaves.
    // Every view keeps to its own part of the picture, so a bright world next door does not shine into it.
    const near = 'uniform sampler2D tNow; uniform vec2 uPx; uniform vec4 uRect; vec3 T(float x,float y){ return texture2D(tNow,clamp(uRect.xy+vU*uRect.zw+vec2(x,y)*uPx,uRect.xy+uPx*.5,uRect.xy+uRect.zw-uPx*.5)).rgb; }';
    this.first = pass({ tNow: null, uPx: v2(), uRect: v4(), uMuch: 1, uCut: 0 }, `${near} uniform float uMuch,uCut; vec3 hot(vec3 c){ c=clamp(c,0.,6.); float l=dot(c,vec3(.25,.6,.15))*.55+max(c.r,max(c.g,c.b))*.45, k=clamp(l-.85-uCut,0.,.4); k=k*k/1.6; c*=max(k,l-1.05-uCut)/max(l,1e-4); return c/(1.+dot(c,vec3(.25,.6,.15))); }
      void main(){ gl_FragColor=vec4((hot(T(-1.,-1.))+hot(T(1.,-1.))+hot(T(-1.,1.))+hot(T(1.,1.)))*.25*uMuch,1.); }`);
    this.down = pass({ tNow: null, uPx: v2(), uRect: v4() }, `${near} void main(){ vec3 a=T(-1.,-1.)+T(1.,-1.)+T(-1.,1.)+T(1.,1.), b=T(-2.,-2.)+T(2.,-2.)+T(-2.,2.)+T(2.,2.), c=T(0.,-2.)+T(-2.,0.)+T(2.,0.)+T(0.,2.); gl_FragColor=vec4(a*.125+b*.03125+c*.0625+T(0.,0.)*.125,1.); }`);
    this.up = pass({ tNow: null, uPx: v2(), uRect: v4() }, `${near} void main(){ vec3 a=T(-1.,-1.)+T(1.,-1.)+T(-1.,1.)+T(1.,1.), c=T(0.,-1.)+T(-1.,0.)+T(1.,0.)+T(0.,1.); gl_FragColor=vec4(a*.0625+c*.125+T(0.,0.)*.25,1.); }`, { blending: THREE.AdditiveBlending, transparent: true });
    // Sun shafts: from every point, how much open sky lies on the way to the sun.
    this.rays = pass({ tNow: null, tDepth: null, uRect: v4(), uSun: new THREE.Vector3(), uWide: 1 }, `uniform sampler2D tNow; uniform highp sampler2D tDepth; uniform vec4 uRect; uniform vec3 uSun; uniform float uWide;
      void main(){ vec2 d=uSun.xy-vU, s=vec2(uWide,1.); float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec3 sum=vec3(0.);
        for(int i=0;i<18;i++){ vec2 u=vU+d*(float(i)+n)/18.; if(any(lessThan(u,vec2(.002)))||any(greaterThan(u,vec2(.998)))) continue; vec2 a=uRect.xy+u*uRect.zw; sum+=clamp(texture2D(tNow,a).rgb,0.,1.5)*step(.999999,texture2D(tDepth,a).r)*smoothstep(.5,.05,length((u-uSun.xy)*s)); }
        gl_FragColor=vec4(sum/18.*.55*uSun.z*smoothstep(1.1,.1,length(d*s)),1.); }`, { blending: THREE.AdditiveBlending, transparent: true });
    // Clean edges for whatever the samples in the scene cannot catch: patterns, glowing lines and the drawn outlines.
    const luma = 'uniform sampler2D tNow; uniform vec2 uPx; float L(vec3 c){ return dot(c,vec3(.299,.587,.114)); }';
    this.edges = pass({ tNow: null, uPx: v2(), uClean: 1, uCrisp: 0 }, `${luma} uniform float uClean,uCrisp; void main(){ vec3 m=texture2D(tNow,vU).rgb, ca=texture2D(tNow,vU+vec2(-1.,-1.)*uPx).rgb, cb=texture2D(tNow,vU+vec2(1.,-1.)*uPx).rgb, cc=texture2D(tNow,vU+vec2(-1.,1.)*uPx).rgb, cd=texture2D(tNow,vU+uPx).rgb; float M=L(m), a=L(ca), b=L(cb), c=L(cc), d=L(cd);
        float lo=min(M,min(min(a,b),min(c,d))), hi=max(M,max(max(a,b),max(c,d))); vec3 base=m; if(uClean>=.5&&hi-lo>=max(.09,hi*.22)){
        vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); g=clamp(g/(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03125,.0078)),-4.,4.)*uPx;
        vec3 A=.5*(texture2D(tNow,vU-g/6.).rgb+texture2D(tNow,vU+g/6.).rgb), B=A*.5+.25*(texture2D(tNow,vU-g*.5).rgb+texture2D(tNow,vU+g*.5).rgb); float l=L(B); base=mix(l<lo||l>hi?A:B,m,.25); }
        vec3 s=base+(base-(ca+cb+cc+cd)*.25)*uCrisp; gl_FragColor=vec4(clamp(s,min(m,min(min(ca,cb),min(cc,cd))),max(m,max(max(ca,cb),max(cc,cd)))),1.); }`);
    // Upscaling: a sharp cubic that keeps edges crisp, held between its neighbours so nothing rings.
    this.grow = pass({ tNow: null, uPx: v2() }, `uniform sampler2D tNow; uniform vec2 uPx; void main(){ vec2 p=vU/uPx, c=floor(p-.5)+.5, f=p-c; vec2 w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w=w1+w2, a=(c-1.)*uPx, b=(c+w2/w)*uPx, d=(c+2.)*uPx;
        vec3 m=texture2D(tNow,b).rgb, t=texture2D(tNow,vec2(b.x,a.y)).rgb, l=texture2D(tNow,vec2(a.x,b.y)).rgb, r=texture2D(tNow,vec2(d.x,b.y)).rgb, o=texture2D(tNow,vec2(b.x,d.y)).rgb;
        vec3 s=m*w.x*w.y+t*w.x*w0.y+l*w0.x*w.y+r*w3.x*w.y+o*w.x*w3.y; s/=w.x*w.y+w.x*w0.y+w0.x*w.y+w3.x*w.y+w.x*w3.y; gl_FragColor=vec4(clamp(s,min(m,min(min(t,l),min(r,o))),max(m,max(max(t,l),max(r,o)))),1.); }`);
    // The other way to upscale: AMD FidelityFX Super Resolution 1, written anew for WebGL after AMD's published method (Copyright (c) 2021 Advanced Micro Devices, Inc., MIT licence, see docs/1-architecture.md).
    // First step: twelve neighbours, weighed by a small lens that is turned and stretched along the edge it lies on. One picture at a time, so nothing can smear.
    this.fsr = pass({ tNow: null, uPx: v2() }, `uniform sampler2D tNow; uniform vec2 uPx; vec2 F,dir,L2; float len,lob,clp; vec3 sum; float wei;
      vec3 T(float x,float y){ return texture2D(tNow,(F+vec2(x,y)+.5)*uPx).rgb; } float Y(vec3 c){ return c.g+.5*(c.r+c.b); }
      void turn(float w,float up,float left,float mid,float right,float down){ vec2 d=vec2(right-left,down-up), m=max(vec2(max(abs(right-mid),abs(mid-left)),max(abs(down-mid),abs(mid-up))),1e-5), k=clamp(abs(d)/m,0.,1.); dir+=d*w; len+=dot(k*k,vec2(w)); }
      void tap(vec2 o,vec3 c){ vec2 v=vec2(dot(o,dir),dot(o,vec2(-dir.y,dir.x)))*L2; float q=min(dot(v,v),clp), a=lob*q-1., b=.4*q-1.; float w=(1.5625*b*b-.5625)*a*a; sum+=c*w; wei+=w; }
      void main(){ vec2 p=vU/uPx-.5; F=floor(p); p-=F; dir=vec2(0.); len=0.; sum=vec3(0.); wei=0.;
        vec3 b=T(0.,-1.),c=T(1.,-1.),e=T(-1.,0.),f=T(0.,0.),g=T(1.,0.),h=T(2.,0.),i=T(-1.,1.),j=T(0.,1.),k=T(1.,1.),l=T(2.,1.),n=T(0.,2.),o=T(1.,2.); float yf=Y(f),yg=Y(g),yj=Y(j),yk=Y(k);
        turn((1.-p.x)*(1.-p.y),Y(b),Y(e),yf,yg,yj); turn(p.x*(1.-p.y),Y(c),yf,yg,Y(h),yk); turn((1.-p.x)*p.y,yf,Y(i),yj,yk,Y(n)); turn(p.x*p.y,yg,yj,yk,Y(l),Y(o));
        float r=dot(dir,dir); dir=r<3.0517578e-5?vec2(1.,0.):dir/sqrt(r); len*=.5; len*=len; L2=vec2(1.+(1./max(abs(dir.x),abs(dir.y))-1.)*len,1.-.5*len); lob=.5-.29*len; clp=1./lob;
        tap(vec2(0.,-1.)-p,b); tap(vec2(1.,-1.)-p,c); tap(vec2(-1.,0.)-p,e); tap(-p,f); tap(vec2(1.,0.)-p,g); tap(vec2(2.,0.)-p,h); tap(vec2(-1.,1.)-p,i); tap(vec2(0.,1.)-p,j); tap(vec2(1.,1.)-p,k); tap(vec2(2.,1.)-p,l); tap(vec2(0.,2.)-p,n); tap(vec2(1.,2.)-p,o);
        gl_FragColor=vec4(clamp(sum/wei,min(min(f,g),min(j,k)),max(max(f,g),max(j,k))),1.); }`);
    // Second step: crisper at the screen's own size, as much as each spot can take without going past black or white.
    this.crisp = pass({ tNow: null, uPx: v2(), uMuch: 0.7 }, `uniform sampler2D tNow; uniform vec2 uPx; uniform float uMuch; void main(){ vec3 e=texture2D(tNow,vU).rgb, b=texture2D(tNow,vU-vec2(0.,uPx.y)).rgb, h=texture2D(tNow,vU+vec2(0.,uPx.y)).rgb, d=texture2D(tNow,vU-vec2(uPx.x,0.)).rgb, f=texture2D(tNow,vU+vec2(uPx.x,0.)).rgb;
        vec3 lo=min(min(b,h),min(d,f)), hi=max(max(b,h),max(d,f)), a=min(lo,e)/max(4.*hi,vec3(1e-4)), c=(1.-max(hi,e))/min(4.*lo-4.,vec3(-1e-4)), q=max(-a,c); float k=max(-.1875,min(max(q.r,max(q.g,q.b)),0.))*uMuch; gl_FragColor=vec4(clamp((k*(b+d+f+h)+e)/(4.*k+1.),0.,1.),1.); }`);
  }
  resize(w, h) {
    if (this.big && !(Q.upscale === 2 && Q.sharpen)) { this.big.dispose(); this.big = null; }
    this.w = w; this.h = h; const at = (k) => [Math.max(2, Math.ceil(w / k)), Math.max(2, Math.ceil(h / k))];
    for (const t of [this.aoA, this.aoB]) t.setSize(...(Q.contact ? at(2) : [2, 2]));
    this.mips.forEach((m, i) => m.setSize(...(Q.bloom || Q.shafts ? at(2 ** (i + 1)) : [2, 2])));
    for (const t of [this.ldrA, this.ldrB]) t.setSize(...(this.more ? [w, h] : [2, 2]));
  }
  draw(mat, target, p = null) {
    if (target) { if (p) { target.viewport.set(Math.round(p.x * target.width), Math.round(p.y * target.height), Math.round(p.w * target.width), Math.round(p.h * target.height)); target.scissor.copy(target.viewport); } else target.viewport.set(0, 0, target.width, target.height); target.scissorTest = !!p; }
    this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.qs, this.cam);
  }
  /** Contact shade, glow and sun shafts for every view: [{ shade, glow }], pictures to lay over it, null where there is nothing to add. Views side by side take each step together, because changing from
   *  one picture to the next is what costs a graphics chip most. Views that lie over one another go one after the other. */
  extras(panes, tastes, from, sky) {
    const far = panes.length > 2, jobs = panes.map((p, i) => [this.shade(p, far), this.light(p, from, tastes[i], far ? 4 : 5, sky(p))]), out = jobs.map(([a, b]) => ({ shade: a.length ? this.aoB.texture : null, glow: b.length ? this.mips[0].texture : null }));
    const auto = this.r.autoClear, side = panes.every((p) => p.w * p.h < 0.6); for (const kind of [0, 1]) if (side) { const most = Math.max(...jobs.map((j) => j[kind].length)); for (let n = 0; n < most; n++) for (const j of jobs) j[kind][n]?.(); } else for (const j of jobs) for (const step of j[kind]) step();
    this.r.autoClear = auto; return out;
  }
  /** The steps that shade the contacts of one view. far: one of many small views, where fewer looks around are enough. */
  shade(p, far) {
    if (!Q.contact) return []; return [() => { const u = this.ao.uniforms, c = p.camera; u.tDepth.value = this.depth; u.uRect.value.set(p.x, p.y, p.w, p.h); u.uInv.value.copy(c.projectionMatrixInverse); u.uPx.value.set(1 / this.w, 1 / this.h); u.uSpan.value = c.projectionMatrix.elements[5] * 0.5 * p.h * this.h; u.uN.value = Q.contact > 1 ? 14 : far ? 5 : 7; this.draw(this.ao, this.aoA, p); },
      () => { const s = this.aoSoft.uniforms; s.tNow.value = this.aoA.texture; s.uPx.value.set(1 / this.aoA.width, 1 / this.aoA.height); s.uRect.value.set(p.x, p.y, p.w, p.h); this.draw(this.aoSoft, this.aoB, p); }];
  }
  /** The steps of glow and sun shafts. taste: see TASTE. steps: how wide the glow spreads. sky: whether this scene shows the painted one. */
  light(p, from, taste, steps, sky) {
    const much = Q.bloom * taste[0], sun = Q.shafts && sky ? this.sunIn(p, taste[2]) : null; if (!much && !sun) return []; const M = this.mips.slice(0, much ? steps : 2), list = [];
    const go = (mat, tex, w, h, to, add) => () => { const u = mat.uniforms; u.tNow.value = tex; u.uPx.value.set(1 / w, 1 / h); u.uRect.value.set(p.x, p.y, p.w, p.h); if (!add && to === M[0]) { u.uMuch.value = much; u.uCut.value = taste === PHOTO ? 0.35 : 0; } this.r.autoClear = !add; this.draw(mat, to, p); };
    let was = from, w = this.w, h = this.h; M.forEach((m, i) => { list.push(go(i ? this.down : this.first, was, w, h, m)); was = m.texture; w = m.width; h = m.height; });
    if (sun) list.push(() => { const u = this.rays.uniforms; u.uSun.value.set(...sun); u.tNow.value = from; u.tDepth.value = this.depth; u.uRect.value.set(p.x, p.y, p.w, p.h); u.uWide.value = p.camera.aspect ?? 1; this.r.autoClear = false; this.draw(this.rays, M[1], p); });
    for (let i = M.length - 1; i > 0; i--) list.push(go(this.up, M[i].texture, M[i].width, M[i].height, M[i - 1], true)); return list;
  }
  /** Where the sun stands in a view, and how much of its light streams in: nothing once it is well outside. */
  sunIn(p, much) {
    const v = this.v, c = p.camera; v.copy(SUN).transformDirection(c.matrixWorldInverse); const ahead = -v.z; if (!much || ahead < 0.05) return null; v.multiplyScalar(500).applyMatrix4(c.projectionMatrix); const x = v.x * 0.5 + 0.5, y = v.y * 0.5 + 0.5;
    const on = much * Math.min(1, (ahead - 0.05) * 3) * Math.max(0, 1 - Math.max(Math.abs(x - 0.5) - 0.5, Math.abs(y - 0.5) - 0.5, 0) * 2.5); return on > 0.01 ? [x, y, on] : null;
  }
  /** Whether the finished picture still has something to go through before it reaches the screen. */
  get more() { return !!(Q.polish || Q.sharpen) || this.grows; }
  get grows() { const c = this.r.domElement; return c.width > this.w + 1; }
  toScreen() {
    let t = this.ldrA; const px = [1 / this.w, 1 / this.h], fsr = Q.upscale === 2 && this.grows; if (Q.polish || (Q.sharpen && !fsr)) { const u = this.edges.uniforms; u.tNow.value = t.texture; u.uPx.value.set(...px); u.uClean.value = Q.polish; u.uCrisp.value = fsr ? 0 : [0, 0.35, 0.8][Q.sharpen]; this.draw(this.edges, this.grows ? this.ldrB : null); t = this.ldrB; }
    if (fsr) {
      const c = this.r.domElement, u = this.fsr.uniforms, s = this.crisp.uniforms; u.tNow.value = t.texture; u.uPx.value.set(...px); if (!Q.sharpen) return this.draw(this.fsr, null);
      this.big ??= new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false }); if (this.big.width !== c.width || this.big.height !== c.height) this.big.setSize(c.width, c.height); this.draw(this.fsr, this.big); s.tNow.value = this.big.texture; s.uPx.value.set(1 / c.width, 1 / c.height); s.uMuch.value = Q.sharpen > 1 ? 0.8 : 0.5; return this.draw(this.crisp, null);
    }
    if (this.big) { this.big.dispose(); this.big = null; }
    if (this.grows) { this.grow.uniforms.tNow.value = t.texture; this.grow.uniforms.uPx.value.set(...px); this.draw(this.grow, null); }
  }
}

// ---------- reflections: the sky of the place you are in, blurred to every roughness, on everything that shines. Only the gloss: how light or dark a bird is does not change, so it is no easier or harder to spot.
// A material marked by shine() is given its own gloss-only environment node (tsl/lit.js), so no global shader chunk is ever edited: the old here
// patched THREE.ShaderChunk.lights_fragment_maps for every glossy material in the game, which a WebGPU renderer has no way to do.
/** The name of the mark shine() leaves on a material. A GLSL material reads it as the define GLOSS_ONLY and the patch the world's lit-material
 *  patch() drops into it; a node material reads the same name off `userData.glossOnly` and gets a gloss-only environment node from tsl/lit.js.
 *  One name, both backends, and no global shader chunk is edited anywhere. */
export const GLOSS_ONLY = 'GLOSS_ONLY';
const glossy = new Set(); let sheen = null;
/** Keeps the sky's brightness out of a marked GLSL material, whatever patch it is given later: the patch runs, and then the line that adds that
 *  brightness is left out wherever GLOSS_ONLY stands. The patch keeps its own text, by which three tells two shaders apart. */
function glossOnly(mat) {
  const gloss = (f) => Object.assign(function (s, r) { f.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', () => THREE.ShaderChunk.lights_fragment_maps.replace(/^.*getIBLIrradiance.*$/m, '#ifndef GLOSS_ONLY\n$&\n#endif')); }, { toString: () => `${f}/gloss` });
  let now = gloss(mat.onBeforeCompile); Object.defineProperty(mat, 'onBeforeCompile', { configurable: true, get: () => now, set: (f) => { now = gloss(f); } });   // wrapped as it is set, so a patch may call the one before it
}
/** Marks a lit material as one that reflects. k: how strongly. */
export function shine(mat, k = 0.6) {
  mat.defines = { ...mat.defines, [GLOSS_ONLY]: '' }; mat.userData = { ...mat.userData, glossOnly: true };   // the node side reads userData, the GLSL side the define
  if (!mat.isNodeMaterial) glossOnly(mat);
  mat.envMapIntensity = k; mat.envMap = sheen; const ref = new WeakRef(mat); glossy.add(ref); mat.addEventListener('dispose', () => glossy.delete(ref)); return mat;
}
/** At night there is less to reflect. k: 1 by day. Only touches what is alive, and gives it all back. */
export const dimGloss = (k) => { for (const ref of glossy) { const m = ref.deref(); if (m) m.envMapIntensity = (m.userData.gloss ??= m.envMapIntensity) * k; } };
const hang = (tex) => { if (tex === sheen) return; sheen = tex; for (const ref of glossy) { const m = ref.deref(); if (!m) { glossy.delete(ref); continue; } if (!m.envMap !== !tex) m.needsUpdate = true; m.envMap = tex; } };
/** One picture of the surroundings per place, taken when it is first drawn and again when its colours change. */
export class Surroundings {
  constructor(r, floatOK = true) { this.floatOK = floatOK; this.r = r; this.kept = new Map(); this.sun = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 12), new THREE.MeshBasicMaterial()); this.sun.material.color.setRGB(7, 6.4, 5.4); this.sun.position.copy(SUN).multiplyScalar(80);
    this.hall = new THREE.Scene(); this.hall.background = new THREE.Color(0.05, 0.045, 0.07); const lamp = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); lamp.color.setRGB(7, 6.6, 6); for (const [x, z] of [[-9, -7], [9, -7], [-9, 7], [9, 7], [0, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.4).rotateX(Math.PI / 2), lamp); m.position.set(x, 13, z); this.hall.add(m); } }
  /** The painted sky this scene's reflections will be taken from, if they still have to be. */
  from(scene, key) { if (!this.floatOK || scene.userData.around || !Q.shine || !scene.userData.sky?.visible || this.kept.get(scene.uuid)?.id === `${key}/${Q.shine}`) return null; return this.under(scene.userData.sky); }
  /** Whether shaders built now will still fit once the reflections are taken: only their size and being there at all go into a shader. */
  fits(scene) { return !scene.userData.around && (!Q.shine || sheen?.image?.height === (Q.shine > 1 ? 256 : 128) * 4); }
  under(sky) { const from = this.open ??= new THREE.Scene(); from.clear(); const s = new THREE.Mesh(sky.geometry, sky.material); s.frustumCulled = false; from.add(s, this.sun); return from; }
  use(scene, key) {
    const own = scene.userData.around; if (!this.floatOK || (!Q.shine && !own)) return hang(null); const id = `${key}/${Q.shine}`; let K = this.kept.get(scene.uuid);
    if (!K || K.id !== id) {
      // Both renderers give their own PMREMGenerator (`renderer.getPMREMGenerator()`, the same method the node environment uses), so the picture of
      // the sky is made by the same code three's own environment reads: one blurred sky per place, as small as the graphics setting allows.
      const gen = this.r.getPMREMGenerator ? this.r.getPMREMGenerator() : (this.gen ??= new THREE.PMREMGenerator(this.r));
      const sky = scene.userData.sky, size = Q.shine > 1 || own ? 256 : 128, was = this.r.getRenderTarget(), old = K; let from = own ?? this.hall; if (!own && sky?.visible) from = this.under(sky);
      const shadows = this.r.shadowMap.autoUpdate; this.r.shadowMap.autoUpdate = false;
      const t = gen.fromScene(from, 0.02, 0.5, 2000, { size });
      this.r.shadowMap.autoUpdate = shadows; this.r.setRenderTarget(was); K = { id, t }; this.kept.set(scene.uuid, K); old?.t.dispose(); while (this.kept.size > 6) { const [k, o] = this.kept.entries().next().value; if (o.t.texture === sheen) break; o.t.dispose(); this.kept.delete(k); }
    } else { this.kept.delete(scene.uuid); this.kept.set(scene.uuid, K); }
    if (own) scene.environment = K.t.texture; hang(Q.shine ? K.t.texture : null);
  }
}

const face = new THREE.Matrix4(), side = new THREE.Vector3(), rise = new THREE.Vector3(), move = new THREE.Vector3();
/** Moves a sun and its target together by less than one shadow pixel, so the pixels stay put on the ground while the sun follows a player. Without this the edges of shadows crawl. */
export function settle(sun) {
  const c = sun.shadow.camera, t = sun.target.position, step = (c.right - c.left) / sun.shadow.mapSize.x; face.lookAt(sun.position, t, c.up); face.extractBasis(side, rise, move); const a = t.dot(side), b = t.dot(rise);
  move.copy(side).multiplyScalar(Math.round(a / step) * step - a).addScaledVector(rise, Math.round(b / step) * step - b); sun.position.add(move); t.add(move);
}
