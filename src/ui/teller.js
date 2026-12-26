// Pemberton Plume, the storyteller: a little flamingo who sits beside the words of an introduction, looks straight out of the screen and talks to whoever is playing. He is drawn on top of the
// scene, not in it, so the birds in the story neither see nor hear him.
import { yule } from '../core/season.js';
export const TELLER_NAME = 'Pemberton Plume';
/** What stands under his name, so that nobody takes him for somebody in the scene. n: how many are playing at this computer. */
export const tellerRole = (n = 1) => `Your storyteller, talking to ${n > 1 ? 'all of you' : 'you, the player'}`;
const TOP = '<path d="M44 27C54 17 106 17 116 27L112 33C100 26 60 26 48 33Z" fill="#5b2a8c" stroke="#2a0d3f" stroke-width="3.5" stroke-linejoin="round"/><path d="M57 25 60 1c12-5 28-5 40 0l3 24c-12-5-34-5-46 0Z" fill="#7a3fb5" stroke="#2a0d3f" stroke-width="3.5" stroke-linejoin="round"/><path d="M58 17c13-5 31-5 44 0l1 8c-12-5-34-5-46 0Z" fill="#ffd21f"/>';
const SANTA = '<path d="M48 30C50 4 84-10 118 4c12 5 17 18 16 32-8-10-18-14-24-10l2 6C98 24 62 24 48 33Z" fill="#d81f30" stroke="#2a0d3f" stroke-width="3.5" stroke-linejoin="round"/><path d="M43 30C54 18 106 18 117 30c3 5 1 10-4 9-20-9-46-9-66 0-5 1-7-4-4-9Z" fill="#fff" stroke="#2a0d3f" stroke-width="3.5"/><circle cx="133" cy="39" r="8" fill="#fff" stroke="#2a0d3f" stroke-width="3.5"/>';
const eye = (x) => `<g class="eye"><circle cx="${x}" cy="62" r="15.5" fill="#fffdf4" stroke="#2a0d3f" stroke-width="3"/><circle cx="${x + (x < 80 ? 2.5 : -2.5)}" cy="64" r="7.4" fill="#2a0d3f"/><circle cx="${x + (x < 80 ? 5 : 0)}" cy="61" r="2.6" fill="#fff"/><path class="lid" d="M${x - 15} 62a15 15 0 0 1 30 0a15 15 0 0 1-30 0Z" fill="#ff7fb2"/></g>`;
export const tellerArt = () => `<svg viewBox="0 0 160 220" aria-hidden="true">
  <path d="M22 220C14 176 40 150 80 150S146 176 138 220Z" fill="#ff4f97" stroke="#2a0d3f" stroke-width="4"/><path d="M52 220c0-34 10-52 28-52s28 18 28 52Z" fill="#ffd9e8"/>
  <path d="M66 84C54 112 98 118 88 160H64C72 128 36 116 56 78Z" fill="#ff7fb2" stroke="#2a0d3f" stroke-width="4" stroke-linejoin="round"/>
  <path d="M76 160 50 147v28Zm0 0 28-13v28Z" fill="#12b5a6" stroke="#2a0d3f" stroke-width="3.5" stroke-linejoin="round"/><circle cx="77" cy="161" r="6" fill="#ffd21f" stroke="#2a0d3f" stroke-width="3"/>
  <g class="head"><ellipse cx="80" cy="58" rx="40" ry="35" fill="#ff7fb2" stroke="#2a0d3f" stroke-width="4"/>
    ${yule() ? SANTA : TOP}
    ${eye(62)}${eye(98)}<path d="M77 60q3-4 6 0" fill="none" stroke="#2a0d3f" stroke-width="3"/><path class="brow" d="M48 42q12-9 24-2M88 40q12-7 24 2" fill="none" stroke="#2a0d3f" stroke-width="3.5" stroke-linecap="round"/>
    <path class="jaw" d="M69 88c2 15 6 22 11 22s9-7 11-22Z" fill="#c22a5e" stroke="#2a0d3f" stroke-width="3.5" stroke-linejoin="round"/><path d="M64 78c4-9 28-9 32 0 2 12-7 26-16 28-9-2-18-16-16-28Z" fill="#fff3d1" stroke="#2a0d3f" stroke-width="3.5" stroke-linejoin="round"/><path d="M68 92c7 5 17 5 24 0-3 8-8 13-12 14-4-1-9-6-12-14Z" fill="#2a0d3f"/></g>
  <g class="book"><path d="M30 184c18-8 36-6 50 3 14-9 32-11 50-3v32c-18-7-36-5-50 4-14-9-32-11-50-4Z" fill="#fff3d1" stroke="#2a0d3f" stroke-width="4" stroke-linejoin="round"/><path d="M80 187v32M40 193c11-3 22-2 31 2M40 202c11-3 22-2 31 2M89 195c9-4 20-5 31-2M89 204c9-4 20-5 31-2" fill="none" stroke="#a98bbd" stroke-width="2.6" stroke-linecap="round"/></g>
  <path class="wing" d="M130 214C150 206 160 180 150 158c-10 2-17 8-20 16-4 13-6 27 0 40Z" fill="#ff4f97" stroke="#2a0d3f" stroke-width="4" stroke-linejoin="round"/></svg>`;
