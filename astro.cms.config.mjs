// @ts-check
// Editor only. Deployed by the `platter-philosophy-cms` Vercel project to cms.platterphilosophy.com
// with the build command `npm run build:cms`. It builds none of the site's pages: srcDir points
// at an empty folder, so the deployment serves only /keystatic and /api/keystatic.
// Keystatic itself reads keystatic.config.ts from the project root (which re-exports cms/).
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';
import keystatic from '@keystatic/astro';

// Local mode has no sign-in, so refuse to deploy the editor without GitHub mode.
if (process.env.VERCEL && process.env.PUBLIC_KEYSTATIC_STORAGE !== 'github') {
  throw new Error('The editor deployment needs PUBLIC_KEYSTATIC_STORAGE=github and the Keystatic GitHub App variables.');
}

// https://astro.build/config
export default defineConfig({
  site: 'https://cms.platterphilosophy.com',
  srcDir: './cms/site',
  output: 'static',
  adapter: vercel({ imageService: false }),
  integrations: [react(), keystatic()],
  redirects: { '/': { status: 302, destination: '/keystatic' } },
});
