// The LAN side of the server: a relay between the hosting game and the games that join it. It knows nothing about racing.
// The host's page talks to it on this computer only. Guests reach a second port, which exists only while a game is being hosted.
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import os from 'node:os';
import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto';

const MAGIC = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11', MAX = 1 << 22, GUESTS = 7;
const local = (h = '') => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(h);
/** Private addresses other computers in the house can use, best guess first. 100.64 to 100.127: Tailscale, for friends in another house. */
export const addresses = () => Object.entries(os.networkInterfaces()).flatMap(([name, list]) => list.filter((a) => a.family === 'IPv4' && !a.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(a.address)).map((a) => ({ a: a.address, rank: (a.address.startsWith('169.254') ? 9 : 0) + (/^(utun|tun|tap|docker|veth|bridge|vmnet|vEthernet)/i.test(name) ? 5 : 0) }))).sort((x, y) => x.rank - y.rank).map((x) => x.a);

// ---------- a small WebSocket: text messages only
export function accept(req, socket) {
  const key = req.headers['sec-websocket-key']; if (!key || !/websocket/i.test(req.headers.upgrade ?? '')) { socket.destroy(); return null; }
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(key + MAGIC).digest('base64')}\r\n\r\n`); socket.setNoDelay(true); socket.setTimeout(0);
  let buf = Buffer.alloc(0), parts = [], size = 0, dead = false; const ws = { onText: () => {}, onClose: () => {}, get backlog() { return socket.writableLength; } };
  const end = () => { if (dead) return; dead = true; socket.destroy(); ws.onClose(); };
  const frame = (op, body) => { const n = body.length, h = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : (() => { const b = Buffer.alloc(10); b[0] = 0x80 | op; b[1] = 127; b.writeBigUInt64BE(BigInt(n), 2); return b; })(); if (!dead) socket.write(Buffer.concat([h, body])); };
  ws.send = (text) => frame(1, Buffer.from(text)); ws.close = () => { frame(8, Buffer.alloc(0)); end(); }; ws.ping = () => frame(9, Buffer.alloc(0)); ws.heard = Date.now();
  socket.on('data', (d) => {
    ws.heard = Date.now(); buf = buf.length ? Buffer.concat([buf, d]) : d;
    for (;;) {
      if (buf.length < 2) return; const op = buf[0] & 15, fin = buf[0] & 128, masked = buf[1] & 128; let n = buf[1] & 127, at = 2;
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); at = 4; } else if (n === 127) { if (buf.length < 10) return; n = Number(buf.readBigUInt64BE(2)); at = 10; }
      if (!masked || n > MAX || size > MAX) return end(); if (buf.length < at + 4 + n) return; const m = buf.subarray(at, at + 4), body = Buffer.from(buf.subarray(at + 4, at + 4 + n)); for (let i = 0; i < n; i++) body[i] ^= m[i & 3]; buf = buf.subarray(at + 4 + n);
      if (op === 8) return end(); if (op === 9) { frame(10, body); continue; } if (op === 10) continue; parts.push(body); size += n; if (fin) { const all = Buffer.concat(parts).toString(); parts = []; size = 0; ws.onText(all); }
    }
  });
  socket.on('error', end); socket.on('close', end); return ws;
}

// ---------- a certificate made on the spot. Browsers only hand controllers to secure pages, so guests need https.
const der = (tag, ...p) => { const b = Buffer.concat(p.map((x) => (Buffer.isBuffer(x) ? x : Buffer.from(x)))), n = b.length, l = n < 128 ? [n] : n < 256 ? [129, n] : [130, n >> 8, n & 255]; return Buffer.concat([Buffer.from([tag, ...l]), b]); };
export function makeCert(ips) {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }), seq = (...p) => der(0x30, ...p), oid = (...b) => der(6, b), alg = seq(oid(0x2a, 0x86, 0x48, 0xce, 0x3d, 4, 3, 2));
  const name = seq(der(0x31, seq(oid(0x55, 4, 3), der(0x0c, 'Tony Squawk LAN game')))), time = (ms) => der(0x17, new Date(Date.now() + ms).toISOString().replace(/^..|[-:T]|\.\d+/g, '')), day = 864e5;
  const serial = randomBytes(12); serial[0] = (serial[0] & 0x7f) | 1; const alt = seq(...ips.map((ip) => der(0x87, ip.split('.').map(Number))), der(0x82, 'localhost'));
  const ext = der(0xa3, seq(seq(oid(0x55, 0x1d, 0x11), der(4, alt)), seq(oid(0x55, 0x1d, 0x25), der(4, seq(oid(0x2b, 6, 1, 5, 5, 7, 3, 1))))));
  const body = seq(der(0xa0, der(2, [2])), der(2, serial), alg, name, seq(time(-day), time(30 * day)), name, publicKey.export({ type: 'spki', format: 'der' }), ext), cert = seq(body, alg, der(3, [0], sign('sha256', body, privateKey)));
  return { key: privateKey.export({ type: 'pkcs8', format: 'pem' }), cert: `-----BEGIN CERTIFICATE-----\n${cert.toString('base64').match(/.{1,64}/g).join('\n')}\n-----END CERTIFICATE-----\n` };
}

// ---------- the relay
/** base: where the hosting page asks for it. most: how many may come in. plain: http only, for phones, which would otherwise stop at a warning about the certificate. */
export function createLan({ files, port, bind = '0.0.0.0', log = () => {}, base = '/lan', most = GUESTS, plain: bare = false }) {
  let door = null, boss = null, token = null, next = 1; const guests = new Map();
  const drop = (id) => { const g = guests.get(id); if (g) { guests.delete(id); g.close(); boss?.send(`{"left":${id}}`); } };
  const shut = () => { for (const g of [...guests.values()]) g.close(); guests.clear(); if (door) { door.close(); for (const s of door.socks) s.destroy(); door = null; log('LAN game closed. Only this computer can reach the game now.'); } token = null; };
  setInterval(() => { for (const [id, g] of guests) { if (Date.now() - g.heard > 20000) drop(id); else g.ping(); } if (boss) { if (Date.now() - boss.heard > 60000) boss.close(); else boss.ping(); } }, 5000).unref();
  /** Guests come from another computer, or from a copy of the game on their own: both are fine, a random website is not. */
  const guest = (req, socket) => {
    const from = req.headers.origin ? new URL(req.headers.origin).host : ''; if (req.url !== '/join' || !(from === req.headers.host || local(from)) || !boss || guests.size >= most) return socket.destroy();
    const ws = accept(req, socket); if (!ws) return; const id = next++; guests.set(id, ws); ws.onText = (t) => { if (t.length < 65536) boss?.send(`${id}|${t}`); }; ws.onClose = () => { if (guests.delete(id)) boss?.send(`{"left":${id}}`); }; boss.send(`{"came":${id}}`);
  };
  /** One port speaks both http and https: the first byte tells which. */
  function open(at = port, tries = 8) {
    const secure = bare ? null : https.createServer(makeCert(addresses()), files), plain = http.createServer(files); for (const s of [secure, plain]) s?.on('upgrade', guest); secure?.on('tlsClientError', () => {});
    const d = net.createServer((s) => { d.socks.add(s); s.on('close', () => d.socks.delete(s)); s.on('error', () => {}); s.once('data', (b) => { if (b[0] === 22 && bare) return s.destroy(); s.pause(); s.unshift(b); (b[0] === 22 ? secure : plain).emit('connection', s); process.nextTick(() => s.resume()); }); }); d.socks = new Set();
    return new Promise((ok, no) => { d.once('error', (e) => (tries > 0 && e.code === 'EADDRINUSE' ? open(at + 1, tries - 1).then(ok, no) : no(e))); d.listen(at, bind, () => { door = d; door.at = at; log(`LAN game open on port ${at}`); ok(at); }); });
  }
  return {
    get open() { return !!door; },
    /** Only a page served from this computer may open or close the door; the header keeps other websites from asking. */
    async control(req, res) {
      const say = (code, body) => res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(body)); if (req.method !== 'POST' || !local(req.headers.host) || req.headers['x-tony-squawk'] !== 'lan' || (req.headers.origin && !local(new URL(req.headers.origin).host))) return say(403, { error: 'Only the game on this computer can do that.' });
      if (req.url === `${base}/close`) { shut(); boss?.close(); boss = null; return say(200, {}); } if (req.url !== `${base}/open`) return say(404, {});
      if (boss) return say(409, { error: bare ? 'Phones have already joined the game in another tab on this computer.' : 'A LAN game is already open in another tab on this computer.' });
      try { if (!door) await open(); token = randomBytes(12).toString('hex'); say(200, { token, port: door.at, addresses: addresses(), name: os.hostname().replace(/\.local$/, '') }); setTimeout(() => { if (!boss) shut(); }, 10000).unref(); } catch (e) { say(500, { error: `Could not open the network port: ${e.message}` }); }
    },
    /** The hosting page. "*|text" goes to everyone, "3|text" to guest 3, "x3|" shows guest 3 the door. */
    host(req, socket) {
      if (!token || req.url !== `${base}/host?${token}` || !local(req.headers.host) || boss) return socket.destroy(); const ws = accept(req, socket); if (!ws) return; boss = ws; token = null;
      ws.onText = (t) => { const i = t.indexOf('|'), to = t.slice(0, i), body = t.slice(i + 1); if (to === '*') for (const g of guests.values()) g.send(body); else if (to[0] === 'x') drop(+to.slice(1)); else guests.get(+to)?.send(body); };
      ws.onClose = () => { if (boss === ws) { boss = null; shut(); } };
    },
  };
}
