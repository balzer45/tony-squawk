// Native CSV open and save dialogs for Mingo Kingdom custom trivia packs.
// Kept pure enough to unit-test in Node without Electron, while handling macOS fullscreen sheets and permission errors safely.
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const MAX_CSV_BYTES = 5 * 1024 * 1024;
export const DEFAULT_TEMPLATE_NAME = 'mingo-kingdom-template.csv';

/** Returns a safe parent BrowserWindow for native dialogs, omitting it when destroyed or in macOS fullscreen (where sheets can hide or fail). */
export function dialogParent(win, platform = process.platform) {
  if (!win || win.isDestroyed?.()) return undefined;
  if (platform === 'darwin' && (win.isFullScreen?.() || win.isSimpleFullScreen?.())) return undefined;
  return win;
}

/** Sanitizes a suggested CSV filename down to a safe basename ending in .csv. */
export function safeCsvName(name) {
  const base = path.basename(String(name ?? '').trim()).replace(/[\x00-\x1f<>:"/\\|?*]+/g, '');
  if (!base || base === '.' || base === '..') return DEFAULT_TEMPLATE_NAME;
  return base.toLowerCase().endsWith('.csv') ? base : `${base}.csv`;
}

/** Turns low-level fs/dialog errors into clear player-facing messages, including macOS Files & Folders permission guidance. */
export function formatDialogError(action, err, platform = process.platform) {
  const code = err?.code;
  if (code === 'EPERM' || code === 'EACCES') {
    return platform === 'darwin'
      ? 'macOS blocked access to that folder. Allow Tony Squawk under System Settings -> Privacy & Security -> Files & Folders, or choose another folder.'
      : `Permission denied while ${action} that file. Try another folder.`;
  }
  const msg = err?.message || String(err || 'unknown error');
  return `Could not ${action === 'opening' ? 'open CSV file' : 'save CSV template'}: ${msg}`;
}

/** Opens a native file chooser for a Mingo Kingdom trivia CSV and returns { name, text }, { canceled: true }, or { error }. */
export async function pickCsvDialog({ dialog, win, platform = process.platform, fs = { statSync, readFileSync }, log = null } = {}) {
  try {
    const parent = dialogParent(win, platform);
    const opts = {
      title: 'Choose a Mingo Kingdom trivia CSV',
      filters: [{ name: 'Trivia CSV', extensions: ['csv', 'tsv', 'txt'] }, { name: 'All files', extensions: ['*'] }],
      properties: ['openFile'],
    };
    const r = parent ? await dialog.showOpenDialog(parent, opts) : await dialog.showOpenDialog(opts);
    if (!r || r.canceled || !r.filePaths?.[0]) return { canceled: true };
    const p = r.filePaths[0];
    if (fs.statSync(p).size > MAX_CSV_BYTES) return { error: 'That file is larger than 5 MB.' };
    return { name: path.basename(p), text: fs.readFileSync(p, 'utf8') };
  } catch (e) {
    log?.(`pickCSV failed: ${e?.code ? `${e.code} ` : ''}${e?.message || e}`);
    return { error: formatDialogError('opening', e, platform) };
  }
}

/** Opens a native Save dialog for the Mingo Kingdom CSV template and writes UTF-8 text. Returns { saved: true, name }, { canceled: true }, or { error }. */
export async function saveCsvDialog({ dialog, win, text, name = DEFAULT_TEMPLATE_NAME, platform = process.platform, fs = { writeFileSync }, log = null } = {}) {
  if (typeof text !== 'string' || !text.length) return { error: 'Could not save CSV template: template data is empty.' };
  if (Buffer.byteLength(text, 'utf8') > MAX_CSV_BYTES) return { error: 'Could not save CSV template: file is larger than 5 MB.' };
  try {
    const parent = dialogParent(win, platform);
    const opts = {
      title: 'Save Mingo Kingdom trivia template',
      defaultPath: safeCsvName(name),
      filters: [{ name: 'Trivia CSV', extensions: ['csv'] }],
    };
    const r = parent ? await dialog.showSaveDialog(parent, opts) : await dialog.showSaveDialog(opts);
    if (!r || r.canceled || !r.filePath) return { canceled: true };
    fs.writeFileSync(r.filePath, text, 'utf8');
    return { saved: true, name: path.basename(r.filePath) };
  } catch (e) {
    log?.(`saveCSV failed: ${e?.code ? `${e.code} ` : ''}${e?.message || e}`);
    return { error: formatDialogError('saving', e, platform) };
  }
}
