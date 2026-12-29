import { existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
if (!existsSync('public/vendor/pdf.min.mjs')) execSync('npm run build', { stdio: 'inherit' });
