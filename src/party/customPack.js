// Custom Mingo Kingdom trivia packs: CSV/pipe import, auto-sorting categories onto the 6 board lands, and clip keys for voicing.
// Runs in both Node (tools/kingdom-pack.mjs, tests) and the browser (drag-and-drop on Mingo Kingdom's rules card).
import { LANDS, decks, spare } from './quizPool.js';

export const PALETTE = ['#ff5f6d', '#ff9a3d', '#ff7fd0', '#4fb8ff', '#a884ff', '#58d68d'];
export const PACK_PICK_COUNT = 6;
export const CUSTOM_PREFIX = 'custom:';
export const isCustomSet = (id) => typeof id === 'string' && id.startsWith(CUSTOM_PREFIX);

/** Ready-to-edit CSV template with 6 categories and 4 multiple-choice options per question. */
export const TEMPLATE_CSV = [
  'Category,Question,Correct Answer,Wrong 1,Wrong 2,Wrong 3,Difficulty,Note',
  'Space,Which planet in our solar system has the most prominent ring system?,Saturn,Mars,Mercury,Venus,1,Astronomy',
  'Space,What is the name of the galaxy that contains our solar system?,Milky Way,Andromeda,Whirlpool,Sombrero,1,Astronomy',
  'Space,Which spacecraft was the first to land humans on the Moon?,Apollo 11,Voyager 1,Gemini 4,Mercury 7,2,Space History',
  'Movies,Who directed the 1993 dinosaur thriller Jurassic Park?,Steven Spielberg,James Cameron,Ridley Scott,George Lucas,1,Cinema',
  'Movies,In The Wizard of Oz what color are Dorothy\'s slippers in the 1939 film?,Ruby red,Silver,Emerald green,Gold,1,Classic Film',
  'Movies,Which animated film features the song "Let It Go"?,Frozen,Tangled,Moana,Brave,1,Animation',
  'Music,How many strings does a standard acoustic guitar have?,6,4,8,12,1,Instruments',
  'Music,Which city is widely considered the birthplace of jazz?,New Orleans,Seattle,Boston,Denver,2,Music History',
  'Music,Which instrument has 88 keys on a standard full-size model?,Piano,Accordion,Harpsichord,Celesta,1,Instruments',
  'Food,Which country is the origin of traditional Neapolitan pizza?,Italy,Spain,Greece,France,1,Cuisine',
  'Food,What main ingredient is guacamole made from?,Avocado,Cucumber,Zucchini,Artichoke,1,Cuisine',
  'Food,Which spice gives yellow curry its signature golden color?,Turmeric,Cardamom,Cinnamon,Clove,2,Spices',
  'Animals,What is the fastest land animal in the world?,Cheetah,Pronghorn,Greyhound,Ostrich,1,Wildlife',
  'Animals,How many hearts does an octopus have?,3,1,2,4,2,Marine Biology',
  'Animals,Which mammal is capable of true sustained flight?,Bat,Flying squirrel,Sugar glider,Colugo,1,Wildlife',
  'Geography,Which is the longest river in South America?,Amazon,Orinoco,Parana,Sao Francisco,1,World Geography',
  'Geography,Mount Fuji is the highest peak in which country?,Japan,South Korea,Nepal,New Zealand,1,World Geography',
  'Geography,Which ocean is the largest and deepest on Earth?,Pacific Ocean,Atlantic Ocean,Indian Ocean,Arctic Ocean,1,World Geography',
].join('\n') + '\n';

/** Deterministic short key for a spoken line, shared by the browser and tools/kingdom-pack.mjs. */
export function clipKey(text) {
  let h = 2166136261;
  const s = String(text ?? '').trim();
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return `c${(h >>> 0).toString(36).padStart(7, '0')}`;
}

/** RFC-4180 CSV parser (also handles TSV and pipe-separated lines when no commas appear in the header). */
export function parseDelimited(text) {
  const clean = String(text ?? '').replace(/^\uFEFF/, '');
  const firstLine = clean.split(/\r?\n/).find((l) => l.trim() && !l.trim().startsWith('#')) ?? '';
  const sep = firstLine.includes('\t') && !firstLine.includes(',') ? '\t' : firstLine.includes('|') && !firstLine.includes(',') ? '|' : firstLine.includes(';') && !firstLine.includes(',') ? ';' : ',';
  const rows = [];
  let row = [], cell = '', q = false, line = 1, rowLine = 1;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i], next = clean[i + 1];
    if (q) {
      if (ch === '"' && next === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else { if (ch === '\n') line++; cell += ch; }
    } else if (ch === '"' && !cell) { q = true; }
    else if (ch === sep) { row.push(cell.trim()); cell = ''; }
    else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && next === '\n') i++;
      row.push(cell.trim());
      if (row.some(Boolean) && !row[0].startsWith('#')) rows.push({ line: rowLine, cells: row });
      row = []; cell = ''; line++; rowLine = line;
    } else { cell += ch; }
  }
  if (cell.length || row.length) {
    row.push(cell.trim());
    if (row.some(Boolean) && !row[0].startsWith('#')) rows.push({ line: rowLine, cells: row });
  }
  return rows;
}

const normHead = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const pickCol = (heads, pats) => heads.findIndex((h) => pats.some((p) => (typeof p === 'string' ? h === p : p.test(h))));

/** Parses trivia rows from CSV/TSV/pipe text. Supports both:
 *  1) Category, Question, Correct Answer, Wrong 1, Wrong 2, Wrong 3 [, Difficulty, Note]
 *  2) Category, Question, Option A, Option B, Option C, Option D, Answer [, Difficulty, Note]
 */
export function parseTriviaCSV(text) {
  const raw = parseDelimited(text);
  if (!raw.length) return { rows: [], bad: [[1, 'The file is empty']] };
  const h0 = raw[0].cells.map(normHead);
  const looksHeader = h0.some((h) => /^(category|subject|topic|land|question|clue|prompt|correct|answer|wrong1|optiona|choicea|a)$/.test(h));
  let map = { cat: 0, q: 1, ans: 2, w1: 3, w2: 4, w3: 5, diff: 6, note: 7, mode: 'direct' };
  let start = 0;
  if (looksHeader) {
    start = 1;
    const cat = pickCol(h0, ['category', 'subject', 'topic', 'land', 'theme', 'group']);
    const q = pickCol(h0, ['question', 'clue', 'prompt', 'q']);
    const optA = pickCol(h0, ['optiona', 'choicea', 'option1', 'choice1', 'a']);
    const optB = pickCol(h0, ['optionb', 'choiceb', 'option2', 'choice2', 'b']);
    const optC = pickCol(h0, ['optionc', 'choicec', 'option3', 'choice3', 'c']);
    const optD = pickCol(h0, ['optiond', 'choiced', 'option4', 'choice4', 'd']);
    const ans = pickCol(h0, ['correctanswer', 'correct', 'answer', 'rightanswer', 'right', 'a']);
    const w1 = pickCol(h0, ['wrong1', 'wronganswer1', 'incorrect1', 'distractor1', 'decoy1', /^wrong$/]);
    const w2 = pickCol(h0, ['wrong2', 'wronganswer2', 'incorrect2', 'distractor2', 'decoy2']);
    const w3 = pickCol(h0, ['wrong3', 'wronganswer3', 'incorrect3', 'distractor3', 'decoy3']);
    const diff = pickCol(h0, ['difficulty', 'hard', 'level', 'points']);
    const note = pickCol(h0, ['note', 'source', 'hint', 'info', 'about']);
    if (optA >= 0 && optB >= 0 && optC >= 0 && optD >= 0 && ans >= 0 && ![optA, optB, optC, optD].includes(ans)) {
      map = { cat: cat >= 0 ? cat : 0, q: q >= 0 ? q : 1, opts: [optA, optB, optC, optD], ans, diff, note, mode: 'options' };
    } else {
      const wrongs = [];
      if (w1 >= 0) wrongs.push(w1);
      if (w2 >= 0) wrongs.push(w2);
      if (w3 >= 0) wrongs.push(w3);
      if (wrongs.length < 3) {
        h0.forEach((h, idx) => { if (/^(wrong|incorrect|distractor|decoy)/.test(h) && !wrongs.includes(idx)) wrongs.push(idx); });
      }
      map = {
        cat: cat >= 0 ? cat : 0,
        q: q >= 0 ? q : 1,
        ans: ans >= 0 ? ans : 2,
        w1: wrongs[0] ?? 3,
        w2: wrongs[1] ?? 4,
        w3: wrongs[2] ?? 5,
        diff,
        note,
        mode: 'direct',
      };
    }
  }

  const rows = [], bad = [], seen = new Set();
  for (let i = start; i < raw.length; i++) {
    const { line, cells } = raw[i];
    const at = (idx) => (idx >= 0 && idx < cells.length ? cells[idx].trim() : '');
    const cat = at(map.cat), q = at(map.q), note = at(map.note);
    const diffRaw = at(map.diff), diffNum = Number(diffRaw);
    const hard = Number.isFinite(diffNum) && diffRaw !== '' ? Math.max(0, Math.min(7, diffNum - 1)) : null;
    if (!cat) { bad.push([line, 'Missing category']); continue; }
    if (!q) { bad.push([line, 'Missing question']); continue; }

    let correct = '', wrong = [];
    if (map.mode === 'options') {
      const opts = map.opts.map(at);
      if (opts.some((o) => !o)) { bad.push([line, 'Needs 4 multiple-choice options']); continue; }
      const rawAns = at(map.ans);
      const letterIdx = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 }[rawAns.toLowerCase()];
      const idx = letterIdx !== undefined ? letterIdx : opts.findIndex((o) => o.toLowerCase() === rawAns.toLowerCase());
      if (idx < 0) { bad.push([line, `Answer "${rawAns}" does not match any of the 4 options`]); continue; }
      correct = opts[idx];
      wrong = opts.filter((_, k) => k !== idx);
    } else {
      correct = at(map.ans);
      wrong = [at(map.w1), at(map.w2), at(map.w3)];
      if (!correct) { bad.push([line, 'Missing correct answer']); continue; }
      if (wrong.some((w) => !w)) { bad.push([line, 'Needs 3 wrong options (4 choices total)']); continue; }
    }

    const uniq = new Set([correct, ...wrong].map((x) => x.toLowerCase()));
    if (uniq.size < 4) { bad.push([line, 'All 4 multiple-choice options must be distinct']); continue; }
    const qKey = q.toLowerCase().replace(/\s+/g, ' ');
    if (seen.has(qKey)) { bad.push([line, 'Duplicate question']); continue; }
    seen.add(qKey);
    rows.push({ cat, q, a: correct, wrong, hard, note });
  }
  return { rows, bad };
}

const shortLabel = (name) => {
  const s = String(name ?? '').trim();
  return s.length <= 16 ? s : `${s.slice(0, 15).trim()}…`;
};

const slugOf = (name) => String(name ?? 'custom').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32) || 'custom';

/** Auto-sorts parsed trivia rows by Category into Mingo Kingdom's 6 board lands. */
export function buildPack(name, text, { id, voice = 'voxforge', voiceDir = '', clips = {} } = {}) {
  const { rows, bad } = parseTriviaCSV(text);
  if (!rows.length) return { pack: null, bad };

  const cleanName = String(name || 'Custom Trivia').replace(/\.(csv|tsv|txt)$/i, '').trim().slice(0, 48) || 'Custom Trivia';
  // Group rows by category (case-insensitive, preserving first-seen display name).
  const byCat = new Map();
  for (const r of rows) {
    const k = r.cat.toLowerCase();
    if (!byCat.has(k)) byCat.set(k, { name: r.cat, items: [] });
    byCat.get(k).items.push(r);
  }
  const cats = [...byCat.values()];
  const buckets = Array.from({ length: 6 }, () => ({ names: [], items: [] }));

  if (cats.length === 6) {
    cats.forEach((c, i) => { buckets[i].names.push(c.name); buckets[i].items.push(...c.items); });
  } else if (cats.length < 6) {
    // Spread fewer than 6 categories evenly across all 6 lands so every board space & pin has questions.
    for (let i = 0; i < 6; i++) {
      const c = cats[i % cats.length];
      buckets[i].names.push(c.name);
      buckets[i].items.push(...c.items);
    }
  } else {
    // More than 6 categories: balanced bin-packing by question count descending into 6 lands.
    const sorted = [...cats].sort((a, b) => b.items.length - a.items.length);
    for (const c of sorted) {
      let best = 0;
      for (let i = 1; i < 6; i++) if (buckets[i].items.length < buckets[best].items.length) best = i;
      buckets[best].names.push(c.name);
      buckets[best].items.push(...c.items);
    }
  }

  const lands = buckets.map((b, i) => {
    const full = b.names.length === 1 ? b.names[0] : b.names.length === 2 ? `${b.names[0]} & ${b.names[1]}` : `${b.names[0]} +${b.names.length - 1}`;
    return [full, PALETTE[i], shortLabel(b.names[0])];
  });

  const decksOut = buckets.map((b) => b.items.map((r, idx) => ({
    row: [r.q, r.a, r.wrong, r.note || ''],
    cat: r.cat,
    hard: r.hard ?? Math.min(5, Math.floor((idx / Math.max(1, b.items.length)) * 5)),
  })));

  // Preserve every imported category intact so packs can hold unlimited categories and players can pick 6 per game (1 unique category per land).
  const byCategory = Object.fromEntries(cats.map((c) => [c.name, c.items.map((r, idx) => ({
    row: [r.q, r.a, r.wrong, r.note || ''],
    cat: r.cat,
    hard: r.hard ?? Math.min(5, Math.floor((idx / Math.max(1, c.items.length)) * 5)),
  }))]));

  const packId = id || `${CUSTOM_PREFIX}${slugOf(cleanName)}-${clipKey(`${cleanName}:${rows.length}:${rows[0].q}`).slice(1, 6)}`;
  const pack = {
    id: packId.startsWith(CUSTOM_PREFIX) ? packId : `${CUSTOM_PREFIX}${packId}`,
    name: cleanName,
    created: Date.now(),
    voice,
    voiceDir,
    clips,
    categories: cats.map((c) => c.name),
    byCategory,
    count: rows.length,
    lands,
    decks: decksOut,
  };
  return { pack, bad };
}

/** Returns per-category question decks for any pack (including older saved packs without byCategory). */
export function categoryDecksOf(pack) {
  if (!pack || typeof pack !== 'object') return {};
  if (pack.byCategory && typeof pack.byCategory === 'object' && Object.keys(pack.byCategory).length) return pack.byCategory;
  const out = {}, seen = new Set();
  for (const deck of pack.decks ?? []) {
    for (const item of deck ?? []) {
      const cat = item?.cat || 'Trivia';
      const qKey = `${cat.toLowerCase()}::${String(item?.row?.[0] ?? '').toLowerCase()}`;
      if (seen.has(qKey)) continue;
      seen.add(qKey);
      (out[cat] ??= []).push(item);
    }
  }
  return out;
}

/** Returns valid selected category names for a pack (all categories automatically if the pack has <= PACK_PICK_COUNT). */
export function selectedCategoriesOf(pack, picked = []) {
  if (!pack || !Array.isArray(pack.categories)) return [];
  if (pack.categories.length <= PACK_PICK_COUNT) return [...pack.categories];
  const byLower = new Map(pack.categories.map((c) => [c.toLowerCase(), c]));
  const out = [];
  for (const raw of Array.isArray(picked) ? picked : []) {
    const canon = byLower.get(String(raw ?? '').toLowerCase());
    if (canon && !out.includes(canon)) out.push(canon);
    if (out.length >= PACK_PICK_COUNT) break;
  }
  return out;
}

/** True when a custom pack has more than PACK_PICK_COUNT categories and the player still needs to choose 6 (1 per land). */
export function needsCategoryPick(pack, picked = []) {
  return !!pack && Array.isArray(pack.categories) && pack.categories.length > PACK_PICK_COUNT && selectedCategoriesOf(pack, picked).length !== PACK_PICK_COUNT;
}

/** Projects a multi-category custom pack onto Mingo Kingdom's 6 lands using only the chosen categories. */
export function selectPackCategories(pack, selectedNames) {
  if (!isValidPack(pack)) return pack;
  const byCat = categoryDecksOf(pack);
  const avail = new Map(Object.entries(byCat).map(([k, v]) => [k.toLowerCase(), { name: k, items: v }]));
  const chosen = [];
  for (const raw of Array.isArray(selectedNames) ? selectedNames : []) {
    const entry = avail.get(String(raw ?? '').toLowerCase());
    if (entry && entry.items.length && !chosen.some((c) => c.name === entry.name)) chosen.push(entry);
  }
  if (!chosen.length) return pack;

  // Map chosen categories across all 6 lands (e.g. 3 categories -> 2 lands each, splitting each category's questions evenly).
  const slotsPerCat = new Map();
  for (let i = 0; i < 6; i++) {
    const c = chosen[i % chosen.length];
    (slotsPerCat.get(c.name) ?? slotsPerCat.set(c.name, []).get(c.name)).push(i);
  }
  const lands = Array(6), decksOut = Array(6);
  for (const c of chosen) {
    const slots = slotsPerCat.get(c.name);
    slots.forEach((landIdx, k) => {
      lands[landIdx] = [c.name, PALETTE[landIdx], shortLabel(c.name)];
      const split = c.items.length >= slots.length ? c.items.filter((_, idx) => idx % slots.length === k) : c.items;
      decksOut[landIdx] = split.length ? split : c.items;
    });
  }
  const count = chosen.reduce((sum, c) => sum + c.items.length, 0);
  return {
    ...pack,
    categories: chosen.map((c) => c.name),
    selectedCategories: chosen.map((c) => c.name),
    count,
    lands,
    decks: decksOut,
  };
}

/** Validates a deserialized pack object (from localStorage, server, or LAN). */
export function isValidPack(p) {
  return !!p && typeof p === 'object' && isCustomSet(p.id) && typeof p.name === 'string' && Array.isArray(p.lands) && p.lands.length === 6 && Array.isArray(p.decks) && p.decks.length === 6 && p.decks.every((d) => Array.isArray(d) && d.length > 0);
}

// ---------- In-memory registry (works in both Browser and Node) ----------
const REGISTRY = new Map();
const STORAGE_KEY = 'tony-squawk-custom-packs-v1';

export const registerPack = (pack) => { if (isValidPack(pack)) REGISTRY.set(pack.id, pack); return pack; };
export const unregisterPack = (id) => REGISTRY.delete(id);
export const getPack = (id) => (isCustomSet(id) ? REGISTRY.get(id) ?? null : null);
export const listPacks = () => [...REGISTRY.values()].sort((a, b) => (b.created ?? 0) - (a.created ?? 0));
export const clearPacks = () => REGISTRY.clear();

/** Resolves the 6 lands for a Mingo Kingdom trip (built-in or custom pack). */
export const landsFor = (trip) => {
  if (trip?.pack && isValidPack(trip.pack)) return trip.pack.lands;
  const p = getPack(trip?.set);
  return p ? p.lands : (LANDS[trip?.set] ?? LANDS.park);
};

/** Resolves the 6 question decks for a Mingo Kingdom trip (built-in or custom pack). */
export const decksFor = (trip) => {
  if (trip?.pack && isValidPack(trip.pack)) return trip.pack.decks;
  const p = getPack(trip?.set);
  return p ? p.decks : decks(trip?.set ?? 'park', trip?.level ?? 'hard');
};

/** Resolves fallback questions for a Mingo Kingdom trip. */
export const spareFor = (trip) => {
  if ((trip?.pack && isValidPack(trip.pack)) || getPack(trip?.set)) return [[], [], [], [], [], []];
  return spare(trip?.set ?? 'park', trip?.level ?? 'hard');
};

/** Browser persistence: localStorage + optional local server (/saves/packs) + pre-baked data/custom-packs/index.json. */
export function saveLocalPacks() {
  try {
    const mine = listPacks().filter((p) => !p.builtin);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mine));
  } catch { /* storage full or unavailable */ }
}

export function loadLocalPacks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) for (const p of JSON.parse(raw)) if (isValidPack(p)) registerPack(p);
  } catch { /* ignore */ }
}

const HEAD = { 'x-tony-squawk': 'saves', 'content-type': 'application/json' };

export async function syncCustomPacks() {
  loadLocalPacks();
  if (typeof fetch !== 'function') return listPacks();
  // 1. Pre-baked packs created by tools/kingdom-pack.mjs under data/custom-packs/
  try {
    const r = await fetch('/data/custom-packs/index.json', { cache: 'no-store' });
    if (r.ok) {
      const ids = await r.json();
      if (Array.isArray(ids)) {
        await Promise.all(ids.map(async (id) => {
          try {
            const pr = await fetch(`/data/custom-packs/${encodeURIComponent(id)}/pack.json`, { cache: 'no-store' });
            if (pr.ok) {
              const p = await pr.json();
              if (isValidPack(p)) registerPack({ ...p, builtin: true });
            }
          } catch { /* skip broken pack */ }
        }));
      }
    }
  } catch { /* none pre-baked */ }
  // 2. User-imported packs persisted on the local game server (/saves/packs)
  try {
    const r = await fetch('/saves/packs', { headers: { 'x-tony-squawk': 'saves' }, cache: 'no-store' });
    if (r.ok) {
      const { packs } = await r.json();
      if (Array.isArray(packs)) for (const p of packs) if (isValidPack(p)) registerPack(p);
    }
  } catch { /* running without local saves endpoint */ }
  return listPacks();
}

export async function persistPack(pack) {
  registerPack(pack);
  saveLocalPacks();
  if (typeof fetch !== 'function') return;
  try { await fetch('/saves/packs', { method: 'POST', headers: HEAD, body: JSON.stringify({ pack }) }); } catch { /* offline */ }
}

export async function deletePack(id) {
  unregisterPack(id);
  saveLocalPacks();
  if (typeof fetch !== 'function') return;
  try { await fetch('/saves/packs', { method: 'POST', headers: HEAD, body: JSON.stringify({ id, gone: true }) }); } catch { /* offline */ }
}
