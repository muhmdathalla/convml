import { cpSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
mkdirSync('../public/vendor', { recursive: true });
for (const source of [
  '@ffmpeg/core/dist/umd/ffmpeg-core.js',
  '@ffmpeg/core/dist/umd/ffmpeg-core.wasm',
  'onnxruntime-web/dist/ort.wasm.min.mjs',
  'onnxruntime-web/dist/ort-wasm-simd-threaded.mjs',
  'onnxruntime-web/dist/ort-wasm-simd-threaded.wasm',
  'peerjs/dist/peerjs.min.js',
  'qrcode-generator/qrcode.js',
  'jszip/dist/jszip.min.js',
  'pdf-lib/dist/pdf-lib.min.js',
  'pdfjs-dist/build/pdf.min.mjs',
  'pdfjs-dist/build/pdf.worker.min.mjs',
  'pdfjs-dist/cmaps',
  'pdfjs-dist/standard_fonts',
  'docx-preview/dist/docx-preview.min.js',
])
  cpSync('node_modules/' + source, '../public/vendor/' + source.split('/').pop(), { recursive: true });
cpSync('node_modules/demucs-web/src', '../public/vendor/demucs', {recursive:true});
cpSync('node_modules/demucs-web/LICENSE', '../public/vendor/demucs/LICENSE');
