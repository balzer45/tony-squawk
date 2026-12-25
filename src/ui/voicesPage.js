// The page about the computer voices, and the card that is up while they get lines ready.
import { SIZES } from '../audio/speaker.js';
import { LIVE } from '../voice/index.js';
import { optRow } from './picker.js';
const MB = (n) => `${Math.round(n / 1e6)} MB`, bar = (k) => `<div class="load" role="progressbar" aria-valuenow="${Math.round(k * 100)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${(k * 100).toFixed(1)}%"></i></div>`;
export const howLong = (s) => (s < 8 ? 'a few seconds' : s < 55 ? `about ${Math.ceil(s / 10) * 10} seconds` : s < 100 ? 'about a minute' : `about ${Math.round(s / 60)} minutes`);
/** What the speed of this computer means, in plain words. */
export function paceWords(p) {
  if (p === null) return ''; if (p >= LIVE) return `This computer is fast enough: it makes ${p.toFixed(1)} seconds of speech every second.`;
  return `<b>This computer is too slow to make voices on the spot.</b> A line of 5 seconds takes it about ${Math.round(5 / p)} seconds. Lines are made before a game starts instead, and that can take a while.`;
}
export function createVoicesPage({ show, btn, esc, pickOne, speaker, settings }) {
  let off = null; const word = () => (settings.speech in SIZES ? SIZES[settings.speech][0] : 'Off');
  const label = () => { const G = speaker.state?.getting; return G ? `Downloading, ${Math.floor((G.done / G.of) * 100)}%` : speaker.testing ? 'Trying them out' : word(); };
  /** back: draws the page before this one. */
  function open(back) {
    off?.(); speaker.look(); const draw = () => {
      const X = speaker.state, G = X?.getting, size = settings.speech, note = !X ? 'The computer voices belong to the copy of the game on your own computer. Start the game there to use them.' : !speaker.able ? 'This browser cannot use the graphics chip for voices. Chrome and Edge can. Everything else in the game works as before.' : '';
      return [`<section class="card mid tall"><h2>Computer voices</h2><p>Most of the game is recorded. Computer voices say what nobody could record: your own trivia questions, and your name, your rivals and your results on the pirate radio.</p><p>Everything is made on this computer. Nothing you write is sent anywhere.</p>${note ? `<p>${note}</p>` : ''}
        <div class="stack">${note ? '' : G ? `<p>Downloading: ${MB(G.done)} of ${MB(G.of)}. You can go on playing.</p>${bar(G.done / G.of)}${btn('Stop the download', 'stop')}` : `${optRow('Voices', word(), 'size')}`}</div>
        ${X?.error && !G ? `<p>The download did not work: ${esc(X.error)}. Choose the voices again to go on where it stopped.</p>` : ''}${speaker.broken ? `<p>The voices stopped working: ${esc(speaker.broken)} Choose them again to try once more.</p>` : ''}
        ${speaker.testing ? '<p style="margin-top:12px">Trying out how fast this computer can speak…</p>' : speaker.on ? `<p style="margin-top:12px">${paceWords(speaker.pace)}${speaker.slow && size === 'big' ? ' The small voices are quicker.' : ''}</p>` : ''}
        <div class="stack">${speaker.on && !speaker.testing ? btn('Test the speed again', 'test') : ''}${X && !G && (X.have.big || X.have.small) ? btn('Delete the downloaded voices', 'drop') : ''}${btn('Done', 'back', undefined, 'main')}</div></section>`,
      { size: () => pickOne({ title: 'Computer voices', rows: () => [['off', 'Off', 'Only what is recorded'], ...Object.entries(SIZES).map(([k, [n, w]]) => [k, n, `${w}. ${X.have[k] ? 'Already here' : `Downloads ${MB(X.more[k])}, once`}`])], now: () => settings.speech, set: (v) => { speaker.choose(v); } }), stop: () => speaker.stop(), test: () => speaker.test(), drop: () => speaker.drop(), back: () => { off?.(); off = null; back(); } }];
    };
    const H = show(draw); off = speaker.onChange(() => { if (H.on()) H.redraw(); });
  }
  /** Makes what is missing before something begins, on a card with a bar. then() runs at once if there is nothing to do. enough: how many of the lines must be ready; the rest is made while you play. */
  async function ready(lines, then, { title = 'Getting the voices ready', enough = lines.length } = {}) {
    if (!speaker.on) return then(); const L = await speaker.missing(lines); if (!L.length) return then(); const must = new Set(lines.slice(0, enough).map(speaker.id)), n = L.filter((l) => must.has(speaker.id(l))).length; let at = 0, gone = false; const t0 = performance.now();
    const go = () => { if (gone) return; gone = true; stop(); then(); }, left = () => (at > 2 ? ((performance.now() - t0) / 1000 / at) * (n - at) : speaker.secs(L.slice(at, n)) + 3);
    if (!n) { speaker.make(L); return then(); }
    const H = show(() => [`<section class="card"><h2>${title}</h2><p>${at} of ${n} lines, ${howLong(left())} to go. They are kept, so next time this is quicker.</p>${bar(at / n)}${speaker.slow ? `<p>${paceWords(speaker.pace)}</p>` : ''}<div class="stack" style="margin-top:14px">${btn(speaker.slow ? 'Start now, some lines will be silent' : 'Start now, and make the rest on the way', 'go', undefined, 'main')}</div></section>`, { go, back: go }]), stop = speaker.onChange(() => { if (!speaker.on) go(); });
    speaker.make(L, { step: (k) => { at = k; if (at >= n) go(); else if (!gone && H.on()) H.redraw(); } }).then(go);
  }
  return { open, ready, label };
}
