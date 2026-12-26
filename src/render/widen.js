// On a phone the players' views are laid out between the notch and the round corners, and the picture itself carries on to the edges of the glass.
/** panes: laid out in the safe part. side: [left, right], the shares of the screen outside it. Returns the panes for the whole screen, and back(), which gives the cameras their own view again. */
export function widen(panes, side) {
  const [l, r] = side, s = 1 - l - r, kept = new Map(), out = panes.map((p) => {
    const a = l + p.x * s, b = a + p.w * s, c = p.camera, first = c && !kept.has(c), A = first && p.x < 0.001 ? 0 : a, B = first && p.x + p.w > 0.999 ? 1 : b; if (!first) return { ...p, x: a, w: b - a };
    kept.set(c, [c.projectionMatrix.clone(), c.projectionMatrixInverse.clone()]); const k = (b - a) / (B - A), d = (a + b - A - B) / (B - A), m = c.projectionMatrix.elements; for (let i = 0; i < 4; i++) m[i * 4] = k * m[i * 4] + d * m[i * 4 + 3]; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); return { ...p, x: A, w: B - A };
  });
  return { panes: out, back() { for (const [c, [p, q]] of kept) { c.projectionMatrix.copy(p); c.projectionMatrixInverse.copy(q); } } };
}
