// Dev helper for /?debug: walks the menus with a pretend controller. M = (await import('/test/menu-check.js')).menus(); M.press(M.X); M.goTo('[data-do=mode]'); M.at(); M.sweep() opens every list on this screen and ticks through it.
export function menus() {
  const g = window.__game, X = 0, O = 1, UP = 12, DOWN = 13, q = (s) => document.querySelector(`#panel ${s}`);
  const step = () => g.tick(1 / 60, performance.now() / 1000), press = (b, n = 1) => { for (let i = 0; i < n; i++) { const p = navigator.getGamepads()[0]; p.buttons[b] = { pressed: true, value: 1 }; step(); p.buttons[b] = { pressed: false, value: 0 }; step(); } };
  const at = () => { const e = document.activeElement; return `${q('h1,#panel h2')?.innerText} > ${e.innerText?.replace(/\n/g, ' ').slice(0, 44)} [${e.dataset.do}${e.dataset.arg === undefined ? '' : `:${e.dataset.arg}`}]`; };
  const goTo = (sel) => { q(sel).focus(); return at(); }, tick = () => [...document.querySelectorAll('#panel .tick')].findIndex((b) => b.getAttribute('aria-checked') === 'true');
  /** Is the highlighted button really in sight, and not under the Done button? */
  const seen = () => { const e = document.activeElement.getBoundingClientRect(), c = q('.card').getBoundingClientRect(), d = q('.done')?.getBoundingClientRect(); return e.top >= c.top - 1 && (document.activeElement.closest('.done') ? true : e.bottom <= (d?.top ?? c.bottom) + 1); };
  /** Every setting on this screen: open it, go through the whole list, tick every row, come back, and be on the same button. Puts the first choice back. Leaves alone the switch for automatic updates, which writes to the game folder, and the one that needs a real DualSense. */
  const sweep = (only = 'button.opt') => {
    const wrong = [], did = [], keys = [...document.querySelectorAll(`#panel ${only}`)].filter((b) => b.offsetParent && b.dataset.do !== 'updates' && b.dataset.arg !== 'triggers').map((b) => `[data-do="${b.dataset.do}"]${b.dataset.arg === undefined ? '' : `[data-arg="${b.dataset.arg}"]`}`), title = q('h2').innerText;
    for (const k of keys) {
      const b = q(k); if (!b) continue; const more = b.classList.contains('more'), was = b.innerText, name = was.split('\n')[0]; b.focus(); const top = q('.card').scrollTop; press(X);
      if (!more) { const now = q(k); if (q('.pick') || q('h2').innerText !== title) wrong.push(`${name}: a switch left the page`); else if (document.activeElement !== now) wrong.push(`${name}: lost its place`); else if (now.innerText === was) wrong.push(`${name}: did nothing`); press(X); did.push(`${name}: switch`); continue; }
      if (!q('.pick')) { wrong.push(`${name}: no list`); continue; } const n = document.querySelectorAll('#panel .tick').length, first = tick(); if (first >= 0 && +document.activeElement.dataset.arg !== first) wrong.push(`${name}: opens on ${document.activeElement.dataset.arg}, not ${first}`); press(UP, n);
      for (let i = 0; i < n; i++) { if (+document.activeElement.dataset.arg !== i) wrong.push(`${name}: row ${i} skipped`); if (!seen()) wrong.push(`${name}: row ${i} hidden`); if (document.activeElement.getAttribute('aria-disabled') !== 'true') { press(X); if (!q('.pick')) { wrong.push(`${name}: closed on row ${i}`); break; } if (tick() !== i) wrong.push(`${name}: row ${i} not ticked`); } press(DOWN); }
      if (q('.pick')) { if (document.activeElement.dataset.do !== 'back') wrong.push(`${name}: Done not reached`); if (first >= 0) q(`[data-do=take][data-arg="${first}"]`).click(); press(O); } if (q('.pick')) wrong.push(`${name}: Circle did not go back`); if (!document.activeElement.matches(k)) wrong.push(`${name}: came back to ${at()}`); if (Math.abs(q('.card').scrollTop - top) > 4) wrong.push(`${name}: scrolled ${top} to ${q('.card').scrollTop}`); did.push(`${name}: ${n}`);
    }
    return { title, did, wrong };
  };
  return { X, O, UP, DOWN, press, at, goTo, sweep, step, q };
}
