// flow.ts — the home hero: the word BALLAST, charging up. A glowing front sweeps
// left to right filling the halftone letters with energy, holds full, discharges,
// and refills — "ballast" storing/steadying power. The letter intensities are a
// pre-rendered bold wordmark; the animation re-shades them each frame. Pure math,
// no deps; shared by the SSR initial frame and the client animation.
//
// frame(t, mx, my): t seconds; (mx, my) optional cursor (chars) adds a local flare.

export const COLS = 72;
export const ROWS = 7;

// base letter intensity (0-15 per cell) of the bold "BALLAST" wordmark
const GRID = [
  '0000ccccc8000000ccc00000cc0000000cc000000000ccc0000008ccc8000cccccccc000',
  '000ffffffff0000cffff0000fff000000ffc0000000cffff0000fffcfff08ffffffffc00',
  '000fff00cff0000ffcff8000fff000000ffc0000000ffcff8000fffc88000008ffc00000',
  '000ffffffff000fff0fff000fff000000ffc000000fff0fff0000ffffff00008ffc00000',
  '000fff000fff00ffffffff00fff000000ffc000000fffffffc00cc000fff0008ffc00000',
  '000fffffffff0fffcccfff00fffffff00fffffff0fffcccfff00fffcfff00008ffc00000',
  '0008ccccc8000cc00000cc00ccccccc00ccccccc0cc00000cc0008cfc8000000cc000000',
];
const BASE: number[][] = GRID.map((r) => r.split('').map((c) => parseInt(c, 16) / 15));

const RAMP = " .'`:,;-~=+ox*%#@";
const LR = RAMP.length;

const FILL = 2.6;
const HOLD = 1.6;
const FADE = 0.9;
const PERIOD = FILL + HOLD + FADE;
const REST = 0.42; // brightness of an uncharged letter

const sig = (z: number) => 1 / (1 + Math.exp(-z));

export function frame(t: number, mx = -1, my = -1): string {
  const tp = ((t % PERIOD) + PERIOD) % PERIOD;
  let frontX: number;
  let fade = 0; // 0 = full brightness, 1 = fully discharged to REST
  if (tp < FILL) {
    frontX = (tp / FILL) * (COLS + 8) - 4;
  } else if (tp < FILL + HOLD) {
    frontX = COLS + 8;
  } else {
    frontX = COLS + 8;
    fade = (tp - FILL - HOLD) / FADE;
  }
  const charging = tp < FILL;

  const out: string[] = [];
  for (let y = 0; y < ROWS; y++) {
    let row = '';
    for (let x = 0; x < COLS; x++) {
      const base = BASE[y][x];
      if (base < 0.05) {
        row += ' ';
        continue;
      }
      const charge = sig((frontX - x) / 2.2); // 0..1, smooth front
      let m = REST + (1 - REST) * charge; // charged -> bright, else dim
      if (fade > 0) m = REST + (m - REST) * (1 - fade); // discharge
      let v = base * m;
      if (charging) {
        const d = x - frontX;
        v += base * 0.9 * Math.exp(-(d * d) / 18); // glowing front edge
      }
      if (mx >= 0) {
        const du = x - mx;
        const dv = (y - my) * 2;
        v += base * 0.8 * Math.exp(-(du * du + dv * dv) / 10);
      }
      v = v > 1 ? 1 : v;
      row += RAMP[Math.min(LR - 1, (v * LR) | 0)];
    }
    out.push(row.replace(/\s+$/, ''));
  }
  return out.join('\n');
}
