import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientRoot = path.resolve(__dirname, '..');
const targetDir = path.join(clientRoot, 'public', 'vad');

fs.rmSync(targetDir, { recursive: true, force: true });
fs.mkdirSync(targetDir, { recursive: true });

function findExistingDir(candidates) {
  return candidates.find((p) => fs.existsSync(p));
}

const vadDist = findExistingDir([
  path.join(clientRoot, 'node_modules', '@ricky0123', 'vad-web', 'dist'),
  path.join(clientRoot, '..', 'node_modules', '@ricky0123', 'vad-web', 'dist')
]);

// Must match the exact onnxruntime-web version used by @ricky0123/vad-web (nested first!)
const ortDist = findExistingDir([
  path.join(clientRoot, 'node_modules', '@ricky0123', 'vad-web', 'node_modules', 'onnxruntime-web', 'dist'),
  path.join(clientRoot, 'node_modules', 'onnxruntime-web', 'dist'),
  path.join(clientRoot, '..', 'node_modules', 'onnxruntime-web', 'dist')
]);

if (vadDist) {
  for (const file of fs.readdirSync(vadDist)) {
    if (file.endsWith('.onnx') || file.endsWith('worklet.bundle.min.js')) {
      fs.copyFileSync(path.join(vadDist, file), path.join(targetDir, file));
    }
  }
}

if (ortDist) {
  for (const file of fs.readdirSync(ortDist)) {
    if (
      file.endsWith('.wasm') ||
      file.endsWith('.mjs') ||
      file === 'ort-wasm-threaded.js' ||
      file === 'ort-wasm-threaded.worker.js'
    ) {
      fs.copyFileSync(path.join(ortDist, file), path.join(targetDir, file));
    }
  }
}

console.log('[VAD Assets] Copied matching Silero VAD and ONNX WASM assets to client/public/vad');
