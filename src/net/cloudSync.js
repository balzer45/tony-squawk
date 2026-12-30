// Optional cross-device cloud sync for Tony Squawk (Cloudflare Workers + D1).
// Stores saves (slots, leagues, flamingos) and mobile LAN profile under a username/password account.
import { SLOTS } from '../game/Save.js';

const KEY_SESSION = 'tony-cloud-session';
const KEY_SEEN = 'tony-cloud-seen';
const KEY_URL = 'tony-cloud-url';

const normUrl = (u) => String(u || '').trim().replace(/\/+$/, '');

function readJsonStore(st, key) {
  try {
    const raw = st?.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJsonStore(st, key, val) {
  try {
    if (val == null) st?.removeItem(key);
    else st?.setItem(key, JSON.stringify(val));
  } catch { /* storage blocked */ }
}

/** Build a serializable snapshot of local slots, leagues, and flamingos. */
export function buildSnapshot(store, flock) {
  const slots = Array.from({ length: SLOTS }, (_, n) => {
    const save = store.load(n);
    const rawL = store.loadLeague(n);
    let league = null;
    if (rawL && rawL !== 'null') {
      try { league = JSON.parse(rawL); } catch { league = null; }
    }
    return { save: save ?? null, league };
  });
  let flockData = null;
  try {
    const rawF = store.storage?.getItem('flamingo-gp/flock');
    if (rawF) flockData = JSON.parse(rawF);
  } catch { /* ignore */ }
  const maxSlot = slots.reduce((m, s) => Math.max(m, Number(s.save?.updated) || 0), 0);
  const updatedAt = Math.max(maxSlot, Number(flockData?.updated) || 0, Date.now());
  return { slots, flock: flockData, updatedAt };
}

/** Merge a cloud snapshot into local SaveStore and flock without overwriting newer local progress. */
export function applySnapshot(snapshot, store, flock, idle = () => true) {
  if (!snapshot || typeof snapshot !== 'object') return { restored: [], newer: [], flamingos: 0 };
  const slots = Array.isArray(snapshot.slots) ? snapshot.slots : [];
  const all = [
    ...Array.from({ length: SLOTS }, (_, n) => ({ save: slots[n]?.save ?? null, league: slots[n]?.league ?? null })),
    { flock: snapshot.flock ?? null },
  ];
  const restored = store.restore(all);
  const newer = idle()
    ? all.slice(0, SLOTS).flatMap((c, n) => (!restored.includes(n) && store.renew(n, c) ? [n] : []))
    : [];
  const flamingos = flock?.back(all[SLOTS]?.flock) ?? 0;
  return { restored: [...restored, ...newer], newer, flamingos };
}

export function createCloudSync({
  storage,
  sessionStorage: sessStore = typeof sessionStorage !== 'undefined' ? sessionStorage : null,
  fetchImpl = typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null,
  configUrl = '/data/cloud.json',
  debounceMs = 2500,
} = {}) {
  let defaultUrl = '';
  let configLoaded = false;
  let timer = null;
  let lastSyncedAt = 0;
  let pendingTarget = null;

  const getUrl = () => normUrl(storage?.getItem(KEY_URL) || defaultUrl);
  const setUrl = (u) => {
    const clean = normUrl(u);
    try {
      if (clean) storage?.setItem(KEY_URL, clean);
      else storage?.removeItem(KEY_URL);
    } catch { /* ignore */ }
    return clean;
  };

  const getSession = () => readJsonStore(storage, KEY_SESSION) || readJsonStore(sessStore, KEY_SESSION);
  const saveSession = (session, remember) => {
    if (!session) {
      writeJsonStore(storage, KEY_SESSION, null);
      writeJsonStore(sessStore, KEY_SESSION, null);
      return;
    }
    if (remember) {
      writeJsonStore(storage, KEY_SESSION, { ...session, remember: true });
      writeJsonStore(sessStore, KEY_SESSION, null);
    } else {
      writeJsonStore(sessStore, KEY_SESSION, { ...session, remember: false });
      writeJsonStore(storage, KEY_SESSION, null);
    }
    try { storage?.setItem(KEY_SEEN, '1'); } catch { /* ignore */ }
  };

  const markSeen = () => { try { storage?.setItem(KEY_SEEN, '1'); } catch { /* ignore */ } };
  const hasSeenPrompt = () => storage?.getItem(KEY_SEEN) === '1';

  async function loadConfig() {
    if (configLoaded || !fetchImpl) return getUrl();
    configLoaded = true;
    try {
      const r = await fetchImpl(configUrl, { cache: 'no-store' });
      if (r.ok) {
        const j = await r.json();
        if (j?.url) defaultUrl = normUrl(j.url);
      }
    } catch { /* offline or no config */ }
    return getUrl();
  }

  async function api(path, { method = 'GET', body, token } = {}) {
    await loadConfig();
    const base = getUrl();
    if (!base) throw new Error('Cloud sync server URL is not configured yet. Deploy cloud/worker.js and add its URL in data/cloud.json or below.');
    const headers = { 'content-type': 'application/json' };
    if (token) headers.authorization = `Bearer ${token}`;
    const serialized = body !== undefined ? JSON.stringify(body) : undefined;
    const r = await fetchImpl(`${base}${path}`, {
      method,
      headers,
      body: serialized,
      keepalive: method === 'PUT' && serialized !== undefined && serialized.length < 45000,
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || `Cloud server returned ${r.status}`);
    return data;
  }

  async function register(username, password, remember = true) {
    const res = await api('/auth/register', { method: 'POST', body: { username, password } });
    saveSession({ token: res.token, username: res.username }, remember);
    return res;
  }

  async function login(username, password, remember = true) {
    const res = await api('/auth/login', { method: 'POST', body: { username, password } });
    saveSession({ token: res.token, username: res.username }, remember);
    return res;
  }

  function logout() {
    if (timer) { clearTimeout(timer); timer = null; }
    saveSession(null, false);
  }

  async function syncNow(store, flock, { idle = () => true, phoneProfile } = {}) {
    const sess = getSession();
    if (!sess?.token) return { ok: false, skipped: true };
    const remote = await api('/sync', { method: 'GET', token: sess.token });
    const merged = applySnapshot(remote.saves, store, flock, idle);
    const snapshot = buildSnapshot(store, flock);
    const payload = { saves: snapshot, updatedAt: snapshot.updatedAt };
    if (phoneProfile) payload.phoneProfile = phoneProfile;
    await api('/sync', { method: 'PUT', token: sess.token, body: payload });
    lastSyncedAt = Date.now();
    return { ok: true, username: sess.username, ...merged, updatedAt: snapshot.updatedAt };
  }

  async function pushOnly(store, flock) {
    const sess = getSession();
    if (!sess?.token) return { ok: false, skipped: true };
    const snapshot = buildSnapshot(store, flock);
    await api('/sync', { method: 'PUT', token: sess.token, body: { saves: snapshot, updatedAt: snapshot.updatedAt } });
    lastSyncedAt = Date.now();
    return { ok: true, updatedAt: snapshot.updatedAt };
  }

  function schedulePush(store, flock) {
    if (!getSession()?.token) return;
    pendingTarget = { store, flock };
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      const t = pendingTarget;
      pendingTarget = null;
      if (t) pushOnly(t.store, t.flock).catch(() => {});
    }, debounceMs);
  }

  async function flush() {
    if (timer) { clearTimeout(timer); timer = null; }
    const t = pendingTarget;
    pendingTarget = null;
    if (!t || !getSession()?.token) return;
    try { await pushOnly(t.store, t.flock); } catch { /* offline */ }
  }

  function shouldPromptFirstTime({ visiting = false, params = new URLSearchParams() } = {}) {
    if (visiting) return false;
    if (params.has('debug') || params.has('probe') || params.has('skipIntro')) return false;
    if (getSession()?.token) return false;
    return !hasSeenPrompt();
  }

  return {
    loadConfig,
    getUrl,
    setUrl,
    getSession,
    markSeen,
    hasSeenPrompt,
    shouldPromptFirstTime,
    register,
    login,
    logout,
    syncNow,
    pushOnly,
    schedulePush,
    flush,
    get lastSyncedAt() { return lastSyncedAt; },
  };
}

/**
 * Show the optional Cloud Sync modal (used for both the first-time login prompt and the menu button).
 */
export function openCloudModal(cloud, { store, flock, firstTime = false, onSynced = () => {}, onClose = () => {}, toast = () => {} } = {}) {
  document.getElementById('cloud-modal')?.remove();

  const overlay = document.createElement('div');
  overlay.id = 'cloud-modal';
  overlay.style.cssText = [
    'position:fixed;inset:0;z-index:25;display:grid;place-items:center;padding:18px;',
    'background:rgba(18,7,30,.78);backdrop-filter:blur(6px);',
  ].join('');

  const card = document.createElement('div');
  card.className = 'card';
  card.style.cssText = 'width:min(460px,94vw);max-height:90vh;overflow:auto;text-align:left;';
  overlay.appendChild(card);
  document.body.appendChild(overlay);

  const prevFocus = document.activeElement;
  const onEsc = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
  document.addEventListener('keydown', onEsc);
  const close = () => {
    document.removeEventListener('keydown', onEsc);
    overlay.remove();
    if (prevFocus?.isConnected) prevFocus.focus({ preventScroll: true });
    onClose();
  };

  let mode = 'login';
  let statusMsg = '';
  let statusErr = false;
  let busy = false;
  let showUrlField = false;

  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

  const render = () => {
    const sess = cloud.getSession();
    const curUrl = cloud.getUrl();
    const needUrl = !curUrl || showUrlField;

    if (sess?.token) {
      const when = cloud.lastSyncedAt ? new Date(cloud.lastSyncedAt).toLocaleTimeString() : 'Connected';
      card.innerHTML = `
        <h2 style="margin-top:0">Cloud Sync</h2>
        <p style="margin:6px 0 12px;color:#ffc9e3">Signed in as <b style="color:#ffd21f">${esc(sess.username)}</b>${sess.remember ? ' (remembered on this device)' : ' (this session only)'}.</p>
        <p style="margin:0 0 14px;font-size:14px;opacity:.85">Your save slots, leagues, and flamingos sync automatically across devices. Last sync: ${esc(when)}.</p>
        ${statusMsg ? `<p style="margin:0 0 12px;font-size:14px;color:${statusErr ? '#ff9b8f' : '#8ef5a8'}">${esc(statusMsg)}</p>` : ''}
        <div class="stack">
          <button type="button" class="main" id="cs-sync" data-first ${busy ? 'disabled' : ''}>${busy ? 'Syncing…' : 'Sync now'}</button>
          <button type="button" id="cs-logout" ${busy ? 'disabled' : ''}>Sign out</button>
          <button type="button" id="cs-close">Close</button>
        </div>
      `;
      card.querySelector('#cs-sync')?.addEventListener('click', async () => {
        busy = true; statusMsg = ''; statusErr = false; render();
        try {
          const r = await cloud.syncNow(store, flock);
          onSynced(r);
          statusMsg = 'Saves synced with the cloud.';
          toast('Cloud saves synced.');
        } catch (e) {
          statusErr = true; statusMsg = e.message || 'Sync failed.';
        } finally {
          busy = false; render();
        }
      });
      card.querySelector('#cs-logout')?.addEventListener('click', () => {
        cloud.logout();
        statusMsg = 'Signed out. Your local saves stay on this device.';
        statusErr = false;
        render();
      });
      card.querySelector('#cs-close')?.addEventListener('click', close);
      (card.querySelector('[data-first]:not(:disabled)') ?? card.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true });
      return;
    }

    card.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px">
        <h2 style="margin:0">Cloud Sync</h2>
        <span style="font-size:12px;padding:3px 9px;border-radius:999px;background:#ffd21f;color:#2a0d3f;font-weight:700">Recommended • Optional</span>
      </div>
      <p style="margin:6px 0 12px;font-size:14px;color:#ffc9e3">Sign in with a username and password to sync your saves, flamingos, and LAN phone outfit across devices — or skip and play locally.</p>
      <div style="display:flex;gap:8px;margin-bottom:12px">
        <button type="button" id="cs-tab-login" class="${mode === 'login' ? 'main' : ''}" style="flex:1;min-height:40px">Sign in</button>
        <button type="button" id="cs-tab-reg" class="${mode === 'register' ? 'main' : ''}" style="flex:1;min-height:40px">Create account</button>
      </div>
      <form id="cs-form" class="stack" style="gap:10px">
        <label style="display:grid;gap:4px;font-size:14px">Username
          <input id="cs-user" data-first type="text" autocomplete="username" minlength="3" maxlength="24" placeholder="e.g. flamingo_king" required style="padding:10px 12px;border-radius:10px;border:2px solid #7d4aa3;background:#240d3a;color:#fff3d1;font:inherit">
        </label>
        <label style="display:grid;gap:4px;font-size:14px">Password
          <input id="cs-pass" type="password" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" minlength="6" maxlength="128" placeholder="${mode === 'login' ? 'Your password' : 'At least 6 characters'}" required style="padding:10px 12px;border-radius:10px;border:2px solid #7d4aa3;background:#240d3a;color:#fff3d1;font:inherit">
        </label>
        <label style="display:flex;align-items:center;gap:8px;font-size:14px;cursor:pointer;user-select:none">
          <input id="cs-rem" type="checkbox" checked style="width:18px;height:18px;accent-color:#ffd21f">
          <span>Remember me on this device</span>
        </label>
        ${needUrl ? `
          <label style="display:grid;gap:4px;font-size:13px;color:#ffc9e3">Cloudflare Worker URL
            <input id="cs-url" type="url" value="${esc(curUrl)}" placeholder="Paste your deployed Worker URL" style="padding:8px 10px;border-radius:10px;border:2px solid #7d4aa3;background:#240d3a;color:#fff3d1;font:inherit">
          </label>
        ` : `<button type="button" id="cs-edit-url" style="background:none;border:0;color:#ffc9e3;font-size:12px;text-decoration:underline;cursor:pointer;justify-self:start;padding:0">Change cloud server URL</button>`}
        ${statusMsg ? `<p style="margin:2px 0;font-size:14px;color:${statusErr ? '#ff9b8f' : '#8ef5a8'}">${esc(statusMsg)}</p>` : ''}
        <button type="submit" class="main" ${busy ? 'disabled' : ''}>${busy ? 'Working…' : mode === 'login' ? 'Sign in & Sync' : 'Create Account & Sync'}</button>
        <button type="button" id="cs-skip">${firstTime ? 'Continue without account' : 'Close'}</button>
      </form>
    `;

    card.querySelector('#cs-tab-login')?.addEventListener('click', () => { mode = 'login'; statusMsg = ''; render(); });
    card.querySelector('#cs-tab-reg')?.addEventListener('click', () => { mode = 'register'; statusMsg = ''; render(); });
    card.querySelector('#cs-edit-url')?.addEventListener('click', () => { showUrlField = true; render(); });
    card.querySelector('#cs-skip')?.addEventListener('click', () => {
      cloud.markSeen();
      close();
    });

    card.querySelector('#cs-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy) return;
      const username = card.querySelector('#cs-user')?.value.trim() || '';
      const password = card.querySelector('#cs-pass')?.value || '';
      const remember = !!card.querySelector('#cs-rem')?.checked;
      const urlInput = card.querySelector('#cs-url');
      if (urlInput && urlInput.value.trim()) cloud.setUrl(urlInput.value.trim());

      busy = true; statusMsg = ''; statusErr = false; render();
      try {
        if (mode === 'login') await cloud.login(username, password, remember);
        else await cloud.register(username, password, remember);
        const synced = await cloud.syncNow(store, flock);
        onSynced(synced);
        toast(`Signed in as ${username}. Cloud sync is on.`);
        close();
      } catch (err) {
        statusErr = true;
        statusMsg = err?.message || 'Could not reach the cloud sync server.';
        busy = false;
        render();
      }
    });
    (card.querySelector('[data-first]:not(:disabled)') ?? card.querySelector('button:not(:disabled),input:not(:disabled)'))?.focus({ preventScroll: true });
  };

  cloud.loadConfig().finally(render);
}
