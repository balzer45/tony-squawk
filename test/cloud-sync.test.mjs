// Tests for Cloudflare Workers + D1 Cloud Sync backend (cloud/worker.js) and client (src/net/cloudSync.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../cloud/worker.js';
import { createCloudSync } from '../src/net/cloudSync.js';
import { SaveStore, newSave } from '../src/game/Save.js';

function makeMockD1() {
  let nextId = 1;
  const users = new Map(); // normUsername -> row
  const saves = new Map(); // uid -> row
  return {
    prepare(sql) {
      let args = [];
      const stmt = {
        bind(...a) { args = a; return stmt; },
        async first() {
          if (/SELECT id FROM users WHERE username/i.test(sql)) {
            const u = users.get(args[0]);
            return u ? { id: u.id } : null;
          }
          if (/SELECT id, display_name, salt, password_hash FROM users/i.test(sql)) {
            const u = users.get(args[0]);
            return u ? { id: u.id, display_name: u.display_name, salt: u.salt, password_hash: u.password_hash } : null;
          }
          if (/SELECT saves_json, phone_profile_json, updated_at FROM user_saves/i.test(sql)) {
            return saves.get(args[0]) || null;
          }
          return null;
        },
        async run() {
          if (/INSERT INTO users/i.test(sql)) {
            const id = nextId++;
            users.set(args[0], { id, username: args[0], display_name: args[1], salt: args[2], password_hash: args[3], created_at: args[4] });
            return { meta: { last_row_id: id } };
          }
          if (/INSERT OR IGNORE INTO user_saves/i.test(sql)) {
            if (!saves.has(args[0])) saves.set(args[0], { user_id: args[0], saves_json: args[1], phone_profile_json: args[2], updated_at: args[3] });
            return { meta: {} };
          }
          if (/INSERT INTO user_saves/i.test(sql)) {
            saves.set(args[0], { user_id: args[0], saves_json: args[1], phone_profile_json: args[2], updated_at: args[3] });
            return { meta: {} };
          }
          return { meta: {} };
        },
      };
      return stmt;
    },
  };
}

function makeMemStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

const ORIGIN = ['http', '://cloud.test'].join('');

test('Cloudflare Worker handles register, login, token check, and save/phone sync', async () => {
  const env = { DB: makeMockD1(), TOKEN_SECRET: 'test-secret-key-12345' };
  const call = (path, init = {}) => worker.fetch(new Request(`${ORIGIN}${path}`, init), env);

  const health = await (await call('/health')).json();
  assert.equal(health.ok, true);

  // Bad username rejected
  const badU = await call('/auth/register', { method: 'POST', body: JSON.stringify({ username: 'a!', password: 'password123' }) });
  assert.equal(badU.status, 400);

  // Register succeeds
  const regRes = await call('/auth/register', { method: 'POST', body: JSON.stringify({ username: 'ZachBird', password: 'supersecret' }) });
  assert.equal(regRes.status, 201);
  const reg = await regRes.json();
  assert.equal(reg.username, 'ZachBird');
  assert.ok(reg.token);

  // Duplicate username rejected (case-insensitive)
  const dup = await call('/auth/register', { method: 'POST', body: JSON.stringify({ username: 'zachbird', password: 'supersecret' }) });
  assert.equal(dup.status, 409);

  // Wrong password rejected
  const badP = await call('/auth/login', { method: 'POST', body: JSON.stringify({ username: 'zachbird', password: 'wrongpassword' }) });
  assert.equal(badP.status, 401);

  // Valid login succeeds
  const logRes = await call('/auth/login', { method: 'POST', body: JSON.stringify({ username: 'zachbird', password: 'supersecret' }) });
  assert.equal(logRes.status, 200);
  const { token } = await logRes.json();

  // /auth/me validates Bearer token
  const meOk = await call('/auth/me', { headers: { authorization: `Bearer ${token}` } });
  assert.equal(meOk.status, 200);
  assert.equal((await meOk.json()).username, 'ZachBird');

  const meBad = await call('/auth/me', { headers: { authorization: 'Bearer invalid.token' } });
  assert.equal(meBad.status, 401);

  // PUT + GET /sync round-trip
  const putRes = await call('/sync', {
    method: 'PUT',
    headers: { authorization: `Bearer ${token}` },
    body: JSON.stringify({
      saves: { slots: [{ save: { updated: 999, players: [] }, league: null }] },
      phoneProfile: { name: 'Zach', outfit: { hat: 'crown' } },
      updatedAt: 999,
    }),
  });
  assert.equal(putRes.status, 200);

  const got = await (await call('/sync', { headers: { authorization: `Bearer ${token}` } })).json();
  assert.equal(got.saves.slots[0].save.updated, 999);
  assert.equal(got.phoneProfile.name, 'Zach');
  assert.equal(got.phoneProfile.outfit.hat, 'crown');
});

test('client cloudSync supports Remember Me, optional first-time prompt, and cross-device restore', async () => {
  const env = { DB: makeMockD1(), TOKEN_SECRET: 'test-secret-key-67890' };
  const fakeFetch = async (url, init = {}) => {
    if (String(url).endsWith('/data/cloud.json')) {
      return new Response(JSON.stringify({ url: ORIGIN }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return worker.fetch(new Request(url, init), env);
  };

  // Device A: first-time prompt shown, then registers with Remember Me = true
  const stA = makeMemStorage(), sessA = makeMemStorage();
  const storeA = new SaveStore(stA);
  const saveA = newSave();
  saveA.players[0].name = 'CloudFlamingo';
  saveA.updated = Date.now() + 5000;
  storeA.write(0, saveA);

  const cloudA = createCloudSync({ storage: stA, sessionStorage: sessA, fetchImpl: fakeFetch });
  assert.equal(cloudA.shouldPromptFirstTime({ visiting: false }), true);
  assert.equal(cloudA.shouldPromptFirstTime({ visiting: true }), false);

  await cloudA.register('FlockOne', 'secret123', true);
  assert.equal(cloudA.shouldPromptFirstTime({ visiting: false }), false);
  assert.ok(stA.getItem('tony-cloud-session'), 'Remember Me saves session to localStorage');
  assert.equal(sessA.getItem('tony-cloud-session'), null);

  await cloudA.syncNow(storeA, null);

  // Device B: logs in with Remember Me = false (sessionStorage only) and restores Device A's save
  const stB = makeMemStorage(), sessB = makeMemStorage();
  const storeB = new SaveStore(stB);
  const cloudB = createCloudSync({ storage: stB, sessionStorage: sessB, fetchImpl: fakeFetch });
  await cloudB.login('FlockOne', 'secret123', false);
  assert.equal(stB.getItem('tony-cloud-session'), null, 'Unchecked Remember Me does not persist to localStorage');
  assert.ok(sessB.getItem('tony-cloud-session'), 'Unchecked Remember Me uses sessionStorage');

  const synced = await cloudB.syncNow(storeB, null);
  assert.equal(synced.ok, true);
  assert.equal(storeB.load(0)?.players?.[0]?.name, 'CloudFlamingo');

  // Device C: skips account ("Continue without account") -> never prompted again
  const stC = makeMemStorage();
  const cloudC = createCloudSync({ storage: stC, sessionStorage: makeMemStorage(), fetchImpl: fakeFetch });
  assert.equal(cloudC.shouldPromptFirstTime(), true);
  cloudC.markSeen();
  assert.equal(cloudC.shouldPromptFirstTime(), false);
});
