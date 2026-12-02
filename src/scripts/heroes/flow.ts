// flow.ts — the home hero: a slowly rotating ASCII globe wrapped in a glowing
// power-grid network ("where compute meets the grid"). A Lambert-lit sphere gives
// smooth tonal shading; a graticule and a few bright nodes ride the surface and
// rotate. Rendered at 2x then box-averaged to characters for clean anti-aliasing,
// and mapped to a 70-level ramp. Pure math, no deps; shared by the SSR initial
// frame and the client animation so they cannot drift.
//
// frame(t, mx, my): t seconds (drives rotation); (mx, my) optional cursor in
// character coordinates (negative = none) adds a soft highlight on the sphere.

export const COLS = 96;
export const ROWS = 48;

const SS = 2; // supersampling
const RW = COLS * SS;
const RH = ROWS * SS;
const RAMP = "$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,\"^`'. ";
const LR = RAMP.length;

// light direction (upper-left, toward viewer)
const LX = -0.45 / 0.98;
const LY = -0.6 / 0.98;
const LZ = 0.66 / 0.98;

// grid nodes (lat, lon) riding the surface
const NODES: [number, number][] = [
  [0.4, 0.3],
  [0.1, -0.8],
  [-0.5, 0.9],
  [0.7, -0.2],
  [-0.2, -0.1],
  [0.25, 1.4],
];

function band(val: number, step: number, width: number): number {
  const m = ((val % step) + step) % step;
  const dd = Math.min(m, step - m) / width;
  return Math.exp(-dd * dd);
}

export function frame(t: number, mx = -1, my = -1): string {
  const ang = 0.6 + t * 0.18; // slow rotation (~35 s per turn)
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  // cursor in render space (sphere coords u,v in [-1,1])
  const hasCur = mx >= 0;
  const cu = hasCur ? (mx / COLS - 0.5) / 0.42 : 0;
  const cv = hasCur ? (my / ROWS - 0.5) / 0.42 : 0;

  // precompute visible node screen positions
  const vis: [number, number][] = [];
  for (const [la, lo] of NODES) {
    const px = Math.cos(la) * Math.sin(lo);
    const pz = Math.cos(la) * Math.cos(lo);
    const py = Math.sin(la);
    const vx = px * ca - pz * sa;
    const vz = px * sa + pz * ca;
    if (vz > 0) vis.push([vx, py]);
  }

  const buf = new Float32Array(RW * RH);
  for (let y = 0; y < RH; y++) {
    const v = (y + 0.5 - RH / 2) / (RH * 0.42);
    for (let x = 0; x < RW; x++) {
      const u = (x + 0.5 - RW / 2) / (RW * 0.42);
      const r2 = u * u + v * v;
      let val = 0;
      if (r2 <= 1) {
        const w = Math.sqrt(1 - r2);
        const lamb = Math.max(0, u * LX + v * LY + w * LZ);
        val = 0.1 + 0.85 * Math.pow(lamb, 1.1);
        // graticule (rotate normal about y)
        const rx = u * ca + w * sa;
        const rz = -u * sa + w * ca;
        const lat = Math.asin(Math.max(-1, Math.min(1, v)));
        const lon = Math.atan2(rx, rz);
        const g = band(lat, Math.PI / 9, 0.05) + band(lon, Math.PI / 9, 0.05);
        val += 0.5 * g * Math.sqrt(w);
        // nodes
        for (let i = 0; i < vis.length; i++) {
          const du = u - vis[i][0];
          const dv = v - vis[i][1];
          val += 0.9 * Math.exp(-((du * du + dv * dv) / 0.0016));
        }
        // cursor highlight
        if (hasCur) {
          const du = u - cu;
          const dv = v - cv;
          val += 0.5 * Math.exp(-((du * du + dv * dv) / 0.02));
        }
      } else if (r2 <= 1.15) {
        // atmosphere limb glow
        const dl = (Math.sqrt(r2) - 1) / 0.05;
        val = 0.14 * Math.exp(-dl * dl);
      }
      buf[y * RW + x] = val > 1 ? 1 : val;
    }
  }

  // box-average to characters
  const out: string[] = [];
  for (let cy = 0; cy < ROWS; cy++) {
    let row = '';
    for (let cx = 0; cx < COLS; cx++) {
      let s = 0;
      for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) s += buf[(cy * SS + j) * RW + (cx * SS + i)];
      const bn = Math.pow(s / (SS * SS), 0.95);
      row += RAMP[Math.min(LR - 1, ((1 - bn) * (LR - 1)) | 0)];
    }
    out.push(row.replace(/\s+$/, ''));
  }
  return out.join('\n');
}
