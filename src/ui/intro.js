// Opening cinematic video ("Hold E or Circle to skip") + "Press Enter or Start" start screen before the main menu.
// Skipped automatically in ?debug, ?gpu=probe, ?skipIntro, or when joining a LAN room directly.
import { detectMobileInstallPlatform, openInstallGuide } from './installGuide.js';

export const INTRO_VIDEO = 'data/video/Tony-Squawk-Redline.webm';
export const INTRO_VIDEO_FALLBACK = 'data/video/Tony-Squawk-Redline.mp4';
export const SKIP_HOLD_MS = 900;
export const CIRCLE_BUTTON = 1;
export const START_BUTTON = 9;

export const isSkipKey = (e) => !e?.metaKey && !e?.ctrlKey && !e?.altKey && (e?.code === 'KeyE' || e?.key === 'e' || e?.key === 'E');
export const isStartKey = (e) => !e?.metaKey && !e?.ctrlKey && !e?.altKey && (e?.key === 'Enter' || e?.code === 'Enter' || e?.code === 'NumpadEnter');

/** Whether the opening video & start screen should run on this boot. */
export function shouldPlayIntro(params, visiting = false) {
  if (visiting) return false;
  if (!params) return true;
  if (params.has('debug') || params.has('skipIntro') || params.get('gpu') === 'probe') return false;
  return true;
}

/** Runs Phase 1 (opening video, hold E or Circle to skip) -> Phase 2 (Start Game: Press Enter or Start) -> onDone(). */
export function startIntro({ videoSrc = INTRO_VIDEO, fallbackSrc = INTRO_VIDEO_FALLBACK, audio, onDone, versionLine = '' } = {}) {
  if (typeof document === 'undefined') { onDone?.(); return { skip: () => {} }; }

  const root = document.createElement('div');
  root.id = 'intro-screen';
  const sources = `<source src="${videoSrc}" type="video/webm">${fallbackSrc ? `<source src="${fallbackSrc}" type="video/mp4">` : ''}`;
  root.innerHTML = `<video class="intro-video" playsinline preload="auto">${sources}</video><div class="intro-skip" hidden><span class="intro-skip-fill"></span><span class="intro-skip-label">Hold E or Circle to skip</span></div>`;
  document.body.appendChild(root);

  const video = root.querySelector('video');
  const lastSource = video.querySelector('source:last-of-type');
  const skipHint = root.querySelector('.intro-skip');
  const skipFill = root.querySelector('.intro-skip-fill');
  const skipLabel = root.querySelector('.intro-skip-label');
  let phase = 'video'; // 'video' | 'start' | 'done'
  let lockedUntil = performance.now() + 350;
  let raf = 0, hintTimer = 0, lastT = performance.now();
  let keySkipHeld = false, holdMs = 0;
  const prevButtons = new Map();

  function snapshotPads() {
    prevButtons.clear();
    try {
      for (const p of navigator.getGamepads?.() ?? []) {
        if (p) prevButtons.set(p.index, p.buttons.map((b) => !!b?.pressed));
      }
    } catch { /* no gamepads */ }
  }

  function isPadButtonHeld(index) {
    try {
      for (const p of navigator.getGamepads?.() ?? []) {
        if (p?.buttons?.[index]?.pressed) return true;
      }
    } catch { /* no gamepads */ }
    return false;
  }

  function isFreshPadButton(index) {
    let hit = false;
    try {
      for (const p of navigator.getGamepads?.() ?? []) {
        if (!p) continue;
        const prev = prevButtons.get(p.index) ?? [];
        const cur = p.buttons.map((b) => !!b?.pressed);
        prevButtons.set(p.index, cur);
        if (cur[index] && !prev[index]) hit = true;
      }
    } catch { /* no gamepads */ }
    return hit;
  }

  const mobilePlatform = detectMobileInstallPlatform();

  function showStartScreen() {
    if (phase !== 'video') return;
    phase = 'start';
    keySkipHeld = false;
    holdMs = 0;
    clearTimeout(hintTimer);
    try { video.pause(); video.removeAttribute('src'); video.load(); } catch { /* ignore */ }
    lockedUntil = performance.now() + 320;
    snapshotPads();
    root.className = 'start-screen';
    const fsBtn = mobilePlatform ? '<button type="button" class="start-fullscreen">Make the game fullscreen</button>' : '';
    root.innerHTML = `<div class="start-inner"><h1 class="start-title">Tony Squawk</h1><p class="start-prompt">Press Enter or Start</p>${fsBtn}${versionLine ? `<p class="start-ver">${versionLine}</p>` : ''}</div>`;
  }

  function finish() {
    if (phase === 'done') return;
    phase = 'done';
    document.getElementById('install-guide-modal')?.remove();
    keySkipHeld = false;
    clearTimeout(hintTimer);
    cancelAnimationFrame(raf);
    removeEventListener('keydown', onKeyDown, true);
    removeEventListener('keyup', onKeyUp, true);
    removeEventListener('blur', onBlur);
    root.removeEventListener('pointerdown', onPointer, true);
    audio?.start?.();
    audio?.ui?.(true, 'uiStart');
    root.classList.add('out');
    setTimeout(() => root.remove(), 260);
    onDone?.();
  }

  function unmuteIfNeeded() {
    if (phase === 'video' && video.muted && !video.paused) {
      video.muted = false;
      skipLabel.textContent = 'Hold E or Circle to skip';
      return true;
    }
    return false;
  }

  function onKeyDown(e) {
    if (phase === 'done') return;
    if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
    if (phase === 'video') {
      if (isSkipKey(e)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        unmuteIfNeeded();
        keySkipHeld = true;
        skipHint.hidden = false;
      } else {
        unmuteIfNeeded();
      }
      return;
    }
    if (phase === 'start' && isStartKey(e)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (performance.now() >= lockedUntil) finish();
    }
  }

  function onKeyUp(e) {
    if (isSkipKey(e)) keySkipHeld = false;
  }

  function onBlur() {
    keySkipHeld = false;
  }

  function onPointer(e) {
    if (phase === 'done') return;
    if (phase === 'video') {
      if (unmuteIfNeeded()) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      return;
    }
    if (phase === 'start' && e.target?.closest?.('.start-fullscreen')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      openInstallGuide(mobilePlatform);
      return;
    }
    if (phase === 'start' && e.target?.closest?.('.start-prompt')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (performance.now() >= lockedUntil) finish();
    }
  }

  function poll(now) {
    if (phase === 'done') return;
    const dt = Math.min(100, Math.max(0, now - lastT));
    lastT = now;

    if (phase === 'video') {
      const holding = keySkipHeld || isPadButtonHeld(CIRCLE_BUTTON);
      if (holding) {
        unmuteIfNeeded();
        skipHint.hidden = false;
        holdMs = Math.min(SKIP_HOLD_MS, holdMs + dt);
        skipHint.classList.add('holding');
        skipFill.style.transform = `scaleX(${holdMs / SKIP_HOLD_MS})`;
        if (holdMs >= SKIP_HOLD_MS && now >= lockedUntil) {
          showStartScreen();
        }
      } else if (holdMs > 0) {
        holdMs = Math.max(0, holdMs - dt * 3);
        skipFill.style.transform = `scaleX(${holdMs / SKIP_HOLD_MS})`;
        if (holdMs <= 0) skipHint.classList.remove('holding');
      }
    } else if (phase === 'start') {
      if (isFreshPadButton(START_BUTTON) && now >= lockedUntil) finish();
    }

    raf = requestAnimationFrame(poll);
  }

  video.addEventListener('ended', showStartScreen, { once: true });
  video.addEventListener('error', showStartScreen, { once: true });
  lastSource?.addEventListener('error', showStartScreen, { once: true });
  addEventListener('keydown', onKeyDown, true);
  addEventListener('keyup', onKeyUp, true);
  addEventListener('blur', onBlur);
  root.addEventListener('pointerdown', onPointer, true);
  snapshotPads();
  raf = requestAnimationFrame(poll);

  hintTimer = setTimeout(() => { if (phase === 'video') skipHint.hidden = false; }, 1200);

  // Try unmuted autoplay first; if blocked by browser policy, play muted and let the first tap unmute.
  const attempt = video.play?.();
  if (attempt?.catch) {
    attempt.catch(() => {
      if (phase !== 'video') return;
      video.muted = true;
      skipLabel.textContent = 'Click for sound · Hold E or Circle to skip';
      skipHint.hidden = false;
      video.play?.().catch(() => showStartScreen());
    });
  }

  return { skip: finish };
}
