// A light snowfall for Christmas: a box of flakes that goes along with whichever camera is drawing. Far fewer than a real snowy map has, and none right in front of your eyes.
import * as THREE from 'three';
import { PANE } from './psychedelia.js';
import { yule } from '../core/season.js';
import * as TSL from './tsl/index.js';

const T = { value: 0 }; let last = 0;
/** One box of flakes, `box` metres wide. big: how large they are drawn; from here they fade out towards the edge of the box. */
function layer(n, box, big, near) {
  if (TSL.usable()) { const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = Math.random() * box; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = TSL.snowfall(TSL.clock(T), { box, big: big.map(Number), near }); const tick = () => { const t = performance.now() / 1000; if (t !== last) { last = t; T.value = t % 3600; TSL.syncClock(T); } }; const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 900; pts.onBeforeRender = tick; return pts; }   // the node twin of the flakes below, on the same clock
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), H = (box / 2).toFixed(1), W = box.toFixed(1); for (let i = 0; i < p.length; i++) p[i] = Math.random() * box; g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: T, uPane: PANE },
    vertexShader: `uniform float uT,uPane; varying float vA; void main(){ float h=fract(position.x*7.13+position.z*3.7);
      vec3 p=position+vec3(.8,-2.6,.4)*uT*(.7+h*.6)*${near ? '1.' : '1.7'}; p.x+=sin(uT*(.5+h)+h*40.)*1.1; p.z+=cos(uT*(.4+h)+h*31.)*1.1;
      p=mod(p-cameraPosition+${H},${W})-${H}; float d=length(p); vA=smoothstep(${H},${(box * 0.3).toFixed(1)},d)*smoothstep(${near ? '2.5,7.' : '14.,26.'},d); vec4 q=viewMatrix*vec4(p+cameraPosition,1.); gl_Position=projectionMatrix*q; gl_PointSize=clamp(uPane*(${big[0]}+${big[1]}*h)/max(1.,-q.z),${near ? '2.,13.' : '3.,9.'}); }`,
    fragmentShader: 'varying float vA; void main(){ float r=length(gl_PointCoord-.5); if(r>.5) discard; gl_FragColor=vec4(vec3(1.05,1.08,1.15), vA*smoothstep(.5,.25,r)*.92); }' }));
  m.frustumCulled = false; m.renderOrder = 900; m.onBeforeRender = () => { const t = performance.now() / 1000; if (t !== last) { last = t; T.value = t % 3600; TSL.syncClock(T); } }; return m;
}
/** n: how many flakes close by; a deeper box behind it makes snow show for cameras that stand far back. Nothing at all outside the season. */
export function flurry(n = 900) { const G = new THREE.Group(); G.name = 'flurry'; if (yule()) G.add(layer(n, 60, ['130.', '110.'], true), layer(Math.round(n * 2.4), 190, ['240.', '200.'], false)); return G; }

