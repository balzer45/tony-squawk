// Fetches one model file into the browser's own storage, checks it, and goes on where it stopped if the page was closed in between. Runs beside the game, so nothing stutters.
import { sha256 } from './sha256.js';
const folder = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('tony-squawk-ai', { create: true });
self.onmessage = async ({ data: { file, url, size, sha } }) => {
  let io = null, done = false; const dir = await folder().catch(() => null), part = `${file}.part`;
  try {
    if (!dir) throw new Error('This browser does not let the game keep files.');
    const h0 = await dir.getFileHandle(part, { create: true }); for (let i = 0; !io; i++) try { io = await h0.createSyncAccessHandle(); } catch (e) { if (i > 24) throw e; await new Promise((ok) => setTimeout(ok, 200)); }   // a download that was just stopped lets go of it a moment later
    const H = sha256(); let at = Math.min(io.getSize(), size), told = 0; const tell = (now) => { if (now || performance.now() - told > 200) { told = performance.now(); postMessage({ got: at }); } };
    /* What is there already counts too: read it back for the fingerprint. */
    const buf = new Uint8Array(4 << 20); for (let p = 0; p < at;) { const n = io.read(buf.subarray(0, Math.min(buf.length, at - p)), { at: p }); if (!n) { at = p; break; } H.update(buf.subarray(0, n)); p += n; } tell(true);
    let hash = H;
    for (let tries = 0; at < size;) {
      try {
        const r = await fetch(url, at ? { headers: { range: `bytes=${at}-` } } : {}); if (!r.ok || !r.body) throw Object.assign(new Error(`The download was refused (${r.status}).`), { final: r.status >= 400 && r.status < 500 && r.status !== 429 });
        if (at && r.status !== 206) { at = 0; io.truncate(0); hash = sha256(); }
        for (const rd = r.body.getReader(); ;) { const { value, done: end } = await rd.read(); if (end) break; if (at + value.length > size) throw Object.assign(new Error('The file that arrived is not the right one.'), { wrong: true }); let n = 0; while (n < value.length) { const k = io.write(value.subarray(n), { at: at + n }); if (!k) throw Object.assign(new Error('There is not enough room on the disk.'), { final: true }); n += k; } hash.update(value); at += value.length; tries = 0; tell(); }
      } catch (e) { if (e.final || e.wrong) throw e; if (e.name === 'QuotaExceededError') throw Object.assign(new Error('There is not enough room on the disk.'), { final: true }); if (++tries > 4) throw new Error('The download stopped. Is this device online?'); await new Promise((ok) => setTimeout(ok, 800 * 2 ** tries)); }
    }
    if (hash.hex() !== sha) throw Object.assign(new Error('The file that arrived is not the right one.'), { wrong: true });
    io.flush(); io.close(); io = null; const h = await dir.getFileHandle(part);
    if (h.move) await h.move(file); else { const from = await h.getFile(), to = await (await dir.getFileHandle(file, { create: true })).createSyncAccessHandle(); let p = 0; for (const rd = from.stream().getReader(); ;) { const { value, done: end } = await rd.read(); if (end) break; to.write(value, { at: p }); p += value.length; } to.flush(); to.close(); await dir.removeEntry(part); }
    done = true; postMessage({ got: size, done: true });
  } catch (e) { try { io?.close(); } catch { /* it is shut */ } if (e.wrong) await dir?.removeEntry(part).catch(() => {}); postMessage({ error: /^(The|There|This) /.test(e.message) ? e.message : 'The download stopped. Is this device online?' }); }
  finally { if (!done) try { io?.close(); } catch { /* it is shut */ } self.close(); }
};
