import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Served from /app on the marketing site's Cloudflare Pages project (one origin = one
// Supabase redirect URL). The root build copies dist/ into apps/web/dist/app.
export default defineConfig({
  base: '/app/',
  envPrefix: ['VITE_', 'PUBLIC_'],
  plugins: [svelte()],
  server: { port: 5173 },
  build: { target: 'es2022' },
});
