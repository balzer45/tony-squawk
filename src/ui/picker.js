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
  /** As many as you like, from a long list in chapters. rows(): the chapters, [[id, name, how many]]. many: { rows(chapter): [[value, name, note]], has(value), head(): a line about what is picked }. set({ names, on }): tick or untick these. */
  function pickMany({ title, rows, many, set, back }) {
    if (many.flat) {
      const S = ctx.show(() => {
        const L = many.rows(), picked = L.filter(([v]) => many.has(v)).length, full = many.max > 0 && picked >= many.max;
        const hint = many.max > 0
          ? `Tick ${many.max}, then press ${backWords(ctx.families())} or Esc to go back.`
          : `Tick as many as you want, then press ${backWords(ctx.families())} or Esc to go back.`;
        return [`<section class="card mid tall pick"><h2>${title}</h2><p>${many.head()}</p><p class="hint">${hint}</p><div class="pair">${many.max > 0 ? '' : '<button data-do="all">Tick all</button>'}<button data-do="none">Clear</button></div><div class="ticks" role="group" aria-label="${title}">${L.map(([v, n, note], i) => { const on = many.has(v); return `<button class="tick" role="checkbox" aria-checked="${on}" data-do="take" data-arg="${i}"${i ? '' : ' data-first'}${!on && full ? ' aria-disabled="true"' : ''}><i class="box"></i><span>${n}</span>${note ? `<small>${note}</small>` : ''}</button>`; }).join('')}</div><div class="stack done"><button class="main" data-do="back">Done</button></div></section>`,
          { take: (i) => { const v = L[+i][0], on = !many.has(v); if (on && full) return; set({ names: [v], on }); if (S.on()) S.redraw(); }, all: () => { set({ names: L.map((r) => r[0]), on: true }); if (S.on()) S.redraw(); }, none: () => { set({ names: L.map((r) => r[0]), on: false }); if (S.on()) S.redraw(); }, back: () => (back ? back() : S.before()) }];
      });
      return;
    }
    const shelf = (id, name) => { const S = ctx.show(() => { const L = many.rows(id); return [`<section class="card mid tall pick"><h2>${name}</h2><p>${many.head()}</p><p class="hint">Tick as many as you want, then press ${backWords(ctx.families())} or Esc to go back.</p><div class="pair"><button data-do="all">Tick all</button><button data-do="none">Clear</button></div><div class="ticks" role="group" aria-label="${name}">${L.map(([v, n, note], i) => `<button class="tick" role="checkbox" aria-checked="${many.has(v)}" data-do="take" data-arg="${i}"${i ? '' : ' data-first'}><i class="box"></i><span>${n}</span>${note ? `<small>${note}</small>` : ''}</button>`).join('')}</div><div class="stack done"><button class="main" data-do="back">Done</button></div></section>`,
      { take: (i) => { const v = L[+i][0]; set({ names: [v], on: !many.has(v) }); if (S.on()) S.redraw(); }, all: () => { set({ names: L.map((r) => r[0]), on: true }); if (S.on()) S.redraw(); }, none: () => { set({ names: L.map((r) => r[0]), on: false }); if (S.on()) S.redraw(); }, back: () => S.before() }]; }); };
    const T = ctx.show(() => { const R = rows(); return [`<section class="card mid tall pick"><h2>${title}</h2><p>${many.head()}</p><div class="stack">${R.map(([id, n, note], i) => optRow(n, note, 'shelf', i)).join('')}</div><div class="stack done"><button data-do="none">Clear all</button><button class="main" data-do="back">Done</button></div></section>`,
      { shelf: (i) => shelf(R[+i][0], R[+i][1]), none: () => { set({ names: R.flatMap((r) => many.rows(r[0]).map((q) => q[0])), on: false }); if (T.on()) T.redraw(); }, back: () => (back ? back() : T.before()) }]; });
  }
  return function pickOne({ title, rows, now, set, back, head, always, look, many }) {
    if (many) return pickMany({ title, rows, many, set, back });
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
