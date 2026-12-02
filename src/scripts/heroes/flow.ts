// flow.ts — the home hero: a shaded ASCII scene of what we build.
// A faint energy substrate carries glowing catenary transmission lines between
// lattice towers; comet-trail power pulses flow into an AI data center and are
// curtailed at peak demand (pulses stall, the load's lights go dark). Everything
// is drawn into a floating-point intensity field and mapped to a fine ramp, so
// the image is shaded with depth rather than sparse glyphs. Pure math, no deps;
// shared by the SSR initial frame and the client animation so they cannot drift.
//
// frame(t, mx, my): t seconds; (mx, my) optional cursor in character coordinates
// (negative = no cursor) to brighten the grid around the pointer.

export const COLS = 120;
export const ROWS = 30;

const RAMP = " .'`:,;-~=+ox*%#@"; // 16 steps, dark -> light
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

const DC_X = COLS - 20;
const DC_W = 17;
const DC_TOP = 5;
const DC_BOT = 24;
const CORRIDORS = [9, 15, 21];
const TOWERS = [10, 33, 56, 79];
const SAG = 1.6;
const PERIOD = 23; // tower spacing; the line sags one period between towers

// height of a corridor line at column x (catenary sag: 0 at towers, SAG mid-span)
function lineY(c: number, x: number): number {
  const ph = (((x - TOWERS[0]) % PERIOD) + PERIOD) % PERIOD;
  return c + SAG * (0.5 - 0.5 * Math.cos((ph / PERIOD) * 2 * Math.PI));
}

export function frame(t: number, mx = -1, my = -1): string {
  const I: Float32Array[] = Array.from({ length: ROWS }, () => new Float32Array(COLS));
  const glow = (x: number, y: number, amp: number, rx: number, ry: number) => {
    const x0 = Math.max(0, Math.floor(x - rx * 3));
    const x1 = Math.min(COLS - 1, Math.ceil(x + rx * 3));
    const y0 = Math.max(0, Math.floor(y - ry * 3));
    const y1 = Math.min(ROWS - 1, Math.ceil(y + ry * 3));
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++) {
        const dx = (i - x) / rx;
        const dy = (j - y) / ry;
        I[j][i] += amp * Math.exp(-(dx * dx + dy * dy));
      }
  };

  // 1) faint flowing substrate so the canvas has texture, not emptiness
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const v =
        Math.sin(x * 0.09 + t * 0.5) + Math.cos(y * 0.18 - t * 0.4) + Math.sin((x + y) * 0.06 + t * 0.3);
      I[y][x] += 0.055 * (0.5 + 0.5 * v / 3);
    }

  const demand = 0.5 + 0.5 * Math.sin(t * 0.45);
  const curtail = demand > 0.7;

  // 2) glowing catenary transmission lines
  for (const c of CORRIDORS) for (let x = 3; x < DC_X - 1; x++) glow(x, lineY(c, x), 0.5, 0.9, 0.7);

  // 3) lattice towers with cross-bracing
  for (const tx of TOWERS) {
    for (let y = CORRIDORS[0] - 3; y <= CORRIDORS[2] + 2; y++) {
      glow(tx, y, 0.5, 0.7, 0.6);
      if (y % 2 === 0) {
        glow(tx - 1.3, y, 0.25, 0.6, 0.6);
        glow(tx + 1.3, y, 0.25, 0.6, 0.6);
      }
    }
    glow(tx, CORRIDORS[0] - 3, 0.7, 1.2, 0.7);
  }

  // 4) comet power pulses flowing into the data center
  for (let ci = 0; ci < CORRIDORS.length; ci++) {
    const c = CORRIDORS[ci];
    const speed = 10 + ci * 3;
    const span = DC_X - 5;
    for (let k = 0; k < 3; k++) {
      let hx = 3 + (((t * speed) + (k * span) / 3) % span);
      let stalled = false;
      if (curtail && hx > DC_X - 16) {
        hx = DC_X - 16 - 2 * (0.5 + 0.5 * Math.sin(t * 5 + k));
        stalled = true;
      }
      for (let tr = 0; tr < 10; tr++) {
        const xx = hx - tr;
        glow(xx, lineY(c, xx), (stalled ? 0.5 : 1.0) * Math.exp(-tr / 3.2), 1.0, 0.7);
      }
    }
  }

  // 5) data center: a dense, structured, lit block
  for (let y = DC_TOP; y <= DC_BOT; y++)
    for (let x = DC_X; x < DC_X + DC_W; x++) {
      const edge = y === DC_TOP || y === DC_BOT || x === DC_X || x === DC_X + DC_W - 1;
      let a = edge ? 0.95 : y % 2 === 0 ? 0.5 : 0.18;
      if (!edge && y % 2 === 0 && x > DC_X + 2 && x < DC_X + DC_W - 2) {
        const on = !curtail && Math.sin(t * 3 + x * 1.7 + y) > 0.3; // blinking server lights
        if (on) a += 0.5;
      }
      I[y][x] += a;
    }
  // feeders; congestion shimmer when curtailed
  for (const c of CORRIDORS) for (let x = DC_X - 4; x < DC_X; x++) glow(x, lineY(c, x), curtail ? 0.12 : 0.6, 0.9, 0.7);
  if (curtail)
    for (let k = 0; k < 14; k++) {
      const x = DC_X - 16 + (Math.sin(t * 7 + k) * 0.5 + 0.5) * 6;
      const y = CORRIDORS[k % 3] + SAG * 0.5;
      glow(x, y, 0.5 * Math.abs(Math.sin(t * 9 + k)), 1.0, 0.7);
    }

  // 6) cursor sensing
  if (mx >= 0) glow(mx, my, 0.75, 6, 4);

  // map intensity -> ramp
  const grid: string[][] = [];
  for (let y = 0; y < ROWS; y++) {
    const row: string[] = [];
    for (let x = 0; x < COLS; x++) {
      const n = clamp(I[y][x], 0, 1);
      row.push(RAMP[Math.min(RAMP.length - 1, (n * RAMP.length) | 0)]);
    }
    grid.push(row);
  }
  // overlay the label crisply
  const lbl = '[ AI LOAD ]';
  for (let i = 0; i < lbl.length; i++) {
    const x = DC_X + 3 + i;
    if (x < COLS) grid[3][x] = lbl[i];
  }
  return grid.map((r) => r.join('')).join('\n');
}
