// Headwear with moving parts: planets that go round, snow that falls, fireworks. The graphics card does the moving, so it costs the game nothing.
//   A part is [color, geometry, lit, move]; move is [kind, speed, phase, amount]. Speeds are turns or goes a second.
import * as THREE from 'three';
import { TRIP } from './psychedelia.js';
import { gearMaterial, merged } from './gear.js';
import * as TSL from './tsl/index.js';

/** round: about the middle of the hat, amount up and down on the way. bob: up and down. rise and fall: comes, travels that far and goes. twirl: about itself. beat: swells and shrinks. burst: outward from amount above the head. sway: leans from side to side. wheel: turns like a big wheel seen from the front, amount is how high its hub is. */
export const MOVES = { round: 1, bob: 2, rise: 3, fall: 4, twirl: 5, beat: 6, burst: 7, sway: 8, wheel: 9 };
export function lively(parts) {
  const g = merged(parts), n = g.attributes.position.count, move = new Float32Array(n * 4), mid = new Float32Array(n * 3), c = new THREE.Vector3(); let o = 0;
  for (const [, p, , m] of parts) { const k = p.index ? p.index.count : p.attributes.position.count; if (m) { p.computeBoundingBox(); p.boundingBox.getCenter(c); for (let i = o; i < o + k; i++) { move[i * 4] = MOVES[m[0]]; move[i * 4 + 1] = m[1]; move[i * 4 + 2] = m[2] ?? 0; move[i * 4 + 3] = m[3] ?? 0; mid[i * 3] = c.x; mid[i * 3 + 1] = c.y; mid[i * 3 + 2] = c.z; } } o += k; }
  g.setAttribute('aMove', new THREE.BufferAttribute(move, 4)); g.setAttribute('aMid', new THREE.BufferAttribute(mid, 3)); return g;
}
const HEAD = /* glsl */`
attribute vec4 aMove; attribute vec3 aMid; uniform float uTime;
vec2 hatTurn(vec2 p, float a){ float s=sin(a), c=cos(a); return vec2(c*p.x+s*p.y, c*p.y-s*p.x); }
vec3 hatMove(vec3 p, bool way){
  float k=aMove.x, t=uTime*aMove.y+aMove.z, a=t*6.28318, w=aMove.w; if(k<.5) return p;
  if(k<1.5){ p.xz=hatTurn(p.xz,a); if(!way) p.y+=w*sin(a*2.); return p; }
  if(k<2.5){ if(!way) p.y+=w*sin(a); return p; }
  if(k<4.5){ if(way) return p; float u=fract(t); p=aMid+(p-aMid)*sin(3.14159*u); p.y+=(k<3.5?1.:-1.)*u*w; p.x+=.022*sin(u*9.+aMove.z*20.); return p; }
  if(k<5.5){ vec2 m=way?vec2(0.):aMid.xz; p.xz=m+hatTurn(p.xz-m,a); return p; }
  if(k<6.5){ return way?p:aMid+(p-aMid)*(1.+w*sin(a)); }
  if(k<7.5){ if(way) return p; float u=fract(t), e=1.-(1.-u)*(1.-u); vec3 c=vec3(0.,w,0.); p=c+(aMid-c)*e+(p-aMid)*(1.-u); p.y-=.12*u*u; return p; }
  if(k<8.5){ float b=w*sin(a); vec2 m=way?vec2(0.):vec2(aMid.x,0.); p.xy=m+hatTurn(p.xy-m,b); return p; }
  vec2 h=way?vec2(0.):vec2(0.,w); p.xy=h+hatTurn(p.xy-h,a); return p;
}`;
export function livelyMaterial() {
  if (TSL.usable()) return TSL.lively(TRIP.uTime);   // the same nine moves, worked out on the card, reading the same clock
  const m = gearMaterial(), first = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { first(sh, r); sh.uniforms.uTime = TRIP.uTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=hatMove(objectNormal,true);').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=hatMove(transformed,false);'); };
  m.customProgramCacheKey = () => 'lively'; return m;
}
