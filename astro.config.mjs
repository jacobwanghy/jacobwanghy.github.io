// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://jacobwang.space',
  trailingSlash: 'ignore',
  redirects: {
    '/builds': { status: 301, destination: '/' },
    '/prev': { status: 301, destination: '/' },
    '/awards': { status: 301, destination: '/' },
    '/now': { status: 301, destination: '/' },
    '/call': { status: 301, destination: '/' },
    '/thesis': { status: 301, destination: 'https://ballastgrid.com/thesis' },
  },
  build: { format: 'directory' },
});
