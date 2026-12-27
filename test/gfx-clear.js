// Does anything stand between the camera and the game? In the browser console, with ?debug&season=xmas in the address:
//   const V = await import('/test/gfx-clear.js'); await V.clearViews(['game-soccer'])
// Every row names a game, how much of the picture is covered by something close, and by what.
import * as THREE from 'three';
const g = () => window.__game, nap = (ms = 0) => new Promise((ok) => setTimeout(ok, ms)), rest = () => Array.from({ length: 4 }, () => ({ mx: 0, my: 0, ax: 0, ay: 0, taps: [] }));
const FIELDS = { 'game-soccer': [54, 34], 'game-flootball': [38, 88], 'game-baseball': [60, 70] };
const grown = (o, top) => { let q = o; while (q.parent && q.parent !== top) q = q.parent; return q; };
export async function clearViews(list, { cols = 13, rows = 9, near = 0.55, wide = innerWidth / innerHeight } = {}) {
  const { make } = await import('./gfx-previews.js'), out = [], ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), P = new THREE.Vector3(), F = new THREE.Vector3(); window.requestAnimationFrame = () => 0;
  for (const key of list) { try {
    const [s, n0] = typeof key === 'string' ? make(g(), key) : key(), n = Math.min(n0, 200); s.ctx = 'attract'; const birds = new Set(s.models?.map((m) => m.root)), scene = s.world?.scene ?? s.scene; let worst = 0, by = {}, tested = 0; if (!s.sim || !s.cams) { out.push(`${key}: no field`); s.dispose?.(); continue; }
    const look = (label) => {
      if (s.director) Object.defineProperty(s.director, 'mode', { get: () => '', set() {}, configurable: true }); /* the match, not its opening shots */ const pane = s.panes('horizontal', 1 / 30, innerWidth, innerWidth / wide, rest(), true)[0], cam = pane.camera; scene.updateMatrixWorld(true); cam.updateMatrixWorld(); const seat = pane.seat, E = s.eyes[0], solid = []; if (seat && !s.shared) { const v = s.view[seat.id]; F.set(v.x, v.y + 1.6, v.z); } else F.copy(E.on ? E.l : new THREE.Vector3(0, 0, 0)); cam.getWorldPosition(P); const far = P.distanceTo(F);
      scene.traverseVisible((m) => { if (!m.isMesh || m.isPoints || m.userData.sky || m.material.transparent || birds.has(grown(m, scene))) return; if (m.isInstancedMesh) m.computeBoundingSphere(); solid.push(m); }); let hit = 0; const pts = []; if (seat && !s.shared) { F.project(cam); pts.push([F.x, F.y]); } else for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) pts.push([(i / (cols - 1)) * 1.9 - 0.95, (j / (rows - 1)) * 1.9 - 0.95]);
      for (const p of pts) { v2.set(...p); ray.setFromCamera(v2, cam); ray.far = far * (s.shared ? near : 0.9); const h = ray.intersectObjects(solid, false)[0]; if (h && h.point.y > 1.2) { /* the ground is what one wants to see */ hit++; const w = `${grown(h.object, scene) === s.yule ? 'christmas' : 'set'} at ${h.point.toArray().map((q) => Math.round(q))}`; by[`${label} ${w}`] = (by[`${label} ${w}`] ?? 0) + 1; } } tested++; worst = Math.max(worst, hit / pts.length);
    };
    for (let i = 0; i < n; i++) { s.tick(1 / 60, i / 60, rest(), true); if (i % 40 === 20) { s.eyes.forEach((e) => { e.on = false; }); look('play'); } }
    const f = FIELDS[key] ?? s.sizes, o = s.sim.ball; if (f && o) for (const zoom of key === 'game-baseball' ? [0, 1] : [0, 1, 2]) for (const face of key === 'game-flootball' ? [1, -1] : [1]) for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) { const q = s.sim; q.zoom = zoom; q.play = 'live'; q.film = null; q.set = null; q.shotAt = -99; q.cut = 0; q.hold = zoom ? 1 : 0; q.wide = false; if (key === 'game-flootball') { q.face = face; q.los = z * 72; q.swing = 0; } Object.assign(o, { x: x * f[0], y: 1, z: z * f[1] }); s.eyes.forEach((e) => { e.on = false; }); look(`zoom ${zoom} ball ${x},${z},${face}`); }
    const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, c]) => `${k} x${c}`); out.push(`${key}: ${Math.round(worst * 100)}% (${tested})${top.length ? ` ${top.join(' | ')}` : ''}`); s.dispose?.();
  } catch (e) { out.push(`${key} FAILED ${e.stack?.split('\n').slice(0, 2).join(' ')}`); } await nap(); }
  return out;
}
