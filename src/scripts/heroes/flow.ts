// flow.ts — the home hero: an authored ASCII chart of the thesis.
// Over ~8 seconds it draws a year of demand (load) left to right against a dashed
// "firm capacity" ceiling; where demand spikes above the ceiling it hatches the
// "curtailed" region. It completes, holds, then replays. Clean line art, labeled
// so it reads at a glance. Pure math, no deps; shared by the SSR initial frame and
// the client animation so they cannot drift.
//
// frame(t, mx, my): t seconds; (mx, my) optional cursor in character coordinates
// (negative = none) draws a faint vertical guide to read the load at that time.

export const COLS = 104;
export const ROWS = 26;

const L = 10;
const R = 4;
const T = 3;
const BM = 4;
const X0 = L;
const X1 = COLS - R;
const Y0 = T;
const Y1 = ROWS - BM;
const PW = X1 - X0;
const PH = Y1 - Y0;
const CAP_FRAC = 0.6;
const Y_CAP = Y1 - Math.round(CAP_FRAC * PH);
const PERIOD = 10; // seconds: draw for 8, hold for 2, then loop

// demand over a year, u in [0,1] -> value in [0,1]
function demand(u: number): number {
  let d =
    0.46 +
    0.16 * Math.sin(u * 2 * Math.PI) +
    0.1 * Math.sin(u * 2 * Math.PI * 4 + 1) +
    0.07 * Math.sin(u * 2 * Math.PI * 11 + 2);
  for (const [c, w, h] of [
    [0.3, 0.03, 0.42],
    [0.52, 0.018, 0.5],
    [0.78, 0.025, 0.38],
  ]) {
    d += h * Math.exp(-(((u - c) / w) ** 2)); // heat-wave peaks above capacity
  }
  return Math.max(0, Math.min(1, d));
}

export function frame(t: number, mx = -1, my = -1): string {
  const tp = t % PERIOD;
  const prog = Math.min(1, tp / 8);
  const B: string[][] = Array.from({ length: ROWS }, () => Array(COLS).fill(' '));
  const put = (x: number, y: number, c: string) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && x < COLS && y >= 0 && y < ROWS) B[y][x] = c;
  };

  // axes
  for (let x = X0; x <= X1; x++) put(x, Y1, '-');
  for (let y = Y0; y <= Y1; y++) put(X0 - 1, y, '|');
  put(X0 - 1, Y1, '+');
  // faint grid dots
  for (let gy = Y0; gy < Y1; gy += 4) for (let x = X0; x <= X1; x += 3) if (B[gy][x] === ' ') put(x, gy, '.');
  // firm-capacity ceiling (dashed), present from the start
  for (let x = X0; x <= X1; x += 2) put(x, Y_CAP, '-');

  // demand curve up to the draw progress, hatching curtailment above the ceiling
  const xp = X0 + Math.round(prog * PW);
  let prevY: number | null = null;
  for (let x = X0; x <= xp; x++) {
    const u = (x - X0) / PW;
    const y = Y1 - Math.round(demand(u) * PH);
    if (y < Y_CAP) for (let yy = y; yy < Y_CAP; yy++) put(x, yy, '#'); // curtailed
    if (prevY !== null) {
      const a = Math.min(prevY, y);
      const b = Math.max(prevY, y);
      for (let yy = a; yy <= b; yy++) put(x, yy, '=');
    }
    put(x, y, '=');
    prevY = y;
  }
  // leading draw cursor (scan line)
  if (prog < 1) {
    const u = (xp - X0) / PW;
    const y = Y1 - Math.round(demand(u) * PH);
    for (let yy = Y0; yy <= Y1; yy++) if (B[yy][xp] === ' ') put(xp, yy, '|');
    put(xp, y, '@');
  }

  // hover guide: read the load at the cursor's time
  if (mx > X0 && mx < X1 && mx <= xp) {
    const cx = Math.round(mx);
    for (let yy = Y0; yy <= Y1; yy++) if (B[yy][cx] === ' ') put(cx, yy, ':');
    const u = (cx - X0) / PW;
    put(cx, Y1 - Math.round(demand(u) * PH), 'O');
  }

  // labels
  const lab = (x: number, y: number, s: string) => {
    for (let i = 0; i < s.length; i++) put(x + i, y, s[i]);
  };
  lab(X0, Y0 - 1, 'load (MW)');
  lab(X1 - 13, Y_CAP - 1, 'firm capacity');
  if (prog > 0.33) lab(28, Y0 + 1, 'curtailed');
  lab(X1 - 4, Y1 + 2, 'year');

  return B.map((r) => r.join('')).join('\n');
}
