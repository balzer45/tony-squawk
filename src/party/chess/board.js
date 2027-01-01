// 3D-shaded sculpted flamingo chess standees that stay instantly recognizable as chess pieces.
const shapes = {
  // Pawn: plump flamingo chick bust with feather tuft crown on a classic round pawn base.
  p: 'M14 35Q14 29 19 25C13 21 15 15 21 13Q20 8.5 24 6.5Q25.5 9.5 27.5 11.5C33.5 15 35 21 29 25Q34 29 34 35Z',
  // Knight: iconic sweeping S-curve flamingo neck facing left with hooked bill and feather crest.
  n: 'M12 35Q11 29 21 21Q23.5 16.5 20 13.5L15 12.5Q9 14.5 7.5 21.5L5.5 19Q6.5 11.5 14 8.5Q19 6.5 23.5 9.5L27.5 5.5Q27.5 9.5 31.5 13Q36.5 19.5 35 35Z',
  // Bishop: classic mitre silhouette topped with a slender flamingo plume finial.
  b: 'M12 35Q19 29 17 25Q6.5 18 22 7L24 3.5L26 7Q41.5 18 31 25Q29 29 36 35Z',
  // Rook: crenellated coastal perch tower with stepped battlements.
  r: 'M11 35L15 30V18L10 14V6H17V11H21V6H27V11H31V6H38V14L33 18V30L37 35Z',
  // Queen: tall royal spiked crown fanned out like flamingo tail plumage.
  q: 'M11.5 35L14 28L5.5 11.5L15 19.5L15 7.5L22 18L24 5L26 18L33 7.5L33 19.5L42.5 11.5L34 28L36.5 35Z',
  // King: tall regal king with broad feathered shoulders and cross finial.
  k: 'M11.5 35L14 28C2.5 16 14 8.5 21 16L24 20L27 16C34 8.5 45.5 16 34 28L36.5 35ZM24 20V4.5M19 9.5H29',
};

// Flamingo feather trim & contour highlights.
const accents = {
  p: 'M14 38H34M19 25H29M24 12.5Q27 14.5 26 19',
  n: 'M13 38H35M9.5 19Q11 16 14 15M25.5 14Q31.5 19 31 29.5',
  b: 'M14 38H34M17 25H31M29 13L21 21',
  r: 'M14 38H34M15 18H33M20 30V23Q24 18.5 28 23V30',
  q: 'M14 38H34M14 28H34M16 24Q24 17.5 32 24',
  k: 'M14 38H34M14 28H34M24 20V26M18 23Q24 18.5 30 23',
};

let gradSeq = 0;

export function piece({ color, type }) {
  const white = color === 'w';
  const gid = `f${white ? 'w' : 'b'}${type}${(gradSeq++) % 1000}`;
  const top = white ? '#fffdf8' : '#4a3562';
  const mid = white ? '#ffe3ec' : '#2a1d3b';
  const bot = white ? '#f2b8cb' : '#170f24';
  const baseFill = white ? '#f5c7d6' : '#1e142d';
  const stroke = white ? '#2c1733' : '#120a1c';
  const trim = white ? '#e84a72' : '#ff75a0';
  const rim = white ? '#ffffff' : '#ffd08a';
  const beak = type === 'n'
    ? `<path d="M7.5 21.5Q6.5 15 11 12.5L13.5 15Q10 17.5 10 21.5Z" fill="${trim}" stroke="${stroke}" stroke-width="1.2"/><path d="M7.6 21.5L9.8 19.2L10.3 21.5Z" fill="#1b1126"/>`
    : type === 'p'
      ? `<path d="M16.2 18.2Q14 18.4 13.4 20.4L16.4 19.8Z" fill="${trim}" stroke="${stroke}" stroke-width="0.9"/>`
      : '';
  const eye = type === 'n'
    ? `<circle cx="17" cy="11.5" r="1.45" fill="${white ? '#2a1833' : '#fff2da'}"/>`
    : type === 'p'
      ? `<circle cx="20" cy="17.2" r="1.15" fill="${white ? '#2a1833' : '#fff2da'}"/>`
      : '';
  const crownGems = type === 'q'
    ? `<circle cx="6" cy="11.2" r="1.8" fill="${trim}" stroke="${stroke}" stroke-width="1"/><circle cx="15" cy="7.2" r="1.8" fill="${trim}" stroke="${stroke}" stroke-width="1"/><circle cx="24" cy="4.8" r="2.1" fill="${rim}" stroke="${stroke}" stroke-width="1"/><circle cx="33" cy="7.2" r="1.8" fill="${trim}" stroke="${stroke}" stroke-width="1"/><circle cx="42" cy="11.2" r="1.8" fill="${trim}" stroke="${stroke}" stroke-width="1"/>`
    : '';
  return `<svg aria-hidden="true" viewBox="0 0 48 48" stroke="${stroke}" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${top}"/><stop offset="52%" stop-color="${mid}"/><stop offset="100%" stop-color="${bot}"/></linearGradient></defs>
    <ellipse cx="24" cy="41.5" rx="14.5" ry="2.8" fill="#12091d55" stroke="none"/>
    <path d="${shapes[type]}" fill="url(#${gid})"/>
    ${crownGems}${beak}${eye}
    <path d="M11 35H37L40 41H8Z" fill="${baseFill}"/>
    <path fill="none" stroke="${rim}" stroke-width="1.1" opacity="0.65" d="M12.5 36.2H35.5"/>
    <path fill="none" stroke="${trim}" stroke-width="1.9" d="${accents[type]}"/>
  </svg>`;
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

export function boardHTML(flip, { coords = true } = {}) {
  return Array.from({ length: 64 }, (_, i) => {
    const s = squareAt(i, flip);
    const rank = coords && i % 8 === 0 ? `<b>${s[1]}</b>` : '';
    const file = coords && i >= 56 ? `<i>${s[0]}</i>` : '';
    return `<button type="button" class="sq ${(i + (i >> 3)) % 2 ? 'dark' : ''}" data-square="${s}" ${i === 52 ? 'data-first' : ''}>${rank}${file}<span class="pc"></span></button>`;
  }).join('');
}

const names = { p: 'pawn', n: 'knight', r: 'rook', b: 'bishop', q: 'queen', k: 'king' };
const capOrder = { p: 0, n: 1, b: 2, r: 3, q: 4 };

export function material(match) {
  const value = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, taken = { w: [], b: [] };
  for (const m of match.moves) if (m.captured) taken[m.color].push(m.captured.toUpperCase());
  const lead = match.game.board().flat().reduce((sum, p) => p ? sum + (p.color === 'w' ? 1 : -1) * value[p.type] : sum, 0);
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

export function paint(grid, match, selected, { showLegal = true, showLast = true } = {}) {
  const last = showLast ? match.moves.at(-1) : null;
  const moves = selected && showLegal ? match.legal(selected) : [];
  const check = match.game.isCheck();
  for (const cell of grid.children) {
    const s = cell.dataset.square, p = match.game.get(s);
    cell.lastElementChild.innerHTML = p ? piece(p) : '';
    cell.setAttribute('aria-label', s + (p ? ' ' + (p.color === 'w' ? 'white ' : 'black ') + names[p.type] : ''));
    cell.classList.toggle('recent', !!(last && (s === last.from || s === last.to)));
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
    drag = { cell, id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  grid.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    const x = e.clientX - drag.x, y = e.clientY - drag.y;
    if (!suppress && Math.hypot(x, y) < 5) return;
    if (!suppress) { suppress = true; choose(drag.cell.dataset.square, true); }
    drag.cell.style.zIndex = 3;
    const zoom = drag.cell.getBoundingClientRect().width / drag.cell.offsetWidth;
    drag.cell.lastElementChild.style.transform = `translate(${x / zoom}px,${y / zoom}px)`;
  };
  grid.onpointerup = grid.onpointercancel = grid.onlostpointercapture = e => {
    if (drag?.id !== e.pointerId) return;
    const { cell } = drag; drag = null;
    cell.style.zIndex = ''; cell.lastElementChild.style.transform = '';
    const to = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-square]');
    if (suppress && e.type === 'pointerup' && to && grid.contains(to) && to !== cell) choose(to.dataset.square);
  };
}
