/*
 * make-texture.mjs — generate the two background textures (public/texture-{dark,light}.svg).
 *
 * Goal: a faint "ruled paper" feel that looks drawn by hand, not a CSS grid.
 * The lines are slightly WAVY and UNEVENLY spaced (a seeded PRNG), with a touch
 * of grain, so the eye reads it as analog/worn rather than machine-perfect.
 *
 * Regenerate:  node scripts/make-texture.mjs
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'public');

const W = 1440;
const H = 960;

// small seeded PRNG so the "randomness" is fixed (reproducible build)
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// a gently wavy horizontal line as a quadratic path across the width
function wavyH(y, rnd) {
  const seg = 160;
  let d = `M0 ${(y + (rnd() - 0.5) * 1.6).toFixed(1)}`;
  for (let x = seg; x <= W; x += seg) {
    const cx = (x - seg / 2).toFixed(1);
    const cy = (y + (rnd() - 0.5) * 2.6).toFixed(1);
    const ey = (y + (rnd() - 0.5) * 2.2).toFixed(1);
    d += ` Q${cx} ${cy} ${x} ${ey}`;
  }
  return d;
}

function wavyV(x, rnd) {
  const seg = 160;
  let d = `M${(x + (rnd() - 0.5) * 1.6).toFixed(1)} 0`;
  for (let y = seg; y <= H; y += seg) {
    const cx = (x + (rnd() - 0.5) * 2.6).toFixed(1);
    const cy = (y - seg / 2).toFixed(1);
    const ex = (x + (rnd() - 0.5) * 2.2).toFixed(1);
    d += ` Q${cx} ${cy} ${ex} ${y}`;
  }
  return d;
}

function lines(stroke) {
  const rnd = mulberry32(0x4a61636f); // "Jaco" — fixed seed
  let s = '';
  // horizontal rules: uneven 36-60px gaps, varied opacity
  let y = 26;
  while (y < H) {
    const op = (0.016 + rnd() * 0.02).toFixed(3);
    s += `<path d="${wavyH(y, rnd)}" stroke="${stroke}" stroke-opacity="${op}" stroke-width="1" fill="none"/>`;
    y += 36 + rnd() * 24;
  }
  // a few verticals, sparser, fainter — hints at graph paper without the rigidity
  let x = 70;
  while (x < W) {
    const op = (0.01 + rnd() * 0.014).toFixed(3);
    s += `<path d="${wavyV(x, rnd)}" stroke="${stroke}" stroke-opacity="${op}" stroke-width="1" fill="none"/>`;
    x += 150 + rnd() * 90;
  }
  return s;
}

function svg(stroke, grainOpacity) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<defs><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" result="n"/><feColorMatrix in="n" type="saturate" values="0"/></filter></defs>
<rect width="${W}" height="${H}" filter="url(#grain)" opacity="${grainOpacity}"/>
${lines(stroke)}
</svg>`;
}

writeFileSync(join(out, 'texture-dark.svg'), svg('#e9edf3', 0.035));
writeFileSync(join(out, 'texture-light.svg'), svg('#15181c', 0.03));
console.log('wrote public/texture-dark.svg and public/texture-light.svg');
