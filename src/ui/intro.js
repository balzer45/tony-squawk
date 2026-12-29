// Opening cinematic video + "Press any button to begin" start screen before the main menu.
// Skipped automatically in ?debug, ?gpu=probe, ?skipIntro, or when joining a LAN room directly.

export const INTRO_VIDEO = 'data/video/Tony-Squawk-Redline.webm';
export const INTRO_VIDEO_FALLBACK = 'data/video/Tony-Squawk-Redline.mp4';

/** Whether the opening video & start screen should run on this boot. */
export function shouldPlayIntro(params, visiting = false) {
  if (visiting) return false;
  if (!params) return true;
  if (params.has('debug') || params.has('skipIntro') || params.get('gpu') === 'probe') return false;
  return true;
}

/** Runs Phase 1 (opening video, skippable) -> Phase 2 (Start Game: Press any button to begin) -> onDone(). */
export function startIntro({ videoSrc = INTRO_VIDEO, fallbackSrc = INTRO_VIDEO_FALLBACK, audio, onDone, versionLine = '' } = {}) {
  if (typeof document === 'undefined') { onDone?.(); return { skip: () => {} }; }

  const root = document.createElement('div');
  root.id = 'intro-screen';
  const sources = `<source src="${videoSrc}" type="video/webm">${fallbackSrc ? `<source src="${fallbackSrc}" type="video/mp4">` : ''}`;
  root.innerHTML = `<video class="intro-video" playsinline preload="auto">${sources}</video><div class="intro-skip" hidden>Press any button to skip</div>`;
  document.body.appendChild(root);

  const video = root.querySelector('video');
  const lastSource = video.querySelector('source:last-of-type');
  const skipHint = root.querySelector('.intro-skip');
  let phase = 'video'; // 'video' | 'start' | 'done'
  let lockedUntil = performance.now() + 350;
  let raf = 0, hintTimer = 0;
  const prevButtons = new Map();

  function snapshotPads() {
    prevButtons.clear();
    try {
      for (const p of navigator.getGamepads?.() ?? []) {
        if (p) prevButtons.set(p.index, p.buttons.map((b) => !!b?.pressed));
      }
    } catch { /* no gamepads */ }
  }

  function anyFreshPadButton() {
    try {
      for (const p of navigator.getGamepads?.() ?? []) {
        if (!p) continue;
        const prev = prevButtons.get(p.index) ?? [];
        const cur = p.buttons.map((b) => !!b?.pressed);
        prevButtons.set(p.index, cur);
        if (cur.some((pressed, i) => pressed && !prev[i])) return true;
      }
    } catch { /* no gamepads */ }
    return false;
  }

  function showStartScreen() {
    if (phase !== 'video') return;
    phase = 'start';
    clearTimeout(hintTimer);
    try { video.pause(); video.removeAttribute('src'); video.load(); } catch { /* ignore */ }
    lockedUntil = performance.now() + 320;
    snapshotPads();
    root.className = 'start-screen';
    root.innerHTML = `<div class="start-inner"><h1 class="start-title">Tony Squawk</h1><p class="start-prompt">Press any button to begin</p>${versionLine ? `<p class="start-ver">${versionLine}</p>` : ''}</div>`;
  }

  function finish() {
    if (phase === 'done') return;
    phase = 'done';
    clearTimeout(hintTimer);
    cancelAnimationFrame(raf);
    removeEventListener('keydown', onKey, true);
    root.removeEventListener('pointerdown', onPointer, true);
    audio?.start?.();
    audio?.ui?.(true, 'uiStart');
    root.classList.add('out');
    setTimeout(() => root.remove(), 260);
    onDone?.();
  }

  function advance() {
    if (performance.now() < lockedUntil) return;
    if (phase === 'video') {
      if (video.muted && !video.paused) {
        video.muted = false;
        skipHint.textContent = 'Press any button to skip';
        lockedUntil = performance.now() + 280;
        return;
      }
      showStartScreen();
    } else if (phase === 'start') {
      finish();
    }
  }

  function onKey(e) {
    if (phase === 'done') return;
    if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    advance();
  }

  function onPointer(e) {
    if (phase === 'done') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    advance();
  }

  function pollPads() {
    if (phase === 'done') return;
    if (anyFreshPadButton()) advance();
    raf = requestAnimationFrame(pollPads);
  }

  video.addEventListener('ended', showStartScreen, { once: true });
  video.addEventListener('error', showStartScreen, { once: true });
  lastSource?.addEventListener('error', showStartScreen, { once: true });
  addEventListener('keydown', onKey, true);
  root.addEventListener('pointerdown', onPointer, true);
  snapshotPads();
  raf = requestAnimationFrame(pollPads);

  hintTimer = setTimeout(() => { if (phase === 'video') skipHint.hidden = false; }, 1200);

  // Try unmuted autoplay first; if blocked by browser policy, play muted and let the first tap unmute.
  const attempt = video.play?.();
  if (attempt?.catch) {
    attempt.catch(() => {
      if (phase !== 'video') return;
      video.muted = true;
      skipHint.textContent = 'Click or press any button for sound · Press again to skip';
      skipHint.hidden = false;
      video.play?.().catch(() => showStartScreen());
    });
  }

  return { skip: finish };
}
