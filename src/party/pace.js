// How far one step carries a bird: as far as the leg really swings at that speed, so that nobody slides.
import { clamp } from '../core/math.js';
export const stepOf = (v) => clamp(2.76 * Math.sin(0.95 * Math.min(1, v / 8.2)), 0.55, 2.2);
