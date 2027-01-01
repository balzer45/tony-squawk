// Exercise the actual browser branch with the same asynchronous messages and local WASM in Node.
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { workerURL } from '../src/party/chess/engine.js';
export function workerFixture() {
  let done = false;
  const later = fn => setImmediate(() => { if (!done) fn(); });
  const worker = { terminate() { done = true; }, postMessage(data) { later(() => ctx.onmessage({data})); } };
  const ctx = {
    location:new URL(workerURL.pathname, 'https://localhost'), onmessage:null, importScripts(){},
    WebAssembly, performance, TextEncoder, TextDecoder, console, setTimeout, clearTimeout, setInterval, clearInterval,
    async fetch(url) {
      const wasm = new URL(workerURL.href.replace(/js$/, 'wasm'));
      if (new URL(url).pathname !== wasm.pathname) throw Error('Unexpected URL ' + url);
      return new Response(readFileSync(wasm), { headers:{ 'Content-Type':'application/wasm' } });
    },
    postMessage(data) { later(() => worker.onmessage({data})); }
  };
  ctx.self = ctx;
  vm.runInNewContext(readFileSync(workerURL,'utf8'),ctx);
  return worker;
}
