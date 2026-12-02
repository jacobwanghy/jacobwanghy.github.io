// datacenter.ts — the homepage hero: an AI data center losing power. Three server
// racks (blades, LEDs, drive bays) are fed by a power line from a battery; most of
// that power leaves as waste heat — amber sparks rising off the racks and leaking
// from the line. Green = power in, amber = power lost. Rendered as three stacked
// layers (grey structure, green power, amber loss) so the colors read at a glance.
// Shared by the SSR initial frame and the client animation.

export const COLS = 120;
export const ROWS = 22;

const RACKS = [73, 88, 103];
const RW = 13;
const TOP = 3;
const BOT = 19;
const BUSY = 11;
const BUS0 = 7;
const SPEED = 14; // power-pulse columns/sec

const blank = (): string[][] => Array.from({ length: ROWS }, () => Array<string>(COLS).fill(' '));
const put = (g: string[][], x: number, y: number, c: string) => {
  if (x >= 0 && x < COLS && y >= 0 && y < ROWS) g[y][x] = c;
};
const frac = (a: number): number => {
  const s = Math.sin(a) * 43758.5453;
  return s - Math.floor(s);
};
const join = (g: string[][]): string => g.map((r) => r.join('').replace(/\s+$/, '')).join('\n');

// grey skeleton: rack frames, drive bays, unlit LEDs, battery, the power line bed
export function structureFrame(): string {
  const g = blank();
  for (const rx of RACKS) {
    for (let x = rx; x < rx + RW; x++) {
      put(g, x, TOP, '-');
      put(g, x, BOT, '-');
    }
    for (let y = TOP; y <= BOT; y++) {
      put(g, rx, y, '|');
      put(g, rx + RW - 1, y, '|');
    }
    for (const [cx, cy] of [
      [rx, TOP],
      [rx + RW - 1, TOP],
      [rx, BOT],
      [rx + RW - 1, BOT],
    ])
      put(g, cx, cy, '+');
    for (let y = TOP + 1; y < BOT; y++) {
      put(g, rx + 2, y, 'o'); // LED (unlit)
      for (let x = rx + 4; x < rx + RW - 1; x++) put(g, x, y, '=');
    }
  }
  // battery at the far left
  for (let y = BUSY - 2; y <= BUSY + 2; y++) {
    put(g, 1, y, '|');
    put(g, 4, y, '|');
  }
  for (let x = 2; x <= 3; x++) {
    put(g, x, BUSY - 2, '_');
    put(g, x, BUSY + 2, '_');
  }
  // power-line bed
  for (let x = BUS0; x < RACKS[0]; x++) put(g, x, BUSY, '-');
  return join(g);
}

// green power: the line's pulses flowing right, battery cell, lit LEDs
export function powerFrame(t: number): string {
  const g = blank();
  for (let x = BUS0; x < RACKS[0]; x++) put(g, x, BUSY, '-');
  const span = RACKS[0] - BUS0;
  for (let k = 0; k < 4; k++) {
    const px = BUS0 + ((t * SPEED + (k * span) / 4) % span);
    put(g, Math.round(px), BUSY, '>');
  }
  for (let y = BUSY - 1; y <= BUSY + 1; y++) for (let x = 2; x <= 3; x++) put(g, x, y, '#');
  const tb = Math.floor(t * 3);
  RACKS.forEach((rx, ri) => {
    for (let y = TOP + 1; y < BOT; y++) {
      if (frac(ri * 9.1 + y * 3.3 + tb * 1.7) > 0.3) put(g, rx + 2, y, 'o'); // lit LED
    }
    put(g, rx - 1, BUSY, '>'); // power entering the rack
  });
  return join(g);
}

// amber loss: waste heat rising off the racks + leaks off the power line
export function lossFrame(t: number): string {
  const g = blank();
  for (const rx of RACKS) {
    for (let y = TOP - 1; y >= 0; y--) {
      const h = TOP - y; // 1 at the rack, larger higher up
      const prob = 0.5 / h;
      for (let x = rx + 1; x < rx + RW - 1; x++) {
        const r = frac(x * 2.3 + (y - t * 3) * 5.1);
        if (r < prob) put(g, x, y, r < prob * 0.5 ? '.' : r < prob * 0.8 ? "'" : '*');
      }
    }
  }
  for (let x = BUS0 + 2; x < RACKS[0]; x += 4) {
    for (let y = BUSY - 1; y >= BUSY - 3; y--) {
      const r = frac(x * 1.7 + (y - t * 3) * 4.3);
      if (r < 0.33) put(g, x, y, r < 0.16 ? '.' : "'");
    }
  }
  return join(g);
}

export const staticStructure = structureFrame;
export const staticPower = (): string => powerFrame(0);
export const staticLoss = (): string => lossFrame(0.35);
