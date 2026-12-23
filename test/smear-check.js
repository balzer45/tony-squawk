// Dev check for /?debug: how much of the picture is lagging behind the scene? The strobe guard holds a patch of screen darker than the scene wants;
// where the camera moves freely that shows as dark ghosts. Returns the share of the screen held more than 12% off, averaged over the frames stepped.
import * as THREE from 'three';
export function smearCheck(g, step, { frames = 120, dt = 1 / 60 } = {}) {
  const px = new Uint16Array(80 * 60 * 4), at = THREE.DataUtils.fromHalfFloat; let sum = 0, worst = 0;
  for (let f = 0; f < frames; f++) {
    step(dt, f); g.renderer.readRenderTargetPixels(g.post.calmB, 0, 0, 80, 60, px); let n = 0;
    for (let i = 0; i < 4800; i++) { const k = (at(px[i * 4]) + 0.004) / (at(px[i * 4 + 1]) + 0.004); if (Math.abs(k - 1) > 0.12) n++; }
    sum += n / 4800; worst = Math.max(worst, n / 4800);
  }
  return { average: +(sum / frames).toFixed(3), worst: +worst.toFixed(3) };
}
