/*
 * make-og.mjs — rasterise scripts/og.svg to public/og.png (1200x630).
 *
 * Regenerate after editing og.svg:
 *   npm i -D sharp && node scripts/make-og.mjs
 * sharp is intentionally NOT a committed dependency (it is a heavy native
 * module needed only to produce this one static asset).
 */
import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const svg = readFileSync(join(here, 'og.svg'));
const out = join(here, '..', 'public', 'og.png');

await sharp(svg, { density: 160 })
  .resize(1200, 630)
  .png()
  .toFile(out);

console.log('wrote', out);
