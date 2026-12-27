// Laptops with two graphics chips run a browser on the weaker one. On Linux this opens your usual browser on the NVIDIA chip instead. Your saves live in that browser, so it is never another one.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

/** What asks the system for the NVIDIA chip. */
export const CHIP = { __NV_PRIME_RENDER_OFFLOAD: '1', __GLX_VENDOR_LIBRARY_NAME: 'nvidia', __VK_LAYER_NV_optimus: 'NVIDIA_only' };
const KINDS = [[/google-chrome/, ['google-chrome-stable', 'google-chrome'], 'chrome'], [/chromium/, ['chromium', 'chromium-browser'], 'chrom'], [/brave/, ['brave-browser', 'brave'], 'brave'], [/edge/, ['microsoft-edge-stable', 'microsoft-edge'], 'msedge']];
/** name: the default browser as the system calls it. has: is this command here? [command, words before the address, name of its process], or null when it is not one we know how to ask. */
export function browserFor(name, has) { const K = KINDS.find(([re]) => re.test(name ?? '')), cmd = K?.[1].find(has); return cmd ? [cmd, ['--ozone-platform=x11', '--use-gl=angle', '--use-angle=gl'], K[2]] : null; }
/** For launch.mjs: how to open the game, and what to tell the player. */
export function onNvidia(url) {
  if (process.platform !== 'linux') return null; if (!existsSync('/proc/driver/nvidia/version')) return { say: 'No NVIDIA driver was found, so the game opens the usual way.' };
  let name = ''; try { name = execFileSync('xdg-settings', ['get', 'default-web-browser'], { encoding: 'utf8' }).trim(); } catch { /* unknown */ }
  const B = browserFor(name, (c) => spawnSync('sh', ['-c', `command -v ${c}`]).status === 0); if (!B) return { say: `This works with Chrome, Chromium, Brave and Edge. Your usual browser is ${name || 'unknown'}, so the game opens the usual way.` };
  if (spawnSync('pgrep', ['-x', '-u', String(process.getuid()), `${B[2]}.*`]).status === 0) return { shut: true, say: 'Please close your browser completely first, then start this again. A browser that is already open stays on the chip it started with.' };
  return { run: [B[0], [...B[1], url]], env: CHIP };
}
