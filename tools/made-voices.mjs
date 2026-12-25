// Takes the lines that tools/made-voices.html made and puts them with the recordings, as MP3. Needs ffmpeg. node tools/made-voices.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { madeLines, voiceLines } from '../test/voice-lines.js';
import { speechHome } from '../speech.mjs';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'voice'), from = path.join(speechHome(), 'clips'); let n = 0, gone = 0;
for (const l of madeLines()) { const to = path.join(dir, `${l.id}.mp3`), at = path.join(from, `${l.id}.wav`); if (fs.existsSync(to)) continue; if (!fs.existsSync(at)) { gone++; continue; } const booth = /^x-(hank|birdie|roz|duke|horn)$/.test(l.voice), ends = 'silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.06,areverse';   /* clips of the booth follow each other closely, so no silence at the ends */
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', at, ...(booth ? ['-af', ends] : []), '-ac', '1', '-ar', '24000', '-b:a', booth ? '40k' : '48k', '-map_metadata', '-1', to]); n++; }
const old = JSON.parse(fs.readFileSync(path.join(dir, 'list.json'), 'utf8')), ids = [...new Set([...old, ...voiceLines().filter((l) => fs.existsSync(path.join(dir, `${l.id}.mp3`))).map((l) => l.id)])].filter((id) => fs.existsSync(path.join(dir, `${id}.mp3`))).sort(); fs.writeFileSync(path.join(dir, 'list.json'), `${JSON.stringify(ids)}\n`); console.log(`${n} lines added, ${gone} still to be made, ${ids.length} recordings in all.`);
