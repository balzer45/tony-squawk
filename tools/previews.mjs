// Saves the menu pictures that test/gfx-previews.js takes. Only this computer can reach it, and only names of pictures are accepted.
import http from 'node:http';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../data/previews/', import.meta.url)); await mkdir(dir, { recursive: true }); let nap;
const server = http.createServer((req, res) => {
  const name = req.url.slice(1); if (req.method !== 'POST' || !/^[a-z]+-[A-Za-z0-9]+$/.test(name)) return res.writeHead(404).end(); const parts = []; let n = 0;
  req.on('data', (d) => { if ((n += d.length) > 1e6) req.destroy(); else parts.push(d); }).on('end', async () => { await writeFile(`${dir}${name}.webp`, Buffer.concat(parts)); console.log(name, n); res.writeHead(204).end(); rest(); });
}), rest = () => { clearTimeout(nap); nap = setTimeout(() => process.exit(0), 600000); };
server.listen(5190, '127.0.0.1', rest);
