// Static build only. Cloudflare Pages serves dist/ as plain files (no Functions, so
// none of the free plan's 10 ms CPU limit applies). Set SITE_URL once the domain is bought.
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: process.env.SITE_URL || 'https://softlifesyndicate.pages.dev',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'auto' },
  compressHTML: true,
});
