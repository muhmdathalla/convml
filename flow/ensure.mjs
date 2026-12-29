import { existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
if (!existsSync('public/vendor/ffmpeg-core.wasm')) execSync('npm run build', { stdio: 'inherit' });
