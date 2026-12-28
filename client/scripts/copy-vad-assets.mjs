import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientRoot = path.resolve(__dirname, '..');
const targetDir = path.join(clientRoot, 'public', 'vad');

fs.mkdirSync(targetDir, { recursive: true });

function findPackageDist(pkgName) {
  const candidates = [
    path.join(clientRoot, 'node_modules', ...pkgName.split('/'), 'dist'),
    path.join(clientRoot, '..', 'node_modules', ...pkgName.split('/'), 'dist')
  ];
  return candidates.find((p) => fs.existsSync(p));
}

const vadDist = findPackageDist('@ricky0123/vad-web');
const ortDist = findPackageDist('onnxruntime-web');

if (vadDist) {
  for (const file of fs.readdirSync(vadDist)) {
    if (file.endsWith('.onnx') || file.endsWith('.worklet.js') || file.endsWith('worklet.bundle.min.js')) {
      fs.copyFileSync(path.join(vadDist, file), path.join(targetDir, file));
    }
  }
}

if (ortDist) {
  for (const file of fs.readdirSync(ortDist)) {
    if (file.endsWith('.wasm') || file.endsWith('.mjs')) {
      fs.copyFileSync(path.join(ortDist, file), path.join(targetDir, file));
    }
  }
}

console.log('[VAD Assets] Copied WASM and Silero VAD assets to client/public/vad');
