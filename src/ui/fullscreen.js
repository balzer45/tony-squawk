// Full screen, without the browser's tabs and address bar. Browsers only allow it right after a press, so the game goes full screen on the first one, and again after anything that ended it.
const doc = document, root = doc.documentElement;
export const isFull = () => !!(doc.fullscreenElement ?? doc.webkitFullscreenElement);
export const canFull = !!(root.requestFullscreen ?? root.webkitRequestFullscreen);
const leave = () => { try { (doc.exitFullscreen ?? doc.webkitExitFullscreen).call(doc)?.catch?.(() => {}); } catch { /* already out */ } };

/** wanted(): whether the player has it switched on. Returns { sync, pads }: sync after the switch changes, pads once per frame. */
export function keepFull(wanted) {
  let held = true, asked = -9; const enter = () => {
    if (!canFull || isFull() || !wanted() || performance.now() - asked < 400) return; asked = performance.now();
    try { const p = root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen(); p?.catch?.(() => {}); } catch { /* the next press tries again */ }
  };
  const changed = () => { if (!isFull()) return; if (!wanted()) return leave(); navigator.keyboard?.lock?.(['Escape']).catch(() => {}); };   // where the browser allows it, Esc stays the pause key; holding it still leaves
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) doc.addEventListener(e, changed);
  addEventListener('click', enter, true); addEventListener('keydown', (e) => { if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && !['Escape', 'Tab', 'F11', 'Meta', 'Control', 'Alt', 'Shift'].includes(e.key)) enter(); }, true);
  return {
    sync: () => { if (wanted()) { asked = -9; enter(); } else if (isFull()) leave(); },
    /** A controller press counts as well in browsers that accept it. Only a fresh one, so leaving with Esc is not undone by itself. */
    pads: (down) => { if (down && !held && navigator.userActivation?.isActive !== false) enter(); held = down; },
  };
}
