// Shapes and helpers the attractions are drawn with.
import * as THREE from 'three';

export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), tube = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, n = 20) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
export const glow = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o }), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
export const flat = (m) => { m.castShadow = false; return m; }, words = (g, t, x, y, z, w) => { g.font = `${z}px "Arial Rounded MT Bold",system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y, w); };
/** Stretches a tube between two points. */
export const span = (m, ax, ay, az, bx, by, bz, r) => { v1.set(ax, ay, az); v2.set(bx, by, bz).sub(v1); const l = v2.length() || 1e-3; m.position.copy(v1).addScaledVector(v2, 0.5); m.quaternion.setFromUnitVectors(UP, v2.multiplyScalar(1 / l)); m.scale.set(r, l, r); };

