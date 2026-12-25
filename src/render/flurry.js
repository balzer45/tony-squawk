// A light snowfall for Christmas: a box of flakes that goes along with whichever camera is drawing. Far fewer than a real snowy map has, and none right in front of your eyes.
import * as THREE from 'three';
import { PANE } from './psychedelia.js';
import { yule } from '../core/season.js';

const T = { value: 0 }; let last = 0;
/** n: how many flakes. Nothing at all outside the season. */
export function flurry(n = 900) {
  if (!yule()) return new THREE.Group(); const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = Math.random() * 60; g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: T, uPane: PANE },
    vertexShader: `uniform float uT,uPane; varying float vA; void main(){ float h=fract(position.x*7.13+position.z*3.7);
      vec3 p=position+vec3(.8,-2.6,.4)*uT*(.7+h*.6); p.x+=sin(uT*(.5+h)+h*40.)*1.1; p.z+=cos(uT*(.4+h)+h*31.)*1.1;
      p=mod(p-cameraPosition+30.,60.)-30.; float d=length(p); vA=smoothstep(30.,18.,d)*smoothstep(2.5,7.,d); vec4 q=viewMatrix*vec4(p+cameraPosition,1.); gl_Position=projectionMatrix*q; gl_PointSize=clamp(uPane*(130.+110.*h)/max(1.,-q.z),2.,13.); }`,
    fragmentShader: 'varying float vA; void main(){ float r=length(gl_PointCoord-.5); if(r>.5) discard; gl_FragColor=vec4(vec3(1.05,1.08,1.15), vA*smoothstep(.5,.2,r)*.85); }' }));
  m.frustumCulled = false; m.renderOrder = 900; m.onBeforeRender = () => { const t = performance.now() / 1000; if (t !== last) { last = t; T.value = t % 3600; } }; return m;
}
