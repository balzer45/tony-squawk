// Turns downloaded songs into the game's music: node tools/music.mjs <folder with the downloads>
// Each is levelled to the same loudness, trimmed of silence at both ends, saved as a small MP3 in data/music, and named in list.json. Needs ffmpeg. The key is found by the name in tunes.js;
// a second download of the same song ("Name (1).m4a") becomes its second version.
import { execFile } from 'node:child_process';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { CAROLS, TUNES as SONGS } from '../src/audio/tunes.js';
const TUNES = { ...SONGS, ...CAROLS };
const from = process.argv[2], to = path.join(import.meta.dirname, '..', 'data', 'music'), run = promisify(execFile), plain = (s) => s.normalize('NFD').replace(/[^a-z0-9]/gi, '').toLowerCase(); mkdirSync(to, { recursive: true });
const jobs = []; for (const f of readdirSync(from).filter((x) => /\.(m4a|mp3|wav)$/i.test(x)).sort()) {
  const base = f.replace(/\.\w+$/, ''), n = +(/ \((\d)\)$/.exec(base)?.[1] ?? 0), name = plain(base.replace(/ \(.*\)$/, '').split(' - ').at(-1)), key = Object.keys(TUNES).find((k) => plain(TUNES[k].name) === name); if (key) jobs.push([f, n ? `${key}-${n + 1}` : key]);
}
const one = async ([f, out]) => {
  const ends = 'silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.3,areverse', src = path.join(from, f);
  const m = JSON.parse(/\{[^{}]*"input_i"[^{}]*\}/.exec((await run('ffmpeg', ['-hide_banner', '-i', src, '-af', `${ends},loudnorm=I=-16:TP=-1.5:LRA=20:print_format=json`, '-f', 'null', '-'], { maxBuffer: 1e8 })).stderr)[0]);
  await run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-map', '0:a:0', '-map_metadata', '-1', '-af', `${ends},loudnorm=I=-16:TP=-1.5:LRA=20:linear=true:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}`, '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '96k', path.join(to, `${out}.mp3`)]);
  console.log(`${out}: ${f} (was ${m.input_i} LUFS)`);
};
const all = [...jobs]; await Promise.all([0, 1, 2, 3].map(async () => { while (all.length) await one(all.shift()); }));
writeFileSync(path.join(to, 'list.json'), `${JSON.stringify(readdirSync(to).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)).sort())}\n`);
const missing = Object.keys(TUNES).filter((k) => !jobs.some(([, o]) => o === k)); console.log(`${jobs.length} songs.${missing.length ? ` Still without a recording: ${missing.join(', ')}` : ''}`);
