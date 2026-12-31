// Full screen, without the browser's tabs and address bar. Browsers only allow it right after a press, so the game goes full screen on the first one, and again after anything that ended it.
// In the Electron desktop app, the main process controls native fullscreen directly (no user gesture needed) and remembers the setting so the next launch starts in the right mode immediately.
const doc = document, root = doc.documentElement;
const desktop = () => globalThis.tonyDesktop;
export const isFull = () => !!(doc.fullscreenElement ?? doc.webkitFullscreenElement);
export const canFull = !!(desktop()?.setFullscreen || root.requestFullscreen || root.webkitRequestFullscreen);
const leave = () => { try { (doc.exitFullscreen ?? doc.webkitExitFullscreen).call(doc)?.catch?.(() => {}); } catch { /* already out */ } };

/** wanted(): whether the player has it switched on. Returns { sync, pads }: sync after the switch changes, pads once per frame. */
export function keepFull(wanted) {
  if (desktop()?.setFullscreen) {
    const sync = () => {
      const on = !!wanted();
      if (!on && isFull()) leave();
      desktop().setFullscreen(on);
    };
    sync();
    return { sync, pads: () => {} };
  }
  let held = true, asked = -9; const enter = () => {
    if (!canFull || isFull() || !wanted() || performance.now() - asked < 400) return; asked = performance.now();
    try { const p = root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen(); p?.catch?.(() => {}); } catch { /* the next press tries again */ }
  };
  const changed = () => { if (!isFull()) return; if (!wanted()) return leave(); navigator.keyboard?.lock?.(['Escape']).catch(() => {}); };   // where the browser allows it, Esc stays the pause key; holding it still leaves
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) doc.addEventListener(e, changed);
  addEventListener('click', (e) => { if (!e.target?.closest?.('[data-do="packPick"],[data-do="packTemplate"]')) enter(); }, true); addEventListener('keydown', (e) => { if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && !['Escape', 'Tab', 'F11', 'Meta', 'Control', 'Alt', 'Shift'].includes(e.key)) enter(); }, true);
  return {
    sync: () => { if (wanted()) { asked = -9; enter(); } else if (isFull()) leave(); },
    /** A controller press counts as well in browsers that accept it. Only a fresh one, so leaving with Esc is not undone by itself. */
    pads: (down) => { if (down && !held && navigator.userActivation?.isActive !== false) enter(); held = down; },
  };
}
