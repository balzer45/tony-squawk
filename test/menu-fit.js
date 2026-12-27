// Dev helper for /?debug: wanders through the menus by itself, keeps every screen it meets, and reports squeezed texts. M = await import('/test/menu-fit.js'); await M.crawl(25); M.check() at any window size.
import { squeezed } from './phone-fit.js';
const NEVER = new Set(['quit', 'updates', 'host', 'wipe', 'delete', 'erase', 'copy', 'full']), P = () => document.querySelector('#panel');
export const seen = new Map(), used = new Map(); let n = 0;
const sig = () => { const p = P(); return `${p.querySelector('h1,h2')?.innerText.slice(0, 30)}|${[...new Set([...p.querySelectorAll('[data-do]')].map((b) => b.dataset.do))].join()}`; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function crawl(secs = 25, never = []) {
  const g = window.__game, end = performance.now() + secs * 1000; let lost = 0; const steps = [];
  while (performance.now() < end) {
    n++; const p = P(); if (p.hidden || !p.querySelector('[data-do]')) { if (++lost > 6) return { stuck: g.state, steps: steps.slice(-6) }; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); g.tick(1 / 30, performance.now() / 1000); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Escape', key: 'Escape', bubbles: true })); g.tick(1 / 30, performance.now() / 1000); await wait(60); continue; }
    lost = 0; const at = sig(), html = p.innerHTML; if ((seen.get(at)?.length ?? 0) < html.length) seen.set(at, html);
    const L = [...p.querySelectorAll('button[data-do]')].filter((b) => !NEVER.has(b.dataset.do) && !never.includes(b.dataset.do) && b.getAttribute('aria-disabled') !== 'true' && b.getClientRects().length).map((b) => [b, `${at}>${b.dataset.do}`, `${at}>${b.dataset.do}:${b.dataset.arg}`]), cost = ([b, k, q]) => (used.get(q) ?? 0) * 6 + (used.get(k) ?? 0) + (b.dataset.do === 'back' ? 3 : 0) + Math.random();
    if (!L.length) { p.innerHTML = ''; continue; } const [b, k, q] = L.sort((x, y) => cost(x) - cost(y))[0]; used.set(k, (used.get(k) ?? 0) + 1); used.set(q, (used.get(q) ?? 0) + 1); steps.push(`${at.split('|')[0]} > ${b.dataset.do}:${b.dataset.arg ?? ''}`); b.click(); await wait(15); if (n % 4 === 0) await wait(30);
  }
  return { screens: seen.size, clicks: n, state: g.state };
}
export function check(only) {
  const p = P(), was = p.innerHTML, hid = p.hidden, out = {}; p.hidden = false; for (const [k, html] of seen) { if (only && !k.includes(only)) continue; p.innerHTML = html; const card = p.querySelector('.card'); for (const t of squeezed(p, card)) (out[t] ??= []).push(k.split('|')[0]); if (card && card.scrollWidth > card.clientWidth + 2) (out[`sideways ${card.scrollWidth - card.clientWidth}`] ??= []).push(k.split('|')[0]); }
  p.innerHTML = was; p.hidden = hid; return Object.entries(out).map(([k, v]) => `${k} [${v.length}] ${[...new Set(v)].slice(0, 2).join(' / ')}`);
}
