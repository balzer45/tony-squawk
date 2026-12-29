// Tony Squawk Cloud Sync — Cloudflare Worker + D1 (free tier, zero dependencies).
// Handles username/password accounts (PBKDF2-SHA256) and cross-device save + mobile LAN profile sync.

const MAX_BODY = 4 * 1024 * 1024; // 4 MB safety cap per sync payload
const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const USERNAME_RE = /^[a-zA-Z0-9._-]{3,24}$/;

const enc = new TextEncoder();

function corsHeaders(req) {
  return {
    'access-control-allow-origin': req.headers.get('origin') || '*',
    'access-control-allow-methods': 'GET, POST, PUT, OPTIONS',
    'access-control-allow-headers': 'content-type, authorization',
    'access-control-max-age': '86400',
    'cache-control': 'no-store',
  };
}

function json(req, status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...corsHeaders(req) },
  });
}

function b64uEncode(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64uDecode(str) {
  const pad = '='.repeat((4 - (str.length % 4)) % 4);
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function hashPassword(password, saltBytes) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
    key,
    256,
  );
  return new Uint8Array(bits);
}

async function signToken(payload, secret) {
  const data = b64uEncode(enc.encode(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
  return `${data}.${b64uEncode(sig)}`;
}

async function verifyToken(token, secret) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [data, sigStr] = token.split('.');
  if (!data || !sigStr) return null;
  try {
    const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const expected = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
    const actual = b64uDecode(sigStr);
    if (!timingSafeEqual(expected, actual)) return null;
    const payload = JSON.parse(new TextDecoder().decode(b64uDecode(data)));
    if (!payload?.uid || !payload?.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

async function readJson(req) {
  const text = await req.text();
  if (text.length > MAX_BODY) throw Object.assign(new Error('Payload too large'), { status: 413 });
  try {
    return JSON.parse(text || '{}');
  } catch {
    throw Object.assign(new Error('Invalid JSON'), { status: 400 });
  }
}

async function requireUser(req, env) {
  const auth = req.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const payload = await verifyToken(token, env.TOKEN_SECRET || 'dev-insecure-secret-change-me');
  if (!payload) return null;
  return payload;
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(req) });
    const url = new URL(req.url);
    const p = url.pathname.replace(/\/+$/, '') || '/';
    const secret = env.TOKEN_SECRET || 'dev-insecure-secret-change-me';

    try {
      if (req.method === 'GET' && (p === '/' || p === '/health')) {
        return json(req, 200, { ok: true, service: 'tony-squawk-cloud' });
      }

      if (req.method === 'POST' && p === '/auth/register') {
        const body = await readJson(req);
        const rawName = String(body.username || '').trim();
        const password = String(body.password || '');
        if (!USERNAME_RE.test(rawName)) {
          return json(req, 400, { error: 'Username must be 3-24 characters (letters, numbers, ., _, -).' });
        }
        if (password.length < 6 || password.length > 128) {
          return json(req, 400, { error: 'Password must be at least 6 characters.' });
        }
        const norm = rawName.toLowerCase();
        const existing = await env.DB.prepare('SELECT id FROM users WHERE username = ?').bind(norm).first();
        if (existing) return json(req, 409, { error: 'That username is already taken.' });

        const salt = crypto.getRandomValues(new Uint8Array(16));
        const hash = await hashPassword(password, salt);
        const now = Date.now();
        const res = await env.DB.prepare(
          'INSERT INTO users (username, display_name, salt, password_hash, created_at) VALUES (?, ?, ?, ?, ?)',
        ).bind(norm, rawName, b64uEncode(salt), b64uEncode(hash), now).run();
        const uid = res?.meta?.last_row_id ?? (await env.DB.prepare('SELECT id FROM users WHERE username = ?').bind(norm).first())?.id;
        await env.DB.prepare(
          'INSERT OR IGNORE INTO user_saves (user_id, saves_json, phone_profile_json, updated_at) VALUES (?, ?, ?, ?)',
        ).bind(uid, '{}', '{}', 0).run();

        const token = await signToken({ uid, u: rawName, exp: now + TOKEN_TTL_MS }, secret);
        return json(req, 201, { token, username: rawName });
      }

      if (req.method === 'POST' && p === '/auth/login') {
        const body = await readJson(req);
        const norm = String(body.username || '').trim().toLowerCase();
        const password = String(body.password || '');
        if (!norm || !password) return json(req, 400, { error: 'Enter both a username and password.' });

        const user = await env.DB.prepare(
          'SELECT id, display_name, salt, password_hash FROM users WHERE username = ?',
        ).bind(norm).first();
        if (!user) return json(req, 401, { error: 'Incorrect username or password.' });

        const hash = await hashPassword(password, b64uDecode(user.salt));
        if (!timingSafeEqual(hash, b64uDecode(user.password_hash))) {
          return json(req, 401, { error: 'Incorrect username or password.' });
        }
        const token = await signToken({ uid: user.id, u: user.display_name, exp: Date.now() + TOKEN_TTL_MS }, secret);
        return json(req, 200, { token, username: user.display_name });
      }

      if (req.method === 'GET' && p === '/auth/me') {
        const me = await requireUser(req, env);
        if (!me) return json(req, 401, { error: 'Not signed in.' });
        return json(req, 200, { username: me.u });
      }

      if (req.method === 'GET' && p === '/sync') {
        const me = await requireUser(req, env);
        if (!me) return json(req, 401, { error: 'Not signed in.' });
        const row = await env.DB.prepare(
          'SELECT saves_json, phone_profile_json, updated_at FROM user_saves WHERE user_id = ?',
        ).bind(me.uid).first();
        return json(req, 200, {
          username: me.u,
          saves: row?.saves_json ? JSON.parse(row.saves_json) : {},
          phoneProfile: row?.phone_profile_json ? JSON.parse(row.phone_profile_json) : {},
          updatedAt: row?.updated_at ?? 0,
        });
      }

      if (req.method === 'PUT' && p === '/sync') {
        const me = await requireUser(req, env);
        if (!me) return json(req, 401, { error: 'Not signed in.' });
        const body = await readJson(req);
        const row = await env.DB.prepare(
          'SELECT saves_json, phone_profile_json, updated_at FROM user_saves WHERE user_id = ?',
        ).bind(me.uid).first();

        const nextSaves = body.saves && typeof body.saves === 'object' ? JSON.stringify(body.saves) : (row?.saves_json || '{}');
        const nextPhone = body.phoneProfile && typeof body.phoneProfile === 'object' ? JSON.stringify(body.phoneProfile) : (row?.phone_profile_json || '{}');
        const updatedAt = Math.max(Number(body.updatedAt) || Date.now(), Number(row?.updated_at) || 0);

        await env.DB.prepare(
          'INSERT INTO user_saves (user_id, saves_json, phone_profile_json, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET saves_json = excluded.saves_json, phone_profile_json = excluded.phone_profile_json, updated_at = excluded.updated_at',
        ).bind(me.uid, nextSaves, nextPhone, updatedAt).run();
        return json(req, 200, { ok: true, updatedAt });
      }

      return json(req, 404, { error: 'Not found' });
    } catch (e) {
      return json(req, e?.status || 500, { error: e?.message || 'Server error' });
    }
  },
};
