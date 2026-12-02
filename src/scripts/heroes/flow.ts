// flow.ts — the home hero: an ASCII scene of what we are building.
// Power flows along transmission corridors (pylons + lines) into an AI data
// center; at peak demand the incoming power is curtailed (pulses stall and fade,
// the load's lights go dark). Pure math + a char buffer, no deps; shared by the
// SSR initial frame and the client animation so they cannot drift.
//
// frame(t, mx, my): t seconds; (mx, my) optional cursor in character coordinates
// (negative = no cursor) to brighten the grid around the pointer.

export const COLS = 108;
export const ROWS = 24;

export function frame(t: number, mx = -1, my = -1): string {
  const B: string[][] = Array.from({ length: ROWS }, () => Array(COLS).fill(' '));
  const put = (x: number, y: number, ch: string) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && x < COLS && y >= 0 && y < ROWS) B[y][x] = ch;
  };

  const dcX = COLS - 16; // data-center left edge
  const lineRows = [5, 10, 15, 19]; // transmission corridors
  const lastRow = lineRows[lineRows.length - 1];

  // transmission lines
  for (const ly of lineRows) for (let x = 2; x < dcX - 1; x++) put(x, ly, '-');

  // pylons across the corridor band
  for (let x = 6; x < dcX - 2; x += 18) {
    for (let y = lineRows[0] - 2; y <= lastRow; y++) put(x, y, '|');
    put(x, lineRows[0] - 2, 'A');
    put(x - 1, lineRows[0] - 2, '/');
    put(x + 1, lineRows[0] - 2, '\\');
  }

  // demand cycles; its peaks force curtailment
  const demand = 0.5 + 0.5 * Math.sin(t * 0.5);
  const curtail = demand > 0.72;

  // power pulses flowing right along each corridor
  const glyphs = ['o', '*', '#', '%', '@'];
  for (let li = 0; li < lineRows.length; li++) {
    const ly = lineRows[li];
    const speed = 9 + li * 2.5;
    const span = dcX - 6;
    for (let k = 0; k < 3; k++) {
      let hx = 2 + (((t * speed) + (k * span) / 3) % span);
      if (curtail && hx > dcX - 10) {
        // held back before the data center: a fading trail (the curtailed hours)
        const d = dcX - 10;
        put(d, ly, '.');
        put(d - 2, ly, '.');
        put(d - 4, ly, '.');
        continue;
      }
      const g = glyphs[2 + (k % 3)];
      put(hx, ly, g);
      put(hx - 1, ly, '*');
      put(hx - 2, ly, 'o');
    }
  }

  // data-center block (server racks)
  for (let y = 4; y <= 20; y++)
    for (let x = dcX; x < dcX + 13; x++) {
      const edge = y === 4 || y === 20 || x === dcX || x === dcX + 12;
      B[y][x] = edge ? '#' : y % 2 === 0 ? '=' : ' ';
    }
  // feeders into the data center
  for (const ly of lineRows) for (let x = dcX - 3; x < dcX; x++) put(x, ly, curtail ? '.' : '-');
  // activity lights: on when served, dark when curtailed
  for (let y = 6; y <= 18; y += 2) put(dcX + 10, y, !curtail && Math.sin(t * 4 + y) > 0 ? 'o' : '.');
  // label
  const lbl = '[ AI LOAD ]';
  for (let i = 0; i < lbl.length; i++) put(dcX + 1 + i, 2, lbl[i]);

  // cursor "sensing": brighten the grid around the pointer, draw a reticle
  if (mx >= 0) {
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        const d = Math.hypot(x - mx, (y - my) * 2);
        if (d < 8 && B[y][x] === '-') B[y][x] = '=';
      }
    put(mx, my, '+');
  }

  return B.map((r) => r.join('')).join('\n');
}
