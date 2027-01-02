// Puts what the web version needs to run the models in a browser into cloudflare-pwa/vendor/ai (src/ai): the programs, the pronouncing dictionary and Kokoro's 28 English voices. The models themselves are not in here: a player who wants them fetches them from their makers.
//   Everything comes from the public npm registry, pinned to one version and checked against its fingerprint. Nothing of it is in this repository, and a computer with the installed game does not need it.
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, copyFileSync, rmSync, writeFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
const NPM = 'https://registry.npmjs.org/';
/** [name, version, fingerprint, { file in the package: where it goes }] */
export const PACKAGES = [
  ['@wllama/wllama', '4.1.0', 'sha512-xth8DsL5/pxqZXf48TiY7Y+kRz/mmpxe8DMwuxeid8Mbzj5NoymuLVk4NpAlHxg2R8eD3bcFJv/IIVqGlF8HxQ==', { 'esm/index.js': 'wllama/index.js', 'esm/wasm/wllama.wasm': 'wllama/wllama.wasm', LICENCE: 'wllama/LICENCE.txt' }],
  ['@wllama/wllama-compat', '4.1.0', 'sha512-GeFY0QcMf96UJowP1vXGGT5Les1ImEKfZLTvu8lqB5BXjckXxW1F4DmuG4iV7tERR+UZ257cHqCjnt13wvGIAw==', { 'wasm/wllama.wasm': 'wllama/compat.wasm' }],
  ['@wllama/wllama', '2.4.0', 'sha512-KuVHeTUXcqHF01d85q3nWaRSVLpszULNGjO+nx4cyZ8sBjZvKSMViWNCfcs/1w2bqjyegERJzWsrdQSHSEoSlQ==', { 'esm/index.js': 'lite/index.js', 'esm/single-thread/wllama.wasm': 'lite/single.wasm', 'esm/multi-thread/wllama.wasm': 'lite/multi.wasm', LICENCE: 'lite/LICENCE.txt' }],   // for an iPhone or iPad with an older Safari
  ['onnxruntime-web', '1.31.1', 'sha512-5GeH+bWQ+HxM10z7erGlsWqryrwMbSvm/1tkIsKTT48g0fI19VXVVC435t4t7VsPdSQeS7NmuZPXrQ73k82URw==', { 'dist/ort.wasm.min.mjs': 'ort/ort.wasm.min.mjs', 'dist/ort-wasm-simd-threaded.mjs': 'ort/ort-wasm-simd-threaded.mjs', 'dist/ort-wasm-simd-threaded.wasm': 'ort/ort-wasm-simd-threaded.wasm' }],
  ['@met4citizen/headtts', '2.0.0', 'sha512-fXLWOQ1lauv35YSJEI2/kzeGk4opO3BWOKZlgsNM70JWQab0MOEbhqDKdLZCcZ1bWb7nxMTNmmeOna6Wh+omrw==', { 'modules/language-en-us.mjs': 'reader/language-en-us.mjs', 'modules/language.mjs': 'reader/language.mjs', 'modules/utils.mjs': 'reader/utils.mjs', 'dictionaries/en-us.txt': 'reader/en-us.txt', LICENSE: 'reader/LICENSE.txt' }],
  ['kokoro-js', '1.2.1', 'sha512-oq0HZJWis3t8lERkMJh84WLU86dpYD0EuBPtqYnLlQzyFP1OkyBRDcweAqCfhNOpltyN9j/azp1H6uuC47gShw==', { 'voices/': 'voices/', LICENSE: 'voices/LICENSE.txt' }],
];
export const NOTICE = `What is in this folder, and whose it is:
wllama 4.1.0 and 2.4.0, llama.cpp for browsers: MIT, Xuan-Son Nguyen and the llama.cpp authors
ONNX Runtime Web 1.31.1: MIT, Microsoft
HeadTTS 2.0.0, the reader: MIT, Mika Suominen; its dictionary is made from CMUdict: BSD, Carnegie Mellon University
Kokoro-82M voices, from kokoro-js 1.2.1: Apache 2.0, hexgrad
Fetched only if a player asks for them: Qwen3.5, Apache 2.0, Alibaba Cloud; SmolLM2, Apache 2.0, Hugging Face; Kokoro-82M, Apache 2.0, hexgrad
`;
async function tarball([name, version, sha]) {
  const url = `${NPM}${name}/-/${name.split('/').pop()}-${version}.tgz`; let why;
  for (let i = 0; i < 4; i++) { try { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status}`); const b = Buffer.from(await r.arrayBuffer()), got = `sha512-${createHash('sha512').update(b).digest('base64')}`; if (got !== sha) throw Object.assign(new Error(`${name} ${version} is not the file that was tested`), { wrong: true }); return b; } catch (e) { if (e.wrong) throw e; why = e; await new Promise((ok) => setTimeout(ok, 1500 * 2 ** i)); } } throw new Error(`${url}: ${why.message}`);
}
export async function buildWebAI(out) {
  const tmp = mkdtempSync(path.join(tmpdir(), 'tony-ai-')); let count = 0;
  try {
    await Promise.all(PACKAGES.map(async (p, i) => {
      const box = path.join(tmp, `${i}`), file = `${box}.tgz`; mkdirSync(box); writeFileSync(file, await tarball(p)); const r = spawnSync('tar', ['-xzf', file, '-C', box], { stdio: 'inherit' }); if (r.status !== 0) throw new Error(`${p[0]} could not be unpacked`);
      const put = (from, to) => { mkdirSync(path.dirname(path.join(out, to)), { recursive: true }); copyFileSync(path.join(box, 'package', from), path.join(out, to)); count++; };
      for (const [from, to] of Object.entries(p[3])) if (from.endsWith('/')) { for (const f of readdirSync(path.join(box, 'package', from))) if (/^[ab][fm]_[a-z]+\.bin$/.test(f)) put(from + f, to + f); } else put(from, to);
    })); writeFileSync(path.join(out, 'LICENCES.txt'), NOTICE);
  } finally { rmSync(tmp, { recursive: true, force: true }); } return count;
}
if (process.argv[1] && import.meta.filename === path.resolve(process.argv[1])) console.log(`${await buildWebAI(path.resolve(process.argv[2] ?? 'cloudflare-pwa/vendor/ai'))} files`);
