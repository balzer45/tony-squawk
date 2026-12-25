// Records the voices of the game with ElevenLabs. Run it yourself, in a terminal, with your own key: node tools/voices.mjs
//   It asks for the key without showing it, keeps it only in memory, and never writes it down. It shows who gets which voice and what it costs, and starts only after you type yes.
//   Lines that are already recorded are skipped, so it can be stopped at any time and started again.
//   Options: --plan (only counts, needs no key), --sample (one short line for each voice, to listen first), --only=nana,al (just these), --redo (record again what is there; use it with --only).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { voiceLines } from '../test/voice-lines.js';
import { ROLES } from '../src/voice/cast.js';
import { CAST } from './cast.mjs';
export { CAST };

const HOST = 'https://api.elevenlabs.io', MODEL = 'eleven_v4', FORMAT = 'mp3_24000_48', AT_ONCE = 4;
/** What is asked for, in order: [{ name, hints }]. */
export const wishes = (t) => t.split(' / ').map((o) => { const [name, h = ''] = o.split(' | '); return { name: name.trim(), hints: h.split(' ').filter(Boolean) }; });
const hits = (v, w) => { const t = `${v.name} ${v.descriptive ?? ''} ${v.description ?? ''}`.toLowerCase(); return w.hints.reduce((n, h) => n + (v.name.toLowerCase().includes(h) ? 2 : t.includes(h) ? 1 : 0), 0); };
export const costly = (v) => (v.rate ?? 1) > 1 || !!v.fiat_rate;
/** The voice that fits best: the name has to start with (or, failing that, contain) the words, in English. More of the hints is better, then the most used. extra: voices that cost more than usual count too. */
export function choose(found, want, extra = false) {
  const W = typeof want === 'string' ? wishes(want)[0] : want, w = W.name.toLowerCase(), at = (v) => { const n = v.name.toLowerCase(); return n === w || (n.startsWith(w) && !/[a-z]/.test(n[w.length] ?? '')) ? 0 : n.includes(w) ? 1 : 2; };
  return found.filter((v) => (extra || !costly(v)) && (!v.language || v.language === 'en') && at(v) < 2).sort((a, b) => at(a) - at(b) || hits(b, W) - hits(a, W) || (b.cloned_by_count ?? 0) - (a.cloned_by_count ?? 0))[0] ?? null;
}
const args = process.argv.slice(2), opt = (k) => args.includes(`--${k}`), only = args.find((a) => a.startsWith('--only='))?.slice(7).split(','), dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'voice');
function ask(text, hidden) {
  return new Promise((done) => { const i = process.stdin; let s = ''; i.setEncoding('utf8'); if (hidden) i.setRawMode?.(true); process.stdout.write(text); i.resume(); const end = () => { i.off('data', on); i.setRawMode?.(false); i.pause(); if (hidden) process.stdout.write('\n'); done(s.replace(/\x1b\[20[01]~/g, '').trim()); }; const on = (d) => { for (const c of d) { if (c === '\x03') { i.setRawMode?.(false); process.stdout.write('\n'); process.exit(1); } if (c === '\r' || c === '\n') return end(); if (c === '\x7f') s = s.slice(0, -1); else s += c; } }; i.on('data', on); });
}
async function main() {
  fs.mkdirSync(dir, { recursive: true }); const file = (l) => path.join(dir, `${l.id}.mp3`), have = (l) => fs.existsSync(file(l)) && fs.statSync(file(l)).size > 400;
  const list = () => { const ids = voiceLines().filter(have).map((l) => l.id).sort(); fs.writeFileSync(path.join(dir, 'list.json'), `${JSON.stringify(ids)}\n`); return ids.length; };
  let todo = voiceLines().filter((l) => !(l.voice in ROLES) && (!only || only.includes(l.voice)) && (opt('redo') || !have(l)));
  if (opt('sample')) { const seen = new Map(); for (const l of todo) { const b = seen.get(l.voice), good = (x) => Math.abs(x.text.length - 60); if (!b || good(l) < good(b)) seen.set(l.voice, l); } todo = [...seen.values()]; }
  const size = (L) => L.reduce((n, l) => n + l.text.length, 0), who = [...new Set(todo.map((l) => l.voice))]; console.log(`${todo.length} lines to record for ${who.length} voices: about ${size(todo).toLocaleString('en-US')} credits.`); if (!todo.length) return console.log(`Nothing to do. ${list()} recordings are in place.`); if (opt('plan')) return;
  if (!process.stdin.isTTY) return console.log('Run this in a terminal window, so that you can type your key.');
  let key = '';
  const call = async (url, body) => { for (let n = 0; ; n++) { let r; try { r = await fetch(HOST + url, { method: body ? 'POST' : 'GET', headers: { 'xi-api-key': key, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body) }); } catch (e) { if (n < 4) { await new Promise((f) => setTimeout(f, 1500 * 2 ** n)); continue; } throw e; } if (r.ok) return r; const t = await r.text(); if ((r.status === 429 && !/quota/.test(t) || r.status >= 500) && n < 5) { await new Promise((f) => setTimeout(f, 1500 * 2 ** n)); continue; } let m = t; try { const d = JSON.parse(t).detail; m = d.message ?? JSON.stringify(d); } catch { /* not JSON */ } throw Object.assign(new Error(`${r.status}: ${m.slice(0, 300)}`), { status: r.status }); } };
  for (;;) {
    key = await ask('Paste your ElevenLabs API key and press Return (nothing shows as you paste): ', true); if (!key) return console.log('No key, nothing done.');
    try { await call('/v1/shared-voices?page_size=1'); console.log(`Key accepted (${key.length} characters).`); break; } catch (e) { if (![400, 401, 403].includes(e.status)) throw e; if (/key ID/i.test(e.message)) console.log("That was the ID of the key. The key itself starts with sk_ and is shown only once, when it is made."); console.log(`ElevenLabs refused that key (${key.length} characters received): ${e.message}\nTry again right here, or press Return on an empty line to stop.\n`); }
  }
  const left = async () => { try { const u = await (await call('/v1/user/subscription')).json(); return u.character_limit - u.character_count; } catch { return null; } };
  const book = path.join(dir, 'cast.json'), cast = fs.existsSync(book) ? JSON.parse(fs.readFileSync(book, 'utf8')) : {}, used = new Set(Object.values(cast).map((v) => v.id)), missing = [];
  const note = {}, look = async (t) => (await (await call(`/v1/shared-voices?page_size=100&search=${encodeURIComponent(t)}`)).json()).voices;
  for (const v of who) if (!cast[v] || cast[v].want !== CAST[v]) {
    if (cast[v]) used.delete(cast[v].id); delete cast[v]; let hit = null, spare = null; const O = wishes(CAST[v]);
    for (const [k, W] of O.entries()) { const all = new Map(); for (const t of [W.name, ...W.hints.map((h) => `${W.name} ${h}`)]) for (const x of await look(t)) if (!used.has(x.voice_id)) all.set(x.voice_id, x); const L = [...all.values()]; hit = choose(L, W); const dear = choose(L, W, true); if (dear && costly(dear) && (!hit || hits(dear, W) > hits(hit, W))) note[v] = `"${dear.name}" costs extra`; if (!hit) { note[v] ??= `no "${W.name}"`; continue; } if (W.hints.length && !hits(hit, W) && k < O.length - 1) { spare ??= hit; note[v] ??= `no "${W.hints.join(' ')}" ${W.name}`; hit = null; continue; } if (W.hints.length && !hits(hit, W)) note[v] ??= `no "${W.hints.join(' ')}" one of that name`; if (k) note[v] = `${note[v]}, so a stand-in`; break; }
    hit ??= spare; if (!hit) { missing.push(v); continue; } used.add(hit.voice_id); cast[v] = { want: CAST[v], name: hit.name, id: hit.voice_id, owner: hit.public_owner_id };
  }
  console.log(''); for (const v of who) console.log(`  ${v.replace(/^x-/, '').padEnd(12)} ${cast[v] ? cast[v].name : `NOT FOUND (${CAST[v]})`}${note[v] ? `   [${note[v]}]` : ''}`);
  if (missing.length) console.log(`\nNo voice found for: ${missing.join(', ')}. Their lines are left out for now; they keep chirping.`);
  todo = todo.filter((l) => cast[l.voice]); const L0 = await left(); console.log(`\nCost: about ${size(todo).toLocaleString('en-US')} credits.${L0 === null ? '' : ` You have ${L0.toLocaleString('en-US')}.`} These voices are also added to "My Voices" in your account.`);
  if (L0 !== null && L0 < size(todo)) console.log('That is more than you have: it will stop when they run out.'); fs.writeFileSync(path.join(dir, 'cast-found.txt'), `${who.map((v) => `${v}: ${cast[v]?.name ?? 'NOT FOUND'}${note[v] ? ` [${note[v]}]` : ''}`).join('\n')}\n`); for (;;) { const a = (await ask('Type yes and press Return to start, or no to stop: ')).toLowerCase(); if (a === 'yes' || a === 'y') break; if (a === 'no' || a === 'n') return console.log('Nothing was recorded.'); }
  fs.writeFileSync(book, `${JSON.stringify(Object.fromEntries(Object.entries(cast).sort()), null, 1)}\n`);
  for (const v of who) if (cast[v]) try { await call(`/v1/voices/add/${cast[v].owner}/${cast[v].id}`, { new_name: cast[v].name.slice(0, 90) }); } catch (e) { if (!/already/i.test(e.message)) console.log(`  ${v}: could not add the voice (${e.message})`); }
  let n = 0, stop = null; const bad = [], next = todo[Symbol.iterator](), work = async () => { for (const l of next) { if (stop) return; try { const r = await call(`/v1/text-to-speech/${cast[l.voice].id}?output_format=${FORMAT}`, { text: l.text, model_id: MODEL }), b = Buffer.from(await r.arrayBuffer()); fs.writeFileSync(`${file(l)}.part`, b); fs.renameSync(`${file(l)}.part`, file(l)); n++; if (n % 10 === 0 || n === todo.length) process.stdout.write(`\r  ${n} of ${todo.length} lines`); } catch (e) { if ([401, 402].includes(e.status) || /quota/i.test(e.message)) stop = e.message; else { bad.push(`${l.voice}: ${e.message}`); if (bad.length > 15 && bad.length > n) stop = e.message; } } } };
  await Promise.all(Array.from({ length: AT_ONCE }, work)); const all = list(), L1 = await left(); console.log(`\n${n} lines recorded.${L0 !== null && L1 !== null ? ` ${(L0 - L1).toLocaleString('en-US')} credits used, ${L1.toLocaleString('en-US')} left.` : ''} ${all} recordings are in place.`);
  if (stop) console.log(`Stopped early: ${stop}`); if (bad.length) console.log(`${bad.length} lines did not work; run this again to retry them. The first: ${bad[0]}`);
  if (opt('sample')) { console.log('\nTo listen, open these in data/voice:'); for (const l of todo) if (have(l)) console.log(`  ${l.voice.replace(/^x-/, '').padEnd(12)} ${l.id}.mp3`); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.log(`\nIt did not work: ${e.message}`); process.exitCode = 1; });
