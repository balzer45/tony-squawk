// How big text and menus are drawn, on anything from a small laptop window to a 4K television. One place decides it for the menus (CSS zoom) and one for what is drawn over the game (a drawing area with fewer, larger points).
// Everything is laid out for about 1280 x 800. Bigger screens get the same picture, larger; small ones shrink the menus a little, because a card can scroll.
import { clamp } from '../core/math.js';

export const SIZES = [0.85, 1, 1.2, 1.4];
const known = (size) => (SIZES.includes(size) ? size : 1);
/** Menus on a window of w by h. size: what the player asked for. */
export const menuScale = (w, h, size = 1) => Math.min(clamp(Math.min(w / 1280, h / 800), clamp(h / 640, 0.7, 1), 4) * known(size), Math.max(0.7, w / 340));
/** What is drawn over the game. The overlays grow with the window by themselves up to 1.4 times; from there on this takes over. */
export const hudScale = (w, h) => clamp(Math.min(w / 1200, h / 760) / 1.4, 1, 4);
/** Pixels per point for the overlay: sharp, but never more than a 5K picture, because browsers silently show nothing for a much larger one. */
export const hudPixels = (w, h, device = 1) => Math.min(device, 2, Math.sqrt((5120 * 2880) / (w * h)));
/** The player's own wish, held back over the game, where big words would cover each other and the road. */
/** How much of the height the bars at the top and the bottom take from a game on one shared screen: [top, bottom]. all: every bit of them; otherwise only what a larger size adds. */
export function barsOf(w, h, size = 1, all = null) { const u = clamp(Math.min(w / 1200, h / 760), 0.55, 1.4), k = all ? size : Math.max(0, size - 1), [t, b] = all ?? [60, 66]; return [(t * u * k) / h, (b * u * k) / h]; }
/** Fits the picture of a camera between those bars: a little further away and moved up or down, so that nothing ends up underneath. */
export function fitBetween(cam, [top, bottom]) { const free = 1 - top - bottom; if (free > 0.999) { cam.clearViewOffset(); return; } cam.fov = (2 * Math.atan(Math.tan((cam.fov * Math.PI) / 360) / free) * 180) / Math.PI; slide(cam, top + free / 2 - 0.5); }
/** Moves the picture down by a part of the height, with everything in its right proportions. */
export function slide(cam, down) { const W = 1000 * cam.aspect; cam.setViewOffset(W, 1000, 0, -down * 1000, W, 1000); }
export const hudSize = (size = 1) => clamp(known(size), 0.85, 1.2);
/** The menu scale in use now. */
export const UI = { menu: 1 };
export function fitMenus(w, h, size, root = document.documentElement) { const z = (UI.menu = menuScale(w, h, size)); root.style.setProperty('--ui', z); root.style.setProperty('--vw', `${w / 100 / z}px`); root.style.setProperty('--vh', `${h / 100 / z}px`); }
/** How far a stage must move aside for a card that is px wide, as a share of the window. */
export const beside = (px, w = innerWidth) => (px * UI.menu) / w;
/** Where something in a menu really is on the screen. Browsers do not agree whether the zoom is already in these numbers. */
export function boxOf(el) { const r = el.getBoundingClientRect(), k = el.offsetWidth && Math.abs(r.width / el.offsetWidth - 1) < 0.02 ? UI.menu : 1; return { left: r.left * k, right: r.right * k, top: r.top * k, bottom: r.bottom * k, width: r.width * k, height: r.height * k }; }
