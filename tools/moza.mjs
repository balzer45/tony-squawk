// Fetches Moza's official SDK and koffi into runtime/moza, only for the Windows desktop app, only when force feedback is first asked for.
// Both are checked against a pinned fingerprint before anything is used. Nothing is installed anywhere else, and PXN and other wheels never need this.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
export const SDK = { url: 'https://cdn.gudsen.vip/simulation_game/rs21repository/installer/MOZA_SDK.zip', sha256: '05beefab93d53a7f7a12b4404acf06398edf86d09c673198b976fa769769512a' };   // MOZA SDK 1.0.1.8, from Moza's own SDK page
export const KOFFI = { url: 'https://registry.npmjs.org/koffi/-/koffi-3.5.1.tgz', sha512: 'pCmXjnf0KQWd0b6mUwQiN0Rgf5DBqKiCDHa/zxNDFuQIOTg42GZPSXNohER/kvwZNFKxLXmFZz4Frv74VsYOkg==' };
export const DLLS = ['MOZA_API_C.dll', 'MOZA_SDK.dll'];
export const NATIVE = { url: 'https://registry.npmjs.org/@koromix/koffi-win32-x64/-/koffi-win32-x64-3.5.1.tgz', sha512: 'bQum9wgEKRQKlMSRdbt2AMFO14SJLgOqKiJUdoQLwQXu1Qx9nbj8lAVezayDk68ZbSSI+CyXLQYp0PD2OI06yg==' };   // koffi's Windows x64 native part; the main koffi package contains only the loader
const NATIVE_AT = 'build/koffi/win32_x64/koffi.node';
export const sha256 = (b) => createHash('sha256').update(b).digest('hex');
export const sha512 = (b) => createHash('sha512').update(b).digest('base64');
export const mozaDir = (root = ROOT) => path.join(root, 'runtime', 'moza');
export function mozaReady(root = ROOT) { const d = mozaDir(root); return DLLS.every((f) => existsSync(path.join(d, f))) && existsSync(path.join(d, 'node_modules', 'koffi', 'index.js')) && existsSync(path.join(d, 'node_modules', 'koffi', NATIVE_AT)); }
/** Reads a download body to the end, telling how much has arrived. Chunks from fetch are Uint8Array, not Buffer. */
export async function collect(body, total, on) { const parts = []; let done = 0; for await (const chunk of body) { parts.push(Buffer.from(chunk)); done += chunk.length; on?.(done, total || done); } return Buffer.concat(parts, done); }
async function get(url, ms = 600000, on = null) { const r = await fetch(url, { signal: AbortSignal.timeout(ms) }); if (!r.ok) throw new Error(`${r.status} for ${url}`); return collect(r.body, Number(r.headers.get('content-length')) || 0, on); }

/** Downloads and checks both. Returns the folder the DLLs live in. */
export async function ensureMoza(root = ROOT, { say = console.log, progress = () => {} } = {}) {
  if (mozaReady(root)) return mozaDir(root);
  if (process.platform !== 'win32') throw new Error('Moza SDK support is for the Windows app.');
  const work = path.join(root, 'runtime', `moza-${process.pid}`); rmSync(work, { recursive: true, force: true }); mkdirSync(work, { recursive: true });
  try {
    say("Getting Moza's own wheel support, once. About 60 MB."); progress({ label: "Downloading Moza's support", done: 0, total: 0 });
    const zip = await get(SDK.url, 600000, (done, total) => progress({ label: "Downloading Moza's support", done, total })); if (sha256(zip) !== SDK.sha256) throw new Error('The Moza SDK download did not match the checked copy. Nothing was installed.');
    const pack = path.join(work, 'sdk.zip'); writeFileSync(pack, zip);
    mkdirSync(path.join(work, 'sdk'), { recursive: true }); execFileSync('tar', ['-xf', pack, '-C', path.join(work, 'sdk')], { stdio: 'ignore', windowsHide: true });   /* tar unpacks zip in seconds where PowerShell 5.1 takes minutes */
    progress({ label: 'Unpacking Moza support', done: 0, total: 0 });
    const from = path.join(work, 'sdk', 'MOZA_SDK', 'SDK_CSharp', 'x64'); for (const f of DLLS) { if (!existsSync(path.join(from, f))) throw new Error(`The Moza SDK has no ${f}.`); }
    progress({ label: 'Downloading the wheel bridge', done: 0, total: 0 });
    const tar = await get(KOFFI.url, 120000, (done, total) => progress({ label: 'Downloading the wheel bridge', done, total })); if (sha512(tar) !== KOFFI.sha512) throw new Error('The koffi download did not match. Nothing was installed.');
    writeFileSync(path.join(work, 'koffi.tgz'), tar); mkdirSync(path.join(work, 'koffi'), { recursive: true });
    execFileSync('tar', ['-xzf', path.join(work, 'koffi.tgz'), '-C', path.join(work, 'koffi')], { stdio: 'ignore', windowsHide: true });
    const native = await get(NATIVE.url, 120000, (done, total) => progress({ label: 'Downloading the wheel bridge', done, total })); if (sha512(native) !== NATIVE.sha512) throw new Error('The koffi Windows part did not match. Nothing was installed.');
    writeFileSync(path.join(work, 'native.tgz'), native); mkdirSync(path.join(work, 'native'), { recursive: true }); execFileSync('tar', ['-xzf', path.join(work, 'native.tgz'), '-C', path.join(work, 'native')], { stdio: 'ignore', windowsHide: true });
    const bin = path.join(work, 'native', 'package', 'win32_x64', 'koffi.node'); if (!existsSync(bin)) throw new Error('The koffi Windows part has no native module.'); mkdirSync(path.join(work, 'koffi', 'package', 'build', 'koffi', 'win32_x64'), { recursive: true }); renameSync(bin, path.join(work, 'koffi', 'package', NATIVE_AT));
    const to = mozaDir(root); rmSync(to, { recursive: true, force: true }); mkdirSync(path.dirname(to), { recursive: true });
    for (const f of DLLS) copyFileSync(path.join(from, f), path.join(work, f));
    mkdirSync(path.join(work, 'node_modules'), { recursive: true }); renameSync(path.join(work, 'koffi', 'package'), path.join(work, 'node_modules', 'koffi'));
    renameSync(work, to); return to;
  } finally { rmSync(work, { recursive: true, force: true }); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) console.log(await ensureMoza(ROOT, { progress: (p) => { if (p.total > 0) process.stdout.write(`\r${p.label}: ${Math.round(100 * p.done / p.total)}%   `); else if (p.label) process.stdout.write(`\r${p.label}...   `); } }));
