// Dev check for /?debug: frame rate and strobe for one race. B = (await import('/test/bench.js')).bench; await B('salt', 4)
import { install } from '/test/browser-harness.js';
import { flashCheck } from '/test/flash-check.js';
export async function bench(biome, players = 1, { style = 'map', from = 18, secs = 7, prep } = {}) {
  const g = window.__game, H = install(players); g.audio.enabled = false; g.startQuick({ biome, seed: 'BENCH-7', style, players, bots: true, mode: 'circuit', league: 3, laps: 3 }); prep?.(g.ses.world); H.run(from);
  const f = flashCheck(g, H, { seconds: secs }); await H.fps(30); return `${biome}/${style} x${players}: strobe ${f.worstBlock}, ${await H.fps(60)} fps`;
}
