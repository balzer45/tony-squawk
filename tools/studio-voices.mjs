// Puts the lines from the voice studio with the recordings, as MP3, all at the same loudness. Needs ffmpeg. node tools/studio-voices.mjs <folder with <id>.wav> [again]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { studioLines, voiceLines } from '../test/voice-lines.js';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'voice'), [from, again] = process.argv.slice(2); let n = 0, gone = 0; if (!from) throw new Error('Which folder?');
for (const l of studioLines()) { const to = path.join(dir, `${l.id}.mp3`), at = path.join(from, `${l.id}.wav`); if (fs.existsSync(to) && !(again && fs.existsSync(at))) continue; if (!fs.existsSync(at)) { gone++; continue; } execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', at, '-ac', '1', '-ar', '32000', '-b:a', '56k', '-map_metadata', '-1', to]); n++; }
const old = JSON.parse(fs.readFileSync(path.join(dir, 'list.json'), 'utf8')), ids = [...new Set([...old, ...voiceLines().map((l) => l.id)])].filter((id) => fs.existsSync(path.join(dir, `${id}.mp3`))).sort(); fs.writeFileSync(path.join(dir, 'list.json'), `${JSON.stringify(ids)}\n`); console.log(`${n} lines added, ${gone} still to be made, ${ids.length} recordings in all.`);
