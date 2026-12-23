// What a picture costs the graphics chip. In the browser console, with ?debug in the address:  await (await import('/test/gfx-bench.js')).bench()
// The game stands still afterwards; reload the page to play on.
/** Draws the frame on screen n times without a pause and returns ms per picture. A chip changes speed when it idles, so single pictures cannot be timed. */
export async function cost(g, n = 24, w = 1920, h = 1080) {
  const { pixelsFor } = await import('/src/render/quality.js'), r = g.renderer, gl = r.getContext(), k = pixelsFor(1), one = new Uint8Array(4), scene = g.stage?.scene ?? g.ses.world.scene; r.setPixelRatio(k); r.setSize(w, h, false); g.post.resize(Math.floor(w * k), Math.floor(h * k));
  const ps = g.stage ? [{ x: 0, y: 0, w: 1, h: 1, camera: g.stage.cam, rush: 0 }] : g.ses.panes('horizontal', 0, w, h, [], false), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
  for (let i = 0; i < 4; i++) g.post.render(scene, ps); wait(); const t = performance.now(); let cpu = 0; for (let i = 0; i < n; i++) { const a = performance.now(); g.post.render(scene, ps); cpu += performance.now() - a; } wait(); return [(performance.now() - t) / n, cpu / n];
}
/** The presets, and each setting on its own at its lowest, taking turns. Middle of all rounds. extra: more runs, { name: { on(), off() } }. */
export async function bench(g = window.__game, { rounds = 5, n = 24, extra = {} } = {}) {
  window.requestAnimationFrame = () => 0; await new Promise((ok) => setTimeout(ok, 100)); const Q = await import('/src/render/quality.js'), high = Q.PRESETS.high, runs = { ...Q.PRESETS, ...Object.fromEntries(Object.keys(Q.CHOICES).map((k) => [`only ${k}`, { ...high, [k]: Q.CHOICES[k].at(-1) }])) }, got = {};
  for (let i = 0; i < rounds; i++) for (const k of [...Object.keys(runs), ...Object.keys(extra)]) { Q.setQuality(runs[k] ?? high); extra[k]?.on(); (got[k] ??= []).push(await cost(g, n)); extra[k]?.off(); await new Promise((ok) => setTimeout(ok)); }
  const mid = (a) => a.sort((x, y) => x - y)[a.length >> 1].toFixed(2); return Object.fromEntries(Object.entries(got).map(([k, v]) => [k, `${mid(v.map((x) => x[0]))} ms (cpu ${mid(v.map((x) => x[1]))})`]));
}
