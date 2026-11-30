// Builds the Pagefind search index after `astro build` and writes it to /pagefind/ in the output.
// Only pages with data-pagefind-body (the recipe pages) are indexed.
//
// `astro dev` has no built HTML to index, so in dev /pagefind/ is served from the last build's
// copy in node_modules/.cache, and the result thumbnails (/_astro/…) from the last build's output.
// Run `npm run build:drafts` once to get search working in dev.
import { createReadStream, existsSync } from 'node:fs';
import { cp, rm } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as pagefind from 'pagefind';

const devCache = fileURLToPath(new URL('../../node_modules/.cache/pagefind/', import.meta.url));
const builtAssets = fileURLToPath(new URL('../../.vercel/output/static/_astro/', import.meta.url));

const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.webp': 'image/webp',
};

/** Connect middleware that serves files from `root`, or passes the request on. */
const serveFrom = (root) => (req, res, next) => {
  const file = normalize(join(root, decodeURIComponent((req.url ?? '').split('?')[0])));
  if (!file.startsWith(root) || !existsSync(file)) return next();
  res.setHeader('Content-Type', types[extname(file)] ?? 'application/octet-stream');
  createReadStream(file).pipe(res);
};

/** @returns {import('astro').AstroIntegration} */
export function pagefindSearch() {
  return {
    name: 'pagefind-search',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use('/pagefind/', serveFrom(devCache));
        server.middlewares.use('/_astro/', serveFrom(builtAssets));
      },
      'astro:build:done': async ({ dir, logger }) => {
        const site = fileURLToPath(dir);
        const { index, errors } = await pagefind.createIndex({});
        if (!index) throw new Error(`Pagefind: ${errors.join(', ')}`);
        const added = await index.addDirectory({ path: site });
        if (added.errors.length) throw new Error(`Pagefind: ${added.errors.join(', ')}`);
        const outputPath = join(site, 'pagefind');
        const written = await index.writeFiles({ outputPath });
        if (written.errors.length) throw new Error(`Pagefind: ${written.errors.join(', ')}`);
        await pagefind.close();
        logger.info(`Search index built (scanned ${added.page_count} pages; only recipe pages are indexed)`);

        if (!process.env.VERCEL) {
          await rm(devCache, { recursive: true, force: true });
          await cp(outputPath, devCache, { recursive: true });
        }
      },
    },
  };
}
