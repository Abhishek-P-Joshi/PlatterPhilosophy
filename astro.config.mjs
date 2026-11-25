// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';
import keystatic from '@keystatic/astro';

// Keystatic's local mode has no sign-in, so the editor is only included on Vercel
// once GitHub mode (which requires a GitHub login) is configured.
const onVercel = Boolean(process.env.VERCEL);
const cmsEnabled = !onVercel || process.env.PUBLIC_KEYSTATIC_STORAGE === 'github';

// https://astro.build/config
export default defineConfig({
  // Pages are prerendered; only Keystatic's /keystatic and /api/keystatic routes run on demand.
  output: 'static',
  // Vercel image optimisation stays off: images are resized at build time with sharp.
  adapter: vercel({ imageService: false }),
  integrations: cmsEnabled ? [react(), keystatic()] : [],
});
