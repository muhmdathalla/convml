import { cpSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
mkdirSync('../public/vendor', { recursive: true });
for (const source of [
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
