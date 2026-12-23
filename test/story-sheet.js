// Dev helper for /?debug: a contact sheet of cutscene shots, taken from the real game. shots: [[scene, line], ...]
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function sheet(shots, cols = 4, w = 320) {
  const G = window.__game, old = document.querySelector('#sheet'); old?.remove(); const h = Math.round((w * innerHeight) / innerWidth), cv = document.createElement('canvas'); cv.id = 'sheet'; cv.width = cols * w; cv.height = Math.ceil(shots.length / cols) * h; const g = cv.getContext('2d'), gl = document.querySelector('#gl');
  for (const [i, [id, n]] of shots.entries()) {
    G.story.play([id], () => {}, { replay: true }); for (let k = 0; k < n; k++) { const pick = document.querySelector('[data-do=pick]'), next = document.querySelector('[data-do=next]'); if (pick) pick.click(); else { next.click(); next.isConnected && next.click(); } }
    for (let k = 0; k < 60; k++) G.tick(1 / 30, performance.now() / 1000 + k / 30); const x = (i % cols) * w, y = Math.floor(i / cols) * h; g.drawImage(gl, x, y, w, h);
    const p = document.querySelector('.say'), top = p ? p.offsetTop / innerHeight : 1; g.fillStyle = '#2a0d3fcc'; g.fillRect(x + 6, y + top * h, w - 12, h - top * h - 4); g.fillStyle = '#fff'; g.font = '11px sans-serif'; g.fillText(`${id} ${n}: ${(document.querySelector('.line')?.innerText ?? document.querySelector('.say h2')?.innerText ?? '').slice(0, 44)}`, x + 12, y + top * h + 16); await wait(0);
  }
  cv.style.cssText = 'position:fixed;inset:0;z-index:99;width:100%;height:100%;object-fit:contain;background:#111'; document.body.append(cv); return cv.width + 'x' + cv.height;
}
/** Every cutaway from things.js where it first turns up, cropped to its frame. Call it with the ids to look at. */
export async function things(ids, cols = 4, w = 320, secs = 3) {
  const G = window.__game, { SCENES } = await import('/src/story/script.js'), S = await import('/src/story/story.js'); document.querySelector('#sheet')?.remove(); const h = (w * 3) / 4 + 18, cv = document.createElement('canvas'); cv.id = 'sheet'; cv.width = cols * w; cv.height = Math.ceil(ids.length / cols) * h; const g = cv.getContext('2d'), gl = document.querySelector('#gl');
  for (const [i, id] of ids.entries()) {
    const at = Object.keys(SCENES).map((k) => [k, S.linesOf(G.save, k).findIndex((l) => (Array.isArray(l) ? l[2]?.show ?? (l[0] === 'radio' ? 'radio' : 0) : l.show) === id)]).find(([, n]) => n >= 0); if (!at) continue;
    G.story.play([at[0]], () => {}, { replay: true }); for (let k = 0; k < at[1]; k++) { const pick = document.querySelector('[data-do=pick]'); if (pick) { pick.click(); } const next = document.querySelector('[data-do=next]'); next.click(); if (next.isConnected) next.click(); }
    for (let k = 0; k < secs * 30; k++) G.tick(1 / 30, performance.now() / 1000 + k / 30); const q = G.stage.slot, x = (i % cols) * w, y = Math.floor(i / cols) * h, W = gl.width, H = gl.height; g.fillStyle = '#111'; g.fillRect(x, y, w, h); if (q) g.drawImage(gl, q.x * W, (1 - q.y - q.h) * H, q.w * W, q.h * H, x, y, w, h - 18); g.fillStyle = '#fff'; g.font = '12px sans-serif'; g.fillText(`${id}: ${document.querySelector('.peek figcaption')?.innerText ?? 'NONE'}`, x + 4, y + h - 5); await wait(0);
  }
  cv.style.cssText = 'position:fixed;inset:0;z-index:99;width:100%;height:100%;object-fit:contain;background:#111'; document.body.append(cv); return cv.width + 'x' + cv.height;
}
