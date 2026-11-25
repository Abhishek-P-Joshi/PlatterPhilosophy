// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';
import keystatic from '@keystatic/astro';

// https://astro.build/config
export default defineConfig({
  // Pages are prerendered; only Keystatic's /keystatic and /api/keystatic routes run on demand.
  output: 'static',
  // Vercel image optimisation stays off: images are resized at build time with sharp.
  adapter: vercel({ imageService: false }),
  integrations: [react(), keystatic()],
});
