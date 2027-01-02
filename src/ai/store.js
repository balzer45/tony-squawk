// The models a player has fetched, kept in the browser's own storage (the origin private file system). A file under its real name is whole and checked; one that is not finished ends in .part.
const folder = async (make = false) => (await navigator.storage.getDirectory()).getDirectoryHandle('tony-squawk-ai', { create: make });
export const store = {
  /** The file, or null if it is not here or not whole. */
  async file(m) { try { const f = await (await (await folder()).getFileHandle(m.file)).getFile(); return f.size === m.size ? f : null; } catch { return null; } },
  async remove(...list) { try { const d = await folder(); for (const m of list) for (const n of [m.file, `${m.file}.part`]) for (let i = 0; i < 15; i++) try { await d.removeEntry(n); break; } catch (e) { if (e.name === 'NotFoundError') break; await new Promise((ok) => setTimeout(ok, 200)); } } catch { /* nothing was kept */ } },
  /** Is there room? Browsers give a guess. */
  async room(bytes) { try { const { quota, usage } = await navigator.storage.estimate(); return quota - usage > bytes * 1.05; } catch { return true; } },
  /** Fetches one. got(bytes) as it comes in. Returns { done: a promise, stop() }. What has arrived stays for the next try. */
  get(m, got = () => {}) {
    let w = null, no; const done = (async () => {
      if (!await store.room(m.size)) throw new Error('There is not enough room on the disk.'); navigator.storage.persist?.().catch(() => {});   /* asks the browser not to clear it away by itself */
      await new Promise((ok, bad) => { no = bad; w = new Worker(new URL('./getWorker.js', import.meta.url), { type: 'module' }); w.onerror = () => bad(new Error('The download could not start.')); w.onmessage = ({ data }) => { if (data.error) bad(new Error(data.error)); else { got(data.got); if (data.done) ok(); } }; w.postMessage({ file: m.file, url: m.url, size: m.size, sha: m.sha }); });
    })().finally(() => w?.terminate());
    return { done, stop() { w?.terminate(); no?.(Object.assign(new Error(''), { stopped: true })); } };
  },
};
