// Dependency-free server: the game's files for this computer, and, only while someone is hosting, a LAN game for the others in the house.
// Nothing outside this computer can connect until "Host a LAN game" is pressed. QUIT_IDLE: stop after this many hours without a visitor.
import http from 'node:http';
import { existsSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createLan } from './lan-server.mjs';
import { createSaves, serveSaves } from './saves.mjs';
import { OFF } from './update.mjs';
import { createStudio, serveStudio } from './voxforge.mjs';
import { createTalker, serveTalker } from './talker.mjs';
const root = import.meta.dirname, port = Number(process.env.PORT) || 5178;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let seen = Date.now(); const idle = Number(process.env.QUIT_IDLE); if (idle > 0) setInterval(() => { if (!busy() && Date.now() - seen > idle * 36e5) process.exit(0); }, 60000).unref();
/** guest: a visitor from the network, who gets the game itself and nothing else in the folder. */
const files = (guest) => async (req, res) => {
  seen = Date.now();
  try {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (guest && !(rel === '/' || rel === '/index.html' || /^\/(src|data|node_modules\/three)\//.test(rel))) throw new Error('not part of the game');
    const file = path.join(root, rel === '/' ? 'index.html' : rel);
    if (!file.startsWith(root + path.sep) || (guest && !['index.html', 'src', 'data', path.join('node_modules', 'three')].some((d) => file === path.join(root, d) || file.startsWith(path.join(root, d) + path.sep)))) throw new Error('outside the game');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }).end(body);
  } catch { res.writeHead(404).end('Not found'); }
};
const lan = createLan({ files: files(true), port: Number(process.env.LAN_PORT) || port + 10, bind: process.env.LAN_BIND || '0.0.0.0', log: console.log });
/** Phones as buzzers: a door of its own that has one small page and nothing else. */
const PHONE = "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src ws:; img-src data:";
const page = async (req, res) => { seen = Date.now(); if (req.method !== 'GET' || !/^\/(\?|$)/.test(req.url)) return res.writeHead(404).end('Not found'); try { res.writeHead(200, { 'content-type': types['.html'], 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': PHONE }).end(await readFile(path.join(root, 'phone.html'))); } catch { res.end(); } };
const phones = createLan({ files: page, port: Number(process.env.PHONE_PORT) || port + 20, bind: process.env.LAN_BIND || '0.0.0.0', log: () => {}, base: '/phones', most: 24, plain: true }), busy = () => lan.open || phones.open;
/** Which server this is, so the launcher can swap an outdated one after an update, or one left behind when the folder was moved. It only stops when asked by a program on this computer, never by a web page, and never during a LAN game. */
const made = [...['server.mjs', 'lan-server.mjs'].map((f) => Math.round(statSync(path.join(root, f)).mtimeMs)), statSync(root).ino].join('.');
const about = (req, res) => { const quit = req.method === 'POST' && req.headers['x-tony-squawk'] === 'quit' && !req.headers.origin && !busy(); res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify({ made, busy: !!busy() }), () => { if (quit) process.exit(0); }); };
/** The Automatic updates switch in Options. Only the game's own page on this computer can turn it. */
const updates = (req, res) => { const want = req.headers['x-tony-squawk'], file = path.join(root, OFF); try { if (req.method === 'POST' && want === 'updates-off') writeFileSync(file, 'Automatic updates are off. Turn them on in Options, or delete this file.\n'); else if (req.method === 'POST' && want === 'updates-on') rmSync(file, { force: true }); } catch { /* a folder nobody may write to */ } res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify({ on: !existsSync(file) })); };
/** Quit game on the home menu: the page has saved, and nothing needs to keep running behind it. Only the game's own page on this computer, and never during a LAN game. */
const quit = (req, res) => { const own = req.method === 'POST' && req.headers['x-tony-squawk'] === 'bye' && ['localhost', '127.0.0.1'].includes((req.headers.host ?? '').replace(/:\d+$/, '')), ok = own && !lan.open; res.writeHead(own ? 200 : 403, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify({ bye: ok }), () => { if (ok) setTimeout(() => process.exit(0), 200); }); };
/** The voice studio, if this computer has one. It goes when the game goes. */
const studio = createStudio(root), talker = createTalker(); process.on('exit', () => { studio.stop(); talker.sleep(); }); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(0));
const saves = createSaves(), server = http.createServer((req, res) => (req.url === '/about' ? about(req, res) : req.url === '/updates' ? updates(req, res) : req.url === '/quit' ? quit(req, res) : req.url === '/voice' ? serveStudio(req, res, studio) : req.url === '/chat' ? serveTalker(req, res, talker) : /^\/saves(\/court|\/asked)?(\?|$)/.test(req.url) ? serveSaves(req, res, saves) : req.url.startsWith('/phones/') ? phones.control(req, res) : req.url.startsWith('/lan/') ? lan.control(req, res) : files(false)(req, res)));
server.on('upgrade', (req, socket) => (req.url.startsWith('/phones/') ? phones : lan).host(req, socket));
server.listen(port, process.env.HOST || '127.0.0.1', () => console.log(`Tony Squawk: http://localhost:${port}`));
