// Buttons the browser's gamepad list cannot carry (Moza ES: PL is button 34 and R is button 35) still arrive in the wheel's own USB reports.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buttonLayout, reportButtons, hearUsb, withUsb, forgetUsb } from '../src/input/usb.js';

const descriptor = () => [{ inputReports: [{ reportId: 1, items: [
  { usagePage: 9, reportSize: 1, reportCount: 16, isRange: true, usageMinimum: 1, usageMaximum: 16, logicalMinimum: 0, logicalMaximum: 1 },
  { usagePage: 9, reportSize: 1, reportCount: 16, isRange: true, usageMinimum: 17, usageMaximum: 32, logicalMinimum: 0, logicalMaximum: 1 },
  { usagePage: 1, reportSize: 16, reportCount: 1, usages: [0x30], logicalMinimum: -32768, logicalMaximum: 32767 },
  { usagePage: 9, reportSize: 1, reportCount: 6, isRange: true, usageMinimum: 33, usageMaximum: 38, logicalMinimum: 0, logicalMaximum: 1 },
] }] }];
const pad = () => ({ index: 0, id: 'MOZA R3 Base (Vendor: 346e Product: 0005)', mapping: '', buttons: Array.from({ length: 32 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] });
test('the layout finds the button bits and skips the steering axis', () => {
  const L = buttonLayout(descriptor()).get(1); assert.equal(L.length, 3); assert.equal(L[0].usages[0], 1); assert.equal(L[1].at, 16); assert.equal(L[2].at, 48, 'the 16-bit steering axis is not buttons'); assert.equal(L[2].usages[1], 34);
});
test('PL and R arrive as buttons 34 and 35 even when the gamepad stops at 32', () => {
  forgetUsb(); const dev = { vendorId: 0x346e, productName: 'MOZA R3 Base', collections: descriptor(), addEventListener() {} }; hearUsb(dev);
  const view = new DataView(new ArrayBuffer(7)); view.setUint8(6, 0b110, 0);   // bits 49 and 50: usages 34 and 35
  dev.__usb.down.set(1, reportButtons(dev.__usb.layout.get(1), view));
  const raw = withUsb(pad()); assert.equal(raw.buttons.length, 35); assert.equal(raw.buttons[33].pressed, true, 'PL'); assert.equal(raw.buttons[34].pressed, true, 'R'); assert.equal(raw.buttons[12].pressed, false);
  dev.__usb.down.set(1, new Set()); assert.equal(withUsb(pad()).buttons.length, 32, 'nothing pressed leaves the pad alone');
  assert.equal(withUsb({ ...pad(), id: 'Xbox controller' }).buttons.length, 32, 'never another kind of pad'); forgetUsb();
});
test('a pad without the maker number is matched by name', () => {
  forgetUsb(); const d = { vendorId: 0x346e, productName: 'MOZA R3 Base', collections: descriptor(), addEventListener() {} }; hearUsb(d);
  d.__usb.down.set(1, new Set([13])); assert.equal(withUsb({ ...pad(), id: 'MOZA R3 Base' }).buttons[12].pressed, true); forgetUsb();
});
