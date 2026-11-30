// @ts-check
// Public site. Deployed by the `platter-philosophy` Vercel project to www.platterphilosophy.com (platterphilosophy.com redirects there).
// The editor is deployed separately with astro.cms.config.mjs (cms.platterphilosophy.com),
// so its GitHub sign-in cookie can never be read by scripts on the public site.
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';
import keystatic from '@keystatic/astro';
import { satteri } from '@astrojs/markdown-satteri';
import { stripHtml } from './src/lib/strip-html.mjs';
import { pagefindSearch } from './src/integrations/pagefind.mjs';

// Locally, `npm run dev` also serves the editor for convenience. On Vercel the public
// site never includes it, whatever environment variables are set.
const includeEditor = !process.env.VERCEL;

// https://astro.build/config
export default defineConfig({
  site: 'https://www.platterphilosophy.com',
  output: 'static',
  // Vercel image optimisation stays off: images are resized at build time with sharp.
  adapter: vercel({ imageService: false }),
  integrations: [pagefindSearch(), ...(includeEditor ? [react(), keystatic()] : [])],
  markdown: {
    processor: satteri({ mdastPlugins: [stripHtml] }),
  },
});
