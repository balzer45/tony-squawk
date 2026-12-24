// Dev check for /?debug: does the picture strobe while racing? Follows WCAG 2.3.1:
// a flash is a pair of opposing luminance swings of 0.1 or more, with the dark side under 0.8. A patch of screen is bad while it has
// flashed more than 3 times in the last second; it is a fail when bad patches fill a quarter of any 10-degree block of the view.
// Each patch is averaged from 16 by 16 samples. With fewer, a thin line that drifts between samples looks like a flash although nothing on screen blinks.
const FINE = 16;
export function flashCheck(g, H, { seconds = 5, dt = 1 / 60, W = 32, h = 24 } = {}) {
  const cv = document.createElement('canvas'); cv.width = W * FINE; cv.height = h * FINE; const c = cv.getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high';
  const lin = Float32Array.from({ length: 256 }, (_, i) => (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));
  const n = W * h, ext = new Float32Array(n), dir = new Int8Array(n), swings = Array.from({ length: n }, () => []), hot = new Uint8Array(n), bw = Math.round(W / 3), bh = Math.round(h / 3); let block = 0, where = null, when = 0, frame = 0;
  for (let t = 0; t < seconds && g.state === 'race'; t += dt, frame++) {
    (g.ses.party ? H.playParty : H.run)(dt * 0.9, { dt }); c.drawImage(document.querySelector('#gl'), 0, 0, cv.width, cv.height); const px = c.getImageData(0, 0, cv.width, cv.height).data;
    for (let i = 0; i < n; i++) {
      let L = 0; const x = (i % W) * FINE, y = Math.floor(i / W) * FINE;
      for (let a = 0; a < FINE; a++) for (let b = 0; b < FINE; b++) { const o = ((y + a) * cv.width + x + b) * 4; L += 0.2126 * lin[px[o]] + 0.7152 * lin[px[o + 1]] + 0.0722 * lin[px[o + 2]]; }
      L /= FINE * FINE; if (!frame) { ext[i] = L; continue; }
      const d = L - ext[i];
      if (d * dir[i] > 0) ext[i] = L; else if (Math.abs(d) >= 0.1 && Math.min(L, ext[i]) < 0.8) { dir[i] = Math.sign(d); ext[i] = L; swings[i].push(frame); }
      while (swings[i].length && swings[i][0] < frame - 1 / dt) swings[i].shift(); hot[i] = swings[i].length > 6 ? 1 : 0;
    }
    for (let y = 0; y + bh <= h; y += 2) for (let x = 0; x + bw <= W; x += 2) { let k = 0; for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) k += hot[(y + j) * W + x + i]; k /= bw * bh; if (k > block) { block = k; where = [x, y]; when = +t.toFixed(2); } }
  }
  return { worstBlock: +block.toFixed(3), where, when, pass: block < 0.25 };
}
