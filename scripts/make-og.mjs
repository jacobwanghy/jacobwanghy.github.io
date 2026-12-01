/*
 * make-og.mjs — rasterise the OG SVGs in scripts/ to public/*.png (1200x630).
 *
 * Regenerate after editing any og*.svg:
 *   npm i -D sharp && node scripts/make-og.mjs
 * sharp is intentionally NOT a committed dependency (heavy native module needed
 * only to produce these static assets).
 */
import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const pub = join(here, '..', 'public');

const cards = [
  { svg: 'og.svg', png: 'og.png' },
  { svg: 'og-forever.svg', png: 'og-forever.png' },
  { svg: 'og-staying-confused.svg', png: 'og-staying-confused.png' },
  { svg: 'og-the-hundred-year-flood.svg', png: 'og-the-hundred-year-flood.png' },
];

for (const { svg, png } of cards) {
  const buf = readFileSync(join(here, svg));
  await sharp(buf, { density: 160 }).resize(1200, 630).png().toFile(join(pub, png));
  console.log('wrote', join('public', png));
}
