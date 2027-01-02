// What the web version can fetch so that birds answer and speak as they do on a computer (talker.mjs, voxforge.mjs): the same models, run by the player's own browser.
//   Every file is pinned to one version and checked against its fingerprint. They come from where their makers put them (Hugging Face); nothing is asked of anybody's server while playing.
//   Licences: Qwen3.5, SmolLM2 (the small one for phones) and Kokoro are Apache 2.0, wllama (llama.cpp for browsers) and ONNX Runtime MIT, the pronouncing dictionary BSD, the reader around it (HeadTTS) MIT.
const HUB = 'https://huggingface.co/';
export const CHAT = {
  tiny: { name: '360M', file: 'SmolLM2-360M-Instruct-Q4_K_M.gguf', url: `${HUB}unsloth/SmolLM2-360M-Instruct-GGUF/resolve/7813ab8d8dda070dc45cb1aa5f4932cf4cb67bad/SmolLM2-360M-Instruct-Q4_K_M.gguf`, size: 270590560, sha: '16c7f1667fea34bacad196a57b548effcb37614db4ab5677a20c8c7b823b9e63' },
  small: { name: '0.8B', file: 'Qwen3.5-0.8B-Q4_K_M.gguf', url: `${HUB}unsloth/Qwen3.5-0.8B-GGUF/resolve/6ab461498e2023f6e3c1baea90a8f0fe38ab64d0/Qwen3.5-0.8B-Q4_K_M.gguf`, size: 532517120, sha: 'bd258782e35f7f458f8aced1adc053e6e92e89bc735ba3be89d38a06121dc517' },
  mid: { name: '2B', file: 'Qwen3.5-2B-Q4_K_M.gguf', url: `${HUB}unsloth/Qwen3.5-2B-GGUF/resolve/f6d5376be1edb4d416d56da11e5397a961aca8ae/Qwen3.5-2B-Q4_K_M.gguf`, size: 1280835840, sha: 'aaf42c8b7c3cab2bf3d69c355048d4a0ee9973d48f16c731c0520ee914699223' },
  large: { name: '4B', file: 'Qwen3.5-4B-Q4_K_M.gguf', url: `${HUB}unsloth/Qwen3.5-4B-GGUF/resolve/1a02dbed1cdfe73efc3fa519c54126befb4faf68/Qwen3.5-4B-Q4_K_M.gguf`, size: 2740937888, sha: '00fe7986ff5f6b463e62455821146049db6f9313603938a70800d1fb69ef11a4' },
};
export const VOICE = { file: 'kokoro-v1.0-q8.onnx', url: `${HUB}onnx-community/Kokoro-82M-v1.0-ONNX/resolve/1939ad2a8e416c0acfeecc08a694d14ef25f2231/onnx/model_quantized.onnx`, size: 92361116, sha: 'fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478' };
/** What the web build puts beside the game (tools/web-ai.mjs). No other copy of the game has this folder. */
export const RUNTIME = '/vendor/ai/';
