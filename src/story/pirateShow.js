// Puts a broadcast of the pirate station on the air: the words in the radio's box, one line after another, while you walk about.
import { FISH } from '../party/fishing.js';
import { broadcast, STATION } from './pirate.js';
import { clip } from './spoken.js';
const NAMES = { 'x-static': 'Static', 'x-moth': 'Moth' }, bare = (t) => t.replace(/\[[a-z ]+\]\s*/g, '');
export function createPirates({ audio, speaker, box, esc, save, settings, persist }) {
  let L = null, at = -1, rest = 0, wait = 0, text = 0, spoken = false, job = null, up = false;
  const words = () => broadcast(save().radio, { names: speaker.on, fishName: (k) => FISH[k]?.name ?? 'fish' }), hideBox = () => { if (up) { up = false; box.hidden = true; box.classList.remove('pirate'); } };
  const P = {
    get on() { return !!L; },
    /** The race is over: begin on the lines while everybody looks at the results. */
    prepare() { job?.abort(); if (!speaker.on || settings.pirates === false || !save()?.radio?.fresh) return; job = new AbortController(); speaker.make(words(), { signal: job.signal }); },
    /** You are home. If there is news, it comes on in a moment. */
    tune() { if (L) return; const R = save()?.radio; if (settings.pirates === false || !R?.fresh || !R.last) return; L = words(); at = -1; rest = 3.5; wait = 0; if (speaker.on) speaker.make(L, { first: true }); },
    stop() { hideBox(); audio.hush?.('pirate'); L = null; job?.abort(); job = null; },
    /** Once a frame in a hangout. busy: somebody is in a conversation, so the station waits its turn. */
    tick(dt, busy) {
      if (!L) return; if (audio.talking('pirate')) { if (busy) audio.hush('pirate'); return; } if (spoken) { spoken = false; text = 0; rest = 0.25; } if ((text -= dt) > 0) return; if ((rest -= dt) > 0) { if (rest > 0.5) hideBox(); return; } if (busy) { hideBox(); rest = 0.8; return; }
      if (at < 0) { if (L.some((l) => !speaker.has(l) && l.own) && speaker.on && (wait += dt) < 45) return; at = 0; const R = save().radio; R.fresh = false; persist(); }   // the whole broadcast is there before it begins, unless this computer is very slow
      const l = L[at++]; if (!l) { L = null; return hideBox(); } const t = bare(l.text), id = clip(l.who, l.text); up = true; box.hidden = false; box.classList.add('pirate'); box.innerHTML = `<b>${NAMES[l.who]}, ${STATION}</b><br>${esc(t)}`; box.style.cssText = 'top:calc(3*var(--vh));bottom:auto';
      spoken = !!audio.say(id, { who: 'pirate', wire: true }); if (!spoken) { text = 1.4 + t.length * 0.055; } const nx = L[at]; if (nx) audio.fetchLine?.(clip(nx.who, nx.text));
    },
    hide: hideBox,
  }; return P;
}
