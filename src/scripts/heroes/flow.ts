// flow.ts — animated ASCII flow field for the home hero.
// A domain-warped interference field with a traveling "current" pulse, mapped to
// a density ramp. Pure math, no deps; shared by the SSR initial frame and the
// client animation so they can't drift.

export const COLS = 100;
export const ROWS = 26;

// low -> high visual density
const RAMP = " .'`:,;-~=+ox*%#@";

export function frame(t: number, cols: number = COLS, rows: number = ROWS): string {
  let out = '';
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      // monospace cells are ~2x taller than wide, so scale y more
      const px = (x - cols / 2) * 0.09;
      const py = (y - rows / 2) * 0.17;
      // domain warp -> organic, flowing contours
      const w = Math.sin(px * 1.3 + t * 0.6) + Math.cos(py * 1.1 - t * 0.5);
      const ax = px + 0.9 * Math.sin(py * 0.7 + t * 0.45 + w * 0.5);
      const ay = py + 0.9 * Math.cos(px * 0.6 - t * 0.35);
      let v =
        Math.sin(ax * 1.1 + t) * Math.cos(ay * 1.3 - t * 0.7) +
        0.6 * Math.sin((ax + ay) * 0.9 + t * 0.5);
      // a bright "current" that sweeps left -> right, like power flowing a line
      const sweep = ((t * 0.22) % 1) * (cols + 40) - 20;
      const band = Math.exp(-((x - sweep) * (x - sweep)) / (2 * 81));
      v += 1.1 * band * Math.sin(ay * 2.0 - t * 3);
      // normalize ~[-2.7, 2.7] -> [0, 1]
      let n = (v + 2.7) / 5.4;
      n = n < 0 ? 0 : n > 1 ? 1 : n;
      out += RAMP[Math.min(RAMP.length - 1, (n * RAMP.length) | 0)];
    }
    out += '\n';
  }
  return out;
}
