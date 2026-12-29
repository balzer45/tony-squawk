// A picture of one flamingo, small enough to send to a phone: the wardrobe on the phone shows exactly the bird the big screen has, not a drawing of it.
// The picture is read back from the graphics card a frame or more after it is drawn (readRenderTargetPixelsAsync), so the whole game keeps
// running while the pixels are fetched instead of standing still for them; the caller is handed a promise and sends the picture when it comes.
import * as THREE from 'three';
import { FlamingoModel } from './FlamingoModel.js';
import { disposeScene } from './World.js';
import { still } from './Stage.js';

const W = 300, H = 360, STEPS = 8;   // a dance is a strip of that many pictures, at half the size
/** Where the camera looks: [turn of the bird, how high up the bird, how much of its height is in the picture]. */
const VIEW = { palette: [0.6, 0.5, 1.16], hat: [0.6, 0.8, 0.62], eyewear: [0.75, 0.87, 0.5], shoes: [0.7, 0.16, 0.46], decal: [1.2, 0.5, 0.85], dance: [0.35, 0.52, 1.35] }, box = new THREE.Box3(), mid = new THREE.Vector3();
/** The numbers a screen wants for the light a picture was drawn in. */
const SRGB = Uint8ClampedArray.from({ length: 4096 }, (_, i) => { const v = i / 4095; return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); });
let room = null;
function studio() {
  if (room) return room; const scene = new THREE.Scene(); scene.background = new THREE.Color('#5b2a7d'); scene.add(new THREE.HemisphereLight(0xfff4fb, 0xb07de0, 1.7)); const key = new THREE.DirectionalLight(0xfff0d8, 2.3); key.position.set(-6, 14, 12); scene.add(key);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.5, 48), new THREE.MeshStandardMaterial({ color: '#ff8ad0', roughness: 0.7 })); floor.position.y = 0.25; scene.add(floor);
  return (room = { scene, cam: new THREE.PerspectiveCamera(42, W / H, 0.1, 100) });
}
/** The pixels of a half-float target as the bytes of a picture, turned the right way up and made bright the way a screen shows them. */
function pixelsToImage(px, g, w, h, topFirst = false) {
  const img = g.createImageData(w, h);
  // WebGL rows run bottom-up and a WebGPU readback hands them over top-first: one of the two has to be turned, and it is this one.
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) { const a = ((topFirst ? r : h - 1 - r) * w + c) * 4, b = (r * w + c) * 4; for (let q = 0; q < 3; q++) img.data[b + q] = SRGB[Math.min(4095, Math.max(0, Math.round(THREE.DataUtils.fromHalfFloat(px[a + q]) * 4095)))]; img.data[b + 3] = 255; }
  return img;   // the caller lays it in its own place: a dance is a strip, and writing each step at zero would keep only the last
}
/** When the target can be read without standing still for it. A renderer that has no async readback (an old browser, a test) hands the
 *  pixels over straight away, so the picture is still made, just the old way. */
const readBack = (renderer, T, w, h) => (typeof renderer.readRenderTargetPixelsAsync === 'function'
  ? renderer.readRenderTargetPixelsAsync(T, 0, 0, w, h, renderer.isWebGLRenderer ? new Uint16Array(w * h * 4) : 0)   // WebGL needs its buffer; a WebGPU renderer makes its own and takes 0
  : new Promise((done) => { const px = new Uint16Array(w * h * 4); renderer.readRenderTargetPixels(T, 0, 0, w, h, px); done(px); }));
/** Takes the picture. slot: what was just changed, so the camera looks there. Gives a promise of { pic, steps }: an image as text, and how
 *  many pictures stand side by side in it. A promise that is never used must not become an unhandled refusal (a browser with no graphics
 *  card, a test), so a failure is reported to the caller only when they ask for it. */
export function portrait(renderer, look, slot = 'palette') {
  // One picture at a time: two requests at once would each change the shared studio and the renderer's target under the other. The state is put
  // back before the pixels are awaited, so the game draws on while a picture is fetched.
  const job = (portrait.pending ?? Promise.resolve()).then(() => shoot(renderer, look, slot));
  portrait.pending = job.catch(() => {});
  return job;
}
async function shoot(renderer, look, slot) {
  const { scene, cam } = studio(), dance = slot === 'dance', n = dance ? STEPS : 1, w = dance ? W * 0.6 : W, h = dance ? H * 0.6 : H, m = new FlamingoModel(look, {}), was = { t: renderer.getRenderTarget(), auto: renderer.autoClear };
  const T = new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.HalfFloatType }), cv = Object.assign(document.createElement('canvas'), { width: w * n, height: h }), g = cv.getContext('2d');
  const wasAuto = renderer.autoClear;   // kept here, not read again in the loop: the state is put back on every step, so it cannot be found already restored
  try {
    const [turn, at, part] = VIEW[slot] ?? VIEW.palette, s = { ...still, y: 0.5, psi: turn }; scene.add(m.root); renderer.autoClear = true;
    for (let i = 0; i < 24; i++) m.pose(s, 1 / 60, i / 60, dance ? 'cheer' : undefined);
    m.root.updateMatrixWorld(true); box.setFromObject(m.root).getCenter(mid); const tall = box.max.y - box.min.y, y = box.min.y + tall * at, far = (tall * part) / 2 / Math.tan((cam.fov * Math.PI) / 360) + (part > 1 ? 0.6 : 0.3), x = mid.x + (at > 0.7 ? (box.max.x - mid.x) * 0.45 : 0); cam.position.set(x, y + far * 0.1, mid.z + far); cam.lookAt(x, y, mid.z);
    for (let i = 0; i < n; i++) {
      if (dance) for (let q = 0; q < 12; q++) m.pose(s, 1 / 60, 0.4 + (i * 12 + q) / 60, 'cheer');
      // Draw, then put the renderer straight back and only then wait for the pixels: nothing of the game's is held while the card is read.
      let pending;
      try { renderer.setRenderTarget(T); renderer.render(scene, cam); pending = readBack(renderer, T, w, h); }
      finally { renderer.setRenderTarget(was.t); renderer.autoClear = wasAuto; }
      g.putImageData(pixelsToImage(await pending, g, w, h, !!renderer.backend?.isWebGPUBackend), i * w, 0);   // each step where it belongs in the strip
    }
  } finally { scene.remove(m.root); disposeScene(m.root); T.dispose(); }
  const pic = cv.toDataURL('image/webp', 0.8); return { pic: pic.startsWith('data:image/webp') ? pic : cv.toDataURL('image/jpeg', 0.8), steps: n };
}
