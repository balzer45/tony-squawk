/** The pause pointer lives in viewport pixels, outside the zoomed panel. */
export function movePointer(p, stick, dt, w, h) {
  const { x, y } = stick, r = Math.hypot(x, y);
  const step = r <= 0.2 ? 0 : Math.min(dt, 0.05) * h * 1.25 * ((Math.min(1, r) - 0.2) / 0.8) ** 1.6 / r;
  return { x: Math.max(1, Math.min(w - 1, p.x + x * step)), y: Math.max(1, Math.min(h - 1, p.y + y * step)) };
}

export function pausePointer(panel, useMouse) {
  const ring = document.createElement('div');
  ring.style.cssText = 'position:fixed;pointer-events:none;z-index:2147483647;width:22px;height:22px;transform:translate(-50%,-50%);border-radius:50%;border:3px solid white;box-shadow:0 0 0 2px #281435,inset 0 0 0 2px #281435';
  ring.hidden = true; document.body.append(ring);
  const hide = () => { ring.hidden = true; };
  addEventListener('keydown', hide); addEventListener('pointerdown', hide);
  let p;
  return (m, dt, enabled, mouse) => {
    if (!enabled || panel.hidden) return hide();
    if (mouse) hide();
    if (ring.hidden && !m.pointer && !m.ok && !m.scroll) return;
    const start = ring.hidden;
    if (start) {
      const a = (panel.contains(document.activeElement) ? document.activeElement : panel.querySelector('button'))?.getBoundingClientRect();
      p = a ? { x: a.left + a.width / 2, y: a.top + a.height / 2 } : { x: innerWidth / 2, y: innerHeight / 2 };
      useMouse(false); ring.hidden = false;
    }
    if (m.pointer) p = movePointer(p, m.pointer, dt, innerWidth, innerHeight);
    ring.style.left = p.x + 'px'; ring.style.top = p.y + 'px';
    m.up = m.down = m.left = m.right = false; m.push = 0;
    if (m.scroll) { (panel.querySelector('.tall,.card') ?? panel).scrollTop += m.scroll * dt * innerHeight; m.scroll = 0; }
    const el = document.elementFromPoint(p.x, p.y)?.closest('button,input,summary,textarea,select');
    const hit = el && panel.contains(el) && !el.disabled;
    ring.style.background = hit ? '#ffd21f80' : 'transparent';
    if (hit) el.focus({ preventScroll: true });
    else if (panel.contains(document.activeElement)) document.activeElement.blur();
    if (!hit || start) m.ok = false;
    if (m.ok && el.type === 'range') {
      const a = el.getBoundingClientRect(), lo = Number(el.min || 0);
      el.value = lo + (Number(el.max || 100) - lo) * (p.x - a.left) / a.width;
      el.dispatchEvent(new Event('input', { bubbles: true })); m.ok = false;
    }
  };
}
