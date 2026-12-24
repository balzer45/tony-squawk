// One way to choose from a list, used by every menu. Two choices flip on the spot. Three or more open a list with a box in front of each: tick one, it counts at once, the list stays open, and Circle, Esc or Done goes back to where you were.
import { padWords } from '../input/pads.js';

/** A button that shows a setting. two: it only flips between two things, so it opens nothing. */
export const optRow = (name, value, act, arg, two = false) => `<button class="opt${two ? '' : ' more'}" data-do="${act}"${arg === undefined ? '' : ` data-arg="${arg}"`}>${name} <b>${value}</b></button>`;
/** What to press to go back, for whatever is plugged in. */
export const backWords = (families) => [...new Set(families.map((f) => padWords(f === 'nintendo' ? 'Cross' : 'Circle', f)))].join(' or ');

/** ctx: { show, families, goBack }. show(draw, id) puts a screen up and gives back { on(): is it still there, redraw(), before: () => put the last screen back }. */
export function createPicker(ctx) {
  /**
   * title: the heading. rows(): [[value, name, note, { off: why it cannot be had, dot: a colour, sw: an art style, see: what to show before it is chosen, see previews.js, group: a heading to stand under }]]. now(): the value in use. set(value): use it, and store it.
   * back(): draw the screen this came from again, when showing it once more is not enough. head(): anything to show above the list. always: a list even for two, because the notes matter. look(value): show a row in the screen's own way while the highlight is on it; look(null): back to what is chosen.
   */
  return function pickOne({ title, rows, now, set, back, head, always, look }) {
    const first = rows();
    if (first.length < 3 && !always) { const next = first.find((r) => r[0] !== now()) ?? first[0]; if (next[3]?.off) return; set(next[0]); return back ? back() : ctx.redraw(); }
    if (look) ctx.looks?.((i) => look(i === null ? null : rows()[+i]?.[0]));
    const S = ctx.show(() => {
      const L = rows(), at = now(), n = L.findIndex((r) => r[0] === at);
      return [`<section class="card mid tall pick"><h2>${title}</h2>${head ? head() : ''}<p class="hint">Tick the one you want, then press ${backWords(ctx.families())} or Esc to go back.</p><div class="ticks" role="radiogroup" aria-label="${title}">${L.map(([, name, note = '', o = {}], i) => `${o.group && o.group !== L[i - 1]?.[3]?.group ? `<h3>${o.group}</h3>` : ''}<button class="tick" role="radio" aria-checked="${i === n}" data-do="take" data-arg="${i}"${look ? ` data-see="row:${i}"` : o.see ? ` data-see="${o.see}"` : ''}${i === n || (n < 0 && !i) ? ' data-first' : ''}${o.off ? ' aria-disabled="true"' : ''}><i class="box"></i><span>${o.dot ? `<i class="dot" style="background:${o.dot}"></i>` : ''}${name}</span>${o.off || note ? `<small>${o.off || note}</small>` : ''}${o.sw ? `<i class="sw ${o.sw}"></i>` : ''}</button>`).join('')}</div><div class="stack done"><button class="main" data-do="back">Done</button></div></section>`,
        { take: (i) => { set(L[+i][0]); if (S.on()) S.redraw(); }, back: () => { if (look) ctx.looks?.(null, true); return back ? back() : S.before(); } }];
    });
  };
}
