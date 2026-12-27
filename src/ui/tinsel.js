// The Christmas dressing of the menus: a garland with lights along the top, snow on the big buttons and along the bottom, a hat on the title, a few flakes behind the cards.
//   Nothing in it can be clicked, nothing lies over words, and it is only there while a menu is open. See core/season.js for when.
import { spook, yule } from '../core/season.js';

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
/** The same place at Halloween: a string of lanterns and bats along the top and a cobweb in each corner. No snow, nothing that moves. */
const lanterns = (w = 260, h = 60) => { const at = (u) => [u * w, 7 + 4 * 17 * u * (1 - u)]; let out = ''; for (let i = 0; i < 6; i++) { const [x, y] = at((i + 0.5) / 6); out += i % 3 === 1 ? `<path d='M${x} ${y + 6}q-5-8-9-3-6-7-14 0 7 0 8 5 5-3 8 2l7 6 7-6q3-5 8-2 1-5 8-5-8-7-14 0-4-5-9 3z' fill='#1d1428' stroke='#7a4fb0'/>` : i % 3 === 0 ? `<g transform='translate(${x} ${y + 12})'><ellipse rx='13' ry='10.5' fill='#ff7a14'/><ellipse rx='6' ry='10.5' fill='#ff9438'/><path d='M-1-10q0-5 4-6' stroke='#4a7a34' stroke-width='3' fill='none'/><path d='M-7-2l3-4 3 4zM1-2l3-4 3 4zM-8 2q8 9 16 0l-3 1-2 2-2-2-2 2-2-2-2 2z' fill='#ffe14d'/></g>` : `<g transform='translate(${x} ${y + 9})'><circle r='11' fill='#b06bff' opacity='.3'/><rect x='-5' y='-7' width='10' height='14' rx='4' fill='#c48aff'/><path d='M-5-7h10M-5 7h10' stroke='#1d1428' stroke-width='2.5'/></g>`; } return pic(w, h, `<path d='M0 7Q${w / 2} 41 ${w} 7' fill='none' stroke='#1d1428' stroke-width='4'/>${out}`); };
const web = () => pic(150, 150, `<g fill='none' stroke='#efe8ff' stroke-width='1.6' opacity='.8'><path d='M0 0L150 26M0 0L122 74M0 0L74 122M0 0L26 150'/><path d='M46 0Q42 6 45 8 36 14 37 22 26 28 22 37 14 36 8 45 6 42 0 46M90 0Q82 10 88 15 70 26 72 44 50 52 44 72 26 70 15 88 10 82 0 90M136 0Q122 14 132 23 104 40 108 66 76 76 66 108 40 104 23 132 14 122 0 136'/></g>`);
export const eerieStyle = () => `
#tinsel,#drift{position:fixed;left:0;right:0;pointer-events:none;display:none}body.eerie #tinsel,body.eerie #drift{display:block}
#tinsel{top:0;z-index:3;height:clamp(24px,calc(6.4*var(--vh,1vh)),56px);background:${lanterns()} 50% 0/auto 100% repeat-x}
#drift{top:0;bottom:0}#drift::before,#drift::after{content:"";position:absolute;top:0;width:clamp(90px,16vw,190px);aspect-ratio:1;background:${web()} 0 0/contain no-repeat}#drift::before{left:0}#drift::after{right:0;transform:scaleX(-1)}
body.eerie .card{--tang:#7a3fb5;--pink:#ff7a14}body.eerie .card button.main{background-color:#e85d00}`;
/** The garland scrolls away with the menu, so that it never hangs over words. */
const follow = (panel, top) => { const go = () => { top.style.transform = panel.scrollTop > 0 ? `translateY(${-Math.round(panel.scrollTop * (panel.currentCSSZoom ?? 1))}px)` : ''; }; panel.addEventListener?.('scroll', go, { passive: true }); return go; };
/** Puts it on. panel: the box all menus are drawn in. */
export function hangTinsel(panel, doc = globalThis.document) {
  if (spook()) { const css = doc.createElement('style'), top = doc.createElement('div'), back = doc.createElement('div'); css.textContent = eerieStyle(); top.id = 'tinsel'; back.id = 'drift'; for (const e of [top, back]) e.setAttribute('aria-hidden', 'true'); doc.head.append(css); panel.before(back); panel.after(top); const go = follow(panel, top), look = () => go() ?? doc.body.classList.toggle('eerie', spook() && !panel.hidden && !!panel.firstElementChild && !panel.querySelector('.say')); new MutationObserver(look).observe(panel, { childList: true, attributes: true, attributeFilter: ['hidden'] }); look(); return true; }
  if (!yule()) return false; const css = doc.createElement('style'), top = doc.createElement('div'), back = doc.createElement('div'); css.textContent = style(); top.id = 'tinsel'; back.id = 'drift'; for (const e of [top, back]) e.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 18; i++) { const f = doc.createElement('i'), s = 3 + (i * 5) % 6, t = 11 + (i * 7) % 9; f.style.cssText = `left:${((i * 61.8) % 100).toFixed(1)}%;width:${s}px;height:${s}px;opacity:${(0.45 + (i % 4) * 0.13).toFixed(2)};--dx:${(i % 2 ? 1 : -1) * (20 + (i * 13) % 50)}px;animation-duration:${t}s;animation-delay:-${((i * 3.7) % t).toFixed(1)}s`; back.append(f); }
  doc.head.append(css); panel.before(back); panel.after(top); const go = follow(panel, top), look = () => go() ?? doc.body.classList.toggle('merry', yule() && !panel.hidden && !!panel.firstElementChild && !panel.querySelector('.say'));   // not over a conversation of the story
  new MutationObserver(look).observe(panel, { childList: true, attributes: true, attributeFilter: ['hidden'] }); look(); return true;
}
