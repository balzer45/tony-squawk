// What just happened in a ball game, in a few words for whoever tells the story. The last eight facts stay on the tape and travel over a LAN with the rest of the game.
export const tape = (s, k, more = {}) => { s.taped = (s.taped ?? 0) + 1; s.tape = [...(s.tape ?? []).slice(-7), { n: s.taped, k, at: s.time, ...more }]; };
