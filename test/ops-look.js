// Paste-free helper for looking at Beak Ops in a browser with ?debug: plays a match by itself up to a moment, then hands it to the screen.
//   const { live } = await import('/test/ops-look.js'); live({ mode: 'dom', map: 'motel', players: 2, secs: 40 });
export function live({ mode = 'tdm', map = 'estate', twist = 'none', players = 1, secs = 20, game = 'ops', until = null, after = null, auto = true }) {
  const G = window.__game, P = G.settings.party; P.players = players; G.party.open(); Object.assign(P.ops ?? {}, { mode, map, twist }); G.party.begin([game]); document.querySelector('[data-do="play"]').click(); const ses = G.ses, sim = ses.sim, us = sim.birds.filter((b) => b.human >= 0), seat = us.map((b) => b.human), step = sim.step.bind(sim);
  if (auto) sim.step = (inputs) => { us.forEach((b) => { b.human = -1; }); step(inputs); us.forEach((b, i) => { b.human = seat[i]; }); };
  for (let i = 0; i < (secs + 3) * 60 && sim.phase !== 'done'; i++) { sim.step([]); sim.birds.forEach((b) => { b.events.length = 0; }); sim.marks.length = 0; if (sim.time > 1 && until?.(sim, us)) break; }
  after?.(sim, us, ses); ses.prev = sim.birds.map((b) => ({ ...b })); return { t: sim.time, goals: [...sim.goals], phase: sim.phase, us: us.map((b) => [b.kills, b.deaths, b.out, b.gun, b.perks.length]) };
}
