// Small window preferences persisted in Electron's userData folder so BrowserWindow opens in the player's chosen fullscreen state from frame 1.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const PREFS_FILE = 'window-prefs.json';

/** Read the saved fullscreen preference (defaults to true to match the game's settings.full default). */
export function readFullPref(dir, fallback = true) {
  if (!dir) return fallback;
  try {
    const data = JSON.parse(readFileSync(path.join(dir, PREFS_FILE), 'utf8'));
    return typeof data?.full === 'boolean' ? data.full : fallback;
  } catch {
    return fallback;
  }
}

/** Atomically save the fullscreen preference so the next launch opens directly in the same mode. */
export function writeFullPref(dir, full) {
  if (!dir) return false;
  const file = path.join(dir, PREFS_FILE);
  const tmp = `${file}.new`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(tmp, JSON.stringify({ full: Boolean(full) }));
  renameSync(tmp, file);
  return true;
}
