// Moza's C bridge: the calls the Windows app makes, tested with a fake DLL. Real hardware is still the user's to try.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { sha256, sha512, DLLS, NATIVE, collect } from '../tools/moza.mjs';
const { bind, magnitude, openMoza, hwndValue, killPitHouse } = createRequire(import.meta.url)('../desktop/moza.cjs');

function fake() {
  const calls = [], handle = 1n, api = {};
  const lib = { func: (name) => { api[name] = (...v) => { calls.push([name, ...v]); if (name === 'createWheelbaseETConstantForce_C') return handle; }; return api[name]; } };
  return { calls, handle, koffi: { load: (p) => { calls.push(['load', p]); return lib; } }, api };
}
test('force is clamped to the SDK range and the effect dies after a second unless refreshed', async () => {
  assert.equal(magnitude(0.5), 400); assert.equal(magnitude(-2), -800); assert.equal(magnitude(NaN), 0);
  const F = fake(), waits = [], w = await openMoza(F.koffi, '/x', null, async (ms) => waits.push(ms));
  assert.ok(F.calls.some(([n, p]) => n === 'load' && p.endsWith('MOZA_SDK.dll'))); assert.ok(F.calls.some(([n, p]) => n === 'load' && p.endsWith('MOZA_API_C.dll')));
  assert.deepEqual(waits, [500, 3000, 500], 'waits before SDK load, after install and after create'); assert.deepEqual(F.calls.find(([n]) => n === 'Effect_setDuration').slice(2), [65535n]); assert.deepEqual(F.calls.find(([n]) => n === 'Effect_setGain').slice(2), [10000n]); assert.ok(F.calls.some(([n, h, v]) => n === 'ETConstantForce_setMagnitude' && v === 0n));
  w.level(0.5, 1000); assert.ok(F.calls.some(([n, h, v]) => n === 'ETConstantForce_setMagnitude' && h === F.handle && v === 400));
  const starts = F.calls.filter(([n]) => n === 'Effect_start').length; w.level(0.4, 1100); assert.equal(F.calls.filter(([n]) => n === 'Effect_start').length, starts, 'no restart inside 400 ms'); w.level(0.4, 1500); assert.equal(F.calls.filter(([n]) => n === 'Effect_start').length, starts + 1);
  w.pause(); assert.equal(F.calls.filter(([n]) => n === 'ETConstantForce_setMagnitude').at(-1)[2], 0, 'resting goes free'); w.level(0.5, 1600); assert.ok(F.calls.filter(([n]) => n === 'ETConstantForce_setMagnitude').at(-1)[2] > 0, 'and driving takes hold again');
  const before = F.calls.filter(([n]) => n === 'ETConstantForce_setMagnitude').length; w.stop(); assert.equal(F.calls.at(-1)[0], 'removeMozaSDK_C'); assert.ok(F.calls.some(([n]) => n === 'stopForceFeedback_C')); w.level(1, 2000); assert.equal(F.calls.filter(([n]) => n === 'ETConstantForce_setMagnitude').length, before, 'a stopped wheel is never driven again');
});
test('the checked downloads have real fingerprints', () => {
  assert.equal(sha256(Buffer.from('x')), '2d711642b726b04401627ca9fbac32f5c8530fb1903cc4db02258717921a4881'); assert.equal(sha512(Buffer.from('x')).length, 88); assert.deepEqual(DLLS, ['MOZA_API_C.dll', 'MOZA_SDK.dll']);
});
test('the Windows koffi native part is named and fingerprinted', () => { assert.ok(NATIVE.url.endsWith('koffi-win32-x64-3.5.1.tgz')); assert.equal(NATIVE.sha512.length, 88); });
test('download chunks arrive as Uint8Array and progress counts them', async () => {
  async function* body() { yield new Uint8Array([1, 2, 3]); yield new TextEncoder().encode('abc'); }   // exactly what fetch hands over
  const seen = [], out = await collect(body(), 6, (d, t) => seen.push([d, t])); assert.deepEqual([...out], [1, 2, 3, 97, 98, 99]); assert.deepEqual(seen, [[3, 6], [6, 6]]);
});
test('the Moza unpack does not use slow PowerShell 5.1 Expand-Archive', () => { const t = readFileSync(new URL('../tools/moza.mjs', import.meta.url), 'utf8'); assert.doesNotMatch(t, /Expand-Archive|Copy-Item|powershell/); assert.match(t, /tar', \['-xf'/); });
test('a window handle is passed as its number, not the buffer that holds it', async () => {
  assert.equal(hwndValue(Buffer.from([0x34, 0x12, 0, 0, 0, 0, 0, 0])), 0x1234n); assert.equal(hwndValue(0x1234n), 0x1234n); assert.equal(hwndValue(null), 0n);
  const F = fake(); await openMoza(F.koffi, '/x', Buffer.from([0x34, 0x12, 0, 0, 0, 0, 0, 0]), async () => {}); assert.equal(F.calls.find(([n]) => n === 'createWheelbaseETConstantForce_C')[1], 0x1234n);
});
test('closing Pit House is safe on other systems', () => { assert.equal(killPitHouse(), false); });
