// The 1970s look, drawn sixteen ways: 0 liquid light, 1 black light, 2 rock poster, 3 op art, 4 stained glass, 5 outer space, 6 inferno, 7 war comic. 8 to 15 are in skins.js.
// Everything reads shared uniforms, so one switch calms the whole game and one number repaints it.
// Rules for every style: colours drift, never flash; bold stripes run along the road, or repeat every 20 m or more if they cross it (under 3 a second at speed); the road is
// darker than its kerbs; surfaces keep their own hue; the screen centre is never warped.
import { Kiln } from './kiln.js';
import { widen } from './widen.js';
import { yule } from '../core/season.js';
import * as THREE from 'three';
import { Q, samples, tune } from './quality.js';
import { Finish, Surroundings, settle, shine, tasteOf } from './finish.js';
import { SKIN_GROUND, SKIN_LIB, SKIN_POST, SKIN_PROP, SKIN_SKY, SKIN_TRACK } from './skins.js';
import { usable, trackNode, groundNode, propNode, flameNode, plumageNode, skyFor, repaint, setSceneLook, advance, worldWeather, trail, uniformOf } from './tsl/index.js';

const linear = (c) => { c = new THREE.Color(c); return new THREE.Vector3(c.r, c.g, c.b); };
/** Point sizes are in screen pixels, so they shrink with the pane being drawn. */
export const PANE = { value: 1 };
export const TRIP = {
  uTime: { value: 0 }, uTrip: { value: 1 }, uSkyDim: { value: 0.86 }, uStyle: { value: 0 }, uGray: { value: 0 }, uSnow: { value: 0 }, uFine: { value: 1 },   // uFine: grain and gloss in roads and ground, from the graphics settings and the style.
  // uSnow: 1 at Christmas, for patches of snow on the ground and on top of the scenery
  // uGray: the colour drained out of a story scene, 0 to 1
  uInk: { value: ['#ff6b00', '#ff1a85', '#6b17d1', '#00b8ad', '#ffc70d'].map(linear) },
  uHorizon: { value: linear('#ff805c') }, uRoadA: { value: linear('#2b124f') }, uRoadB: { value: linear('#1a1a57') },
};
/** Repaint the world from styles.js lookOf(). Takes effect on the next frame; nothing is recompiled. */
export function setLook(l) {
  TRIP.uSnow.value = yule() ? 1 : 0; repaint(l, TRIP.uSnow.value);   // the node materials read their own copy of the same numbers
  TRIP.uStyle.value = l.index; TRIP.uInk.value = l.ink.map(linear); TRIP.uHorizon.value = linear(l.horizon); TRIP.uSkyDim.value = l.skyDim;
  TRIP.uRoadA.value = linear(l.road[0]); TRIP.uRoadB.value = linear(l.road[1]);
}
export function advanceTrip(dt, level) {
  TRIP.uTrip.value += (level - TRIP.uTrip.value) * Math.min(1, dt * 3);
  TRIP.uTime.value += dt * (0.25 + 0.75 * TRIP.uTrip.value);
  if (usable()) advance(dt, level);   // the node materials read their own clock, kept at the same speed
}

export const GLSL = /* glsl */`
uniform float uTime, uTrip, uSkyDim, uGray, uSnow, uFine; uniform int uStyle; uniform vec3 uInk[5]; uniform vec3 uHorizon, uRoadA, uRoadB;
float gFine=0., gGloss=0.;
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
// Five-colour ink wheel; the active biome supplies the inks.
vec3 ink(float t){ t=fract(t)*5.; int i=int(t); int j=i==4?0:i+1; return mix(uInk[i], uInk[j], smoothstep(.15,.85,fract(t))); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
// Fine grain close to the eye, long along the way so it streams past instead of flickering, gone before it could shimmer. Sets how rough the spot is too.
void grain(inout vec3 c, vec2 p, float dist, float gloss){ gGloss=gloss*uFine; float k=uFine*(1.-smoothstep(12.,48.,dist)); if(k<=0.) return; gFine=(noise(p)*.6+noise(p*3.3+7.)*.4-.5)*k; c*=1.+gFine*.13; }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
// Oil-on-water: noise displaced by noise.
float liquid(vec2 p, float t){ vec2 q=vec2(fbm(p+t*.13), fbm(p+vec2(5.2,1.3)-t*.11)); return fbm(p+3.2*q+t*.05); }
// Flower-power tile: petals inside rings.
float flower(vec2 p, float petals, float spin){ vec2 c=fract(p)-.5; float r=length(c), a=atan(c.y,c.x)+spin; return r - (.27+.11*cos(a*petals)); }
// Square wave, one cycle per unit, that melts to grey before it can shimmer.
float bar(float x){ float w=fwidth(x); return mix(clamp((abs(fract(x)-.5)*4.-1.)/(4.*w+1e-5)+.5,0.,1.), .5, smoothstep(.3,.8,w)); }
// Thin line at every whole x, w wide in units of x, never thinner than a pixel but fading instead.
float wire(float x, float w){ float a=fwidth(x), d=abs(fract(x-.5)-.5); return (1.-smoothstep(w*.5,w*.5+a*1.2+1e-5,d))*(1.-smoothstep(.25,.7,a)); }
// Pane of glass: x = distance to the lead, y = pane id, z = distance from the pane's middle.
vec3 pane(vec2 p){ vec2 n=floor(p), f=fract(p); float a=8., b=8., id=0.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j); float d=length(g+.1+.8*vec2(hash(n+g),hash(n+g+57.))-f); if(d<a){ b=a; a=d; id=hash(n+g+11.); } else b=min(b,d); }
  return vec3(b-a,id,a); }
float lead(float d, float w){ float a=fwidth(d); return 1.-smoothstep(w,w+a+1e-4,d); }
const vec3 VELVET=vec3(.006,.002,.014), PRESS=vec3(.018,.004,.028), CHALK=vec3(.78,.76,.70), SOOT=vec3(.012,.012,.015);
// Round craters on two scales: x = light on the rim (-1..1), y = how deep inside a bowl.
vec2 craters(vec2 p){ vec2 o=vec2(0.); for(int i=0;i<2;i++){ vec2 n=floor(p), f=fract(p)-.5; float h=hash(n+float(i)*17.), r=.16+.22*h; vec2 q=f-(vec2(hash(n+3.),hash(n+9.))-.5)*(.9-2.*r)*.9; float d=length(q)/r;
    float rim=smoothstep(.55,.95,d)*smoothstep(1.35,1.,d)*step(.3,h); o.x+=rim*dot(q/(length(q)+1e-4),vec2(.6,.8))*(i==0?1.:.6); o.y=max(o.y,step(.3,h)*smoothstep(1.,.6,d)); p=p*2.7+5.3; } return o; }
// Pin-sharp stars on a flat chart.
float stars(vec2 p, float dens){ vec2 n=floor(p); vec2 o=.2+.6*vec2(hash(n+2.),hash(n+7.)); float h=hash(n), d=length(fract(p)-o), a=fwidth(p.x)+fwidth(p.y); return step(1.-dens,h)*(1.-smoothstep(.03+.05*fract(h*91.),.05+.05*fract(h*91.)+a,d)); }
// Heat to colour in the map's own inks: soot, embers, flame, white-hot.
vec3 blaze(float h){ vec3 c=mix(vec3(.010,.004,.008), uInk[2]*.45, smoothstep(.05,.30,h)); c=mix(c,uInk[0],smoothstep(.25,.50,h)); c=mix(c,uInk[1],smoothstep(.45,.70,h)); c=mix(c,uInk[3],smoothstep(.65,.90,h)); return mix(c,vec3(1.,.96,.80),smoothstep(.90,1.15,h)); }
// Lazy art-nouveau curls, about -2..2.
float curls(vec2 p){ p+=1.3*vec2(sin(p.y*.8+uTime*.05),cos(p.x*.7-uTime*.04)); return sin(p.x+1.6*sin(p.y*.7))+cos(p.y*.9+1.4*sin(p.x*.6)); }
${SKIN_LIB}`;

const bind = (sh, extra) => Object.assign(sh.uniforms, TRIP, extra);

/** Patch a lit three.js material so pattern colours still receive light, fog and shadows. */
export function patch(mat, key, { vertHead = '', vert = '', fragHead = '', frag, uniforms }) {
  mat.onBeforeCompile = (sh) => {
    bind(sh, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${vertHead}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${vert}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${GLSL}\n${fragHead}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${frag}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor - gGloss + gFine * .25, .12, 1.);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * glow;');
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

export const KIND = { asphalt: 0, sand: 1, lagoon: 2, boardwalk: 3, ice: 4, mud: 5, kerb: 6, wall: 7, skirt: 8, ramp: 9, plain: 10, pad: 11, geyser: 12, snow: 13, lava: 14, ash: 15 };

export function trackMaterial() {
  if (usable()) return trackNode();
  return patch(shine(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), 0.16), 'track', {
    vertHead: 'attribute vec4 aTrk; varying vec4 vTrk; varying vec3 vW;', vert: 'vTrk = aTrk; vW = position;',
    fragHead: `varying vec4 vTrk; varying vec3 vW; ${SKIN_TRACK}`,
    frag: /* glsl */`
      float s=vTrk.x, d=vTrk.y, h=vTrk.w; int k=int(vTrk.z+.5); float glow=.12; vec3 c=diffuseColor.rgb;
      float far = 1. - smoothstep(60., 220., length(vW - cameraPosition));   // fade fine patterns before they shimmer
      vec3 deep=mix(uRoadA, uRoadB, .5+.5*sin(s*.01)); vec2 way=vec2(d, s*.2);   // patterns stretched along the run, so they stream past instead of blinking
      if(uStyle>7 && (k==6 || (k==7 && !(vColor.r>.9 && vColor.g<.3)))) skinRoad(k,s,d,h,d,vec3(0.),vec3(0.),deep,far,c,glow);
      else if(k==6){ // kerbs: brightest thing on the ground, so the edge always reads
        vec3 gap=uStyle==1?ink(s*.012 - uTime*.12)*.22:uStyle==2?lin(vec3(1.,.93,.74)):vec3(1.), dye=uStyle==3?uInk[1]:uStyle>=6?uInk[0]:ink(s*.012 - uTime*.12); if(uStyle>=6) gap=lin(vec3(1.,.90,uStyle==6?.55:.72));
        c=mix(gap, dye, step(.5,fract(s*.05))); glow=uStyle==1?1.5:.75;
      } else if(k==7){ // barriers
        float y=vW.y*.9;
        c=ink(s*.006 + vW.y*.09 - uTime*.08); glow=.42;
        if(uStyle==1){ float w=wire(y+.25*sin(s*.09),.16); c=mix(VELVET,c,w); glow=.1+1.5*w; }
        else if(uStyle==2){ c=ink(floor(y*1.6+.5*sin(s*.07))*.2+floor(s*.02)*.4); }
        else if(uStyle==3){ c=mix(SOOT,CHALK,bar(y*1.3+.8*sin(s*.06))); glow=.15; }
        else if(uStyle==4){ vec3 q=pane(vec2(s*.12,vW.y*.5)); c=ink(q.y)*(1.1-.4*q.z)*(1.-lead(q.x,.05)); glow=.7; }
        else if(uStyle==6){ float f=fbm(vec2(s*.05,y*.8-uTime*.35)); c=blaze(.25+.75*f+.15*sin(s*.045)); glow=.55; }
        else if(uStyle==7){ float row=floor(y*3.2); vec2 b=fract(vec2(s*.42+row*.5,y*3.2))-.5; float id=hash(vec2(floor(s*.42+row*.5),row)); c=mix(lin(vec3(.78,.62,.36)),lin(vec3(.95,.82,.54)),id*mix(.4,1.,far)); c=mix(c,PRESS,smoothstep(.40,.47,max(abs(b.x),abs(b.y)))*far*.85); glow=.16; }   // sandbags
        else if(uStyle==5){ float win=smoothstep(.30,.24,length((fract(vec2(s*.125,y*.9+.05))-.5)*vec2(2.2,1.))); c=mix(lin(vec3(.10,.09,.20)), ink(floor(s*.125)*.2), win*.9); glow=.12+win*.9; }
        if(vColor.r>.9 && vColor.g<.3) { c=mix(vec3(1.), lin(vec3(1.,.1,.2)), step(.5,fract(s*.05))); glow=.8; } // corner warning, same in every style
      } else if(k==9){ float ch=fract((s + abs(d)*.7)*.13 - uTime*.5), nr=smoothstep(9.,24.,length(vW-cameraPosition)); c=mix(lin(vec3(.10,.05,.2)), lin(vec3(1.,.78,.05)), mix(.5+.09*sin(ch*6.2832), smoothstep(.45,.5,ch), nr)); glow=.5;   // bold from afar, calm underfoot: at full speed stripes this size would strobe
      } else if(k==11){ float ch=fract((s + abs(d)*.8)*.45 - uTime*1.6), nr=smoothstep(8.,18.,length(vW-cameraPosition)); c=mix(lin(vec3(.0,.25,.35)), lin(vec3(.35,1.,.95)), mix(.6+.12*sin(ch*6.2832), smoothstep(.42,.5,ch), nr)); glow=1.1;   // boost pad
      } else if(k==12){ float r=length(vec2(s,d)); float rg=smoothstep(.2,.0,abs(fract(r*.8-uTime*.7)-.5)); c=mix(lin(vec3(.12,.03,.05)), lin(vec3(1.,.35,.02)), rg*step(r,2.9)); if(r>2.9) discard; glow=.9;   // geyser vent
      } else if(k==14){ // lava, the same in every style: glowing seams between dark crusts, sliding along
        float n=liquid(way*.16+vec2(0.,uTime*.10),uTime*.7); c=mix(lin(vec3(1.,.34,.02)), lin(vec3(1.,.72,.12)), smoothstep(.42,.30,n)); c=mix(c, lin(vec3(.20,.03,.02)), smoothstep(.52,.62,n)*.85); glow=.85;
      } else if(k==10){ // start line and road marks: as coloured by the mesh
      } else if(uStyle==0){
        if(k==0){ // slow ribbons running down a dark road
          float w = sin(d*1.05 + 2.4*sin(s*.05) + .8*sin(s*.021 + d*.3) - uTime*.7);
          c = mix(deep, mix(deep, ink(s*.0016+uTime*.03), .40), mix(.5,smoothstep(-.18,.18,w),far));
        } else if(k==1){ // sand: golden contour lines
          float n=liquid(way*.05,uTime); c=mix(lin(vec3(.93,.56,.10)), lin(vec3(.99,.80,.28)), mix(.5,smoothstep(.4,.6,fract(n*9.)),far));
        } else if(k==2){ // lagoon: oil on water
          float n=liquid(way*.07,uTime*2.); c=mix(lin(vec3(.0,.42,.62)), lin(vec3(.25,.95,.85)), mix(.5,smoothstep(.35,.65,fract(n*6.-uTime*.1)),far)); glow=.3;
        } else if(k==3){ // boardwalk: chunky rainbow planks
          c=ink(floor(d*.45+.5)*.2+s*.002)*.62; c*=.86+.14*step(.10,fract(s*.25))*far+.14*(1.-far);
        } else if(k==4){ c=lin(vec3(.72,.86,1.)); c=mix(c, ink(noise(way*.3)+uTime*.05),.25);
        } else if(k==5){ // run-off: paisley mud
          vec2 p=vec2(d,s*.45)*.22; p+=.35*vec2(sin(p.y*2.+uTime*.4),cos(p.x*2.)); float f=flower(p,2.,hash(floor(p))*6.28);
          c=mix(lin(vec3(.25,.12,.10)), lin(vec3(.48,.26,.10)), mix(.4,smoothstep(.03,-.03,f)*.9 + smoothstep(.03,.0,abs(f-.06))*.6,far));
        } else if(k==15){ float n=fbm(way*.22); c=mix(lin(vec3(.30,.26,.29)), lin(vec3(.50,.44,.46)), n); c=mix(c,uInk[1],smoothstep(.72,.80,n)*.5*far);   // ash with embers in it
        } else if(k==8){ c=ink(floor(vW.y*.7 + s*.01)*.2+.4)*.55;
        } else if(k==13){ float n=liquid(way*.09,0.); c=mix(lin(vec3(.80,.86,1.)), mix(vec3(1.),ink(n*2.),.22), smoothstep(.35,.65,fract(n*5.))); }
      } else {
        // The other styles redraw each surface from a dark and a light tone of its own hue.
        vec3 A=deep, B=mix(deep, ink(s*.0016+uTime*.03), .5);
        if(k==1){ A=lin(vec3(.86,.48,.08)); B=lin(vec3(1.,.82,.30)); } else if(k==2){ A=lin(vec3(.0,.34,.60)); B=lin(vec3(.25,.95,.88)); }
        else if(k==3){ A=ink(floor(d*.5+.5)*.2)*.32; B=ink(floor(d*.5+.5)*.2)*.7; } else if(k==4){ A=lin(vec3(.52,.76,1.)); B=lin(vec3(.88,.97,1.)); }
        else if(k==5){ A=lin(vec3(.24,.11,.10)); B=lin(vec3(.55,.29,.12)); } else if(k==8){ A=ink(s*.004+.4)*.25; B=ink(s*.004+.4)*.6; }
        else if(k==13){ A=lin(vec3(.70,.79,1.)); B=lin(vec3(.97,.98,1.)); } else if(k==15){ A=lin(vec3(.28,.24,.27)); B=lin(vec3(.52,.46,.48)); }
        if(uStyle==4){ if(k==4){ A=lin(vec3(.13,.34,.78)); B=lin(vec3(.50,.78,.98)); } else if(k==13){ A=lin(vec3(.58,.60,.86)); B=lin(vec3(.86,.84,.98)); } }   // white glass would drown the kerbs
        else if(k==4||k==13){ A*=uStyle>7?.66:.52; B*=uStyle>7?.72:.56; }   // dazzling snow makes every passing line a flash
        bool road=k==0||k==3, pale=k==4||k==13||k==1; vec2 p=way;
        if(uStyle>7) skinRoad(k,s,d,h,0.,A,B,deep,far,c,glow);
        else if(uStyle==1){ // fluorescent lines on velvet
          float x=road ? d*.42+.7*sin(s*.045)+.25*sin(s*.11+d*.3) : curls(p*.11)*1.6;
          float w=wire(x,k==0?.07:.13); vec3 dye=k==0?ink(floor(x+.5)*.2+s*.002):k==4||k==13?A*vec3(.35,.7,1.2):B; bool cold=k==4||k==13; float body=k==0?.0:cold?.12:.10;   // snow: dimmer blue lines, or they flash
          c=mix(mix(VELVET,B,body), dye, w*(k==0?.55:cold?.8:1.)); glow=.25+w*(k==0?.5:cold?.4:1.1);
        } else if(uStyle==2){ // flat ink, two tones and a drawn line
          float x=road ? d*.20+.9*sin(s*.032)+.35*sin(s*.075+d*.25) : curls(p*.10)*.9; float m=bar(x);
          c=mix(A,B,k==0?m*.8:pale?.25+.5*m:m); c=mix(c,PRESS,wire(x*2.+.5,k==0?.05:.10)*(k==0?.5:pale?.35:.85)); glow=.2;
        } else if(uStyle==3){ // illusions; hue survives only where grip changes
          if(k==0){ c=mix(SOOT*.7, vec3(.045), bar(d*.34+1.1*sin(s*.05)*(.5+.5*cos(d*.12)))); }
          else if(k==3){ c=mix(SOOT, uInk[1]*.55, bar(d*.25+.6*sin(s*.05))); }
          else if(k==5||k==8){ c=mix(SOOT, k==5?B*1.3:CHALK, bar((d+(k==8?vW.y:0.))*.30+.9*sin(s*.09))); }
          else { vec2 q=p*.12; q+=.5*sin(q.yx*1.3+uTime*.1); float m=bar(q.x+.4*sin(q.y*3.)); c=mix(k==1?B*.45:A, k==1?B:k==2?CHALK*1.15:B*1.05, m); }
          glow=.06;
        } else if(uStyle==5){ // moon rock; the road is a strip of deep sky with stardust in it
          if(k==0){ float n=fbm(vec2(d*.16+.6*sin(s*.02),s*.018)); c=mix(lin(vec3(.035,.03,.11)), ink(n*1.6+s*.001), .06+.22*smoothstep(.45,.8,n)); c+=stars(vec2(d*.9,s*.35),.22)*far*.5; glow=.35; c+=ink(s*.0016)*wire(d*.2,.02)*.25; }
          else if(k==3){ c=mix(A,B,.5+.5*sin(d*.6+.5*sin(s*.05)))*.8; glow=.2; }
          else if(k==2){ float n=liquid(p*.05,uTime*1.5); c=mix(A*.5,B,smoothstep(.35,.75,n)); c+=stars(p*.5,.2)*far*.6; glow=.4; }
          else { vec2 q=craters(p*.10)*mix(.3,1.,far); c=mix(B,A,.35+.5*q.y)*(1.+.45*q.x); glow=.1; }
        } else if(uStyle==6){ // charred ground split by glowing cracks, hot-rod flames licking in from the road's edges
          vec3 q=pane(road?vec2(d*.20,s*.040):p*.13); float hot=(.55+.45*sin(uTime*.6+q.y*30.))*far;
          if(road){ c=mix(k==0?deep*1.25:A, B*.8, .22*fbm(vec2(d*.5,s*.06))); c=mix(c, blaze(.62), lead(q.x,.022)*hot*.6); glow=.16+lead(q.x,.022)*hot*.5;
            float e=h-abs(d), side=d<0.?0.:2.1, tip=.7+2.2*pow(.5+.5*sin(s*.11+side),2.)+.5*sin(s*.23+side*2.+uTime*.8);
            float lick=smoothstep(.10,-.10,e-tip); c=mix(c, blaze(.98-.52*clamp(e/max(tip,.2),0.,1.)), lick*.80*mix(.6,1.,far)); glow+=lick*.35; }
          else { c=mix(A*.55,B*.9,smoothstep(.3,.75,fbm(p*.25))); if(!pale) c=mix(c, blaze(.60), lead(q.x,.03)*hot*.55); glow=.14; }
        } else if(uStyle==7){ // flat cheap inks with brushed edges; the printed dots and outlines come later, over the whole picture
          if(road){ float x=d*.16+.35*sin(s*.027)+.12*sin(s*.09+d*.5), m=bar(x); c=mix(k==0?deep*.9:A*1.1, k==0?mix(deep,uInk[4],.16)*1.5:B*.85, m*.75); glow=.14; }
          else { float n=fbm(p*.26), a=fwidth(n)*1.5+.004, m=smoothstep(.5-a,.5+a,n); c=mix(A*(pale?.9:.8),B,m); c=mix(c,PRESS,(1.-smoothstep(.012,.012+a,abs(n-.5)))*far*(pale?.4:.8)); glow=.1; }
        } else { // leaded panes, long diamonds on the road
          vec3 q=pane(road?vec2(d*.27,s*.085):p*.17); c=mix(A,B,q.y*(k==0?.75:1.))*(1.15-.45*q.z);
          c=mix(c, vec3(.004,.003,.01), lead(q.x,k==0?.035:.05)*mix(.35,1.,far)*(pale?.6:1.)); glow=k==0?.28:.10;
        }
      }
      grain(c, k==7||k==8?vec2(s*1.6,vW.y*5.):vec2(d*8.,s*3.), length(vW-cameraPosition), k==0||k==3?.16:k==2||k==4?.5:k==11?.3:0.); diffuseColor.rgb=c;`,
  });
}

export function groundMaterial() {
  if (usable()) return groundNode();
  return patch(new THREE.MeshStandardMaterial({ roughness: 1 }), 'ground', {
    vertHead: 'varying vec3 vW;', vert: 'vW=(modelMatrix*vec4(position,1.)).xyz;', fragHead: `varying vec3 vW; ${SKIN_GROUND}`,
    frag: /* glsl */`
      float glow=.14, dist=length(vW-cameraPosition);
      float near=1.-smoothstep(90.,260.,dist); vec2 g=vW.xz*.045; vec3 c;
      if(uStyle>7) skinGround(vW.xz,dist,near,c,glow);
      else if(uStyle==1){ // glowing daisies and contour lines
        float x=curls(vW.xz*.022)*2.2, w=wire(x,.05), f=flower(g,6.,uTime*.15), id=hash(floor(g));
        c=mix(VELVET, ink(floor(x+.5)*.2+.1), w*.8); float o=(smoothstep(.035,.0,abs(f))+smoothstep(.03,.0,abs(length(fract(g)-.5)-.09)))*near*step(.35,id);
        c=mix(c, ink(id+uTime*.02), clamp(o,0.,1.)); glow=.2+w*.5+o*1.1;
      } else if(uStyle==2){ // fat ribbons of flat ink
        float x=curls(vW.xz*.020)*2.; c=ink(floor(x)*.2+.1)*.72; c=mix(c, c*.45+uInk[4]*.25, step(.62,fract(x))); c=mix(c,PRESS,wire(x,.09)); c=mix(c,PRESS,wire(x+.38,.05)); glow=.16;
      } else if(uStyle==3){ // chequerboard that swells and sinks
        vec2 q=vW.xz*.030; q+=.75*vec2(sin(q.x*.55+uTime*.06),sin(q.y*.55-uTime*.05))*sin(q.yx*.31);
        float a=bar(q.x*.5), b=bar(q.y*.5); c=mix(SOOT*2., CHALK*.8, a+b-2.*a*b); glow=.05;
      } else if(uStyle==4){ // fields of coloured glass
        vec3 q=pane(vW.xz*.045); c=ink(q.y+.02*sin(uTime*.2+q.y*40.))*(.95-.5*q.z)*.8; c=mix(c, vec3(.004,.003,.01), lead(q.x,.045)); glow=.3;
      } else if(uStyle==5){ // cratered moon under coloured light
        vec2 q=craters(vW.xz*.022)*near+craters(vW.xz*.0045+3.)*.9; float n=fbm(vW.xz*.006); vec3 dust=mix(lin(vec3(.30,.28,.42)), ink(n*1.4+.05), .5);
        c=dust*(.50-.20*q.y+.42*q.x+.25*n); glow=.12;
      } else if(uStyle==6){ // cooled plates over a lava sea, with rivers running between them
        vec3 q=pane(vW.xz*.034); float n=fbm(vW.xz*.0065+vec2(uTime*.006,0.)), river=smoothstep(.045,.0,abs(n-.47)), crack=lead(q.x,.035)*near*(.6+.4*sin(uTime*.5+q.y*30.));
        c=mix(blaze(.02), uInk[4]*.35, .25+.45*q.y); c*=.7+.6*fbm(vW.xz*.05); float heat=max(river*(.62+.28*fbm(vW.xz*.03-uTime*.05)), crack*.66); c=mix(c, blaze(heat), smoothstep(.12,.45,heat)); glow=.14+heat*.95;
      } else if(uStyle==7){ // churned fields: flat patches with a drawn edge, and shell holes
        float n=fbm(vW.xz*.011), a=fwidth(n)*1.5+.002; c=mix(mix(uInk[2]*.62,lin(vec3(.36,.25,.14)),.45), mix(uInk[2],lin(vec3(.62,.45,.24)),.35), smoothstep(.42-a,.42+a,n)); c=mix(c, mix(uInk[3],uInk[1],.3)*.62, smoothstep(.60-a,.60+a,n));
        float edge=min(abs(n-.42),abs(n-.60)); c=mix(c,PRESS,(1.-smoothstep(.004,.004+a,edge))*.75*(1.-smoothstep(150.,420.,dist)));
        vec2 q=craters(vW.xz*.030)*mix(.25,1.,near); c=mix(c, lin(vec3(.16,.10,.07)), q.y*.75); c*=1.+.5*q.x; glow=.1;
      } else {
      float n=liquid(vW.xz*.008,uTime*.5); float bands=fract(n*7.-uTime*.03);
      c=mix(ink(floor(n*7.-uTime*.03)*.2+.1), ink(floor(n*7.-uTime*.03)*.2+.3), smoothstep(.86,1.,bands))*.62;
      float f=flower(vW.xz*.045,6.,uTime*.15);
      c=mix(c, ink(hash(floor(vW.xz*.045))+uTime*.02), smoothstep(.02,-.02,f)*near*.85);
      vec2 q=fract(vW.xz*.045)-.5; c=mix(c, lin(vec3(1.,.93,.6)), smoothstep(.11,.09,length(q))*near); }
      if(uSnow>0.){ float q=fbm(vW.xz*.028+7.), a=fwidth(q)*1.5+.004, e=smoothstep(.53-a,.53+a,q)*(uStyle==6?.55:.86); c=mix(c,vec3(.74,.82,.95)*(uStyle==1||uStyle==5?.5:.82)*(.9+.2*smoothstep(.53,.68,q)),e); glow=mix(glow,.1,e); }   // drifts that lie still, so nothing blinks
      grain(c, vW.xz*2.2, dist, 0.); diffuseColor.rgb=c;`,
  });
}

/** Scenery: concentric bands that crawl up the object. */
export function propMaterial(shift, scale = 0.35, glowAmt = 0.25) {
  if (usable()) return propNode(shift, scale, glowAmt);
  return patch(shine(new THREE.MeshStandardMaterial({ roughness: 0.7 }), 0.5), `prop${shift}/${scale}/${glowAmt}`, {
    vertHead: 'varying vec3 vL; varying float vId, vUp;', vert: 'vL=position; vId=0.; vec3 up3=normal; \n#ifdef USE_INSTANCING\n vId=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071); up3=mat3(instanceMatrix)*up3;\n#endif\n vUp=normalize(mat3(modelMatrix)*up3).y;',
    fragHead: `varying vec3 vL; varying float vId, vUp; ${SKIN_PROP}`,
    frag: `float glow=${glowAmt.toFixed(2)}; float an=atan(vL.z,vL.x), r=length(vL.xz)*${scale.toFixed(2)}+vL.y*${(scale * 0.8).toFixed(2)}+.3*sin(an*3.+uTime*.6)*${scale.toFixed(2)}*(uStyle==4?0.:1.);
      float b=(r-uTime*(uStyle==4?0.:.12))*3., id=floor(b); vec3 dye=ink(id*.2+vId+${shift.toFixed(2)});
      if(uStyle>7) skinProp(vL,an,b,vId,${shift.toFixed(2)},${scale.toFixed(2)},dye,glow);
      else if(uStyle==1){ float w=wire(b,.22); dye=mix(VELVET+dye*.05, ink(floor(b+.5)*.2+vId+${shift.toFixed(2)}), w); glow=.2+1.3*w; }
      else if(uStyle==2){ dye=mix(dye,PRESS,wire(b,.13)); glow=min(glow,.5); }
      else if(uStyle==7){ dye=mix(dye,dye*.62,step(.55,fract(b))); dye=mix(dye,PRESS,wire(b,.10)); glow=min(glow,.3); }
      else if(uStyle==3){ dye=mix(SOOT,CHALK,bar(b*.5)); if(fract(vId*7.)>.72) dye=mix(SOOT,uInk[1],bar(b*.5)); glow=min(glow,.12); }
      else if(uStyle==5){ float w=vL.y*${(scale * 1.6).toFixed(2)}+.5*sin(an*2.+vL.y*${scale.toFixed(2)}*2.+uTime*.2)+.25*sin(an*5.-vL.y*${scale.toFixed(2)}*3.); dye=ink(w*.35+vId+${shift.toFixed(2)}); dye*=.55+.45*sin(w*6.); dye+=ink(vId+.4)*.12; glow=max(glow,.3); }
      else if(uStyle==6){ float f=noise(vec2(vL.x*${scale.toFixed(2)}*2.+vId*9.,vL.y*${(scale * 1.6).toFixed(2)}-uTime*.35))*.6+.4*noise(vec2(vL.z*${scale.toFixed(2)}*2.4,vL.y*${(scale * 1.6).toFixed(2)}-uTime*.25)); float lit=smoothstep(.46,.60,f); dye=mix(VELVET*2.+dye*.16, blaze(.50+.9*(f-.46)), lit); glow=.15+lit*.8; }
      else if(uStyle==4){ float seg=an*1.2732+.5*mod(id,2.); dye=ink(hash(vec2(id,floor(seg)))+vId+${shift.toFixed(2)}); dye=mix(dye,vec3(.004,.003,.01),max(wire(b,.12),wire(seg,.10))); glow=max(glow,.35); }
      float cap=uSnow*smoothstep(.42,.56,vUp+.12*sin(an*5.+vId*9.)); dye=mix(dye,vec3(.78,.86,.97)*(uStyle==1||uStyle==5?.55:.85),cap*(uStyle==6?.5:.92)); glow=mix(glow,.1,cap); diffuseColor.rgb=dye;`,
  });
}

/** Living fire: a lathe whose edge is eaten away by rising noise. H is its height. Slow enough never to flicker. */
export function flameMaterial(H) {
  if (usable()) return flameNode(H);   // the node twin of the fire below
  return patch(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), `flame${H}`, {
    vertHead: 'uniform float uTime; varying vec3 vL; varying float vId;', vert: `vL=position; vId=0.; \n#ifdef USE_INSTANCING\n vId=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071);\n#endif
      float k=position.y/${H.toFixed(1)}; transformed.x+=k*k*${(H * 0.16).toFixed(2)}*sin(uTime*1.1+vId*30.+k*3.); transformed.z+=k*k*${(H * 0.12).toFixed(2)}*cos(uTime*.9+vId*20.+k*2.5);`,
    fragHead: 'varying vec3 vL; varying float vId;',
    frag: `float glow=0., k=vL.y/${H.toFixed(1)}; float n=.55*noise(vec2(vL.x*${(5 / H).toFixed(2)}+vId*17., k*3.2-uTime*.95))+.45*noise(vec2(vL.z*${(8 / H).toFixed(2)}+vId*9., k*5.5-uTime*1.3));
      if(k>.30+n*.95) discard; float heat=1.12-k*.95+(n-.5)*.55; diffuseColor.rgb=blaze(clamp(heat,.42,1.15))*(uStyle==3?.8:1.1);`,
  });
}

/** Body patterns. L is a point on the unit sphere of the body part: z runs beak to tail, y up. */
const DECALS = /* glsl */`
float star5(vec2 p){ float a=atan(p.x,p.y), r=length(p); return r*(1.+.42*abs(fract(a*.795775+.5)-.5)*2.)-.0; }
float heartD(vec2 p){ p.y-=.08; p.x=abs(p.x); return length(p-vec2(0.,.55*sqrt(p.x+.001)*.55)); }
vec3 decal(int m, vec3 L, vec3 base, vec3 acc){
  vec2 q=vec2(L.z*1.4,L.y); vec3 dk=base*.22, c=base; float n;
  if(m==1){ float fl=L.z*.9+.25*sin(L.y*9.+uTime*3.)+.12*sin(L.y*21.); return mix(mix(lin(vec3(1.,.75,.05)),lin(vec3(1.,.15,.02)),smoothstep(.0,.55,-fl+.6)),base,smoothstep(.28,.2,fl)); }
  if(m==2){ float b=fract(L.y*2.2+L.z*.6); return b<.62?ink(floor(b*8.)*.2):base; }
  if(m==3){ vec2 p=vec2(L.z,L.y)*2.3; float f=flower(p,6.,.0); c=mix(base,vec3(1.),smoothstep(.02,-.02,f)); return mix(c,lin(vec3(1.,.75,.05)),smoothstep(.13,.1,length(fract(p)-.5))); }
  if(m==4){ vec2 p=floor(vec2(L.z,L.y)*5.); return mod(p.x+p.y,2.)<.5?base:mix(vec3(.02),vec3(1.),step(.5,fract(p.x*.5))); }
  if(m==5){ vec2 p=q*3.; p.x+=.5*floor(mod(p.y,2.)); return mix(acc,base,smoothstep(.27,.30,length(fract(p)-.5))); }                                  // polka
  if(m==6){ return mix(acc,base,smoothstep(.09,.13,abs(fract(q.y*6.)-.5))); }                                                                          // pinstripe
  if(m==7){ float w=q.y*4.+.35*sin(q.x*6.+uTime*.8); n=fract(w); return n<.33?acc:n<.66?lin(vec3(.05,.45,.9)):base; }                                  // surf lines
  if(m==8){ vec2 p=q*2.6; p.x+=.5*floor(mod(p.y,2.)); return mix(lin(vec3(1.,.10,.22)),base,smoothstep(.27,.30,heartD((fract(p)-.5)*vec2(1.,-1.)*-1.))); } // hearts
  if(m==9){ vec2 p=q*2.6; p.x+=.5*floor(mod(p.y,2.)); return mix(lin(vec3(1.,.82,.12)),base,smoothstep(.34,.37,star5(fract(p)-.5))); }                 // stars
  if(m==10){ float a=step(.5,fract(q.x*2.2)), b=step(.5,fract(q.y*2.2)); c=mix(base,lin(vec3(.75,.06,.06)),.5*a+.5*b); return mix(c,acc,.7*max(step(.94,fract(q.x*2.2+.25)),step(.94,fract(q.y*2.2+.25)))); } // plaid
  if(m==11){ vec2 p=q*1.7; float d=abs(fract(p.x)-.5)+abs(fract(p.y)-.5); c=d<.42?(mod(floor(p.x)+floor(p.y),2.)<.5?acc:dk):base; float l=min(abs(fract(p.x+p.y)-.5),abs(fract(p.x-p.y)-.5)); return mix(vec3(1.),c,smoothstep(.02,.04,l)); } // argyle
  if(m==12){ n=fbm(q*2.6+4.); return n<.42?base:n<.52?acc:n<.62?dk:mix(base,ink(.3),.6); }                                                             // camo
  if(m==13){ float w=q.y*3.5+.5*abs(fract(q.x*2.)-.5)*2.; n=fract(w); return n<.3?acc:n<.6?dk:base; }                                                 // zigzag
  if(m==14){ float w=q.x*5.+1.1*sin(q.y*3.5)+.8*noise(q*5.); return mix(vec3(.02,.01,.01),base,smoothstep(.16,.22,abs(fract(w)-.5)*(.6+.8*abs(q.y)))); } // tiger
  if(m==15){ vec3 g=pane(q*4.5); float r=g.z+.12*noise(q*14.); return r<.17?mix(base,lin(vec3(.55,.22,.05)),.7):r<.34?vec3(.025,.012,.01):base; }      // leopard
  if(m==16){ vec2 p=q*vec2(4.,5.); p.x+=.5*mod(floor(p.y),2.); float r=length(vec2(fract(p.x)-.5,fract(p.y)*.8)); return mix(mix(base,acc,.55*fract(p.y)),dk,smoothstep(.46,.52,r)); } // scales
  if(m==17){ vec2 p=q*3.4, r=vec2(1.,1.732), a=mod(p,r)-r*.5, b=mod(p-r*.5,r)-r*.5, h=dot(a,a)<dot(b,b)?a:b; h=abs(h); float d=max(dot(h,vec2(.5,.866)),h.x); return mix(mix(base,lin(vec3(1.,.72,.05)),.65),dk,smoothstep(.40,.44,d)); } // honeycomb
  if(m==18){ n=length(q-vec2(-.1,.35))*4.2; return mod(floor(n),3.)<.5?lin(vec3(.9,.05,.1)):mod(floor(n),3.)<1.5?vec3(1.):lin(vec3(.05,.15,.7)); }       // target
  if(m==19){ vec2 p=q*2.4, f=fract(p); bool a=f.x<.5, b=f.y<.5; float d=fract((p.x+p.y)*4.); return (a&&b)||((a!=b)&&d<.5)?dk:mix(base,vec3(1.),.6); }  // houndstooth
  if(m==20){ float col=floor(q.x*7.), len=.1+.75*hash(vec2(col,3.)); float edge=.45-len+.35*abs(fract(q.x*7.)-.5)*abs(fract(q.x*7.)-.5)*4.; return q.y>edge?ink(col*.37):base; }  // drips
  if(m==21){ vec2 p=q*7., g=floor(p), f=abs(fract(p)-.5); return max(f.x,f.y)>.43?vec3(.85):mix(ink(hash(g)),base,step(.55,hash(g+9.))); }              // mosaic
  if(m==22){ vec2 p=q-vec2(-.1,.3); float a=atan(p.y,p.x)*.159155*2.; n=fract(log(length(p)+.02)*1.1+a-uTime*.05); return n<.5?acc:dk; }                 // spiral
  if(m==23){ vec2 p=q*4.5, g=floor(p), f=fract(p)-.5; float h=hash(g); float l=h<.35?abs(f.y):h<.7?abs(f.x):min(abs(f.x),abs(f.y)); c=mix(dk,lin(vec3(.2,1.,.5)),smoothstep(.09,.05,l)); return mix(c,lin(vec3(1.,.8,.2)),smoothstep(.17,.13,length(f))*step(.6,h)); } // circuit
  if(m==24){ n=fbm(q*2.2+uTime*.02); c=mix(vec3(.01,.005,.05),ink(n*1.4+uTime*.01),smoothstep(.35,.75,n)*.8); return c+vec3(1.,.95,.8)*stars(q*9.,.35)*1.2; }  // galaxy
  if(m==25){ float a=step(.5,fract(q.x*3.)), b=step(.5,fract(q.y*3.)); return mix(vec3(.95),acc.g>.9&&acc.r>.9?base:acc,.5*a+.5*b); }                  // gingham
  if(m==26){ vec2 p=q*6., g=floor(p); float a=hash(g)*6.28; vec2 f=mat2(cos(a),-sin(a),sin(a),cos(a))*(fract(p)-.5); return max(abs(f.x)*1.1,abs(f.y)*2.6)<.33&&hash(g+3.)>.3?ink(hash(g+7.)):base; } // confetti
  if(m==27){ n=fbm(q*2.1+vec2(uTime*.03,2.)); return mix(base,mix(vec3(.82,.88,1.),vec3(1.),smoothstep(.55,.68,n)),smoothstep(.48,.53,n)); }        // clouds
  if(m==28){ vec2 p=q*2.2; p.x+=.5*floor(mod(p.y,2.)); vec2 f=fract(p)-.5; float r=length(f), a=abs(fract(atan(f.y,f.x)*1.2732)-.5); vec3 o=hash(floor(p))<.5?lin(vec3(1.,.55,.05)):lin(vec3(.75,.95,.15)); return r<.40?(r>.35?o:r>.31||a>.42?vec3(1.,.97,.85):mix(o,vec3(1.),.25)):base; } // citrus
  if(m==29){ n=fract(q.y*2.6+abs(fract(q.x*1.6)-.5)*1.7); return n<.25?acc:n<.5?dk:base; }                                                          // chevrons
  if(m==30){ float w=q.x*4.6+.9*noise(q*2.4)+.5*sin(q.y*4.); return mix(vec3(.03),vec3(.96),smoothstep(.20,.26,abs(fract(w)-.5))); }                // zebra
  if(m==31){ n=noise(q*2.5+3.)*.8+noise(q*6.)*.2; return mix(vec3(.97),mix(vec3(.04),base,.25),smoothstep(.55,.58,n)); }                            // cow
  if(m==32){ vec3 g=pane(q*2.7); return mix(vec3(1.,.93,.75),mix(lin(vec3(.66,.35,.12)),base,.35),smoothstep(.05,.10,g.x)); }                        // giraffe
  if(m==33){ vec2 p=q*vec2(3.2,6.4); p.x+=.5*mod(floor(p.y),2.); vec2 f=abs(fract(p)-.5); return f.x>.46||f.y>.42?vec3(.86,.80,.72):mix(lin(vec3(.72,.24,.13)),base,.25+.4*hash(floor(p))); } // bricks
  if(m==34){ vec2 p=q*2.4, g=floor(p), f=fract(p)-.5; float k=hash(g); float d=abs(f.x)+abs(f.y); c=k<.34?(f.x*f.y>0.?acc:base):k<.67?(d<.5?ink(hash(g+2.)):base):(max(abs(f.x),abs(f.y))<.25?dk:ink(hash(g+5.))); return max(abs(f.x),abs(f.y))>.465?vec3(.95):c; } // quilt
  if(m==35){ vec2 p=q-vec2(-.1,-.35); float a=atan(p.y,p.x); return length(p)<.24?lin(vec3(.95,.10,.12)):fract(a*2.5465)<.5?lin(vec3(1.,.78,.15)):mix(base,vec3(1.),.15); } // rising sun
  if(m==36){ n=(noise(q*1.3+9.)*.75+noise(q*2.6)*.25)*7.; return mix(acc,mix(base*.6,base*1.15,fract(floor(n)*.27)),smoothstep(.06,.12,abs(fract(n)-.5))); }                 // contour map
  if(m==37){ vec2 p=q*1.9; p.x+=.5*floor(mod(p.y,2.)); vec2 f=fract(p)-.5; float w=abs(f.x-(f.y>0.?.16:-.16)+f.y*.55); return mix(lin(vec3(1.,.90,.15)),base,max(smoothstep(.10,.13,w),step(.44,abs(f.y)))); } // bolts
  if(m==38){ vec2 p=q*2.1; p.x+=.5*floor(mod(p.y,2.)); vec2 f=fract(p)-.5; f=mat2(.8,-.6,.6,.8)*f; f.x+=.55*f.y*abs(f.y); float r=length(f*vec2(1.7-.9*f.y,1.)); return r<.11?dk:r<.19?acc:r<.27?ink(hash(floor(p))):r<.33?vec3(1.):base; } // paisley
  if(m==39){ vec2 p=q*1.7; p.x+=.5*floor(mod(p.y,2.)); return abs(L.x)<.05&&L.y>0.?vec3(.02):length(fract(p)-.5)<.24?vec3(.02):lin(vec3(.92,.08,.08)); } // ladybird
  if(m==40){ vec2 p=mat2(.707,-.707,.707,.707)*q*6.5; float k=.14+.34*smoothstep(-.8,.8,q.y); return mix(acc,base,smoothstep(k-.03,k+.03,length(fract(p)-.5))); } // halftone
  if(m==41){ c=lin(vec3(.05,.16,.45)); for(int i=0;i<2;i++){ vec2 p=q*vec2(2.4,4.)+vec2(.5*float(i),.5*float(i)); vec2 f=vec2(fract(p.x)-.5,fract(p.y)*.55); float r=length(f); if(r<.5) c=fract(r*6.+.1)<.5?vec3(.95):mix(lin(vec3(.08,.30,.70)),base,.3); } return c; } // woodblock waves
  if(m==42){ vec3 g=pane(q*3.1); return mix(vec3(.01),ink(g.y*1.7)*1.25,smoothstep(.04,.08,g.x)); }                                                  // cathedral glass
  if(m==43){ vec3 g=pane(q*2.6+.12*noise(q*8.)); return mix(lin(mix(vec3(1.,.28,.02),vec3(1.,.85,.25),.5+.5*sin(uTime*.9+g.y*6.))),mix(vec3(.035,.02,.02),base,.12),smoothstep(.03,.14,g.x)); } // magma cracks
  if(m==44){ vec2 p=q*1.8, f=fract(p)-.5; float a=atan(f.y,f.x), r=length(f), arm=abs(fract(a*.95493+.5)-.5)*r*2.1; float k=min(arm,abs(fract(r*7.)-.5)*.16+arm*.45); return mix(vec3(.93,.98,1.),mix(base,lin(vec3(.35,.65,1.)),.45),smoothstep(.02,.055,k+step(.46,r))); } // frost
  if(m==45){ c=mix(vec3(.01,.015,.07),base*.25,.4); vec2 p=q*2.6, g=floor(p), f=fract(p); vec2 A=vec2(hash(g),hash(g+4.))*.6+.2; for(int i=0;i<2;i++){ vec2 o=i==0?vec2(1.,0.):vec2(0.,1.); vec2 B=o+vec2(hash(g+o),hash(g+o+4.))*.6+.2, e=B-A; float t=clamp(dot(f-A,e)/dot(e,e),0.,1.); c=mix(c,acc*.8,smoothstep(.03,.012,length(f-A-e*t))*step(.35,hash(g+o*7.))); } return mix(c,vec3(1.,.95,.75),smoothstep(.10,.05,length(f-A))); } // star map
  if(m==46){ vec2 w=vec2(fbm(q*1.6),fbm(q*1.6+5.)); n=fbm(q*1.5+w*1.8); return mix(mix(base,vec3(1.),.35),ink(n*1.6+.1),smoothstep(.25,.7,w.x+.12)*.8)*(.85+.3*smoothstep(.45,.5,n)); } // watercolour
  if(m==47){ n=noise(q*2.3+7.); float k=noise(q*3.+20.); return n>.60?lin(vec3(.95,.22,.05)):k>.68?vec3(.04):mix(vec3(.97),vec3(.86,.88,.92),step(.40,length(fract(q*6.+vec2(.5*mod(floor(q.y*6.),2.),0.))-vec2(.5,.1)))); } // koi
  if(m==48){ float w=q.y*2.+.6*fbm(vec2(q.x*2.2+uTime*.06,1.)), r=pow(.5+.5*sin(w*5.),3.); return mix(vec3(.01,.02,.08),mix(lin(vec3(.1,1.,.5)),lin(vec3(.65,.2,1.)),smoothstep(-.6,.8,q.y)),r*.95)+vec3(.9)*stars(q*10.,.2)*(1.-r); } // aurora
  if(m==50){ float s=fract((q.x+q.y)*2.1), w=smoothstep(.0,.03,s)*smoothstep(.52,.49,s), t=smoothstep(.72,.74,s)*smoothstep(.80,.78,s); return mix(vec3(.97),lin(vec3(.88,.06,.14)),max(w,t)); } // candy cane
  if(m==51){ vec2 p=q*1.7; p.x+=.5*floor(mod(p.y,2.)); vec2 f=fract(p)-.5; float a=atan(f.y,f.x), r=length(f), s=abs(fract(a*.95493+.5)-.5)*1.0472, y=r*sin(s), x=r*cos(s); float k=min(y,min(abs(y-(x-.16)*.9)*.75+step(x,.16)+step(.27,x),abs(y-(x-.25)*.9)*.75+step(x,.25)+step(.34,x))); return mix(base*.8,vec3(.97),smoothstep(.024,.012,k)*step(r,.38)); } // snowflakes
  if(m==52){ float r=q.y*5., k=mod(floor(r),4.), f=fract(r), x=q.x*5.; vec3 red=lin(vec3(.82,.09,.14)), gr=lin(vec3(.10,.45,.24)), cr=vec3(.93,.90,.82); vec3 v=k<.5?mix(red,cr,step(abs(f-.5-.28*(abs(fract(x)-.5)*4.-1.)),.13)):k<1.5?mix(gr,cr,step(length(vec2(fract(x)-.5,f-.5)),.2)):k<2.5?mix(red,lin(vec3(1.,.75,.2)),step(abs(fract(x)-.5)+abs(f-.5),.28)):mix(cr,gr,step(abs(fract(x*.5)-.5)*1.6,(1.-f)*.62)*step(.1,f)); return v*(.82+.18*sin(q.y*110.+3.*abs(sin(q.x*55.)))); } // the sweater from your aunt
  if(m==53){ vec2 p=q*3.2; p.x+=.5*floor(mod(p.y,2.)); vec3 v=mix(lin(vec3(.10,.42,.26)),vec3(.95),step(length(fract(p)-.5),.13)); float w=min(abs(L.x)*1.25,abs(L.z+.05)); return w<.055?vec3(.02):w<.045+.07?lin(vec3(1.,.72,.16))*(.8+.3*step(.03,abs(w-.085))):v; } // gift wrap
  if(m==49){ vec2 p=q-vec2(-.1,.1); float a=abs(fract(atan(p.y,p.x)*.95493+uTime*.01)-.5), r=length(p); vec2 k=vec2(a*r*2.2,r*1.7); return ink(floor(k.x*3.+sin(k.y*4.)*1.2)*.23+floor(k.y*2.)*.31)*1.1; } // kaleidoscope
  return base; }
`;
/** Lit feathers: soft paisley drift, warm rim. decal: a pattern above. finish: 1 shot silk, 2 sequins. */
export function plumage(color, decal = 0, { accent = '#ffffff', finish = 0, tip = null } = {}) {
  if (usable()) return plumageNode(color, decal, { accent, finish, tip });
  return patch(shine(new THREE.MeshStandardMaterial({ color, roughness: 0.6 }), 0.45), 'plumage', {
    uniforms: { uDecal: { value: decal }, uFinish: { value: finish }, uAccent: { value: new THREE.Color(accent) }, uSheen: { value: new THREE.Color(tip ?? accent) } },
    vertHead: 'varying vec3 vL; varying vec3 vVN;', vert: 'vL=position; vVN=normalMatrix*normal;', fragHead: `varying vec3 vL; varying vec3 vVN; uniform float uDecal; uniform int uFinish; uniform vec3 uAccent, uSheen; ${DECALS}`,
    frag: `float a=atan(vL.y,vL.z), r=length(vL.yz); float sw=.5+.5*sin(a*3.+r*9.-uTime*1.2);
      float face=abs(normalize(vVN).z), rim=pow(1.-face,2.5); float glow=.2+rim*.7;
      if(uFinish==1){ float k=face*2.2+a*.16+uTime*.03; diffuseColor.rgb=mix(diffuseColor.rgb, .5+.5*cos(6.28318*(k+vec3(0.,.33,.67))), .42); diffuseColor.rgb=mix(diffuseColor.rgb,uSheen,smoothstep(.75,.25,face)*.5); }
      else if(uFinish==2){ vec2 q=vec2(atan(vL.x,vL.z)*5.,vL.y*9.); q.x+=.5*mod(floor(q.y),2.); float h=hash(floor(q)), d=length(fract(q)-.5); diffuseColor.rgb=mix(diffuseColor.rgb*.45, mix(diffuseColor.rgb*1.25,uSheen,step(.72,h)), smoothstep(.5,.42,d)); glow+=.55*smoothstep(.5,.3,d)*(.35+.65*h); }
      vec3 base=diffuseColor.rgb;
      diffuseColor.rgb=mix(base, ink(sw*.4+uTime*.05), sw*(uStyle==0?.3:.12)*uTrip);
      if(uStyle==1) glow+=.1; else if(uStyle==5||uStyle==6) glow+=.1+rim*.1; else if(uStyle==2) diffuseColor.rgb=mix(diffuseColor.rgb, base*.55, step(.62,sw)*.6);
      if(uDecal>.5) diffuseColor.rgb=decal(int(uDecal+.5), vL, diffuseColor.rgb, uAccent);
      diffuseColor.rgb=mix(diffuseColor.rgb, vec3(1.,.95,.8), rim*.5);`,
  });
}

export function makeSky() {
  // The node sky: its own sky for the core styles, the shared poster sky until skins.js is ported.
  if (usable()) return skyFor();
  const m = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...TRIP },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w; }',
    fragmentShader: `${GLSL} ${SKIN_SKY} varying vec3 vD; void main(){
      vec3 v=normalize(vD); float up=clamp(v.y,0.,1.);
      vec2 p=v.xz/(.35+up)*1.3; float n=uStyle==0?liquid(p,uTime):0.;
      vec3 c; if(uStyle==0){ float t=n*2.2+uTime*.025; c=ink(t); float line=abs(fract(n*8.-uTime*.06)-.5);
      c=mix(c, c*.35, smoothstep(.09,.02,line)*.7); }
      // Poster sun: scalloped rings on the horizon
      vec3 sd=normalize(vec3(.45,.30,.84)); float ang=acos(clamp(dot(v,sd),-1.,1.));
      vec3 e=normalize(cross(sd,vec3(0,1,0))), g=cross(e,sd); float az=atan(dot(v,g),dot(v,e));
      float R=ang*(1.+.09*cos(az*12.+uTime*.35)); float ring=floor(R*17.-uTime*.25);
      if(uStyle>7) c=skinSky(v,ang,az,sd,e,g);
      else if(uStyle==1){ // neon smoke rings and a tube-light sun
        float x=curls(p*1.5)*2.4+uTime*.03, q=R*13.-uTime*.2; c=mix(VELVET, ink(floor(x+.5)*.2), wire(x,.055));
        c=mix(c, mix(VELVET,ink(floor(q+.5)*.2),wire(q,.24)), smoothstep(.56,.54,R)); c=mix(c, uInk[4], smoothstep(.105,.095,R));
      } else if(uStyle==2){ // flowing hair around a sunburst, all flat ink
        float x=az*1.9099+1.1*sin(ang*3.2-uTime*.08)+.5*sin(ang*7.+az*3.); float q=R*11.-uTime*.15;
        c=ink(floor(x)*.2); c=mix(c, lin(vec3(1.,.90,.66)), step(.8,fract(x))); c=mix(c,PRESS,max(wire(x,.05),wire(x+.2,.03))*smoothstep(.40,.46,ang));
        c=mix(c, mix(ink(floor(q)*.2+.6),PRESS,wire(q,.10)), smoothstep(.43,.42,R)); c=mix(c, lin(vec3(1.,.90,.66)), smoothstep(.125,.12,R));
      } else if(uStyle==3){ // turning tunnel, one hot disc
        float q=log(ang+.06)*2.6; vec3 dim=vec3(.10,.10,.115), lit=CHALK*.72; c=mix(dim,lit,bar(az*.95493+.9*sin(q*1.7-uTime*.07)+q*.6)); float k=bar(ang*7.-uTime*.05);
        c=mix(c, mix(dim,lit,k), smoothstep(.50,.495,ang)); c=mix(c, uInk[1], smoothstep(.27,.265,ang));
        c=mix(c, vec3(.42), .45*smoothstep(.5,1.2,ang));
      } else if(uStyle==7){ // a comic's splash page: speed rays around the sun, flat clouds with inked bellies
        float rays=bar(az*1.27324+uTime*.012); vec3 high=mix(uInk[4],uInk[4]*.62+uInk[3]*.12,rays), low=mix(uInk[1],mix(uInk[1],uInk[0],.42),rays); c=mix(low,high,smoothstep(.16,.62,v.y+.10*sin(az*2.)-.18*smoothstep(1.2,.2,ang)));
        c=mix(c, lin(vec3(1.,.92,.66)), smoothstep(.215,.21,ang)); c=mix(c,PRESS,smoothstep(.215,.21,ang)*smoothstep(.198,.203,ang)); c=mix(c,uInk[0],smoothstep(.17,.165,ang)*smoothstep(.10,.105,ang));
        vec2 q=v.xz/(.30+up)*1.5+vec2(uTime*.010,0.); float n=fbm(q), m=fbm(q+vec2(.05,.10)), a=fwidth(n)*1.2+.003; float cl=smoothstep(.56-a,.56+a,n)*smoothstep(.02,.10,v.y); vec3 puff=mix(lin(vec3(1.,.97,.88)),lin(vec3(.86,.74,.60)),smoothstep(.62,.55,m)); c=mix(c,puff,cl); c=mix(c,PRESS,(1.-smoothstep(.006,.006+a,abs(n-.56)))*smoothstep(.02,.10,v.y)*.8);
      } else if(uStyle==5){ // nebula, stars, a ringed gas giant and its moon
        vec2 q=v.xz/(.55+up); float n=liquid(q*1.1,uTime*.25), m=fbm(q*2.3+7.);
        c=mix(lin(vec3(.02,.015,.07)), ink(n*1.7+.1), smoothstep(.34,.80,n)*.95*(.35+m)); c+=ink(m*2.)*.16*smoothstep(.45,.8,m);
        float veil=1.-.7*smoothstep(.45,.85,n); c+=vec3(.95,.93,1.)*(stars(q*30.,.05)*1.1+stars(q*52.+9.,.07)*.5)*veil+ink(hash(floor(q*11.)))*stars(q*11.,.05)*1.4;
        vec2 f=vec2(dot(v,e),dot(v,g)); mat2 tl=mat2(.94,.34,-.34,.94); f=tl*f; float pr=.30, rad=length(f)/pr, front=step(0.,dot(v,sd));
        vec3 pn=vec3(f/pr,sqrt(max(0.,1.-rad*rad))); float lat=pn.y+.05*sin(pn.x*5.+pn.y*9.+uTime*.12)+.03*sin(pn.x*11.-uTime*.09);
        vec3 gas=mix(ink(floor(lat*5.)*.2+.1),ink(floor(lat*5.)*.2+.3),smoothstep(.2,.9,fract(lat*5.))); gas*=.10+1.05*smoothstep(-.35,.85,dot(pn,normalize(vec3(-.55,.5,.65)))); gas+=ink(.7)*pow(1.-pn.z,3.)*.5;
        float rr=length(f*vec2(1.,4.2))/pr, rs=.55+.45*sin(rr*34.)*sin(rr*13.); float ring=smoothstep(1.35,1.38,rr)*smoothstep(2.25,2.2,rr)*(rr>1.78&&rr<1.86?.12:1.)*(.45+.55*rs);
        float disc=smoothstep(1.,.985,rad)*front, over=step(f.y,0.);
        c+=ink(.7)*.22*front*smoothstep(1.9,.9,rad)*(1.-disc); vec3 rc=mix(lin(vec3(1.,.86,.62)),ink(rr*1.1),.45);
        c=mix(c,rc,ring*front*.9*(1.-over)); c=mix(c,gas,disc); c=mix(c,rc,ring*front*.92*over);
        vec3 md=normalize(vec3(-.55,.42,.72)); float ma=acos(clamp(dot(v,md),-1.,1.)); vec3 me=normalize(cross(md,vec3(0,1,0))), mg=cross(me,md); vec2 mf=vec2(dot(v,me),dot(v,mg))/.085;
        vec2 mc=craters(mf*1.6+4.); float ml=smoothstep(-.3,.8,dot(vec3(mf,sqrt(max(0.,1.-dot(mf,mf)))),normalize(vec3(-.6,.45,.6)))); c=mix(c, mix(lin(vec3(.80,.78,.90)),ink(.25),.25)*(.08+ml)*(1.-.35*mc.y+.4*mc.x), smoothstep(.0855,.084,ma));
      } else if(uStyle==6){ // a wall of airbrushed flame under black smoke, and a sun gone out
        vec2 f=v.xz/max(length(v.xz),.05); float t=uTime*.16; vec2 w=vec2(fbm(f*2.6+vec2(0.,v.y*2.6-t)), fbm(f.yx*2.3+vec2(v.y*2.4-t*1.2,5.)));
        float n=.5*fbm(f*4.2+w*1.6+vec2(v.y*1.5,-t*1.6))+.5*w.x, tongue=.5+.5*sin(az*0.+f.x*9.+f.y*7.+w.y*7.);
        float heat=1.22*n+.50+.22*tongue-v.y*2.05; float lvl=heat*7.; heat=(floor(lvl)+smoothstep(.55,1.,fract(lvl)))/7.; c=blaze(heat);   // soft-edged bands, like paint built up in layers
        float smoke=fbm(p*1.7+vec2(uTime*.03,0.)); c+=uInk[2]*.30*smoothstep(.42,.75,smoke)*smoothstep(.25,.6,v.y); c+=vec3(1.,.55,.15)*stars(p*16.+vec2(0.,uTime*.10),.05)*.8*smoothstep(.2,.4,v.y);
        float cor=fbm(vec2(cos(az),sin(az))*2.4+vec2(ang*3.-uTime*.12,uTime*.05)); float fl=ang/(.30+.34*cor); c=mix(c, blaze(1.18-.62*fl), smoothstep(1.05,.75,fl)); c=mix(c, vec3(1.,.93,.70), smoothstep(.252,.244,ang)); c=mix(c, vec3(.010,.003,.006), smoothstep(.236,.228,ang));
      } else if(uStyle==4){ // rose window in a wall of panes
        vec3 q=pane(p*2.6); c=ink(q.y+uTime*.004)*(1.2-.6*q.z); c=mix(c,vec3(.004,.003,.01),lead(q.x,.045));
        float rr=ang*9., ri=floor(rr), sg=az*(ri<1.?0.:ri<3.?1.9099:3.8197)+.5*mod(ri,2.); vec3 rose=ink(hash(vec2(ri,mod(floor(sg),2.)))+ri*.2+.1)*1.35;
        rose=mix(rose,vec3(.004,.003,.01),max(wire(rr,.12),ri<1.?0.:wire(sg,.09))); if(ri<1.) rose=mix(lin(vec3(1.,.93,.6)),vec3(.004,.003,.01),wire(rr,.12)*step(.5,rr));
        c=mix(c, rose, smoothstep(.557,.555,ang));
      } else {
      vec3 sun=ink(ring*.2); c=mix(c,sun,smoothstep(.44,.42,R)); c=mix(c,lin(vec3(1.,.93,.6)),smoothstep(.105,.095,R));
      float ray=smoothstep(.0,.25,sin(az*12.-uTime*.2)); c=mix(c,mix(c,lin(vec3(1.,.55,.1)),.45),ray*smoothstep(1.1,.42,R)*step(.43,R)); }
      c=mix(uHorizon, c, uStyle>7?smoothstep(-.03,.012,v.y):smoothstep(-.02,.16,v.y));
      gl_FragColor=vec4(c*mix(uSkyDim,1.,uStyle==5||uStyle>7?1.:uStyle==6?smoothstep(.62,.40,ang):smoothstep(.45,.40,R)),1.); }`,
  }));
  m.userData.sky = true; m.frustumCulled = false; m.renderOrder = 900;   // painted last and at the very back, so nothing is spent on sky behind a hill
  return m;
}

/** Six-band rainbow ribbon that hangs in the air behind a runner. */
/** Trail patterns. u.x runs from the bird (0) to the tip (1), u.y across. Patterns ride with the bird and slide slowly, so none of them can strobe. */
const RIBBON = /* glsl */`
vec2 hash2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
float hrt(vec2 p){ p.x=abs(p.x); return length(p-vec2(0.,.55*sqrt(p.x+.001)*.6)); }
vec4 ribbon(int m, vec2 u){
  float b=floor(u.y*5.); vec2 q=vec2(u.x*uLen,u.y-.5), g; vec3 c; float n;
  if(m==0) return vec4(b<.5?vec3(1.,.05,.12):b<1.5?vec3(1.,.42,.02):b<2.5?vec3(1.,.85,.1):b<3.5?vec3(.1,.8,.35):vec3(.35,.2,1.),1.);
  if(m==1) return vec4(mix(vec3(1.,.85,.2),vec3(1.,.08,.0),clamp(u.x*1.8+.25*sin(b*3.+u.x*30.-uTime*9.),0.,1.)),1.);
  if(m==2) return vec4(mix(vec3(.3,1.,.9),vec3(.05,.15,.9),clamp(u.x*1.4+.2*sin(b*2.+u.x*18.-uTime*4.),0.,1.)),1.);
  if(m==3) return vec4(vec3(step(.5,fract(u.x*9.+abs(u.y-.5)*1.5-uTime*.8))),1.);
  float slide=uTime*.35;
  if(m==4) return vec4(fract(q.x*.7+u.y*.8-slide)<.5?vec3(1.,.08,.18):vec3(1.),1.);                                                       // candy cane
  if(m==5){ n=u.y+.06*sin(q.x*1.6-uTime); return vec4(mix(mix(vec3(1.,.85,.25),vec3(1.,.25,.35),smoothstep(.1,.55,n)),vec3(.35,.1,.7),smoothstep(.5,.95,n)),1.); }   // sunset
  if(m==6){ g=vec2(q.x-slide,u.y*2.); g.x+=.5*floor(g.y); return vec4(mix(vec3(1.),vec3(1.,.2,.6),smoothstep(.28,.32,length((fract(g)-.5)*vec2(1.,.7)))),1.); }           // polka
  if(m==7){ g=vec2(q.x*1.2-slide,u.y*2.); vec2 k=floor(g); n=length((fract(g)-.5+.2*(vec2(hash(k),hash(k+5.))-.5))*vec2(.8,.7)); float r=.16+.14*hash(k+2.); n=smoothstep(r,r-.03,n)*(.25+.75*smoothstep(r-.12,r-.02,n)); return vec4(mix(vec3(.55,.9,1.),vec3(1.,.7,.95),hash(k+7.)),.12+.88*n); } // bubbles
  if(m==8){ g=floor(vec2(q.x*2.-slide*.5,u.y*4.)); return vec4(mod(g.x+g.y,2.)<.5?vec3(.88):vec3(.24,.21,.30),1.); }                                    // chequered flag
  if(m==9){ n=abs(fract(q.x*.8+.3*sin(u.y*12.))-.5)+abs(fract(u.y*3.)-.5); return vec4(mix(vec3(1.),vec3(.2,.6,1.),smoothstep(.15,.8,n)),1.); }  // ice
  if(m==10){ n=noise(vec2(q.x*1.1-slide,u.y*4.)); return vec4(mix(vec3(.75,1.,.1),vec3(.05,.45,.08),smoothstep(.3,.6,n)),smoothstep(-.02,.06,.36+.12*sin(q.x*1.2-slide)-abs(u.y-.5)+.12)); } // slime
  if(m==11){ g=vec2(fract(q.x*1.6-slide),u.y); float k=mod(floor(q.x*1.6-slide),7.); bool blk=g.x>.68&&g.y>.42&&k!=2.&&k!=6.; return vec4(blk||g.x>.96?vec3(.20,.17,.24):vec3(.92,.90,.84),1.); }   // piano: soft blacks, hard ones strobe
  if(m==12){ g=vec2(q.x*1.3-slide,u.y*2.); vec2 k=floor(g); float a=hash(k)*6.28+uTime*.6; vec2 p=mat2(cos(a),-sin(a),sin(a),cos(a))*(fract(g)-.5); n=smoothstep(.34,.30,length(p*vec2(1.,2.2))); return vec4(mix(vec3(1.,.55,.75),vec3(1.,.9,.95),hash(k+3.)),.15+.85*n); } // petals
  if(m==13){ float e=abs(u.y-.5); bool hole=e>.34&&e<.45&&fract(q.x*2.5-slide)<.5; bool win=e<.27&&fract(q.x*.8-slide*.32)<.88; return vec4(hole?vec3(1.):win?mix(vec3(1.,.8,.4),vec3(.3,.8,.9),hash(vec2(floor(q.x*.8-slide*.32),1.))):vec3(.04,.03,.05),1.); } // film
  if(m==14){ g=vec2(fract(q.x*.8-slide)-.5,(u.y-.5)*1.1); return vec4(mix(vec3(1.,.1,.25),vec3(1.,.72,.85),smoothstep(.30,.33,hrt(vec2(g.x,g.y+.06)*1.05))),1.); }  // hearts
  if(m==15){ g=vec2(fract(q.x*.8-slide)-.5,(u.y-.5)*1.1); float a=atan(g.x,g.y); n=length(g)*(1.+.85*abs(fract(a*.795775+.5)-.5)); return vec4(mix(vec3(1.,.88,.2),vec3(.12,.1,.55),smoothstep(.33,.36,n)),1.); } // stars
  if(m==16){ n=fbm(vec2(q.x*.9-slide*1.4,u.y*3.)); return vec4(mix(mix(vec3(1.,.9,.3),vec3(1.,.3,.02),smoothstep(.3,.45,n)),vec3(.16,.02,.02),smoothstep(.5,.62,n)),1.); } // lava
  if(m==17){ float l=min(abs(fract(q.x*1.4-slide)-.5),abs(fract(u.y*4.)-.5)); return vec4(mix(vec3(1.,.2,.85),vec3(.10,.02,.32),smoothstep(.06,.14,l))+vec3(0.,.5,.7)*smoothstep(.1,.0,l)*u.y,1.); }   // neon grid
  if(m==18){ g=vec2(q.x*5.-slide*2.,u.y*7.); vec2 k=floor(g); n=smoothstep(.45,.2,length(fract(g)-.5)); return vec4(mix(vec3(.75,.42,.04),mix(vec3(1.,.78,.15),vec3(1.,.98,.8),hash(k)),n),.45+.55*n); } // glitter
  if(m==19){ n=fbm(vec2(q.x*.7-slide*.5,u.y*2.5)); c=mix(vec3(.05,.02,.2),mix(vec3(.9,.25,.8),vec3(.3,.7,1.),u.y),smoothstep(.3,.7,n)*(1.-1.5*abs(u.y-.5))); return vec4(c+vec3(1.)*stars(vec2(q.x*3.-slide,u.y*3.5),.5),1.); }   // milky way
  float x=q.x-slide, e=abs(u.y-.5);
  if(m==20){ n=fract(x*.9+e*1.1); return vec4(n<.45?vec3(1.,.85,.1):vec3(.13,.11,.2),1.); }                                                          // arrows
  if(m==21){ g=vec2(x*1.5,u.y*4.); g.x+=.5*mod(floor(g.y),2.); vec2 f=abs(fract(g)-.5); return vec4(f.x>.45||f.y>.40?vec3(.55,.32,.08):mix(vec3(1.,.78,.12),vec3(1.,.9,.35),hash(floor(g))),1.); } // yellow bricks
  if(m==22){ n=fbm(vec2(x*1.3,u.y*2.5)); return vec4(mix(vec3(.55,.78,1.),vec3(1.),smoothstep(.42,.6,n)),smoothstep(.02,.2,.5-e+.35*(n-.5))); }      // clouds
  if(m==23){ g=vec2(x*1.2,u.y*2.); vec2 k=floor(g); float a=hash(k)*6.28+uTime*.5; vec2 p=mat2(cos(a),-sin(a),sin(a),cos(a))*(fract(g)-.5); float r=length(p)*(1.25+.45*cos(atan(p.y,p.x)*5.)); n=smoothstep(.36,.32,r); return vec4(mix(mix(vec3(1.,.55,.05),vec3(.85,.12,.05),hash(k+3.)),vec3(.95,.8,.15),step(.7,hash(k+6.))),.12+.88*n); } // leaves
  if(m==24){ float l=smoothstep(.10,.04,abs(fract(u.y*7.)-.5))*step(.14,u.y)*step(u.y,.86); g=vec2(fract(x*1.1)-.5,u.y-.28-.42*hash(vec2(floor(x*1.1),2.))); bool note=length(g*vec2(1.,1.5))<.13||(abs(g.x-.11)<.022&&g.y>0.&&g.y<.32); return vec4(note?vec3(.10,.07,.16):mix(vec3(1.,.96,.84),vec3(.45,.40,.42),l),1.); } // sheet music
  if(m==25){ g=vec2(fract(x*.95)-.5,(u.y-.5)*1.05); float r=length(g), a=abs(fract(atan(g.y,g.x)*1.2732)-.5); c=mod(floor(x*.95),3.)<.5?vec3(1.,.5,.02):mod(floor(x*.95),3.)<1.5?vec3(.65,.95,.12):vec3(1.,.22,.35); return vec4(r<.44?(r>.38?c:r>.34||a>.42?vec3(1.,.96,.85):mix(c,vec3(1.),.25)):vec3(1.,.93,.65),r<.44?1.:.35); } // fruit salad
  if(m==26){ n=0.; for(int i=0;i<2;i++){ float s=2.+float(i)*1.6; g=vec2(x*s,u.y*s*.9+uTime*.12*float(i+1)); vec2 k=floor(g), p=fract(g)-.5-.25*(vec2(hash(k),hash(k+5.))-.5); n=max(n,smoothstep(.20,.12,length(p))); } return vec4(mix(vec3(.35,.6,1.),vec3(1.),n),.30+.70*n); } // snowfall
  if(m==27){ float s=sin(x*4.4), a=abs(u.y-.5-.22*s), b2=abs(u.y-.5+.22*s); bool top=cos(x*4.4)>0.; float d=top?a:b2, o=top?b2:a; c=top?vec3(1.,.25,.45):vec3(.15,.75,.95); vec3 c2=top?vec3(.15,.75,.95):vec3(1.,.25,.45); return d<.19?vec4(c*(1.1-d*2.4),1.):o<.19?vec4(c2*(.8-o*2.),1.):vec4(0.,0.,0.,0.); } // braid
  if(m==28){ g=vec2(x*2.6,u.y*4.); vec2 k=floor(g); float a=hash(k)*6.28+uTime*(hash(k+1.)-.5)*2.; vec2 p=mat2(cos(a),-sin(a),sin(a),cos(a))*(fract(g)-.5); n=step(max(abs(p.x),abs(p.y)*2.2),.34)*step(.25,hash(k+4.)); return vec4(.5+.5*cos(6.28*(hash(k+8.)+vec3(0.,.33,.67))),n*.95+.06); } // ticker tape
  if(m==29){ g=vec2(floor(x*1.5),fract(x*1.5)-.5); float d=.30+.55*hash(vec2(g.x,3.))-g.y*g.y*1.1; n=step(1.-u.y,d); return vec4(mix(vec3(1.,.72,.05),vec3(1.,.9,.45),smoothstep(.12,.05,abs(g.y+.16))),.16+.84*n); } // honey
  if(m==30){ float s=step(.5,fract(x*2.6)); bool tooth=e<.17&&((s>.5&&u.y>.40)||(s<.5&&u.y<.60)); return vec4(tooth?vec3(1.,.82,.25):e<.20?vec3(.10,.08,.14):mix(vec3(.85,.10,.30),vec3(1.,.25,.45),step(.40,e)),1.); } // zipper
  if(m==31){ bool rail=abs(e-.24)<.035; bool tie=fract(x*1.7)<.34&&e<.40; return vec4(rail?vec3(.86,.90,.97):tie?vec3(.50,.28,.12):vec3(.62,.56,.50),rail||tie?1.:.35); } // railway
  if(m==32){ c=vec3(.05,.18,.50); for(int i=0;i<3;i++){ g=vec2(x*.95+.5*mod(float(i),2.),u.y*2.6-float(i)*.65); vec2 f=vec2(fract(g.x)-.5,g.y*.55); float r=length(f); if(r<.5&&g.y>0.) c=fract(r*5.)<.5?vec3(.96,.97,.92):vec3(.12,.42,.78); } return vec4(c,1.); } // great wave
  if(m==33){ vec3 k=pane(vec2(x*1.5,u.y*2.4)); return vec4(mix(vec3(.02),(.5+.5*cos(6.28*(k.y*1.7+vec3(0.,.33,.67))))*1.15,smoothstep(.04,.09,k.x)),1.); }   // stained glass
  if(m==34){ g=vec2(x*1.8,u.y*4.); vec2 k=floor(g), f=fract(g)-.5; float h=hash(k), l=h<.5?abs(f.y):h<.75?abs(f.x):min(abs(f.x),abs(f.y)); c=mix(vec3(.02,.13,.10),vec3(.2,1.,.55),smoothstep(.13,.06,l)); return vec4(mix(c,vec3(1.,.85,.3),smoothstep(.22,.17,length(f))*step(.72,h)),1.); } // circuit
  if(m==35){ n=99.; for(int i=0;i<2;i++){ float o=float(i)*7.; n=min(n,abs(u.y-.5-.34*(noise(vec2(x*1.9+o,1.+o+0.))-.5)*2.-.07*(noise(vec2(x*7.+o,4.))-.5))); } return vec4(mix(vec3(.45,.25,1.),vec3(1.,.98,.85),smoothstep(.05,.015,n)),.18+.82*smoothstep(.16,.02,n)); } // lightning
  if(m==40){ vec2 p=vec2(x*3.+uTime*1.6,u.y*5.); p.y+=.6*sin(p.x*.7); vec2 g=floor(p); float r=length(fract(p)-.5-.22*(vec2(hash(g),hash(g+7.))-.5)); n=smoothstep(.30,.12,r)*step(.25,hash(g+3.)); return vec4(mix(vec3(.75,.9,1.),vec3(1.),n),max(n,.16)*(1.-u.x*.5)); } // snow
  if(m==43){ vec2 p=vec2(x*1.4,u.y-.5); float k=abs(p.y), v=smoothstep(.05,.015,k); for(int i=0;i<3;i++){ float f=float(i), s=2.+f*1.7, q=abs(fract(p.x*s-k*(2.4+f))-.5)/s; v=max(v,smoothstep(.055-.012*f,.0,q)*smoothstep(.5-.09*f,.12,k)); } n=stars(vec2(x*4.,u.y*5.),.3); return vec4(mix(vec3(.35,.7,1.),vec3(1.),v*.8+n),clamp(.16+v+n,0.,1.)*smoothstep(.5,.4,k)); } // frost ferns
  if(m==44){ float o=0.; c=vec3(1.,.55,.75); for(int i=0;i<3;i++){ float f=float(i), z=2.6+f*.9; vec2 p=vec2(x*z-uTime*(.25+.1*f),u.y*z+f*.37), k=floor(p), q=fract(p)-.5; vec2 r=hash2(k+f*7.)-.5; q-=r*.5; float a=r.x*9.+uTime*(.5+r.y); q=mat2(cos(a),-sin(a),sin(a),cos(a))*q; float d=length(q*vec2(1.,1.9))-.2+.07*smoothstep(.0,.2,q.x)*step(abs(q.y),.03); float w=smoothstep(.03,.0,d); c=mix(c,mix(vec3(1.,.42,.66),vec3(1.,.93,.96),.5+r.y),w); o=max(o,w); } return vec4(c,max(o,.10)*smoothstep(.0,.08,min(u.y,1.-u.y))); } // petals
  if(m==45){ float y=u.y, s=length(vec2((fract(x*.42)-.5)*2.4,y-.42)), k=step(.0,sin(y*70.)+1.2-y*3.2); c=mix(vec3(1.,.28,.45),vec3(.32,.1,.55),smoothstep(.3,1.,y)); c=mix(c,vec3(1.,.62,.2),smoothstep(.55,.1,abs(y-.32))); if(s<.3&&y>.3) c=mix(vec3(1.,.93,.4),vec3(1.,.35,.5),smoothstep(.65,.3,y))*mix(.8,1.,k); if(y<.3){ n=step(.55,sin(x*9.+sin(y*60.)*1.6)*.5+.5)*smoothstep(1.3,.2,abs(fract(x*.42)-.5)*5.); c=mix(vec3(.12,.16,.5),vec3(1.,.72,.35),n*.85); } return vec4(c,1.); } // sunset
  if(m==46){ float o=0.; c=vec3(.9,.4,.1); for(int i=0;i<3;i++){ float f=float(i), z=2.2+f*.8; vec2 p=vec2(x*z-uTime*(.18+.08*f),u.y*z+f*.41+uTime*.05), k=floor(p), q=fract(p)-.5; vec2 r=hash2(k+f*13.)-.5; q-=r*.4; float a=r.x*12.+uTime*(.35+r.y*.6); q=mat2(cos(a),-sin(a),sin(a),cos(a))*q; float g=atan(q.x,q.y), d=length(q)-.27*(.42+.58*pow(abs(cos(g*2.5)),.7)); float w=smoothstep(.03,.0,d); c=mix(c,mix(r.y>0.?vec3(1.,.66,.12):vec3(.88,.2,.08),vec3(.5,.12,.05),smoothstep(.02,.0,abs(q.x))*.7),w); o=max(o,w); } return vec4(c,max(o,.10)*smoothstep(.0,.08,min(u.y,1.-u.y))); } // leaves
  if(m==41){ return vec4(mix(vec3(1.),vec3(.88,.05,.14),step(.5,fract(x*1.1+u.y*1.4-uTime*.5))),1.); } // candy ribbon
  if(m==42){ vec2 p=vec2(x*1.6,0.); float k=floor(p.x), y=.5+.24*sin(p.x*3.1416), r=length(vec2((fract(p.x)-.5)*.62,u.y-(.5+.24*sin((k+.5)*3.1416)))), w=smoothstep(.035,.02,abs(u.y-y)), on=.55+.45*sin(uTime*2.+k*2.1); vec3 h=mod(k,4.)<.5?vec3(1.,.12,.15):mod(k,4.)<1.5?vec3(1.,.8,.15):mod(k,4.)<2.5?vec3(.15,.9,.35):vec3(.25,.6,1.); n=smoothstep(.15,.09,r); return vec4(mix(vec3(.05,.3,.14),h*(.7+.7*on),n),max(max(w,n),smoothstep(.34,.1,r)*.35*on)); } // fairy lights
  if(m==38){ float w=u.y-.5+.22*sin(x*1.1+uTime*.4)*fbm(vec2(x*.7,2.)); n=.5+.5*sin(x*5.+4.*fbm(vec2(x*.8,uTime*.1))); return vec4(mix(vec3(.15,1.,.55),vec3(.7,.25,1.),smoothstep(-.25,.35,w)),(.35+.65*n)*smoothstep(.5,.15,abs(w))); } // aurora
  if(m==36){ float s=sin(x*3.2)*.36, a=abs(u.y-.5-s), b2=abs(u.y-.5+s); float rung=step(abs(fract(x*2.4)-.5),.10)*step(e,abs(s)); c=a<.07?vec3(1.,.25,.55):b2<.07?vec3(.2,.75,1.):vec3(1.,.9,.4); return vec4(c,a<.07||b2<.07?1.:rung>.5?.9:.10); } // helix
  if(m==37){ float s=mix(.05,.5,clamp(u.x*1.6,0.,1.)); n=(u.y-.5)/s; vec3 r=clamp(1.5-abs(vec3(n+.6,n,n-.6))*2.2,0.,1.); return vec4(mix(vec3(1.),r*1.2,smoothstep(.0,.25,u.x)),smoothstep(1.05,.9,abs(n))); } // prism
  n=fract(x*.5+e*.9); c=mix(vec3(.02,.0,.06),mix(vec3(1.,.45,.05),vec3(.35,.5,1.),e*2.),smoothstep(.35,.0,abs(n-.5))*smoothstep(.02,.16,e)); return vec4(e<.10?vec3(0.,0.,.02):c+vec3(1.)*stars(vec2(x*3.,u.y*4.),.35)*step(.14,e),1.);   // event horizon
}`;
export class RainbowTrail {
  /** mode: see RIBBON below; cosmetics.json gives each trail its number. */
  constructor(mode = 0, n = 44) {
    this.n = n; this.pts = []; this.t = 0;
    const g = new THREE.BufferGeometry(), idx = [], uv = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { uv.set([i / (n - 1), 0, i / (n - 1), 1], i * 4); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 6), 3);
    g.setAttribute('position', this.pos); this.uv = new THREE.BufferAttribute(uv, 2); g.setAttribute('uv', this.uv); g.setIndex(idx);
    this.u = { ...TRIP, uPow: { value: 0 }, uMode: { value: mode }, uLen: { value: 8 } };
    if (usable()) { const up = uniformOf(this.u.uPow, 'float'), ul = uniformOf(this.u.uLen, 'float'); this.mesh = new THREE.Mesh(g, trail(up, mode, ul)); this.nodeMat = this.mesh.material; this.nodeMat.userData = { uPow: up, uLen: ul }; this.mesh.frustumCulled = false; return; }
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vU; varying float vNear; void main(){ vU=uv; vec4 m=modelViewMatrix*vec4(position,1.); vNear=smoothstep(1.5,4.5,-m.z); gl_Position=projectionMatrix*m; }',   // vNear: ribbons run back through the camera, so they fade before they can fill the view
      fragmentShader: `${GLSL} varying vec2 vU; varying float vNear; uniform float uPow, uMode, uLen; ${RIBBON} void main(){ float edge=smoothstep(0.,.08,vU.y)*smoothstep(1.,.92,vU.y); vec4 c=ribbon(int(uMode+.5), vU);
        gl_FragColor=vec4(pow(c.rgb,vec3(1.6))*1.2, c.a*uPow*edge*vNear*pow(max(0.,1.-vU.x),1.3)*smoothstep(0.,.07,vU.x)); }`,
    }));
    this.mesh.frustumCulled = false;
  }
  update(f, dt) {
    this.t += dt;
    const e = f.up, p = e ? { x: f.x + e.x * 1.45, y: f.y + e.y * 1.45, z: f.z + e.z * 1.45, r: f.psi } : { x: f.x, y: f.y + 1.45, z: f.z, r: f.psi };
    const last = this.pts[0];
    if (last && Math.hypot(p.x - last.x, p.z - last.z) > 12) this.pts.length = 0;
    // The head stays on the bird every frame; a new point is only laid down 60 times a second. A head that waits for the next point makes the pattern jitter.
    if (!this.pts.length || this.t > 0.99 / 60) { this.pts.unshift(p); this.t = 0; if (this.pts.length > this.n) this.pts.pop(); } else this.pts[0] = p;
    this.draw((f.boosting ? 0.85 : f.drift.mode === 'drift' ? 0.6 : f.speed > 20 ? 0.32 : 0) * (f.human >= 0 ? 1 : 0.55), dt);   // a pack of full-strength ribbons ahead of you flickers
  }
  /** Garage: hold a full ribbon behind a bird that is standing still. */
  showcase(f, dt) { this.pts = Array.from({ length: this.n }, (_, i) => ({ x: f.x - Math.sin(f.psi) * i * 0.16, y: f.y + 1.45 + Math.sin(i * 0.2 - TRIP.uTime.value * 2) * 0.004 * i, z: f.z - Math.cos(f.psi) * i * 0.16, r: f.psi })); this.draw(0.95, dt, 1); }
  /** bank: 0 lies flat, 1 stands the ribbon up so it can be seen from the side. */
  draw(want, dt, bank = 0) {
    this.u.uPow.value += (want * (0.45 + 0.55 * TRIP.uTrip.value) - this.u.uPow.value) * Math.min(1, dt * 5);
    this.mesh.visible = this.u.uPow.value > 0.03 && this.pts.length > 3;   // a collapsed ribbon draws as stray dashes
    if (this.nodeMat) { this.nodeMat.userData.uPow.value = this.u.uPow.value; this.nodeMat.userData.uLen.value = this.u.uLen.value; }
    // Patterns are laid out in metres behind the bird, so hearts and dots keep their shape and stay put at any speed.
    const far = [0]; for (let i = 1; i < this.n; i++) { const a = this.pts[i - 1], b = this.pts[i]; far.push(far[i - 1] + (a && b ? Math.hypot(a.x - b.x, a.z - b.z) : 0)); }
    const len = this.u.uLen.value = Math.max(4, far.at(-1)); for (let i = 0; i < this.n; i++) { this.uv.setX(i * 2, far[i] / len); this.uv.setX(i * 2 + 1, far[i] / len); } this.uv.needsUpdate = true;
    for (let i = 0; i < this.n; i++) {
      const q = this.pts[Math.min(i, this.pts.length - 1)], w = 0.42 + i * 0.012, wob = Math.sin(i * 0.35 - TRIP.uTime.value * 5) * 0.012 * i * TRIP.uTrip.value;
      const c = Math.cos(q.r) * w * (1 - bank * 0.7), s = Math.sin(q.r) * w * (1 - bank * 0.7), h = bank * w;
      this.pos.setXYZ(i * 2, q.x + c, q.y + wob + h, q.z - s); this.pos.setXYZ(i * 2 + 1, q.x - c, q.y + wob - h, q.z + s);
    }
    this.pos.needsUpdate = true;
  }
}

const clamp01 = (x) => Math.min(1, Math.max(0, x));
// An extension alone does not guarantee that this colour/depth combination works on the driver.
function complete(r, options) {
  const gl = r.getContext(), was = r.getRenderTarget(), t = new THREE.WebGLRenderTarget(2, 2, options);
  try { r.setRenderTarget(t); return gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; }
  catch { return false; }
  finally { r.setRenderTarget(was); t.dispose(); }
}
const bytes = { type: THREE.UnsignedByteType, format: THREE.RGBAFormat };
const depth = () => new THREE.DepthTexture(2, 2, THREE.UnsignedIntType);
/** The hand-written GLSL post chain for WebGLRenderer. WebGPURenderer uses the node twin below. */
class GlslPost {
  constructor(renderer) {
    this.r = renderer;
    // Bright light in 32 bits a pixel instead of 64: nothing here needs see-through, and half the traffic pays for the glow, shade and shafts.
    const full = renderer.extensions.has('EXT_color_buffer_float'), half = { type: THREE.HalfFloatType, format: THREE.RGBAFormat }, packed = { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat };
    this.half = (full || renderer.extensions.has('EXT_color_buffer_half_float')) && complete(renderer, { ...half, depthBuffer: false });
    this.hdr = full && complete(renderer, { ...packed, depthTexture: depth() }) ? packed : this.half && complete(renderer, { ...half, depthTexture: depth() }) ? half : bytes;
    const rg = this.half && full && complete(renderer, { ...half, format: THREE.RGFormat, depthBuffer: false });
    this.checked = new Map();
    const o = this.compact ? bytes : this.hdr;
    this.scene = new THREE.WebGLRenderTarget(2, 2, { ...o, samples: 0, depthTexture: depth() });   // depth draws the outlines
    this.a = new THREE.WebGLRenderTarget(2, 2, { ...o, depthBuffer: false }); this.b = this.a.clone();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const vs = 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }';
    this.mat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, vertexShader: vs,
      uniforms: { ...TRIP, tNow: { value: null }, tPrev: { value: null }, uRect: { value: new THREE.Vector4() }, uRush: { value: 0 }, uFree: { value: 0 }, uMelt: { value: 1 }, tDepth: { value: this.scene.depthTexture }, uPx: { value: new THREE.Vector2() }, tShade: { value: null }, tGlow: { value: null }, uShade: { value: 0 }, uGlow: { value: 0 }, uFrame: { value: 0 } },
      fragmentShader: `${GLSL} varying vec2 vU; uniform sampler2D tNow,tPrev,tShade,tGlow; uniform highp sampler2D tDepth; uniform vec4 uRect; uniform vec2 uPx; uniform float uRush,uFree,uMelt,uShade,uGlow,uFrame;
        vec2 at(vec2 u){ return uRect.xy + clamp(u,.002,.998)*uRect.zw; }
        float zi(vec2 u){ return 1.-texture2D(tDepth,at(u)).r; }
        // Inverse depth is linear across any flat surface, so its second difference is zero except at a silhouette or crease.
        float edge(vec2 u, float w){ float m=zi(u); vec2 p=uPx*w*clamp(m/.006,.45,1.)/uRect.zw; float l=zi(u-vec2(p.x,0.)), r=zi(u+vec2(p.x,0.)), d=zi(u-vec2(0.,p.y)), t=zi(u+vec2(0.,p.y));
          float hi=max(m,max(max(l,r),max(d,t))); return smoothstep(.05,.16,(abs(l+r-2.*m)+abs(d+t-2.*m))/max(hi,1e-6))*smoothstep(.0007,.0036,hi); }
        vec3 halo(vec2 u, float w, float cut){ if(uGlow>.5) return vec3(0.); vec3 s=vec3(0.); for(int i=0;i<8;i++){ float a=float(i)*.7854, k=mod(float(i),2.)<.5?1.:.45; s+=max(texture2D(tNow,at(u+vec2(cos(a),sin(a))*uPx*w*k/uRect.zw)).rgb-cut,0.); } return s*.125; }
        void main(){ vec2 c=vU-.5; float liq=uStyle==0?1.:uStyle==6?.6:uStyle==1||uStyle==5||uStyle>7?0.:.2;   // space and black light stay sharp to the edges: no melt, no split colours, no echo
           float e=smoothstep(.22,.62,length(c*vec2(1.,.9))); float amt=e*uTrip*liq*uMelt;
          vec2 melt=vec2(sin(vU.y*9.+uTime*1.1)+sin(vU.y*17.-uTime*.7)*.5, cos(vU.x*8.-uTime*.9))*.011*amt;
          vec2 u=vU+melt; vec2 ca=c*(.004+.014*uRush)*amt;
          vec3 now=vec3(texture2D(tNow,at(u+ca)).r, texture2D(tNow,at(u)).g, texture2D(tNow,at(u-ca)).b);
          if(uShade>0.) now*=mix(1.,texture2D(tShade,at(u)).r,uShade*(1.-smoothstep(.7,1.4,dot(now,vec3(.3,.6,.1)))));   // things that glow keep their light
          if(uGlow>.5) now+=texture2D(tGlow,at(u)).rgb;
          vec3 old=texture2D(tPrev,at(.5+c*(.985-.012*uRush))).rgb;
          vec3 col=mix(now, max(now*.75,old), clamp((.42+.3*uRush)*amt,0.,.72)*(1.-uFree));
          float px=uPx.y>0.?1./(uPx.y*820.):1.;   // line weights hold at any resolution
          float l=dot(col,vec3(.3,.6,.1)); col=mix(vec3(l),col,1.+.22*uTrip);
          ${SKIN_POST}
          else if(uStyle==1){ // thin bright lines on black: a wide glow shows as copies of each line, so it stays close and soft
            col+=halo(u,2.6*px,.5)*.4; col+=ink(vU.x*.4+vU.y*.3+uTime*.03)*edge(u,1.1*px)*.75; }
          else if(uStyle==2){ // screen print: few tones, dot screen between them, plates slightly off
            col=max(col,0.); col.r=mix(col.r,texture2D(tNow,at(u+uPx*vec2(1.6,-1.)*px/uRect.zw)).r,.6); float g=pow(max(dot(col,vec3(.3,.6,.1)),1e-4),.4545);
            vec2 q=mat2(.8,-.6,.6,.8)*(vU*uRect.zw/uPx)/(5.*px); float dots=.5+.25*(cos(q.x*6.283)+cos(q.y*6.283)); float gq=(floor(g*5.+.25+.5*dots))/5.; gq=mix(gq,g,.75*smoothstep(.5,.75,g));   // coarse tones only in the darks: big steps on snow would blink
            col*=pow(max(gq,.06)/g,2.2); col=mix(col,PRESS,edge(u,1.7*px)*.95); col=mix(vec3(.03,.008,.04),col*vec3(1.04,.98,.86),.96); }
          else if(uStyle==7){ // cheap print: brightness drawn as dots between five flat tones, warm paper, a fat brush line
            col=max(col,0.); float g=pow(max(dot(col,vec3(.3,.6,.1)),1e-4),.4545); vec2 q=mat2(.7071,-.7071,.7071,.7071)*(vU*uRect.zw/uPx)/(6.2*px); float dots=.5+.25*(cos(q.x*6.283)+cos(q.y*6.283)), w=.16;
            float t=g*5., b=floor(t), gq=(b+smoothstep(dots-w,dots+w,fract(t)))/5.; col*=pow(max(mix(gq,g,.35),.05)/g,2.2); col=mix(vec3(dot(col,vec3(.3,.6,.1))),col,1.12); col=mix(col,vec3(.010,.006,.012),edge(u,1.9*px)*.95); col=mix(vec3(.022,.012,.016),col*vec3(1.03,.98,.88),.97); }
          else if(uStyle==3){ col=mix(col,vec3(.004),edge(u,1.1*px)*.9); }
          else if(uStyle==6){ col+=halo(u,10.*px,.45)*vec3(1.,.72,.45)*.8; col=mix(col,vec3(.010,.002,.004),edge(u,1.*px)*.55); col*=1.-.30*smoothstep(.35,.75,length(c)); }
          else if(uStyle==5){ // crisp: a soft, close glow with no copies in it, a touch of sharpening, a hairline round every shape
            vec2 q=uPx*px/uRect.zw; vec3 near=(texture2D(tNow,at(u+vec2(q.x,0.))).rgb+texture2D(tNow,at(u-vec2(q.x,0.))).rgb+texture2D(tNow,at(u+vec2(0.,q.y))).rgb+texture2D(tNow,at(u-vec2(0.,q.y))).rgb)*.25;
            col=max(col+clamp(now-near,-.12,.12)*.55,0.); col+=halo(u,2.6*px,.6)*.28; col=mix(col,vec3(.006,.004,.02),edge(u,.8*px)*.6); col*=1.-.22*smoothstep(.45,.8,length(c)); }
          else if(uStyle==4){ col+=halo(u,7.*px,.8)*.5; col=mix(col,vec3(.004,.003,.01),edge(u,1.8*px)); }
          if(uStyle==98) col=now*(1.-uFrame*2.4*smoothstep(.34,.86,length(c)));   /* a photograph: nothing is painted over it, and the corners fall off as in a lens */
          else col*=1.-uFrame*smoothstep(.40,.80,length(c)); gl_FragColor=vec4(max(col,0.),1.); }`,
    });
    this.copy = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, vertexShader: vs, uniforms: { ...TRIP, tNow: { value: null }, tCalm: { value: null }, uKeep: { value: new THREE.Vector4() }, uFilm: { value: 1 }, uLens: { value: 0 }, uTone: { value: new THREE.Vector3(1, 0, 1) } },
      fragmentShader: `${GLSL} varying vec2 vU; uniform sampler2D tNow,tCalm; uniform vec4 uKeep; uniform float uFilm,uLens; uniform vec3 uTone;
        // The film curve of the cinema (ACES, after Stephen Hill's fit). uLens: how long the light falls on it, 0 for every painted look.
        vec3 aces(vec3 c){ c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.); }
        // Bright colours ease into white instead of hitting a wall, everything darker stays exactly as it was painted (after the Khronos neutral tone curve).
        vec3 film(vec3 c){ float p=max(c.r,max(c.g,c.b)); if(p<.9) return c; float n=1.-.01/(p-.8); vec3 h=min(c,1.); c=mix(c*n/p,h,.6); return mix(c,vec3(n),1.-1./(.08*(p-n)+1.)); }
        void main(){ vec3 c=texture2D(tNow,vU).rgb; c=uLens>0.?aces(c*uLens/.6):uFilm>.5?film(c):min(c,1.); vec2 k=texture2D(tCalm,vU).rg;
        c*=(k.r+.004)/(k.g+.004); c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722)))*vec3(.94,.98,1.06),all(greaterThan(vU,uKeep.xy))&&all(lessThan(vU,uKeep.xy+uKeep.zw))?0.:uGray);
        float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,uTone.x),0.); c=mix(c,c*c*(3.-2.*c),uTone.y);
        c+=(hash(vU*917.+fract(uTime))-.5)*.018*c*uTone.z; gl_FragColor=sRGBTransferOETF(vec4(clamp(c,0.,1.),1.)); }`,
    });
    // Strobe guard. Each cell of a coarse grid remembers the brightness it showed (r), what the frame wanted (g) and how much it has
    // darkened in the last second or so (b). A lone change passes quickly; a cell that keeps dipping may only recover slowly, so it settles.
    const cell = { type: THREE.HalfFloatType, depthBuffer: false }; if (!this.half) cell.type = THREE.UnsignedByteType; this.calmA = new THREE.WebGLRenderTarget(80, 60, cell); this.calmB = this.calmA.clone(); this.dt = 1 / 60; this.fresh = true;
    this.calm = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, vertexShader: vs, uniforms: { tNow: { value: null }, tWas: { value: null }, uDt: { value: 0 }, uCut: { value: 0 }, uFree: { value: 0 }, uKeen: { value: 0 }, uRect: { value: new THREE.Vector4() } },
      fragmentShader: `varying vec2 vU; uniform sampler2D tNow,tWas; uniform float uDt,uCut,uFree,uKeen;   // uKeen: how freely a single change passes. Lower is safer and leaves darker ghosts behind whatever moves
         uniform vec4 uRect; void main(){ vec2 at=uRect.xy+vU*uRect.zw; float l=0.; vec2 o=(floor(at*vec2(80.,60.)))/vec2(80.,60.);
        for(int j=0;j<8;j++) for(int i=0;i<8;i++) l+=dot(clamp(texture2D(tNow,o+(vec2(i,j)+.5)/8./vec2(80.,60.)).rgb,0.,1.),vec3(.2126,.7152,.0722)); l/=64.;
        vec3 was=texture2D(tWas,at).rgb;
        #ifdef BYTE_GUARD
          was.b*=1.5;
        #endif
        if(uCut>.5){ gl_FragColor=vec4(l,l,0.,1.); return; }
        float busy=was.b*exp(-uDt/1.2), rise=mix(mix(1.1,9.,uKeen),.16,smoothstep(mix(.15,.5,uKeen),mix(.7,1.,uKeen),busy))*uDt; float r=clamp(was.r+clamp(l-was.r,-mix(1.2,9.,uKeen)*uDt,rise),0.,l*1.6);
        r=mix(r,l,uFree); gl_FragColor=vec4(r,l,min(busy+max(was.r-r,0.)*mix(4.,1.6,uKeen),1.5)*(1.-uFree),1.);
        #ifdef BYTE_GUARD
          gl_FragColor.b/=1.5;
        #endif
        }`,
    });
    // What the guard holds back is spread wide and soft before it is used, so it dims a region and never draws the outline of what was there a moment ago.
    if (!this.half) this.calm.defines.BYTE_GUARD = 1;   // The dip can reach 1.5, even though both brightness channels stay in [0,1].
    this.softA = this.calmA.clone(); this.softB = this.calmA.clone();
    this.soft = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, vertexShader: vs, uniforms: { tNow: { value: null }, uWay: { value: new THREE.Vector2() }, uRect: { value: new THREE.Vector4() }, uWide: { value: 1.5 } },
      fragmentShader: `varying vec2 vU; uniform sampler2D tNow; uniform vec2 uWay; uniform vec4 uRect; uniform float uWide; void main(){ vec2 at=uRect.xy+vU*uRect.zw, lo=uRect.xy+.5/vec2(80.,60.), hi=uRect.xy+uRect.zw-.5/vec2(80.,60.); vec3 s=vec3(0.);
        for(int i=-4;i<=4;i++){ float d=float(i), w=exp(-d*d/(2.*uWide*uWide)); s+=vec3(texture2D(tNow,clamp(at+uWay*d,lo,hi)).rg,1.)*w; } gl_FragColor=vec4(s.rg/s.b,0.,1.); }`,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false;
    this.qs = new THREE.Scene(); this.qs.add(this.quad); this.finish = new Finish(renderer, this.quad, this.qs, this.cam, this.scene.depthTexture, o, this.half, rg); this.around = new Surroundings(renderer, this.half); this.kiln = new Kiln(renderer);
  }
  /** What a scene needs before its first picture, for the kiln: first the painter's own brushes and the sky, then, with the reflections of that sky in place, everything that stands in the world. */
  needs(s, p, world) {
    const { r } = this, build = (scene, cam, target) => { const was = r.getRenderTarget(); r.setRenderTarget(target); r.compile(scene, cam); r.setRenderTarget(was); }, brush = (mat, target) => { this.quad.material = mat; build(this.qs, this.cam, target); }, look = () => { if (p.look) setLook(p.look); tune(s); return `${TRIP.uStyle.value}/${TRIP.uInk.value[0].toArray()}`; };
    const all = () => { look(); build(s, p.camera, this.scene); }, sky = () => { const from = this.around.from(s, look()); if (from) build(from, p.camera, this.scene); };
    return [() => { if (!this.lit) { this.lit = true; const F = this.finish, end = F.more; for (const m of [this.mat, this.calm, this.soft, ...(this.compact ? [] : [F.ao, F.aoSoft, F.first, F.down, F.up])]) if (m) brush(m, this.a); brush(this.copy, end ? this.a : null); if (end) brush(F.edges, F.grows ? this.a : null); } sky(); if (this.around.fits(s)) all(); },
      () => { const key = look(); this.around.use(s, key); all(); }];
  }
  get compact() { return this.hdr === bytes || (Q.res === 0.6 && !Q.smooth && !Q.shine && !Q.contact && !Q.bloom && !Q.shafts); }
  /** Samples per edge pixel. The target is made anew on the next frame. */
  smooth(n) {
    if (this.compact) n = 0;
    if (n && !this.checked.has(n)) this.checked.set(n, complete(this.r, { ...this.hdr, samples: n, depthTexture: depth() }));
    if (!this.checked.get(n)) n = 0;
    if (this.scene.samples !== n) { this.scene.samples = n; this.scene.dispose(); }
  }
  resize(w, h) {
    this.w = w; this.h = h; const o = this.compact ? bytes : this.hdr;
    for (const t of [this.scene, this.a, this.b, ...this.finish.mips]) if (t.texture.type !== o.type) { t.dispose(); Object.assign(t.texture, o); }
    this.smooth(samples()); for (const t of [this.scene, this.a, this.b]) t.setSize(w, h); this.finish.resize(w, h);
  }
  /** One picture of a scene from a camera, as raw light, to hang inside another scene. */
  photo(world, camera, size, look) {
    const t = new THREE.WebGLRenderTarget(size, size, { type: this.compact || !this.half ? THREE.UnsignedByteType : THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), was = this.r.getRenderTarget();
    setLook(look); PANE.value = 1; this.r.setRenderTarget(t); this.r.render(world, camera); this.r.setRenderTarget(was); return t;
  }
  /** Call after a cut to a new scene, so the guard does not fade it in. */
  cut() { this.fresh = true; }
  /** panes: [{ x, y, w, h (0..1, origin bottom-left), camera, rush, free, still, before }]. still: no melting edges, for a picture that has to be read. A pane may lie over an earlier one
   *  free: the player turns this camera. The echo and the strobe guard both remember where things WERE on screen, which smears a turning view. So a free
   *  view has no echo, and its guard steps aside while the camera moves; standing still it catches repeated flashing as everywhere else, but lets single changes by.
   *  scene, look, cut: this pane shows another world than the rest, drawn in that world's colours, and has just jumped there.
   *  crisp: a view with no echo that keeps the whole guard, for flying fast. */
  moving(p, i) {
    const M = (this.went ??= [])[i] ??= { p: new THREE.Vector3(), q: new THREE.Quaternion(), w: 1 }, c = p.camera, dt = Math.max(this.dt, 1e-3); if (!p.free) return 0;
    const go = clamp01((M.q.angleTo(c.quaternion) / dt - 0.05) / 0.2 + (M.p.distanceTo(c.position) / dt - 0.2) / 1.2); M.p.copy(c.position); M.q.copy(c.quaternion); return (M.w = Math.max(go, M.w - dt / 0.6));
  }
  /** side: the shares of the screen left and right of where the views are laid out, on a phone with a notch. */
  render(world, panes, keep = null) { const s = this.side; if (!s || s[0] + s[1] < 0.001) return this.paint(world, panes, keep); const W = widen(panes, s); try { this.paint(world, W.panes, keep); } finally { W.back(); } }
  paint(world, panes, keep) {   // keep: a part of the window that stays in color when the rest is drained
    if (!this.kiln.gate([...new Set(panes.map((p) => p.scene ?? world))], (s) => this.needs(s, panes.find((p) => (p.scene ?? world) === s), world))) return false;
    this.copy.uniforms.uKeep.value.set(keep?.x ?? 0, keep?.y ?? 0, keep?.w ?? 0, keep?.h ?? 0);
    this.smooth(samples()); tune(world); const { r, w, h } = this, set = (t, p) => { t.viewport.set(p.x * w, p.y * h, p.w * w, p.h * h); t.scissor.copy(t.viewport); t.scissorTest = true; };
    for (const p of panes) { set(this.scene, p); r.setRenderTarget(this.scene); PANE.value = Math.min(1, p.h * 1.3); if (p.look) setLook(p.look); const s = p.scene ?? world; if (p.scene) tune(s); p.before?.(); TRIP.uFine.value = Q.fine * tasteOf(TRIP.uStyle.value)[3]; s.userData.suns.forEach(settle); this.around.use(s, `${TRIP.uStyle.value}/${TRIP.uInk.value[0].toArray()}`); r.setRenderTarget(this.scene); r.render(s, p.camera); p.after?.(r); }
    const styles = panes.map((p) => { if (p.look) setLook(p.look); return tasteOf(TRIP.uStyle.value); }), extras = this.finish.extras(panes, styles, this.scene.texture, (p) => (p.scene ?? world).userData.sky?.visible);
    for (const [i, p] of panes.entries()) {
      const u = this.mat.uniforms, taste = styles[i], { shade, glow } = extras[i]; if (p.look) setLook(p.look); set(this.a, p); this.quad.material = this.mat;
      u.tShade.value = shade; u.uShade.value = shade ? taste[1] : 0; u.tGlow.value = glow; u.uGlow.value = glow ? 1 : 0; u.uFrame.value = Q.frame ? 0.1 : 0;
      u.tNow.value = this.scene.texture; u.tPrev.value = this.b.texture; u.uRect.value.set(p.x, p.y, p.w, p.h); u.uRush.value = p.rush; u.uFree.value = p.free || p.crisp || p.cut ? 1 : 0; u.uMelt.value = p.still ? 0 : 1; u.uPx.value.set(1 / w, 1 / h);
      r.setRenderTarget(this.a); r.render(this.qs, this.cam);
    }
    if (panes.length !== this.was) { this.was = panes.length; this.fresh = true; }
    const q = this.calm.uniforms; q.tNow.value = this.a.texture; q.tWas.value = this.calmB.texture; q.uDt.value = this.dt; const first = this.fresh; this.fresh = false;
    const small = (t, p) => { t.viewport.set(Math.round(p.x * 80), Math.round(p.y * 60), Math.round(p.w * 80), Math.round(p.h * 60)); t.scissor.copy(t.viewport); t.scissorTest = true; r.setRenderTarget(t); r.render(this.qs, this.cam); }, S = this.soft.uniforms;
    this.quad.material = this.calm;
    for (const [i, p] of panes.entries()) { if (p.look) setLook(p.look); q.uCut.value = first || p.cut ? 1 : 0; q.uRect.value.set(p.x, p.y, p.w, p.h); q.uFree.value = this.moving(p, i); q.uKeen.value = p.free ? 1 : this.keen ?? (p.crisp || TRIP.uStyle.value === 5 || TRIP.uStyle.value > 7 ? 0.85 : TRIP.uStyle.value === 1 ? 0.4 : 0.5); small(this.calmA, p); }
    this.quad.material = this.soft;
    for (const p of panes) { S.uRect.value.set(p.x, p.y, p.w, p.h); S.tNow.value = this.calmA.texture; S.uWay.value.set(1 / 80, 0); small(this.softA, p); S.tNow.value = this.softA.texture; S.uWay.value.set(0, 1 / 60); small(this.softB, p); }
    const end = this.finish.more; this.quad.material = this.copy; this.copy.uniforms.uFilm.value = Q.film; this.copy.uniforms.uLens.value = world.userData.photo?.exposure ?? 0; this.copy.uniforms.uTone.value.set(...{ natural: [1, 0], vivid: [1.16, 0.18], soft: [0.84, 0] }[Q.colour], Q.grain); this.copy.uniforms.tNow.value = this.a.texture; this.copy.uniforms.tCalm.value = this.softB.texture; r.setRenderTarget(end ? this.finish.ldrA : null); r.render(this.qs, this.cam); if (end) this.finish.toScreen();
    [this.calmA, this.calmB] = [this.calmB, this.calmA];
    [this.a, this.b] = [this.b, this.a];
  }
}

/** Scene -> melt/echo per pane -> canvas. Effects fade in toward pane edges only. A WebGPURenderer cannot draw the GLSL passes above, so it is
 *  given the node twin (tsl/postRun.js) instead: the same targets, the same order, the same pane scissor and the same guard state. The GLSL chain
 *  stays for WebGLRenderer, where it is exactly what it always was. Nothing of the node code is loaded until a node post chain is asked for. */
export class TripPost {
  constructor(renderer) {
    if (!renderer.isWebGPURenderer) return new GlslPost(renderer);
    if (NodePost) return new NodePost(renderer);   // made already: the ordinary synchronous door, after boot has loaded it
    // A WebGPU renderer whose node chain was never loaded: wait for it before the first picture, then make it. boot() does this load up front,
    // so this path is only a fallback for a renderer handed to TripPost without one.
    return new LazyPost(renderer);
  }
}
/** A post chain that is made the moment its node code has loaded, and drops every picture until then. Nothing is drawn half-made. Every number
 *  the game writes (dt, side) is kept here and handed on the moment the chain exists, so nothing set during the wait is lost. */
class LazyPost {
  constructor(renderer) {
    this.r = renderer; this.ready = false; this.w = this.h = 2; this.dt = 1 / 60; this.side = null;
    prepareNodePost().then(() => {
      this.inner = new NodePost(renderer);
      Object.assign(this.inner, { w: this.w, h: this.h, dt: this.dt, side: this.side });
      this.inner.resize(this.w, this.h); this.inner.cut(); this.ready = true;
    }).catch((e) => console.warn('[gpu] the node post chain could not be loaded', e));
  }
  get kiln() { return this.inner?.kiln ?? { look: () => true, most: 260, busy: false, patient: false }; }
  set dt(v) { this.valueDt = v; if (this.inner) this.inner.dt = v; }
  get dt() { return this.valueDt; }
  set side(v) { this.valueSide = v; if (this.inner) this.inner.side = v; }
  get side() { return this.valueSide; }
  resize(w, h) { this.w = w; this.h = h; if (this.inner) this.inner.resize(w, h); }
  render(world, panes, keep) { if (this.inner) return this.inner.render(world, panes, keep); this.r.setRenderTarget(null); return false; }
  paint(world, panes, keep) { return this.render(world, panes, keep); }
  cut() { this.inner?.cut(); }
  /** A scene's picture to hang inside another one; while the chain is still loading there is none, and the caller gets a target that disposes. */
  photo(world, camera, size, look) { return this.inner ? this.inner.photo(world, camera, size, look) : new THREE.WebGLRenderTarget(2, 2); }
}
/** The node post chain, loaded the first time a WebGPU renderer asks for one. boot() awaits this before it makes the game's post chain. */
let NodePost = null;
export async function prepareNodePost() { const m = await import('./tsl/postRun.js'); NodePost = m.TripPostNode; m.setPaint(setLook); return m; }

/** Snow, embers, petals or fireflies: a box of points that wraps around whichever camera is drawing. */
export class Weather {
  constructor(kind) {
    const S = { snow: { n: 1400, v: [1.5, -5, 1], size: 5, col: '#ffffff', sway: 1.2 }, firestorm: { n: 1200, v: [2.6, 4.4, 1.2], size: 5, col: '#ff8a1e', sway: 2 }, embers: { n: 700, v: [1, 3.2, 0.6], size: 5, col: '#ff9a2e', sway: 1.6 }, petals: { n: 420, v: [2.5, -1.6, 1], size: 7, col: '#ffb3dc', sway: 2.4 }, bubbles: { n: 520, v: [0.3, 3.4, 0.2], size: 7, col: '#c8fbff', sway: 1.4 }, confetti: { n: 480, v: [1.6, -2.2, 0.8], size: 8, col: '#fff2dc', sway: 2.6 }, glitter: { n: 620, v: [0.3, -0.9, 0.2], size: 5, col: '#fff6ff', sway: 1.2 }, fireflies: { n: 420, v: [0.4, 0.3, 0.2], size: 6, col: '#b8fff2', sway: 2 } }[kind];
    if (!S) { this.mesh = null; return; }
    const g = new THREE.BufferGeometry(), p = new Float32Array(S.n * 3).map(() => Math.random() * 80);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.cam = { value: new THREE.Vector3() };
    // The node twin of the flecks below (render/tsl/fx.js's worldWeather): the same box, the same drift, the same round fleck. That port hands
    // back a bundle of its own ({ mesh, run }), where Weather has always been a { mesh }: the mesh is taken and a run hook, if the port has one,
    // is kept beside it, so scene.add() is never given a plain object (it warned "object not an instance of THREE.Object3D" and drew no flecks).
    if (usable()) { const w = worldWeather(kind, this.cam), m = w?.mesh ?? w; this.mesh = m?.isObject3D ? m : null; this.run = w?.run ?? null; return; }
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
      uniforms: { ...TRIP, uCam: this.cam, uV: { value: new THREE.Vector3(...S.v) }, uCol: { value: linear(S.col) }, uSize: { value: S.size }, uSway: { value: S.sway }, uPane: PANE },
      vertexShader: `uniform float uTime,uSize,uSway,uPane; uniform vec3 uCam,uV; varying float vA,vH; void main(){ float h=fract(position.x*7.13+position.z*3.7);
        vec3 p=position+uV*uTime*(.7+h*.6); p.x+=sin(uTime*(.6+h)+h*40.)*uSway; p.z+=cos(uTime*(.5+h)+h*31.)*uSway;
        p=mod(p-uCam+40.,80.)-40.; vH=h; vA=smoothstep(40.,24.,length(p)); vec4 m=viewMatrix*vec4(p+uCam,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(uPane*uSize*22./max(1.,-m.z),1.5,16.); }`,
      fragmentShader: `${GLSL} uniform vec3 uCol; varying float vA,vH; void main(){ float r=length(gl_PointCoord-.5); if(r>.5) discard; gl_FragColor=vec4(mix(uCol,ink(vH),.35)*1.3, vA*smoothstep(.5,.25,r)*.9); }` }));
    this.mesh.frustumCulled = false;
  }
}

