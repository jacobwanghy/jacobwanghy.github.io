// @ts-check
import { defineConfig } from 'astro/config';

// Custom domain (CNAME = jacobwang.space) serves from the root, so no `base`.
// `site` is only used for absolute URLs in the sitemap / RSS / OG tags.
export default defineConfig({
  site: 'https://jacobwang.space',
  trailingSlash: 'ignore',
  build: {
    // Emit clean URLs: /builds instead of /builds/index.html where possible.
    format: 'directory',
  },
});
