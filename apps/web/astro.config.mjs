// Static build only. Cloudflare Pages serves dist/ as plain files (no Functions, so
// none of the free plan's 10 ms CPU limit applies). Override with SITE_URL for previews.
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: process.env.SITE_URL || 'https://softlifesyndicate.co.za',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'auto' },
  compressHTML: true,
  // Keep every script as an external file: the CSP (script-src 'self') blocks inline scripts.
  vite: { build: { assetsInlineLimit: 0 } },
});
