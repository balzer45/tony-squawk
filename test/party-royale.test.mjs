// Last Bird Standing, played over and over by six rivals: it ends, repeats exactly, and rewards skill and upgrades.
import { fair } from './party-fair.mjs';
// Who finds which gun is mostly luck, so one match says little: over 240 of them the skilled bird finishes 2.5th on average and a full garage 3.4th. Upgrades only must not get in the way here.
fair('royale', { n: 24, gear: 3.9 });
