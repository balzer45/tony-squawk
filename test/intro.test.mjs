// Opening cinematic hold-to-skip, start screen Enter/Start prompt, and ultrawide centered letterbox layout.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CIRCLE_BUTTON, SKIP_HOLD_MS, START_BUTTON, isSkipKey, isStartKey, shouldPlayIntro } from '../src/ui/intro.js';

test('intro skip accepts E/Circle hold and start screen accepts Enter/Start', () => {
  assert.equal(CIRCLE_BUTTON, 1);
  assert.equal(START_BUTTON, 9);
  assert.ok(SKIP_HOLD_MS >= 500 && SKIP_HOLD_MS <= 2000);

  assert.equal(isSkipKey({ key: 'e', code: 'KeyE' }), true);
  assert.equal(isSkipKey({ key: 'E', code: 'KeyE' }), true);
  assert.equal(isSkipKey({ key: 'e', code: 'KeyE', ctrlKey: true }), false);
  assert.equal(isSkipKey({ key: 'Enter', code: 'Enter' }), false);
  assert.equal(isSkipKey({ key: ' ', code: 'Space' }), false);

  assert.equal(isStartKey({ key: 'Enter', code: 'Enter' }), true);
  assert.equal(isStartKey({ key: 'Enter', code: 'NumpadEnter' }), true);
  assert.equal(isStartKey({ key: 'Enter', code: 'Enter', altKey: true }), false);
  assert.equal(isStartKey({ key: 'e', code: 'KeyE' }), false);
  assert.equal(isStartKey({ key: ' ', code: 'Space' }), false);

  assert.equal(shouldPlayIntro(new URLSearchParams(''), false), true);
  assert.equal(shouldPlayIntro(new URLSearchParams('skipIntro=1'), false), false);
  assert.equal(shouldPlayIntro(new URLSearchParams(''), true), false);
});

test('intro markup and CSS show Hold E or Circle to skip, Press Enter or Start, and centered ultrawide video', () => {
  const introSrc = readFileSync(new URL('../src/ui/intro.js', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

  assert.match(introSrc, /Hold E or Circle to skip/);
  assert.match(introSrc, /Press Enter or Start/);
  assert.doesNotMatch(introSrc, /Press any button to skip|Press any button to begin/);

  assert.match(html, /#intro-screen\{position:fixed;inset:0;width:100%;height:100%[^}]*display:flex;align-items:center;justify-content:center;overflow:hidden/);
  assert.match(html, /#intro-screen \.intro-video\{width:100%;height:100%;max-width:100%;max-height:100%;object-fit:contain;object-position:center center/);
});
