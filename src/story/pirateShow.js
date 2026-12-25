// Puts a broadcast of the pirate station on the air: the words in the radio's box, one line after another, while you walk about.
import { broadcast, STATION } from './pirate.js';
import { clip } from './spoken.js';
const NAMES = { 'x-static': 'Static', 'x-moth': 'Moth' }, bare = (t) => t.replace(/\[[a-z ]+\]\s*/g, '');
export function createPirates({ audio, box, esc, save, settings, persist }) {
  let L = null, at = -1, rest = 0, text = 0, spoken = false, up = false;
  const words = () => broadcast(save().radio), hideBox = () => { if (up) { up = false; box.hidden = true; box.classList.remove('pirate'); } };
  const P = {
    get on() { return !!L; },
    /** You are home. If there is news, it comes on in a moment. */
    tune() { if (L) return; const R = save()?.radio; if (settings.pirates === false || !R?.fresh || !R.last) return; L = words(); at = -1; rest = 3.5; },
    stop() { hideBox(); audio.hush?.('pirate'); L = null; },
    /** Once a frame in a hangout. busy: somebody is in a conversation, so the station waits its turn. */
    tick(dt, busy) {
      if (!L) return; if (audio.talking('pirate')) { if (busy) audio.hush('pirate'); return; } if (spoken) { spoken = false; text = 0; rest = 0.25; } if ((text -= dt) > 0) return; if ((rest -= dt) > 0) { if (rest > 0.5) hideBox(); return; } if (busy) { hideBox(); rest = 0.8; return; }
      if (at < 0) { at = 0; const R = save().radio; R.fresh = false; persist(); }
      const l = L[at++]; if (!l) { L = null; return hideBox(); } const t = bare(l.text), id = clip(l.who, l.text); up = true; box.hidden = false; box.classList.add('pirate'); box.innerHTML = `<b>${NAMES[l.who]}, ${STATION}</b><br>${esc(t)}`; box.style.cssText = 'top:calc(3*var(--vh));bottom:auto';
      spoken = !!audio.say(id, { who: 'pirate', wire: true }); if (!spoken) { text = 1.4 + t.length * 0.055; } const nx = L[at]; if (nx) audio.fetchLine?.(clip(nx.who, nx.text));
    },
    hide: hideBox,
  }; return P;
}
