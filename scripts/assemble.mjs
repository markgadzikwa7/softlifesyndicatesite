// Copies the portal build into the marketing site's output so both deploy as one
// Cloudflare Pages site: marketing at /, member portal at /app/.
import { cpSync, rmSync, existsSync } from 'node:fs';
const src = 'apps/portal/dist', dest = 'apps/web/dist/app';
if (!existsSync(src)) { console.error('portal not built'); process.exit(1); }
rmSync(dest, { recursive: true, force: true });
cpSync(src, dest, { recursive: true });
console.log('portal copied to', dest);
