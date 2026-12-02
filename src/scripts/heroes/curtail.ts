// curtail.ts — the homepage hero: a flexible connection, drawn. A scrolling,
// block-filled demand curve meets a capacity ceiling; the demand that punches
// through the ceiling is curtailed — shed above the line as sparks of energy.
// Two layers: the delivered energy (solid, grey) and the curtailed energy +
// ceiling (sparks, accent). Move the cursor up/down to raise or lower the
// ceiling and watch curtailment grow or vanish — the whole idea, live.
// Shared by the SSR initial frame and the client animation.

export const COLS = 130;
export const ROWS = 18;
const SCROLL = 9; // columns per second
const BLOCKS = [' ', '▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'];

// a plausible demand signal: daily swell + ripple, with occasional sharp peaks
function demand(p: number): number {
  let d =
    0.5 + 0.18 * Math.sin(p * 0.09) + 0.12 * Math.sin(p * 0.041 + 1.1) + 0.07 * Math.sin(p * 0.19 + 0.4);
  d += 0.3 * Math.max(0, Math.sin(p * 0.047 + 0.6) - 0.22); // frequent peaks that overshoot the cap
  return Math.max(0.08, Math.min(1, d));
}

const frac = (a: number): number => {
  const s = Math.sin(a) * 43758.5453;
  return s - Math.floor(s);
};

// delivered energy: solid fill from the floor up to min(demand, capacity)
export function frameDeliver(t: number, capFrac: number): string {
  const cap = capFrac * (ROWS - 1);
  const lines: string[] = [];
  for (let r = 0; r < ROWS; r++) {
    const lv = ROWS - 1 - r;
    let line = '';
    for (let x = 0; x < COLS; x++) {
      const h = demand(x + t * SCROLL) * (ROWS - 1);
      const dl = Math.min(h, cap);
      if (lv + 1 <= dl) line += '█';
      else if (lv < dl) line += BLOCKS[1 + Math.floor((dl - lv) * 7)];
      else line += ' ';
    }
    lines.push(line);
  }
  return lines.join('\n');
}

// ceiling line + curtailed energy shed as sparks above it
export function frameCurtail(t: number, capFrac: number): string {
  const cap = capFrac * (ROWS - 1);
  const capI = Math.round(cap);
  const tb = Math.floor(t * 7); // spark flicker rate
  const lines: string[] = [];
  for (let r = 0; r < ROWS; r++) {
    const lv = ROWS - 1 - r;
    let line = '';
    for (let x = 0; x < COLS; x++) {
      let ch = ' ';
      if (lv === capI && x % 3 !== 2) ch = '-'; // dashed capacity ceiling
      const h = demand(x + t * SCROLL) * (ROWS - 1);
      if (lv > capI && lv < h) {
        const span = Math.max(1, h - cap);
        const prob = 0.72 * (1 - (lv - cap) / span); // denser near the line, thinning upward
        if (frac(x * 12.99 + lv * 78.23 + tb * 37.72) < prob) {
          const c2 = frac(x * 3.1 + lv * 1.7 + tb * 0.9);
          ch = c2 < 0.5 ? '.' : c2 < 0.8 ? "'" : '*';
        }
      }
      line += ch;
    }
    lines.push(line);
  }
  return lines.join('\n');
}

export const DEFAULT_CAP = 0.58;
export const staticDeliver = (): string => frameDeliver(0, DEFAULT_CAP);
export const staticCurtail = (): string => frameCurtail(0, DEFAULT_CAP);
