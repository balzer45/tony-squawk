// Laptops with two graphics chips run a browser on the weaker one. On Linux with an NVIDIA chip and Google Chrome, the game gets a Chrome window of its own on the NVIDIA chip.
// Measured on an Intel UHD 630 with a GTX 1050 Ti under Wayland: only X11 with ANGLE on OpenGL and these three variables reaches the NVIDIA chip.
// The profile is the game's own, because a Chrome that is already open would take the page into its own process, on the chip it started with. It also keeps the finished shaders.
import { accessSync, constants, existsSync } from 'node:fs';
import path from 'node:path';

const CHIP = { __NV_PRIME_RENDER_OFFLOAD: '1', __GLX_VENDOR_LIBRARY_NAME: 'nvidia', __VK_LAYER_NV_optimus: 'NVIDIA_only' };
const runs = (f) => { try { accessSync(f, constants.X_OK); return true; } catch { return false; } };
/** { cmd, args, env } for that window, or null where the usual browser should open the game. TONY_BROWSER=default asks for the usual one. */
export function onNvidia(url, { platform = process.platform, env = process.env, has = runs, there = existsSync } = {}) {
  if (platform !== 'linux' || env.TONY_BROWSER === 'default' || !there('/proc/driver/nvidia/version')) return null;
  const dirs = ['/usr/bin', ...(env.PATH ?? '').split(':').filter((d) => d.startsWith('/'))], cmd = ['google-chrome-stable', 'google-chrome'].flatMap((n) => dirs.map((d) => path.posix.join(d, n))).find((f) => has(f)); if (!cmd) return null;
  const data = env.XDG_DATA_HOME?.startsWith('/') ? env.XDG_DATA_HOME : env.HOME ? path.posix.join(env.HOME, '.local', 'share') : null; if (!data) return null;
  return { cmd, args: [`--user-data-dir=${path.posix.join(data, 'tony-squawk-chrome')}`, '--no-first-run', '--no-default-browser-check', '--ozone-platform=x11', '--use-gl=angle', '--use-angle=gl', '--class=TonySquawk', `--app=${url}`], env: { ...env, ...CHIP } };
}
