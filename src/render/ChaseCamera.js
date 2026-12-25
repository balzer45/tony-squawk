import * as THREE from 'three';
import { damp, dampAngle, clamp, lerp } from '../core/math.js';

export const CAMERA_MODES = ['Chase', 'Close-up', 'Beak-cam'];
const RIG = [{ back: 7.6, up: 3.9, look: 1.9, ahead: 5 }, { back: 5, up: 2.7, look: 1.8, ahead: 4 }, { back: -1.2, up: 2.5, look: 2.1, ahead: 14 }];

export class ChaseCamera {
  constructor() { this.cam = new THREE.PerspectiveCamera(60, 1, 0.1, 1400); this.mode = 0; this.yaw = null; this.y = 0; this.fov = 60; this.shake = 0; this.orbit = 0; this.tip = 0; this.at = new THREE.Vector3(); }
  snap() { this.yaw = null; this.tip = 0; }
  kick(x) { this.shake = Math.max(this.shake, x); }
  update(f, dt, { lookBack, aspect, wide, finished }) {
    const R = RIG[this.mode], beak = this.mode === 2;
    // Follow the direction of travel more than the nose, so drifts swing the bird across the frame.
    const travel = f.speed > 3 && f.fwd > 0 ? Math.atan2(f.vx, f.vz) : f.psi;
    if (this.yaw === null) { this.yaw = f.psi; this.y = f.y; }
    this.yaw = dampAngle(this.yaw, beak ? f.psi : travel, beak ? 18 : 7, dt);
    this.y = damp(this.y, f.y, f.grounded ? 16 : 9, dt);
    this.orbit = finished ? this.orbit + dt * 0.6 : 0;
    const yaw = this.yaw + (lookBack ? Math.PI : 0) + (finished ? Math.PI * 0.75 + this.orbit : 0);
    const sx = Math.sin(yaw), cz = Math.cos(yaw), back = R.back + (f.boosting && !beak ? 0.7 : 0);
    this.shake = damp(this.shake, 0, 7, dt);
    const steep = f.fly ? Math.min(0, f.vy) * 0.011 : Math.sign(f.slope) * Math.max(0, Math.abs(f.slope) - 0.22); this.tip = damp(this.tip, clamp(steep, -0.7, 0.6), 6, dt); const lean = Math.tan(this.tip) * (lookBack ? -1 : 1);   // on a slope like a wall it lies along the road
    const j = () => (Math.random() - 0.5) * this.shake;
    this.cam.position.set(f.x - sx * back + j(), Math.max(this.y, f.y - 1.2) + R.up - lean * back * (lean < 0 ? 1.05 : 0.6) + j(), f.z - cz * back + j());
    this.at.set(f.x + sx * R.ahead, this.y + R.look + lean * R.ahead, f.z + cz * R.ahead); this.cam.up.set(0, 1, 0); this.cam.lookAt(this.at);
    // Very wide panes (top/bottom split) use a smaller vertical FOV to keep speed readable.
    const base = wide ? 46 : 60, target = base + 13 * clamp(f.speed / 48, 0, 1.2) + (f.boosting ? 11 : 0);
    this.fov = damp(this.fov, target, f.boosting ? 8 : 3, dt);
    this.cam.fov = lerp(this.cam.fov, this.fov, 1); this.cam.aspect = aspect; this.cam.updateProjectionMatrix();
  }
}
