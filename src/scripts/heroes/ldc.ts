// ldc.ts — the homepage hero: a load-duration curve, drawn in block characters.
// 96 bars of a plausible demand shape start shuffled and sort themselves into a
// descending curve (tallest left, falling right), the way a power system's load
// sorts into its duration curve. Abstract and calm, not a chart. Shared by the SSR
// initial frame and the client animation so both draw the exact same values.

export const ROWS = 6; // bars span up to ROWS rows x 8 levels
export const MAXLVL = ROWS * 8; // 48 eighths
const BLOCKS = [' ', '▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'];

// A plausible demand shape -> n integer heights in eighths (1..MAXLVL). A double
// daily peak (morning + evening) over a slow seasonal swell, plus a little noise —
// not uniform random, so sorted it falls off like real demand.
export function genValues(n = 96): number[] {
  const raw: number[] = [];
  for (let i = 0; i < n; i++) {
    const day = i / n; // 0..1 across the window
    const daily =
      0.55 + 0.28 * Math.sin(2 * Math.PI * day * 2 - 1.1) + 0.1 * Math.sin(2 * Math.PI * day - 0.4);
    const seasonal = 0.1 * Math.sin(2 * Math.PI * day * 0.5);
    const noise = (Math.random() - 0.5) * 0.08;
    raw.push(daily + seasonal + noise);
  }
  const lo = Math.min(...raw);
  const hi = Math.max(...raw);
  return raw.map((x) => Math.max(1, Math.round(((x - lo) / (hi - lo || 1)) * MAXLVL)));
}

// render heights (eighths) as ROWS lines of block characters, bottom-aligned
export function renderFrame(arr: number[]): string {
  const lines: string[] = [];
  for (let r = 0; r < ROWS; r++) {
    const bandBottom = (ROWS - 1 - r) * 8; // eighths below this row
    let line = '';
    for (let c = 0; c < arr.length; c++) {
      const lvl = Math.max(0, Math.min(8, arr[c] - bandBottom));
      line += BLOCKS[lvl];
    }
    lines.push(line);
  }
  return lines.join('\n');
}

export const descending = (a: number[]): number[] => [...a].sort((x, y) => y - x);

// pack/unpack values as 2-hex-digit chars so SSR can hand the client the exact
// same demand sample through a data attribute (no load-time flash or mismatch).
export const pack = (a: number[]): string => a.map((v) => v.toString(16).padStart(2, '0')).join('');
export const unpack = (s: string): number[] => {
  const out: number[] = [];
  for (let i = 0; i < s.length; i += 2) out.push(parseInt(s.slice(i, i + 2), 16));
  return out;
};
