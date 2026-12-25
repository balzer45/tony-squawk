// The Christmas dressing of the game: from Christmas Eve up to and including New Year's Day, by the clock of this computer.
//   Only what is drawn changes, never the rules, so every computer in a LAN game may decide for itself. ?season=xmas or ?season=off in the address overrules the date.
let forced = null; try { const q = new URLSearchParams(globalThis.location?.search ?? '').get('season'); if (q === 'xmas') forced = true; else if (q === 'off') forced = false; } catch { /* no address */ }
/** Is this day between December 24 and January 1? */
export const festive = (d = new Date()) => (d.getMonth() === 11 && d.getDate() >= 24) || (d.getMonth() === 0 && d.getDate() === 1);
export const yule = () => forced ?? festive();
/** true or false whatever the date, null to go by the date again. */
export const setSeason = (v) => { forced = v; };
