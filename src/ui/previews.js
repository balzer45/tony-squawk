// A look, or a listen, before you choose. Whatever is under the highlight or the mouse and has data-see="kind:id" shows its picture beside the card; data-see="song:key" plays the song. Leaving it puts everything back.
// Pictures are in data/previews, taken by test/gfx-previews.js.
import { UI, boxOf } from './scale.js';

export const PICTURES = 'data/previews/';
const DRAWN = {   // things quicker to draw than to photograph
  'split:horizontal': '<svg viewBox="0 0 48 30"><rect width="48" height="30" fill="#2a0d3f"/><rect width="48" height="14.4" fill="#ff2d86"/><rect y="15.6" width="48" height="14.4" fill="#12b5a6"/><g fill="#fff3d1" font-size="8" text-anchor="middle"><text x="24" y="10">1</text><text x="24" y="26">2</text></g></svg>',
  'split:vertical': '<svg viewBox="0 0 48 30"><rect width="48" height="30" fill="#2a0d3f"/><rect width="23.4" height="30" fill="#ff2d86"/><rect x="24.6" width="23.4" height="30" fill="#12b5a6"/><g fill="#fff3d1" font-size="8" text-anchor="middle"><text x="12" y="18">1</text><text x="36" y="18">2</text></g></svg>',
};
/** The file of a picture, or null for what has none. */
export const fileOf = (see) => { const [kind, id] = see.split(':'); return !id || kind === 'song' || kind === 'row' || DRAWN[see] ? null : `${PICTURES}${kind}-${id}.webp`; };

/** panel: where the menus are. audio: has taste(key) and untaste(). songName(key): what to write under it. wait: how long the highlight rests before anything happens, so that running down a list stays quiet. */
export function createPreviews({ panel, audio, songName, wait = { song: 0.3, other: 0.07 } }) {
  const box = document.createElement('figure'); box.id = 'see'; box.hidden = true; box.setAttribute('aria-hidden', 'true'); document.body.append(box); let over = null, now = '', due = '', t = 0, row = null, rowOn = false;
  panel.addEventListener('pointerover', (e) => { over = e.target.closest?.('[data-see]') ?? null; }); panel.addEventListener('pointerleave', () => { over = null; });
  const clear = () => { if (now.startsWith('song:')) audio.untaste(); if (rowOn) { rowOn = false; row?.(null); } now = ''; box.hidden = true; };
  /** As wide as the room beside the card allows. */
  const place = () => { const c = panel.querySelector('.card'), z = UI.menu, free = c ? innerWidth - boxOf(c).right - 70 * z : innerWidth; box.style.width = free > 170 * z ? `${Math.min(480, free / z)}px` : ''; box.classList.toggle('tight', free <= 170 * z); };
  function put(see, name) { place();
    if (now.startsWith('song:') && !see.startsWith('song:')) audio.untaste(); now = see; const [kind, id] = [see.slice(0, see.indexOf(':')), see.slice(see.indexOf(':') + 1)];
    if (kind === 'row') { rowOn = true; box.hidden = true; return row?.(id); } if (rowOn) { rowOn = false; row?.(null); }
    if (kind === 'song') { audio.taste(id); const says = songName(id); box.innerHTML = `<div class="notes"><span class="wire on"><i></i><i></i><i></i><i></i></span></div><figcaption></figcaption>`; box.lastChild.textContent = says; box.hidden = false; return; }
    box.innerHTML = `<div>${DRAWN[see] ?? ''}</div><figcaption></figcaption>`; box.lastChild.textContent = name; const file = fileOf(see);
    if (file) { const im = new Image(); im.alt = ''; im.onload = () => { if (now === see) { box.firstChild.replaceChildren(im); box.hidden = false; } }; im.onerror = () => { if (now === see) box.hidden = true; }; im.src = file; } else box.hidden = false;
  }
  return {
    /** Every frame. el: what the highlight is on. mouse: is the mouse in use? */
    update(dt, el, mouse) {
      if (over && !over.isConnected) over = null; const at = panel.hidden ? null : (mouse && over) || (panel.contains(el) ? el.closest('[data-see]') : null), see = at?.dataset.see ?? ''; if (see === now && see === due) return; if (see !== due) { due = see; t = 0; } if (!see) { if (now) clear(); return; }
      if ((t += dt) < (see.startsWith('song:') ? wait.song : wait.other)) return; put(see, at.dataset.name ?? at.querySelector('span')?.textContent.trim() ?? at.textContent.trim());
    },
    /** For a list that shows its rows in its own way, such as guns on the turntable. f(i): show row i; f(null): back to what is chosen. left: the list is gone, and the next screen shows its own things. */
    rows(f, left = false) { if (rowOn) { rowOn = false; if (!left) row?.(null); } row = f; if (now.startsWith('row:')) now = ''; },
    get now() { return now; },
  };
}
