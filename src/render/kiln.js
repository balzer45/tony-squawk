// Shaders are the slowest part of opening a scene: a graphics driver needs up to seconds for each big one. So every finished shader is kept for the next scene that wants it, and a new scene
// hands all of its shaders to the driver at once, which works on several at a time, before its first picture is drawn. What is drawn is exactly the same.
import * as THREE from 'three';

const spare = new Set();
/** Three.js forgets the source of a hand-written shader when its last material goes, and would then build it again. So one material of each kind stays. */
export const lastOfKind = (m) => { if (!m.isShaderMaterial) return false; const k = `${m.vertexShader}\n${m.fragmentShader}`; if (spare.has(k)) return false; spare.add(k); return true; };

export class Kiln {
  /** most: how many shaders to keep. patient: whoever draws can wait for a picture, and looks at busy meanwhile. */
  constructor(r, most = 260) { this.r = r; this.most = most; this.held = new Map(); this.list = null; this.n = 0; this.turn = 0; this.ready = new WeakSet(); this.patient = false; this.busy = false; this.since = 0; this.step = 0; this.scene = null; }
  /** Holds on to whatever has been built since the last look. */
  keep() {
    const L = this.r.info.programs; if (!L) return; if (L !== this.list) { this.list = L; this.held.clear(); this.n = 0; }
    if (L.length === this.n) return; for (const p of L) if (!this.held.has(p)) { p.usedTimes++; this.held.set(p, this.turn); } this.n = L.length;
  }
  /** A new scene: whatever has not been used for the longest time makes room, if there are too many. */
  trim() {
    this.turn++; this.keep(); for (const p of this.held.keys()) if (p.usedTimes > 1) this.held.set(p, this.turn); let over = this.held.size - this.most; if (over <= 0) return;
    const old = [...this.held].filter(([p]) => p.usedTimes === 1).sort((a, b) => a[1] - b[1]).slice(0, over).map(([p]) => p); if (!old.length) return;
    // Only a material can give a shader back, so one that is made for it takes the old ones along.
    const m = new THREE.MeshBasicMaterial(), s = new THREE.Scene(), g = new THREE.BufferGeometry(); s.add(new THREE.Mesh(g, m)); this.r.compile(s, new THREE.Camera()); const has = this.r.properties.get(m).programs; if (!has) return; this.keep();
    for (const p of old) { has.set(`old${p.id}`, p); this.held.delete(p); } m.dispose(); g.dispose(); this.n = this.r.info.programs.length;
  }
  /** Whether the driver is done with everything. Asking does not hold anything up. A driver that has once said nothing for 20 seconds is not waited for again. */
  done() { if (this.deaf || performance.now() - this.since > 20000) return (this.deaf = true); for (const p of this.r.info.programs) if (!p.isReady()) return false; return true; }
  /** One look while waiting. True: go on and draw. */
  look() { if (!this.busy) return true; if (!this.done()) return false; this.busy = false; return true; }
  /** May this picture be drawn yet? steps(scene): what a scene needs, one list of things to hand over after another, each only when the one before is done. */
  gate(scenes, steps) {
    if (!this.patient) { this.keep(); return true; } const s = scenes.find((q) => !this.ready.has(q)); if (!s) { this.keep(); return true; }
    if (this.scene !== s) { this.trim(); this.scene = s; this.step = 0; this.since = performance.now(); this.todo = steps(s); this.busy = false; }
    if (this.busy && !this.look()) return false;
    while (this.step < this.todo.length) { this.todo[this.step++](); this.keep(); if (!this.done()) { this.busy = true; return false; } }
    this.ready.add(s); this.scene = this.todo = null; this.busy = false; return this.gate(scenes, steps);
  }
}
