/*
 * headroom.ts — "feeder headroom, 300 MW query"
 *
 * A stylised distribution grid. Nodes are substations/feeders; each has a firm
 * capacity and a current load, so its headroom = capacity - load (MW of spare
 * room). Load flows pulse along the lines as travelling dots, their speed set
 * by how loaded each line is. Nodes glow by spare capacity.
 *
 * The "300 MW query" is the product question: given a 300 MW load looking for a
 * connection, which nodes can take it? Nodes with headroom >= 300 light up
 * (feasible); the rest dim out. Hover a node to read its exact headroom.
 *
 * This is the headroom demo in miniature, and it builds on the flexible-load
 * hosting-capacity method from the IEEE paper.
 */

import { palette, type HeroEnv, type HeroFactory } from './engine';

interface Node {
  x: number; // fraction of width
  y: number; // fraction of height
  cap: number; // firm capacity, MW
  load: number; // current load, MW
}
interface Edge {
  a: number;
  b: number;
  flow: number; // 0..1 utilisation, drives pulse speed/density
}

const QUERY_MW = 300;

// Deterministic topology (fractions of the canvas), so it reads the same every
// load and matches the reduced-motion static frame.
const NODES: Node[] = [
  { x: 0.12, y: 0.32, cap: 520, load: 180 },
  { x: 0.26, y: 0.6, cap: 400, load: 330 },
  { x: 0.33, y: 0.2, cap: 610, load: 210 },
  { x: 0.46, y: 0.44, cap: 480, load: 120 },
  { x: 0.52, y: 0.74, cap: 350, load: 300 },
  { x: 0.62, y: 0.26, cap: 560, load: 400 },
  { x: 0.7, y: 0.56, cap: 520, load: 160 },
  { x: 0.8, y: 0.36, cap: 440, load: 350 },
  { x: 0.86, y: 0.68, cap: 600, load: 250 },
  { x: 0.4, y: 0.84, cap: 500, load: 210 },
  { x: 0.9, y: 0.2, cap: 380, load: 120 },
];

const EDGES: Edge[] = [
  { a: 0, b: 2, flow: 0.4 },
  { a: 0, b: 1, flow: 0.7 },
  { a: 1, b: 3, flow: 0.5 },
  { a: 2, b: 3, flow: 0.3 },
  { a: 3, b: 5, flow: 0.55 },
  { a: 3, b: 4, flow: 0.8 },
  { a: 4, b: 9, flow: 0.6 },
  { a: 5, b: 6, flow: 0.35 },
  { a: 5, b: 7, flow: 0.65 },
  { a: 6, b: 8, flow: 0.3 },
  { a: 7, b: 8, flow: 0.7 },
  { a: 7, b: 10, flow: 0.45 },
  { a: 6, b: 4, flow: 0.5 },
];

function headroom(n: Node) {
  return n.cap - n.load;
}

export const headroomHero: HeroFactory = () => {
  let px: number[] = [];
  let py: number[] = [];
  let hovered = -1;

  function project(e: HeroEnv) {
    const padX = e.width * 0.08;
    const padY = e.height * 0.12;
    px = NODES.map((n) => padX + n.x * (e.width - 2 * padX));
    py = NODES.map((n) => padY + n.y * (e.height - 2 * padY));
  }

  return {
    layout(e) {
      project(e);
    },

    draw(ctx, e, t) {
      const c = palette(e.theme);
      if (px.length === 0) project(e);

      // hover detection
      hovered = -1;
      if (e.pointer.active) {
        let best = 22 * 22;
        for (let i = 0; i < NODES.length; i++) {
          const dx = e.pointer.x - px[i];
          const dy = e.pointer.y - py[i];
          const d2 = dx * dx + dy * dy;
          if (d2 < best) {
            best = d2;
            hovered = i;
          }
        }
      }

      // --- edges + flowing load pulses -----------------------------------
      for (const ed of EDGES) {
        const x1 = px[ed.a];
        const y1 = py[ed.a];
        const x2 = px[ed.b];
        const y2 = py[ed.b];

        ctx.strokeStyle = c.line;
        ctx.globalAlpha = 1;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // pulses: more + faster when the line is more heavily loaded
        const count = 1 + Math.round(ed.flow * 3);
        const speed = 0.12 + ed.flow * 0.3;
        for (let k = 0; k < count; k++) {
          const u = (t * speed + k / count) % 1;
          const x = x1 + (x2 - x1) * u;
          const y = y1 + (y2 - y1) * u;
          ctx.beginPath();
          ctx.arc(x, y, 1.6, 0, Math.PI * 2);
          ctx.fillStyle = c.indigo;
          ctx.globalAlpha = 0.55 * (1 - Math.abs(0.5 - u) * 1.2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // --- nodes ----------------------------------------------------------
      for (let i = 0; i < NODES.length; i++) {
        const hr = headroom(NODES[i]);
        const feasible = hr >= QUERY_MW;
        const x = px[i];
        const y = py[i];

        // feasibility glow
        const pulse = 0.5 + 0.5 * Math.sin(t * 1.6 + i);
        const glow = feasible ? c.green : c.muted;
        ctx.beginPath();
        ctx.arc(x, y, feasible ? 13 + pulse * 3 : 9, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.globalAlpha = feasible ? 0.1 + pulse * 0.1 : 0.05;
        ctx.fill();

        // node core
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fillStyle = feasible ? c.green : c.muted;
        ctx.globalAlpha = 1;
        ctx.fill();

        if (feasible) {
          ctx.beginPath();
          ctx.arc(x, y, 7, 0, Math.PI * 2);
          ctx.strokeStyle = c.green;
          ctx.globalAlpha = 0.5;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      // --- hover tooltip --------------------------------------------------
      if (hovered >= 0) {
        const n = NODES[hovered];
        const hr = headroom(n);
        const x = px[hovered];
        const y = py[hovered];
        const label = `headroom ${hr} MW`;
        const sub = hr >= QUERY_MW ? 'can take 300 MW' : `short ${QUERY_MW - hr} MW`;

        ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
        const wds = Math.max(ctx.measureText(label).width, ctx.measureText(sub).width);
        const bw = wds + 20;
        const bh = 40;
        let bx = x + 14;
        let by = y - bh - 8;
        if (bx + bw > e.width) bx = x - bw - 14;
        if (by < 0) by = y + 14;

        ctx.fillStyle = e.theme === 'dark' ? 'rgba(12,16,23,0.94)' : 'rgba(255,255,255,0.96)';
        ctx.strokeStyle = c.line;
        ctx.globalAlpha = 1;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.rect(bx, by, bw, bh);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = c.ink;
        ctx.fillText(label, bx + 10, by + 17);
        ctx.fillStyle = hr >= QUERY_MW ? c.green : c.warm;
        ctx.fillText(sub, bx + 10, by + 32);

        // connector dot
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.strokeStyle = c.ink;
        ctx.globalAlpha = 0.6;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    },
  };
};
