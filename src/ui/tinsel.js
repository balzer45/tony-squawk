// The Christmas dressing of the menus: a garland with lights along the top, snow on the big buttons and along the bottom, a hat on the title, a few flakes behind the cards.
//   Nothing in it can be clicked, nothing lies over words, and it is only there while a menu is open. See core/season.js for when.
import { yule } from '../core/season.js';

const pic = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' width='${w}' height='${h}'>${body}</svg>`)}")`;
const LIGHTS = ['#ff4f6d', '#ffd54f', '#4fc3ff', '#7ee081', '#ff8ad8'];
/** One bow of the garland, from knot to knot, so that it can be laid side by side for ever. */
function garland(w = 260, h = 60) {
  const at = (u) => [u * w, 9 + 4 * 25 * u * (1 - u)]; let needles = '', bulbs = '';
  for (let i = 0; i <= 64; i++) { const [x, y] = at(i / 64), s = i % 2 ? 1 : -1, l = 9 + (i * 7) % 5; needles += `<path d='M${x.toFixed(1)} ${y.toFixed(1)}l${(l * 0.7 * (i % 4 < 2 ? 1 : -1)).toFixed(1)} ${(s * l * 0.8).toFixed(1)}' stroke='${['#1f7a45', '#2f9a58', '#176238'][i % 3]}'/>`; }
  for (let i = 0; i < 7; i++) { const [x, y] = at((i + 0.75) / 8.5), c = LIGHTS[i % 5]; bulbs += `<circle cx='${x.toFixed(1)}' cy='${(y + 9).toFixed(1)}' r='10' fill='${c}' opacity='.28'/><ellipse cx='${x.toFixed(1)}' cy='${(y + 10).toFixed(1)}' rx='4.6' ry='6.2' fill='${c}'/><ellipse cx='${(x - 1.4).toFixed(1)}' cy='${(y + 8).toFixed(1)}' rx='1.3' ry='2' fill='#fff' opacity='.8'/>`; }
  const bow = (x) => `<g transform='translate(${x} 11)'><path d='M0 0C-7-11-20-10-19 0S-7 9 0 0C7-11 20-10 19 0S7 9 0 0' fill='#d81f30'/><path d='M-2 2l-8 17 6-3 3 5 3-18zM2 2l8 17-6-3-3 5-3-18z' fill='#b5182a'/><circle r='4.6' fill='#ffcf4a'/></g>`;
  return pic(w, h, `<path d='M0 9Q${w / 2} 59 ${w} 9' fill='none' stroke='#145a33' stroke-width='11'/><g fill='none' stroke-width='2.6' stroke-linecap='round'>${needles}</g>${bulbs}${bow(0)}${bow(w)}`);
}
const drift = () => pic(420, 44, "<path d='M0 45V20Q50 2 110 17T220 14T330 18T420 20V44z' fill='#dbe9fb'/><path d='M0 44V29Q70 13 140 27T290 24T420 29V44z' fill='#fff'/>");
const cap = () => pic(120, 14, "<path d='M0 2.5H120V5Q113 13 104 6Q96 3 90 8Q80 15 70 6Q60 2 52 7Q44 12 36 6Q26 2 20 8Q10 14 0 5z' fill='#fff'/>");
const hat = () => pic(60, 46, "<path d='M8 36Q12 6 34 5Q50 6 54 22Q44 15 40 18Q46 26 48 36z' fill='#d81f30'/><rect x='3' y='31' width='50' height='12' rx='6' fill='#fff'/><circle cx='53' cy='24' r='6.5' fill='#fff'/>");
export const style = () => `
#tinsel,#drift{position:fixed;left:0;right:0;pointer-events:none;display:none}body.merry #tinsel,body.merry #drift{display:block}
#tinsel{top:0;z-index:3;height:clamp(24px,calc(6.4*var(--vh,1vh)),56px);background:${garland()} 50% 0/auto 100% repeat-x}
#drift{top:0;bottom:0;overflow:hidden}#drift::after{content:"";position:absolute;left:0;right:0;bottom:0;height:clamp(16px,calc(4.4*var(--vh,1vh)),42px);background:${drift()} 0 100%/auto 100% repeat-x;clip-path:inset(3px 0 0 0)}
#drift i{position:absolute;top:-14px;border-radius:50%;background:#fff;animation:flake linear infinite;will-change:transform}@keyframes flake{to{transform:translate3d(var(--dx),calc(100vh + 30px),0)}}
body.merry button.main,body.merry button.alt{background-image:${cap()};background-repeat:repeat-x;background-position:0 -2px;background-size:auto 10px}
body.merry .card>h1::after{content:"";display:inline-block;width:.95em;height:.73em;margin-left:.12em;vertical-align:.12em;background:${hat()} 50%/contain no-repeat}
body.merry .card{--tang:#1f9a55;--pink:#d81f30}body.merry .card button.main{background-color:#ff2d86}
@media(prefers-reduced-motion:reduce){#drift i{display:none}}`;
/** Puts it on. panel: the box all menus are drawn in. */
export function hangTinsel(panel, doc = globalThis.document) {
  if (!yule()) return false; const css = doc.createElement('style'), top = doc.createElement('div'), back = doc.createElement('div'); css.textContent = style(); top.id = 'tinsel'; back.id = 'drift'; for (const e of [top, back]) e.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 18; i++) { const f = doc.createElement('i'), s = 3 + (i * 5) % 6, t = 11 + (i * 7) % 9; f.style.cssText = `left:${((i * 61.8) % 100).toFixed(1)}%;width:${s}px;height:${s}px;opacity:${(0.45 + (i % 4) * 0.13).toFixed(2)};--dx:${(i % 2 ? 1 : -1) * (20 + (i * 13) % 50)}px;animation-duration:${t}s;animation-delay:-${((i * 3.7) % t).toFixed(1)}s`; back.append(f); }
  doc.head.append(css); panel.before(back); panel.after(top); const look = () => doc.body.classList.toggle('merry', yule() && !panel.hidden && !!panel.firstElementChild && !panel.querySelector('.say'));   // not over a conversation of the story
  new MutationObserver(look).observe(panel, { childList: true, attributes: true, attributeFilter: ['hidden'] }); look(); return true;
}
