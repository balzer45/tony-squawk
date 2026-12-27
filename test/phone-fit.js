// Dev helper: draws every view from test/phone-views.mjs in phone.html at several phone sizes and reports any text that is squeezed, cut off or covered. In a page of this server: await (await import('/test/phone-fit.js')).fit('/test/views.tmp.json')
export const SIZES = [[320, 568], [375, 553], [393, 852], [568, 270], [667, 331], [844, 390]];
/** Everything wrong with the texts of a page. scroll: the box that is allowed to scroll. */
export function squeezed(root, scroll, W = root.ownerDocument.defaultView) {
  const bad = [], doc = root.ownerDocument, say = (e, why) => bad.push(`${why}: <${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ''}${e.className && e.className.baseVal === undefined ? `.${e.className}` : ''}> ${(e.innerText ?? e.textContent).slice(0, 40).replace(/\n/g, ' ')}`), shown = (e) => { const c = W.getComputedStyle(e); return e.getClientRects().length && c.visibility !== 'hidden' && +c.opacity > 0; }, clips = (c) => c !== 'visible';
  for (const e of root.querySelectorAll('*')) {
    if (e === scroll || !shown(e) || e.closest('svg,canvas,script,style') || e.closest('[data-fit]')) continue; const c = W.getComputedStyle(e), own = [...e.childNodes].filter((n) => n.nodeType === 3 && n.data.trim()), box = e.getBoundingClientRect();
    if ((clips(c.overflowY) && !/auto|scroll/.test(c.overflowY) && e.scrollHeight > e.clientHeight + 2) || (clips(c.overflowX) && !/auto|scroll/.test(c.overflowX) && e.scrollWidth > e.clientWidth + 2)) if (e.innerText?.trim()) say(e, 'cut off');
    if (!own.length) continue; const r = doc.createRange(); r.selectNodeContents(e); const T = [...r.getClientRects()], top = Math.min(...T.map((q) => q.top)), bottom = Math.max(...T.map((q) => q.bottom)), left = Math.min(...T.map((q) => q.left)), right = Math.max(...T.map((q) => q.right));
    if (c.display !== 'inline' && (left < box.left - 1.5 || right > box.right + 1.5)) say(e, 'wider than its box'); if (e.tagName === 'BUTTON' && (top < box.top - 1 || bottom > box.bottom + 1)) say(e, 'taller than its box');
    const lines = new Set(T.map((q) => Math.round(q.top / 4))).size; if (lines > 3 && right - left < 6.5 * parseFloat(c.fontSize) && own.some((q) => q.data.trim().length > 14)) say(e, 'squeezed thin');
    for (const o of e.parentElement?.children ?? []) { if (o === e || !shown(o) || !o.innerText?.trim() || /absolute|fixed|sticky/.test(W.getComputedStyle(o).position + c.position)) continue; const b = o.getBoundingClientRect(), x = Math.min(b.right, right) - Math.max(b.left, left), y = Math.min(b.bottom, bottom) - Math.max(b.top, top); if (x > 3 && y > 4 && c.display !== 'inline' && W.getComputedStyle(o).display !== 'inline' && c.float === 'none' && W.getComputedStyle(o).float === 'none') say(e, 'overlapped'); }
    if (e.tagName === 'BUTTON' && box.height > 3.4 * (bottom - top) && box.height > 110 && !['buzz', 'swipe'].includes(e.id)) say(e, 'stretched'); if (!e.closest('.racks,.scroll') && (right > W.innerWidth + 1 || left < -1)) say(e, 'off the screen');
  }
  return bad;
}
export async function fit(url, sizes = SIZES, only = null) {
  const views = (await (await fetch(url)).json()).filter((v) => !only || only(v)), html = (await (await fetch('/phone.html')).text()).replace('<head>', '<head><base href="/">').replace('<script>', `<script>window.WebSocket=class{static last=null;constructor(){window.sock=this;this.readyState=1;setTimeout(()=>this.onopen?.())}send(){}close(){}};</script><script>`), out = {}, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  for (const [w, h] of sizes) {
    const f = document.createElement('iframe'); f.style.cssText = `position:fixed;left:0;top:0;z-index:99;border:0;width:${w}px;height:${h}px;background:#000`; f.srcdoc = html; document.body.append(f); await new Promise((r) => { f.onload = r; }); const D = f.contentDocument, W = f.contentWindow; D.querySelector('main button').click(); await wait(30);
    let k = 1000; for (const v of views) {
      const racks = v.t ? v.racks.map((r) => r[0]) : [0]; if (!v.t) { W.sock.onmessage({ data: JSON.stringify({ ...v, k: ++k, left: 20, span: 30 }) }); } else W.sock.onmessage({ data: JSON.stringify(v) });
      for (const r of racks.keys()) {
        if (v.t) D.querySelectorAll('.racks button')[r].click(); const M = D.querySelector('main'), note = (t) => { (out[t] ??= new Set()).add(`${w}x${h} ${v.game ?? 'closet'} ${v.st ?? r}:${v.can ?? ''}`); };
        for (const t of squeezed(D.body, M, W)) note(t); if (M.clientHeight < 120) note(`little room: ${M.clientHeight}`); if (M.scrollWidth > M.clientWidth + 1) note('scrolls sideways');
        for (const at of [0, 99999]) { M.scrollTop = at; const top = M.getBoundingClientRect(), stuck = [...M.querySelectorAll('#mirror,.foot')].reduce((n, e) => { const b = e.getBoundingClientRect(); return b.width < top.width * 0.6 && e.id === 'mirror' ? n + (b.height > top.height ? 999 : 0) : n + Math.max(0, Math.min(b.bottom, top.bottom) - Math.max(b.top, top.top)); }, 0); if (stuck && M.scrollHeight > M.clientHeight + 2 && top.height - stuck < 80) note(`only ${Math.round(top.height - stuck)} left to scroll in`); }
      }
    }
    f.remove();
  }
  return Object.entries(out).map(([k, v]) => `${k}  [${v.size}] ${[...v].slice(0, 3).join(' | ')}`);
}
