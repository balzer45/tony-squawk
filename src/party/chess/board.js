const shapes = {
  p: 'M14 34Q14 29 19 25C12 21 15 16 19 14A7 7 0 1 1 29 14C33 16 36 21 29 25Q34 29 34 34Z',
  n: 'M11 35Q11 30 22 20L12 25L7 20L16 10L16 4L23 8Q37 8 37 35ZM17 15H18M25 10Q34 16 33 29',
  b: 'M11 35Q20 29 17 26Q5 18 24 5Q43 18 31 26Q28 29 37 35ZM17 26H31M30 11L23 19',
  r: 'M11 35L15 30V18L10 14V6H17V11H21V6H27V11H31V6H38V14L33 18V30L37 35ZM15 18H33M15 30H33',
  q: 'M12 35L14 28L5 11L17 20L15 7L24 18L33 7L31 20L43 11L34 28L36 35ZM14 28H34',
  k: 'M12 35L14 28C1 15 14 9 21 16L24 20L27 16C34 9 47 15 34 28L36 35ZM24 27V4M19 9H29M14 28H34'
};
export function piece({ color, type }) {
  const white = color === 'w';
  return `<svg aria-hidden="true" viewBox="0 0 48 48" fill="${white ? '#fff9e8' : '#251d38'}" stroke="#21172d" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round">
    <path d="${shapes[type]}"/><path d="M12 35H36L40 41H8Z"/>
    <path stroke="${white ? '#ac613d' : '#ffca82'}" stroke-width="1.8" d="M14 38H34${type === 'n' ? 'M17 15H18M24 19L14 24' : type === 'b' ? 'M29 12L23 19' : type === 'r' ? 'M16 18H32' : type === 'k' ? 'M24 20V26M15 28H33' : type === 'q' ? 'M15 28H33' : ''}"/></svg>`;
}
export const squareAt = (i, flip) => {
  const n = flip ? 63 - i : i;
  return 'abcdefgh'[n % 8] + (8 - Math.floor(n / 8));
};
export function boardHTML(flip) {
  return Array.from({length:64}, (_,i) => {
    const s = squareAt(i, flip);
    return `<button type="button" class="sq ${(i + (i >> 3)) % 2 ? 'dark' : ''}" data-square="${s}" ${i === 52 ? 'data-first' : ''}>${i % 8 ? '' : '<b>' + s[1] + '</b>'}${i < 56 ? '' : '<i>' + s[0] + '</i>'}<span></span></button>`;
  }).join('');
}
const names = {p:'pawn',n:'knight',r:'rook',b:'bishop',q:'queen',k:'king'};
export function material(match) {
  const value = {p:1,n:3,b:3,r:5,q:9,k:0}, taken = {w:[],b:[]};
  for (const m of match.moves) if (m.captured) taken[m.color].push(m.captured.toUpperCase());
  const lead = match.game.board().flat().reduce((sum,p) => p ? sum + (p.color === 'w' ? 1 : -1) * value[p.type] : sum, 0);
  return { taken, lead };
}
export function paint(grid, match, selected) {
  const last = match.moves.at(-1), moves = selected ? match.legal(selected) : [], check = match.game.isCheck();
  for (const cell of grid.children) {
    const s = cell.dataset.square, p = match.game.get(s);
    cell.lastElementChild.innerHTML = p ? piece(p) : '';
    cell.setAttribute('aria-label', s + (p ? ' ' + (p.color === 'w' ? 'white ' : 'black ') + names[p.type] : ''));
    cell.classList.toggle('recent', s === last?.from || s === last?.to);
    cell.classList.toggle('chosen', s === selected);
    cell.classList.toggle('danger', check && p?.type === 'k' && p.color === match.turn);
    cell.classList.toggle('target', moves.some(m => m.to === s));
    cell.classList.toggle('occupied', !!p);
  }
}
// Leave taps and controller clicks on the same button path. Capture drags even off board.
export function bindBoard(grid, choose, movable) {
  let drag, suppress = false;
  grid.onclick = e => {
    const s = e.target.closest('[data-square]')?.dataset.square;
    if (s && (!e.detail || !suppress)) choose(s);
    suppress = false;
  };
  grid.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    suppress = false;
    const cell = e.target.closest('[data-square]');
    if (!cell || !movable(cell.dataset.square)) return;
    cell.setPointerCapture(e.pointerId);
    drag = { cell, id:e.pointerId, x:e.clientX, y:e.clientY };
  };
  grid.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    const x = e.clientX - drag.x, y = e.clientY - drag.y;
    if (!suppress && Math.hypot(x,y) < 5) return;
    if (!suppress) { suppress = true; choose(drag.cell.dataset.square, true); }
    drag.cell.style.zIndex = 3;
    const zoom = drag.cell.getBoundingClientRect().width / drag.cell.offsetWidth;
    drag.cell.lastElementChild.style.transform = `translate(${x/zoom}px,${y/zoom}px)`;
  };
  grid.onpointerup = grid.onpointercancel = grid.onlostpointercapture = e => {
    if (drag?.id !== e.pointerId) return;
    const { cell } = drag; drag = null;
    cell.style.zIndex = ''; cell.lastElementChild.style.transform = '';
    const to = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-square]');
    if (suppress && e.type === 'pointerup' && to && grid.contains(to) && to !== cell) choose(to.dataset.square);
  };
}
