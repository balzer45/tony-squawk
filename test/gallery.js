// Dev helper for /?debug: a contact sheet, one bird per tile, so every upgrade and cosmetic can be checked by eye.
import * as THREE from 'three';
import { FlamingoModel, resolveLook } from '/src/render/FlamingoModel.js';
import { RainbowTrail, setLook, TRIP } from '/src/render/psychedelia.js';
import { lookOf } from '/src/render/styles.js';
const still = { x: 0, y: 0, z: 0, psi: 0, speed: 0, fwd: 0, stride: 0, slope: 0, pitch: 0, steer: 0, throttle: 0, brake: 0, yawRate: 0, airTime: 0, grounded: true, boosting: false, drift: { mode: 'none', dir: 0, tier: 0 }, draft: { active: false }, boost: { tier: 0 } };
let R, cv, box;
/** tiles: [{ look, view: [turn, height, zoom], label, t, cheer, state }] */
export function sheet(tiles, cols = 5, style = 'liquid') {
  if (!R) { box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;z-index:9;background:#241433'; document.body.append(box); cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; box.append(cv); R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); }
  box.querySelectorAll('b').forEach((b) => b.remove()); const W = innerWidth, H = innerHeight, rows = Math.ceil(tiles.length / cols), w = W / cols, h = H / rows; R.setPixelRatio(1); R.setSize(W, H, false); R.setScissorTest(true); setLook(lookOf('boardwalk', style));
  tiles.forEach((q, i) => {
    const sc = new THREE.Scene(); sc.background = new THREE.Color(i % 2 ? 0x57407a : 0x4a3569); sc.add(new THREE.HemisphereLight(0xfff4fb, 0xb07de0, 1.8)); const k = new THREE.DirectionalLight(0xfff0d8, 2.6); k.position.set(-6, 14, 12); sc.add(k);
    const [turn, y, zoom, ahead = 0] = q.view ?? [0.6, 1.9, 1], m = new FlamingoModel(q.look), s = { ...still, psi: turn, y: 0.5, ...q.state }; sc.add(m.root); for (let n = 0; n < 30; n++) m.pose(s, 0.05, q.t ?? 1, q.cheer ? 'cheer' : undefined, q.step ?? null); if (q.ball) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), new THREE.MeshStandardMaterial({ color: 0xff7a1f })); o.position.copy(m.lean.localToWorld(new THREE.Vector3(...q.ball))); sc.add(o); }
    if (q.trail) { const T = new RainbowTrail(resolveLook(q.look).trail.mode); sc.add(T.mesh); s.psi = -1.3; for (let n = 0; n < 20; n++) T.showcase(s, 0.1); m.pose(s, 0.05, 1); }
    const cam = new THREE.PerspectiveCamera(42, w / h, 0.1, 100); const ax = ahead * Math.sin(turn); cam.position.set(ax, y + 0.95 / zoom, 6.4 / zoom); cam.lookAt(ax, y, 0); const c = i % cols, r = Math.floor(i / cols);
    R.setViewport(c * w, H - (r + 1) * h, w, h); R.setScissor(c * w, H - (r + 1) * h, w, h); R.render(sc, cam);
    const b = document.createElement('b'); b.textContent = q.label; b.style.cssText = `position:absolute;left:${c * w + 5}px;top:${r * h + 3}px;font:11px system-ui;color:#fff`; box.append(b); m.root.traverse((o) => { if (o.geometry && o.geometry.attributes.aGlow) o.geometry.dispose(); });
  });
  return `${tiles.length} tiles, time ${TRIP.uTime.value.toFixed(1)}`;
}
export function close() { box?.remove(); R?.dispose(); R = null; }
