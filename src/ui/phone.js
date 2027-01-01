// What a phone or tablet needs: the picture runs to the edges of the glass while words and dials stay clear of the notch, the screen stays awake, and the ring switch does not mute the game.
const ask = (q) => !!globalThis.matchMedia?.(q).matches;
export const PHONE = (globalThis.navigator?.maxTouchPoints ?? 0) > 1 && ask('(pointer: coarse)') && !ask('(any-pointer: fine)');
/** Running locally on a desktop machine (Electron app or local game server, not a phone or hosted web build). */
export const LOCAL_DESKTOP = !PHONE && (
  typeof globalThis.location === 'undefined' ||   /* no page at all: the rules themselves, running on the computer (tests, tools) */
  /Electron/i.test(globalThis.navigator?.userAgent ?? '') ||
  ['localhost', '127.0.0.1', '[::1]', '::1'].includes(globalThis.location?.hostname ?? '')
);
/** Opened from its icon on the home screen, so without the browser's bars. */
export const fromIcon = () => !!globalThis.navigator?.standalone || ask('(display-mode: standalone)') || ask('(display-mode: fullscreen)');
/** Page pixels at the left and right that the notch and the round corners may cover. */
export function edges(root = document.documentElement) { const s = getComputedStyle(root), n = (k) => Math.min(120, Math.max(0, parseFloat(s.getPropertyValue(k)) || 0)); return { l: n('scroll-margin-left'), r: n('scroll-margin-right') }; }
/** Which graphics a device starts with: a phone gets Mobile once, and whatever its player picks after that stays. */
export function firstGraphics(s, phone, preset) { if (!phone || s.phone) return false; s.phone = true; Object.assign(s, preset); return true; }
export function settleIn(phone = PHONE) {
  if (!phone) return; let lock = null; const wake = () => { if (!lock && document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((k) => { lock = k; k.addEventListener('release', () => { lock = null; }); }).catch(() => {}); };
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* not this one */ }
  addEventListener('click', wake, true); document.addEventListener('visibilitychange', wake); wake();
}
/** How to get rid of the browser's bars where a page may not do that itself, which is the case on an iPhone. */
export const iconTip = (canFull, phone = PHONE, icon = fromIcon()) => (phone && !canFull && !icon ? '<p class="pads"><b>For full screen:</b> tap Share in the browser, then Add to Home Screen, and open the game from its icon. The icon keeps saves of its own, so if you have played here, copy your backup code from Save slots first.</p>' : '');
