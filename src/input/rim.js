// One physical wheel replaces its browser twin. Preserve edges shorter than a render frame.
let sample, error = false, pending = new Set(), latched = new Set(), when = 0;
// Browser pad indices can run past four. Reserve one after the browser's array.
export const R3 = 'MOZA R3 PC (Vendor: 346e Product: 0005)';
export const hasRim = () => !!sample && performance.now() - when < 1200;
export const nativeId = () => sample?.tag[0] === 'P' ? 'PXN V10 Ultra (Vendor: ' + sample.tag.slice(5) + ' Product: ' + sample.tag.slice(1,5) + ')' : R3;
export function twin(id) {
  if (!id) return false;
  if (nativeId()===R3) return /moza windows driver|moza r3|346e[- ](?:product: )?0005/i.test(id);
  const tag=sample.tag; return /pxn[ _-]*v10[ _-]*ultra/i.test(id) || (id.toLowerCase().includes(tag.slice(5)) && id.toLowerCase().includes(tag.slice(1,5)));
}
export const forceError = () => error;
export function receiveRim(data) {
  if (data?.error) { error = true; return; }
  if (!data || data.tag!==sample?.tag) { sample = null; pending.clear(); latched.clear(); error = false; if (!data) return; }
  for (const i of data.down) if (!sample?.down.includes(i)) pending.add(i);
  sample = data; when = performance.now();
}
globalThis.window?.rimInput?.listen(receiveRim);
export function rimPads(list, frame = false) {
  if (!hasRim()) return list;
  if (frame) { latched = pending; pending = new Set(); }
  const pads = Array.from(list, p => twin(p?.id) ? null : p);
  const axes = sample.axes.map((v,i) => (i ? 1 - 2*v/65535 : 2*v/65535 - 1));
  while (axes.length<9) axes.push(0);
  axes[9] = sample.hat ? (sample.hat - 1)*2/7 - 1 : 3.28; axes[8] = 0;
  const buttons = Array.from({length:128}, (_,i) => { const pressed = sample.down.includes(i) || latched.has(i); return { pressed, value: +pressed }; });
  const index = Math.max(4,pads.length);
  pads[index] = { id:nativeId(), nativeWheel:true, mapping:'', connected:true, index, buttons, axes };
  return pads;
}
export function padList(frame = false) {
  let list = []; try { list = navigator.getGamepads?.() ?? []; } catch { /* input permission denied */ }
  return rimPads(list, frame);
}
export function rimForce(f) { if (Number.isFinite(f)) globalThis.window?.rimInput?.level(f, Date.now()); }
export function retryRim() { error = false; }