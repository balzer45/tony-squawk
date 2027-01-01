// Flamingo-themed chess pieces that preserve classic Staunton silhouettes for instant recognition.
const shapes = {
  // Pawn: classic rounded pawn with a tiny flamingo feather tuft at the crown.
  p: 'M14 35Q14 29 19 25C13 21 15 15 21 13Q20 9 24 7Q25 10 27 12C33 15 35 21 29 25Q34 29 34 35Z',
  // Knight: classic curved neck facing left, styled as a flamingo head with hooked bill and feather crest.
  n: 'M12 35Q11 29 21 21Q23 17 20 14L15 13Q9 15 8 21L6 19Q7 12 14 9Q19 7 23 10L27 6Q27 10 31 13Q36 19 35 35Z',
  // Bishop: classic mitre silhouette with a slender flamingo plume crest.
  b: 'M12 35Q19 29 17 25Q7 18 22 7L24 4L26 7Q41 18 31 25Q29 29 36 35Z',
  // Rook: classic crenellated tower with an arched lagoon perch.
  r: 'M11 35L15 30V18L10 14V6H17V11H21V6H27V11H31V6H38V14L33 18V30L37 35Z',
  // Queen: classic spiked crown with fanned flamingo tail feathers.
  q: 'M12 35L14 28L6 12L15 20L15 8L22 18L24 6L26 18L33 8L33 20L42 12L34 28L36 35Z',
  // King: classic wide royal shoulders and cross finial with feathered collar.
  k: 'M12 35L14 28C3 16 14 9 21 16L24 20L27 16C34 9 45 16 34 28L36 35ZM24 20V5M19 10H29'
};

// Flamingo accents drawn over each piece: hooked beak tip on the knight, feather ribs & collar trims.
const accents = {
  p: 'M14 38H34M19 25H29M24 12Q27 14 26 18',
  n: 'M13 38H35M9 19Q11 16 14 15M25 14Q31 19 31 29',
  b: 'M14 38H34M17 25H31M29 13L21 21',
  r: 'M14 38H34M15 18H33M20 30V23Q24 19 28 23V30',
  q: 'M14 38H34M14 28H34M16 24Q24 18 32 24',
  k: 'M14 38H34M14 28H34M24 20V26M18 23Q24 19 30 23'
};

export function piece({ color, type }) {
  const white = color === 'w';
  const fill = white ? '#fff9ee' : '#281c38';
  const stroke = white ? '#2a1833' : '#180f24';
  const trim = white ? '#e85d75' : '#ff8fb1';
  const beak = type === 'n' ? `<path d="M8 21Q7 15 11 13L13 15Q10 17 10 21Z" fill="${trim}" stroke="${stroke}" stroke-width="1.2"/>` : '';
  const eye = type === 'n' ? `<circle cx="17" cy="11.5" r="1.4" fill="${white ? '#2a1833' : '#fff2da'}"/>` : '';
  return `<svg aria-hidden="true" viewBox="0 0 48 48" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
    <path d="${shapes[type]}"/>${beak}${eye}<path d="M11 35H37L40 41H8Z"/>
    <path fill="none" stroke="${trim}" stroke-width="1.9" d="${accents[type]}"/></svg>`;
}

export const squareAt = (i, flip) => {
  const n = flip ? 63 - i : i;
  return 'abcdefgh'[n % 8] + (8 - Math.floor(n / 8));
};

export function squareCenter(square, flip) {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  const col = flip ? 7 - file : file;
  const row = flip ? rank : 7 - rank;
  return [col + 0.5, row + 0.5];
}

export function arrowSVG(from, to, flip, color = '#81b64c') {
  if (!from || !to || from === to) return '';
  const [x1, y1] = squareCenter(from, flip);
  const [x2, y2] = squareCenter(to, flip);
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const ex = x2 - ux * 0.24, ey = y2 - uy * 0.24;
  const px = -uy * 0.22, py = ux * 0.22;
  const hx = x2 - ux * 0.34, hy = y2 - uy * 0.34;
  return `<svg class="hintArrow" viewBox="0 0 8 8" aria-hidden="true">
    <line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}" stroke="${color}" stroke-width="0.22" stroke-linecap="round" opacity="0.85"/>
    <polygon points="${x2},${y2} ${hx + px},${hy + py} ${hx - px},${hy - py}" fill="${color}" opacity="0.9"/>
  </svg>`;
}

export function boardHTML(flip) {
  return Array.from({length:64}, (_,i) => {
    const s = squareAt(i, flip);
    return `<button type="button" class="sq ${(i + (i >> 3)) % 2 ? 'dark' : ''}" data-square="${s}" ${i === 52 ? 'data-first' : ''}>${i % 8 ? '' : '<b>' + s[1] + '</b>'}${i < 56 ? '' : '<i>' + s[0] + '</i>'}<span></span></button>`;
  }).join('');
}

const names = {p:'pawn',n:'knight',r:'rook',b:'bishop',q:'queen',k:'king'};
const capOrder = { p: 0, n: 1, b: 2, r: 3, q: 4 };

export function material(match) {
  const value = {p:1,n:3,b:3,r:5,q:9,k:0}, taken = {w:[],b:[]};
  for (const m of match.moves) if (m.captured) taken[m.color].push(m.captured.toUpperCase());
  const lead = match.game.board().flat().reduce((sum,p) => p ? sum + (p.color === 'w' ? 1 : -1) * value[p.type] : sum, 0);
  return { taken, lead };
}

export function capturesHTML(match, color) {
  const { taken, lead } = material(match);
  const foe = color === 'w' ? 'b' : 'w';
  const sorted = [...taken[color]].sort((a, b) => (capOrder[a.toLowerCase()] ?? 9) - (capOrder[b.toLowerCase()] ?? 9));
  const icons = sorted.map((t) => `<span class="cap">${piece({ color: foe, type: t.toLowerCase() })}</span>`).join('');
  const diff = color === 'w' ? lead : -lead;
  return `${icons}${diff > 0 ? `<em class="lead">+${diff}</em>` : ''}`;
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
