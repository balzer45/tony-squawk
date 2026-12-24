// Dev helper for /?debug: the same few views of one track in many styles, side by side. Used from the browser console; not part of the game.
import { install } from '/test/sightseeing.js';
let T, sheet, cx;
/** codes: ['salt/SEED/popup', …]; views: any of 'grid', 'road', 'turn', 'sky'. */
export async function styles(codes, views = ['grid', 'turn'], size = [1500, 900]) {
  const g = window.__game; T ??= install(); sheet?.remove(); sheet = document.createElement('canvas'); cx = sheet.getContext('2d'); [sheet.width, sheet.height] = size; sheet.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99999;background:#000';
  const n = codes.length * views.length, cols = Math.ceil(Math.sqrt(n * 1.1)), rows = Math.ceil(n / cols), w = size[0] / cols, h = size[1] / rows, src = document.querySelector('canvas'); let i = 0;
  for (const code of codes) { T.start(code); await new Promise((r) => setTimeout(r, 30)); const t = g.track; let bend = 0; for (let k = 40; k < t.N - 40; k++) if (Math.abs(t.kappa[k]) > Math.abs(t.kappa[bend])) bend = k;
    const at = { grid: [T.road(12, 1, 4.2), T.road(60, 0, 5), 66], road: [T.road(t.L * 0.4, 2, 5), T.road(t.L * 0.4 + 40, 0, 3), 66], turn: [T.road(bend * t.ds - 34, 0, 7), T.road(bend * t.ds, 0, 2), 70], sky: [T.road(20, 0, 3), [T.road(20, 0, 3)[0] + 45, 38, T.road(20, 0, 3)[2] + 84], 80] };
    for (const v of views) { const shots = typeof v === 'string' ? [[`${code} ${v}`, ...at[v]]] : [v(t, T)]; for (const s of shots) { if (!s) continue; T.single(s); const x = (i % cols) * w, y = Math.floor(i / cols) * h, a = src.width / src.height, b = w / h, sw = a > b ? src.height * b : src.width, sh = a > b ? src.height : src.width / b; cx.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, x, y, w, h); cx.font = '14px sans-serif'; cx.fillStyle = '#000'; cx.fillRect(x, y, 230, 19); cx.fillStyle = '#fff'; cx.fillText(s[0], x + 5, y + 14); i++; } } }
  T.free(); document.body.append(sheet); return i;
}
export const off = () => sheet?.remove();
/** Views for styles(): a landmark or a passage by number. */
export const giant = (n = 0) => (t, T) => { const q = t.landmarks[n]; return q && [q.name, [q.x + Math.sin(q.face) * 150, 32, q.z + Math.cos(q.face) * 150], [q.x, 52, q.z], 66]; };
export const through = (n = 0, into = -24) => (t, T) => { const q = t.passages[n]; return q && [q.name, T.road(q.s0 + into, 0, 4), T.road(q.s0 + into + 40, 0, 5), 72]; };
