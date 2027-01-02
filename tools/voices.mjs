// Records the voices of the game with ElevenLabs. Run it yourself, in a terminal, with your own key: node tools/voices.mjs
//   It asks for the key without showing it, keeps it only in memory, and never writes it down. It shows who gets which voice and what it costs, and starts only after you type yes.
//   Lines that are already recorded are skipped, so it can be stopped at any time and started again.
//   Options: --plan (only counts, needs no key), --sample (one short line for each voice, to listen first), --only=nana,al (just these), --redo (record again what is there; use it with --only).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { voiceLines } from '../test/voice-lines.js';
import { CAST, FIRST, RICH } from './cast.mjs';
export { CAST };

const HOST = 'https://api.elevenlabs.io', MODEL = 'eleven_v4', FORMAT = 'mp3_24000_48', FINE = 'mp3_44100_128', AT_ONCE = 4;
/** What is asked for, in order: [{ name, hints }]. */
export const wishes = (t) => t.split(' / ').map((o) => { const [name, h = ''] = o.split(' | '); return { name: name.trim(), hints: h.split(' ').filter(Boolean) }; });
/** The hints without #f or #m, which only say woman or man. */
const sure = (w) => w.hints.filter((h) => h[0] !== '#');
const hits = (v, w) => { const t = `${v.name} ${v.descriptive ?? ''} ${v.description ?? ''}`.toLowerCase(); return sure(w).reduce((n, h) => n + (v.name.toLowerCase().includes(h) ? 2 : t.includes(h) ? 1 : 0), 0); };
export const costly = (v) => (v.rate ?? 1) > 1 || !!v.fiat_rate;
/** The voice that fits best: the name has to start with (or, failing that, contain) the words, in English. More of the hints is better, then the most used. extra: voices that cost more than usual count too. */
export function choose(found, want, extra = false) {
  const all = typeof want === 'string' ? wishes(want)[0] : want, sex = all.hints.find((h) => h[0] === '#'), W = { name: all.name, hints: sure(all) }, w = W.name.toLowerCase(), at = (v) => { const n = v.name.toLowerCase(); return n === w || (n.startsWith(w) && !/[a-z]/.test(n[w.length] ?? '')) ? 0 : n.includes(w) ? 1 : 2; };
  return found.filter((v) => (extra || !costly(v)) && (!v.language || v.language === 'en') && (!sex || !v.gender || v.gender[0] === sex[1]) && at(v) < 2).sort((a, b) => at(a) - at(b) || hits(b, W) - hits(a, W) || (b.cloned_by_count ?? 0) - (a.cloned_by_count ?? 0))[0] ?? null;
}
const args = process.argv.slice(2), opt = (k) => args.includes(`--${k}`), only = args.find((a) => a.startsWith('--only='))?.slice(7).split(','), dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'voice');
export function ask(text, hidden) {
  return new Promise((done) => { const i = process.stdin; let s = ''; i.setEncoding('utf8'); if (hidden) i.setRawMode?.(true); process.stdout.write(text); i.resume(); const end = () => { i.off('data', on); i.setRawMode?.(false); i.pause(); if (hidden) process.stdout.write('\n'); done(s.replace(/\x1b\[20[01]~/g, '').trim()); }; const on = (d) => { for (const c of d) { if (c === '\x03') { i.setRawMode?.(false); process.stdout.write('\n'); process.exit(1); } if (c === '\r' || c === '\n') return end(); if (c === '\x7f') s = s.slice(0, -1); else s += c; } }; i.on('data', on); });
}
/** Plays the sample of a voice, where the computer has something to play it with. */
let playing = null;
async function hear(x) { try { playing?.kill(); if (!x.preview_url) return console.log('  (there is no sample of this one)'); const f = path.join(os.tmpdir(), 'tony-voice-sample.mp3'); fs.writeFileSync(f, Buffer.from(await (await fetch(x.preview_url)).arrayBuffer())); const p = playing = process.platform === 'darwin' ? spawn('afplay', [f], { stdio: 'ignore' }) : spawn('ffplay', ['-nodisp', '-autoexit', '-loglevel', 'quiet', f], { stdio: 'ignore' }); p.on('error', () => console.log(`  Listen here: ${x.preview_url}`)); } catch { console.log('  (the sample did not play)'); } }
/** Asks for the key until ElevenLabs takes it. Gives { call }, or null when nobody has one. */
export async function login() {
  let key = '';
  const call = async (url, body) => { for (let n = 0; ; n++) { let r; try { r = await fetch(HOST + url, { method: body ? 'POST' : 'GET', headers: { 'xi-api-key': key, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body) }); } catch (e) { if (n < 4) { await new Promise((f) => setTimeout(f, 1500 * 2 ** n)); continue; } throw e; } if (r.ok) return r; const t = await r.text(); if ((r.status === 429 && !/quota/.test(t) || r.status >= 500) && n < 5) { await new Promise((f) => setTimeout(f, 1500 * 2 ** n)); continue; } let m = t; try { const d = JSON.parse(t).detail; m = d.message ?? JSON.stringify(d); } catch { /* not JSON */ } throw Object.assign(new Error(`${r.status}: ${m.slice(0, 300)}`), { status: r.status }); } };
  for (;;) {
    key = await ask('Paste your ElevenLabs API key and press Return (nothing shows as you paste): ', true); if (!key) { console.log('No key, nothing done.'); return null; }
    try { await call('/v1/shared-voices?page_size=1'); console.log(`Key accepted (${key.length} characters).`); return { call }; } catch (e) { if (![400, 401, 403].includes(e.status)) throw e; if (/key ID/i.test(e.message)) console.log("That was the ID of the key. The key itself starts with sk_ and is shown only once, when it is made."); console.log(`ElevenLabs refused that key (${key.length} characters received): ${e.message}\nTry again right here, or press Return on an empty line to stop.\n`); }
  }
}
/** The names for list.json: those it had and those of today's lines, as long as there is a recording. Older ones stay, also when no line asks for them any more. */
export const listed = (was, now, have) => [...new Set([...was, ...now])].filter(have).sort();
/** pass: the way in, when a key has been given already and the answer was yes. */
export async function main(pass) {
  fs.mkdirSync(dir, { recursive: true }); const file = (l) => path.join(dir, `${l.id}.mp3`), have = (l) => fs.existsSync(file(l)) && fs.statSync(file(l)).size > 400;
  const list = () => { const at = path.join(dir, 'list.json'), was = fs.existsSync(at) ? JSON.parse(fs.readFileSync(at, 'utf8')) : [], ids = listed(was, voiceLines().map((l) => l.id), (id) => have({ id })); fs.writeFileSync(at, `${JSON.stringify(ids)}\n`); return ids.length; };
  let todo = voiceLines().filter((l) => (only ? only.includes(l.voice) : !/^(p\d|x-quill|x-dottie|x-mortimer|x-wayward|x-crumple|x-pep|x-ember|x-lush|x-silk|x-index|x-creak|x-sugar|x-ode|x-slate)$/.test(l.voice)) && (opt('redo') || !have(l)));
  const rank = (v) => FIRST.indexOf(v); todo.sort((a, b) => rank(a.voice) - rank(b.voice)); // in case the credits run out half way
  if (opt('sample')) { const seen = new Map(); for (const l of todo) { const b = seen.get(l.voice), good = (x) => Math.abs(x.text.length - 60); if (!b || good(l) < good(b)) seen.set(l.voice, l); } todo = [...seen.values()]; }
  const size = (L) => L.reduce((n, l) => n + l.text.length, 0), who = [...new Set(todo.map((l) => l.voice))]; console.log(`${todo.length} spoken lines to record for ${who.length} voices: about ${size(todo).toLocaleString('en-US')} credits.`); if (!todo.length) return console.log(`Nothing to do. ${list()} recordings are in place.`); if (opt('plan')) return;
  if (!process.stdin.isTTY) return console.log('Run this in a terminal window, so that you can type your key.');
  const call = pass?.call ?? (await login())?.call; if (!call) return;
  const left = async () => { try { const u = await (await call('/v1/user/subscription')).json(); return u.character_limit - u.character_count; } catch { return null; } };
  const book = path.join(dir, 'cast.json'), cast = fs.existsSync(book) ? JSON.parse(fs.readFileSync(book, 'utf8')) : {}, used = new Set(Object.values(cast).map((v) => v.id)), missing = [];
  const note = {}, look = async (t) => (await (await call(`/v1/shared-voices?page_size=100&search=${encodeURIComponent(t)}`)).json()).voices;
  const take = (v, x) => { cast[v] = { want: CAST[v], name: x.name, id: x.voice_id, owner: x.public_owner_id, ...((x.rate ?? 1) > 1 ? { rate: x.rate } : {}) }; };
  const rich = who.filter((v) => RICH.includes(v)), picks = {}, times = (v) => cast[v]?.rate ?? 1;
  for (const v of rich) { // the very best to be had: a few that fit, also those that cost more credits (never those that cost money), to be heard before one is taken
    const all = new Map(); for (const W of wishes(CAST[v])) for (const t of [W.name, ...sure(W).map((h) => `${W.name} ${h}`)]) for (const x of await look(t)) if (!x.fiat_rate && (!x.language || x.language === 'en') && x.gender !== 'female') all.set(x.voice_id, x);
    const words = wishes(CAST[v]).flatMap((W) => [W.name.toLowerCase(), ...sure(W)]), fit = (x) => { const n = x.name.toLowerCase(), d = `${x.description ?? ''} ${x.descriptive ?? ''}`.toLowerCase(); return words.reduce((q, w) => q + (n.includes(w) ? 3 : d.includes(w) ? 1 : 0), 0) + (x.category === 'professional' ? 2 : 0) + Math.log10(1 + (x.cloned_by_count ?? 0)); };
    picks[v] = [...all.values()].filter((x) => /santa|christmas|nick/i.test(x.name)).sort((a, b) => fit(b) - fit(a)).slice(0, 6); if (picks[v].length) take(v, picks[v][0]);
  }
  for (const v of who) if (!cast[v] || cast[v].want !== CAST[v]) {
    if (cast[v]) used.delete(cast[v].id); delete cast[v]; let hit = null, spare = null; const O = wishes(CAST[v]);
    for (const [k, W] of O.entries()) { const all = new Map(); for (const t of [W.name, ...sure(W).map((h) => `${W.name} ${h}`)]) for (const x of await look(t)) if (!used.has(x.voice_id)) all.set(x.voice_id, x); const L = [...all.values()]; hit = choose(L, W); const dear = choose(L, W, true); if (dear && costly(dear) && (!hit || hits(dear, W) > hits(hit, W))) note[v] = `"${dear.name}" costs extra`; if (!hit) { note[v] ??= `no "${W.name}"`; continue; } if (sure(W).length && !hits(hit, W) && k < O.length - 1) { spare ??= hit; note[v] ??= `no "${sure(W).join(' ')}" ${W.name}`; hit = null; continue; } if (sure(W).length && !hits(hit, W)) note[v] ??= `no "${sure(W).join(' ')}" one of that name`; if (k) note[v] = `${note[v]}, so a stand-in`; break; }
    hit ??= spare; if (!hit) { missing.push(v); continue; } used.add(hit.voice_id); cast[v] = { want: CAST[v], name: hit.name, id: hit.voice_id, owner: hit.public_owner_id };
  }
  console.log(''); for (const v of who) console.log(`  ${v.replace(/^x-/, '').padEnd(12)} ${cast[v] ? cast[v].name : `NOT FOUND (${CAST[v]})`}${note[v] ? `   [${note[v]}]` : ''}`);
  if (missing.length) console.log(`\nNo voice found for: ${missing.join(', ')}. Their lines are left out for now; they keep chirping.`);
  todo = todo.filter((l) => cast[l.voice]); const L0 = await left(), cost = () => Math.round(todo.reduce((q, l) => q + l.text.length * times(l.voice), 0)); console.log(`\nCost: about ${cost().toLocaleString('en-US')} credits.${L0 === null ? '' : ` You have ${L0.toLocaleString('en-US')}.`} These voices are also added to "My Voices" in your account.`);
  if (L0 !== null && L0 < cost()) console.log('That is more than you have: it will stop when they run out.'); fs.writeFileSync(path.join(dir, 'cast-found.txt'), `${who.map((v) => `${v}: ${cast[v]?.name ?? 'NOT FOUND'}${note[v] ? ` [${note[v]}]` : ''}`).join('\n')}\n`); const V = rich.find((v) => picks[v]?.length), choice = V ? picks[V] : [];
  if (V) { console.log(`\nFor ${V.replace(/^x-/, '')} you can choose. Type a number and press Return to hear that voice:`); choice.forEach((x, i) => console.log(`  ${i + 1}  ${x.name}${(x.rate ?? 1) > 1 ? `   (${x.rate} times the credits)` : ''}`)); }
  while (!pass) { const a = (await ask(V ? `Now chosen: ${cast[V].name}. A number to hear another, yes to record with this one, or no to stop: ` : 'Type yes and press Return to start, or no to stop: ')).toLowerCase(); if (choice[+a - 1]) { take(V, choice[+a - 1]); console.log(`  About ${cost().toLocaleString('en-US')} credits.`); await hear(choice[+a - 1]); continue; } if (a === 'yes' || a === 'y') break; if (a === 'no' || a === 'n') return console.log('Nothing was recorded.'); }
  fs.writeFileSync(book, `${JSON.stringify(Object.fromEntries(Object.entries(cast).sort()), null, 1)}\n`);
  for (const v of who) if (cast[v]) try { await call(`/v1/voices/add/${cast[v].owner}/${cast[v].id}`, { new_name: cast[v].name.slice(0, 90) }); } catch (e) { if (!/already/i.test(e.message)) console.log(`  ${v}: could not add the voice (${e.message})`); }
  let n = 0, stop = null; const bad = [], next = todo[Symbol.iterator](), work = async () => { for (const l of next) { if (stop) return; try { const r = await call(`/v1/text-to-speech/${cast[l.voice].id}?output_format=${RICH.includes(l.voice) ? FINE : FORMAT}`, { text: l.text, model_id: MODEL }), b = Buffer.from(await r.arrayBuffer()); fs.writeFileSync(`${file(l)}.part`, b); fs.renameSync(`${file(l)}.part`, file(l)); n++; if (n % 10 === 0 || n === todo.length) process.stdout.write(`\r  ${n} of ${todo.length} lines`); } catch (e) { if ([401, 402].includes(e.status) || /quota/i.test(e.message)) stop = e.message; else { bad.push(`${l.voice}: ${e.message}`); if (bad.length > 15 && bad.length > n) stop = e.message; } } } };
  await Promise.all(Array.from({ length: AT_ONCE }, work)); const all = list(), L1 = await left(); console.log(`\n${n} lines recorded.${L0 !== null && L1 !== null ? ` ${(L0 - L1).toLocaleString('en-US')} credits used, ${L1.toLocaleString('en-US')} left.` : ''} ${all} recordings are in place.`);
  if (stop) console.log(`Stopped early: ${stop}`); if (bad.length) console.log(`${bad.length} lines did not work; run this again to retry them. The first: ${bad[0]}`);
  if (opt('sample')) { console.log('\nTo listen, open these in data/voice:'); for (const l of todo) if (have(l)) console.log(`  ${l.voice.replace(/^x-/, '').padEnd(12)} ${l.id}.mp3`); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.log(`\nIt did not work: ${e.message}`); process.exitCode = 1; });
