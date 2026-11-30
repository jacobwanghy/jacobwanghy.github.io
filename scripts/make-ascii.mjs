/*
 * make-ascii.mjs — generate the homepage "fig. 1" ASCII art: a line of
 * electricity transmission pylons joined by sagging (catenary) power lines.
 * "where compute meets the grid", rendered as worn ASCII in the Duet spirit.
 *
 * Pure ASCII so it aligns in any monospace font. Regenerate:
 *   node scripts/make-ascii.mjs
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '..', 'src', 'ascii');
mkdirSync(outDir, { recursive: true });

const COLS = 104;
const ROWS = 15;
const g = Array.from({ length: ROWS }, () => Array(COLS).fill(' '));
const put = (x, y, ch) => {
  x = Math.round(x);
  y = Math.round(y);
  if (x >= 0 && x < COLS && y >= 0 && y < ROWS && g[y][x] === ' ') g[y][x] = ch;
};
const force = (x, y, ch) => {
  x = Math.round(x);
  y = Math.round(y);
  if (x >= 0 && x < COLS && y >= 0 && y < ROWS) g[y][x] = ch;
};

// slight seeded irregularity (worn feel)
function prng(s) {
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const rnd = prng(0x4a61636f);

const pylons = [18, 52, 86];
const topY = 1; // mast top (upper shield wire)
const arm1Y = 3; // upper cross arm
const arm2Y = 6; // lower cross arm
const groundY = ROWS - 1;
const baseY = groundY - 1;
const A1 = 4; // half-width of upper arm
const A2 = 6; // half-width of lower arm

const nodes = pylons.map((px) => ({
  px,
  top: [px, topY],
  a1L: [px - A1, arm1Y],
  a1R: [px + A1, arm1Y],
  a2L: [px - A2, arm2Y],
  a2R: [px + A2, arm2Y],
}));

// --- sagging conductors between consecutive pylons (draw first, behind) ---
function conductor(x1, y1, x2, y2, sag, ch) {
  const lo = Math.round(Math.min(x1, x2));
  const hi = Math.round(Math.max(x1, x2));
  for (let x = lo; x <= hi; x++) {
    const t = (x - x1) / (x2 - x1);
    const y = y1 + (y2 - y1) * t + sag * 4 * t * (1 - t);
    // dotted: skip some cells so it reads as a thin wire
    if (x % 2 === 0) put(x, y, ch);
  }
}
for (let i = 0; i < nodes.length - 1; i++) {
  const a = nodes[i];
  const b = nodes[i + 1];
  conductor(a.a1L[0], a.a1L[1], b.a1L[0], b.a1L[1], 1.4, '.');
  conductor(a.a1R[0], a.a1R[1], b.a1R[0], b.a1R[1], 1.4, '.');
  conductor(a.a2L[0], a.a2L[1], b.a2L[0], b.a2L[1], 2.0, '.');
  conductor(a.a2R[0], a.a2R[1], b.a2R[0], b.a2R[1], 2.0, '.');
}

// --- pylons (drawn on top) ---
for (const px of pylons) {
  for (let y = topY; y <= baseY; y++) force(px, y, '|'); // mast
  force(px, topY, "'"); // shield-wire tip
  // upper arm
  for (let d = -A1; d <= A1; d++) force(px + d, arm1Y, d === 0 ? '+' : '-');
  // flare between arms
  force(px - 1, arm1Y + 1, '/');
  force(px + 1, arm1Y + 1, '\\');
  // lower arm
  for (let d = -A2; d <= A2; d++) force(px + d, arm2Y, d === 0 ? '+' : '-');
  // splayed legs down to the ground
  for (let y = arm2Y + 1, w = 1; y <= baseY; y++, w++) {
    force(px - w, y, '/');
    force(px + w, y, '\\');
    force(px, y, '|');
  }
}

// --- ground: faint, evenly broken baseline ---
for (let x = 0; x < COLS; x++) {
  if (x % 3 === 0) put(x, groundY, '.');
  else if (x % 9 === 4) put(x, groundY, '_');
}

const art = g
  .map((r) => r.join('').replace(/\s+$/, ''))
  .join('\n')
  .replace(/\n+$/, '');
writeFileSync(join(outDir, 'grid.txt'), art + '\n');
console.log(art);
