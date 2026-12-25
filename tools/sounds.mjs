// Records the sound effects and the short film music with ElevenLabs, and then any spoken line that is still missing. Run it yourself, in a terminal, with your own key: node tools/sounds.mjs
//   The key is asked for once, not shown, kept only in memory and never written down. It says what it costs and starts only after you type yes.
//   What is there already is skipped, so it can be stopped at any time and started again.
//   Options: --plan (only counts, needs no key), --only=name,name (just these sounds), --redo (record again what is there; use it with --only).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FX, files } from '../src/audio/sounds.js';
import { voiceLines } from '../test/voice-lines.js';
import { ask, login, main as voices } from './voices.mjs';

const MODEL = 'eleven_text_to_sound_v3', FORMAT = 'mp3_44100_128', RATE = 40, AT_ONCE = 4, root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data'), dir = path.join(root, 'fx');
const args = process.argv.slice(2), opt = (k) => args.includes(`--${k}`), only = args.find((a) => a.startsWith('--only='))?.slice(7).split(','), num = (n) => Math.round(n).toLocaleString('en-US');
/** What is sent for one sound. Longer, freer pieces may stray further from the words. */
export const order = (name) => { const [text, secs, , , loop] = FX[name], cue = name.startsWith('cue'); return { text: cue || loop ? text : `${text}. Clean isolated sound effect, no music, no speech.`, duration_seconds: secs, prompt_influence: cue ? 0.4 : 0.55, loop: !!loop, model_id: MODEL }; };
async function main() {
  fs.mkdirSync(dir, { recursive: true }); const at = (f) => path.join(dir, `${f}.mp3`), have = (f) => fs.existsSync(at(f)) && fs.statSync(at(f)).size > 400, list = () => fs.writeFileSync(path.join(dir, 'list.json'), `${JSON.stringify(files().map(([f]) => f).filter(have).sort())}\n`);
  const first = (n) => (/^(ui|x|cue)/.test(n) ? 0 : n.startsWith('bed') ? 2 : 1), todo = files().filter(([f, n]) => (!only || only.includes(n)) && (opt('redo') || !have(f))).sort((a, b) => first(a[1]) - first(b[1])), cost = todo.reduce((q, [, n]) => q + FX[n][1] * RATE, 0);
  const said = only ? [] : voiceLines().filter((l) => !/^p\d$/.test(l.voice) && !fs.existsSync(path.join(root, 'voice', `${l.id}.mp3`))), words = said.reduce((q, l) => q + l.text.length, 0);
  console.log(`${todo.length} sounds: about ${num(cost)} credits. ${said.length} spoken lines: about ${num(words)} credits.`); list(); if ((!todo.length && !said.length) || opt('plan')) return;
  if (!process.stdin.isTTY) return console.log('Run this in a terminal window, so that you can type your key.'); const pass = await login(); if (!pass) return;
  const left = async () => { try { const u = await (await pass.call('/v1/user/subscription')).json(); return u.character_limit - u.character_count; } catch { return null; } }, L0 = await left(); if (L0 !== null) console.log(`You have ${num(L0)} credits.${L0 < cost + words ? ' That is less than this needs: it will stop when they run out.' : ''}`);
  for (;;) { const a = (await ask('Type yes and press Return to start, or no to stop: ')).toLowerCase(); if (a === 'yes' || a === 'y') break; if (a === 'no' || a === 'n') return console.log('Nothing was recorded.'); }
  let n = 0, stop = null; const bad = [], next = todo[Symbol.iterator](), work = async () => { for (const [f, name] of next) { if (stop) return; try { const r = await pass.call(`/v1/sound-generation?output_format=${FORMAT}`, order(name)), b = Buffer.from(await r.arrayBuffer()); if (b.length < 400) throw new Error('came back empty'); fs.writeFileSync(at(f), b); n++; if (n % 10 === 0 || n === todo.length) { list(); process.stdout.write(`\r  ${n} of ${todo.length} sounds `); } } catch (e) { if ([401, 402, 403].includes(e.status) || /quota|credits/i.test(e.message)) stop = e.message; else bad.push(`${f}: ${e.message}`); } } };
  await Promise.all(Array.from({ length: AT_ONCE }, work)); list(); console.log(`\n${n} sounds recorded.`); if (bad.length) console.log(`${bad.length} did not work; run this again to retry them. The first: ${bad[0]}`); if (stop) return console.log(`Stopped early: ${stop}`);
  if (said.length) { process.argv = process.argv.slice(0, 2); await voices(pass); } const L1 = await left(); if (L0 !== null && L1 !== null) console.log(`All done: ${num(L0 - L1)} credits used, ${num(L1)} left.`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.log(`\nIt did not work: ${e.message}`); process.exitCode = 1; });
