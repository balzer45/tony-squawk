// Moza's own force feedback on Windows, through the plain C bridge in its official SDK. Loaded only in the desktop app's main process.
// The renderer never sees the DLL. Everything is clamped here too, and stopForceFeedback is called when the app closes.
const path = require('node:path');
const { execFileSync } = require('node:child_process');

/** The SDK counts constant force up to 800 (its own example). Our -1..1 becomes that, never more. */
const magnitude = (f) => Math.round(Math.max(-1, Math.min(1, Number.isFinite(f) ? f : 0)) * 800);

/** The small set of C calls we use. Kept separate so a fake library can test exactly what would be called. */
function bind(lib) {
  return {
    install: lib.func('installMozaSDK_C', 'void', []), remove: lib.func('removeMozaSDK_C', 'void', []),
    create: lib.func('createWheelbaseETConstantForce_C', 'uint64', ['uint64', 'int*']),
    duration: lib.func('Effect_setDuration', 'void', ['uint64', 'uint64']), magnitude: lib.func('ETConstantForce_setMagnitude', 'void', ['uint64', 'int64']),
    gain: lib.func('Effect_setGain', 'void', ['uint64', 'uint64']), start: lib.func('Effect_start', 'void', ['uint64']), stop: lib.func('Effect_stop', 'void', ['uint64']), stopAll: lib.func('stopForceFeedback_C', 'int', []), free: lib.func('freeEffectHandle_C', 'void', ['uint64']),
  };
}

/** A window handle is a number, never the bytes that hold it. Passing a Buffer to a void* parameter gives the DLL the address of the buffer, which crashed Moza's SDK. */
const hwndValue = (h) => typeof h === 'bigint' ? h : typeof h === 'number' ? BigInt(h) : Buffer.isBuffer(h) ? (h.length >= 8 ? h.readBigUInt64LE(0) : BigInt(h.readUInt32LE(0))) : 0n;

/** Close Pit House before Moza's SDK loads. The SDK itself launches Pit House on install, and a Pit House already running holds the wheel's DirectInput device exclusively, so Effect_start aborts with 0xC0000409. A fresh copy started by the SDK comes up too late to take the wheel from us. */
function killPitHouse() {
  if (process.platform !== 'win32') return false;
  try { execFileSync('taskkill', ['/IM', 'MOZA Pit House.exe', '/T', '/F'], { stdio: 'ignore', windowsHide: true }); return true; } catch { return false; }
}

/** Open the wheel. Throws with a plain reason when the SDK or the wheel is not there. The waits and shown window match Moza's own example; without them the wheel is not acquired yet and Effect_start crashes. */
async function openMoza(koffi, dllDir, hwnd, wait = (ms) => new Promise((r) => setTimeout(r, ms))) {
  killPitHouse(); await wait(500);
  koffi.load(path.join(dllDir, 'MOZA_SDK.dll'));   /* the bridge depends on it; loading it first leaves no DLL search to chance */
  const api = bind(koffi.load(path.join(dllDir, 'MOZA_API_C.dll'))); api.install(); await wait(3000);
  const err = Buffer.alloc(4), effect = api.create(hwndValue(hwnd), err);
  if (!effect) { api.remove(); throw new Error(`Moza did not make a force effect (code ${err.readInt32LE(0)}). Is the R3 connected and in PC mode?`); }
  await wait(500);
  api.duration(effect, 65535n); api.gain(effect, 10000n);   /* long life and full effect gain, both 64-bit */
  api.magnitude(effect, 0n); api.start(effect);
  let last = -1e9, live = true;
  return {
    level(f, now = Date.now()) { if (!live) return; api.magnitude(effect, magnitude(f)); if (now - last >= 400) { api.start(effect); last = now; } },
    pause() { if (!live) return; api.magnitude(effect, 0); api.stop(effect); last = -1e9; },   // resting between corners: the wheel goes free, the effect stays ready
    stop() { if (!live) return; live = false; try { api.stop(effect); } finally { api.stopAll(); api.free(effect); api.remove(); } },
  };
}
module.exports = { bind, magnitude, openMoza, hwndValue, killPitHouse };
