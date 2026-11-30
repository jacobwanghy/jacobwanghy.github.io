/*
 * voronoi.ts — "voronoi coverage, 24 drones"
 *
 * A swarm of drones drifts over water. Each drone owns a Voronoi cell (the
 * region of the surface it is the closest drone to). Every frame the drone
 * nudges toward the centroid of its own cell — this is Lloyd's algorithm, the
 * textbook coverage-control law: it spreads the swarm until each drone covers
 * an equal, convex patch. The cursor injects a density field the swarm is
 * drawn toward, so the fleet concentrates where you point (a "go look here").
 *
 * The Voronoi diagram is computed exactly, not faked: each cell is the unit
 * rectangle clipped by the perpendicular bisector between its drone and every
 * other drone (Sutherland-Hodgman half-plane clipping). With 24 drones that is
 * ~550 tiny polygon clips per frame — trivial at 60fps, and it gives real
 * polygon edges and centroids rather than a pixel approximation.
 */

import { palette, type HeroEnv, type HeroFactory } from './engine';

interface V {
  x: number;
  y: number;
}
interface Drone {
  x: number;
  y: number;
  vx: number;
  vy: number;
  seed: number;
}

const N = 24;

// Deterministic pseudo-random so the layout is stable frame-to-frame and the
// reduced-motion static frame looks identical to the live one at t=2s.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Clip a convex polygon by the half-plane {p : dot(p - m, n) <= 0}. */
function clipHalfPlane(poly: V[], mx: number, my: number, nx: number, ny: number): V[] {
  const out: V[] = [];
  const inside = (p: V) => (p.x - mx) * nx + (p.y - my) * ny <= 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ain = inside(a);
    const bin = inside(b);
    if (ain) out.push(a);
    if (ain !== bin) {
      // intersection of segment a->b with the boundary line
      const da = (a.x - mx) * nx + (a.y - my) * ny;
      const db = (b.x - mx) * nx + (b.y - my) * ny;
      const tt = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * tt, y: a.y + (b.y - a.y) * tt });
    }
  }
  return out;
}

function cellFor(d: Drone, others: Drone[], w: number, h: number): V[] {
  let poly: V[] = [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];
  for (const o of others) {
    if (o === d) continue;
    const nx = o.x - d.x;
    const ny = o.y - d.y;
    const mx = (o.x + d.x) / 2;
    const my = (o.y + d.y) / 2;
    poly = clipHalfPlane(poly, mx, my, nx, ny);
    if (poly.length < 3) break;
  }
  return poly;
}

/** Area-weighted centroid + area of a polygon (shoelace). */
function centroid(poly: V[]): { cx: number; cy: number; area: number } {
  let a = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const cross = p.x * q.y - q.x * p.y;
    a += cross;
    cx += (p.x + q.x) * cross;
    cy += (p.y + q.y) * cross;
  }
  a *= 0.5;
  if (Math.abs(a) < 1e-6) return { cx: poly[0]?.x ?? 0, cy: poly[0]?.y ?? 0, area: 0 };
  return { cx: cx / (6 * a), cy: cy / (6 * a), area: Math.abs(a) };
}

export const voronoiHero: HeroFactory = (env) => {
  let drones: Drone[] = [];

  function seedDrones(e: HeroEnv) {
    const r = rng(20240610);
    drones = Array.from({ length: N }, (_, i) => ({
      x: r() * e.width,
      y: r() * e.height,
      vx: 0,
      vy: 0,
      seed: i * 97 + 3,
    }));
  }

  return {
    layout(e) {
      if (drones.length === 0) seedDrones(e);
    },

    draw(ctx, e, t, dt) {
      const c = palette(e.theme);
      const { width: w, height: h } = e;
      const step = dt > 0 ? dt : 1 / 60;

      // --- water backdrop: slow caustic bands -----------------------------
      ctx.save();
      ctx.globalAlpha = e.theme === 'dark' ? 0.5 : 0.7;
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, e.theme === 'dark' ? '#0c1420' : '#eef4f3');
      grad.addColorStop(1, e.theme === 'dark' ? '#0a0f17' : '#e6eeec');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();

      ctx.strokeStyle = c.green;
      ctx.globalAlpha = e.theme === 'dark' ? 0.06 : 0.05;
      ctx.lineWidth = 1;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        const yy = (h / 5) * (i + 0.5);
        for (let x = 0; x <= w; x += 12) {
          const y = yy + Math.sin(x * 0.012 + t * 0.6 + i) * 10;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // --- coverage control update ---------------------------------------
      const px = e.pointer.x;
      const py = e.pointer.y;
      const pull = e.pointer.active ? 1 : 0;

      const cells: V[][] = [];
      for (const d of drones) {
        const cell = cellFor(d, drones, w, h);
        cells.push(cell);
        const { cx, cy } = centroid(cell);

        // Lloyd step: move toward the cell centroid.
        let tx = cx;
        let ty = cy;

        // Cursor density: bias the target toward the pointer, strongest nearby.
        if (pull) {
          const dx = px - d.x;
          const dy = py - d.y;
          const dist = Math.hypot(dx, dy) + 1;
          const wgt = Math.min(0.5, 120 / dist);
          tx += dx * wgt;
          ty += dy * wgt;
        }

        // gentle wandering so the swarm never looks frozen
        const wob = 10;
        tx += Math.sin(t * 0.7 + d.seed) * wob;
        ty += Math.cos(t * 0.5 + d.seed * 1.3) * wob;

        const k = 1.6; // relaxation rate
        d.vx += (tx - d.x) * k * step;
        d.vy += (ty - d.y) * k * step;
        d.vx *= 0.86;
        d.vy *= 0.86;
        d.x = Math.max(0, Math.min(w, d.x + d.vx * step * 60 * 0.03));
        d.y = Math.max(0, Math.min(h, d.y + d.vy * step * 60 * 0.03));
      }

      // --- draw cells -----------------------------------------------------
      for (let i = 0; i < drones.length; i++) {
        const cell = cells[i];
        if (cell.length < 3) continue;
        const { area } = centroid(cell);
        // smaller cell => denser coverage => warmer, slightly stronger fill
        const avg = (w * h) / N;
        const density = Math.max(0, Math.min(1, 1 - area / (avg * 1.6)));

        ctx.beginPath();
        ctx.moveTo(cell[0].x, cell[0].y);
        for (let k = 1; k < cell.length; k++) ctx.lineTo(cell[k].x, cell[k].y);
        ctx.closePath();

        ctx.fillStyle = c.green;
        ctx.globalAlpha = 0.03 + density * 0.1;
        ctx.fill();

        ctx.strokeStyle = c.green;
        ctx.globalAlpha = e.theme === 'dark' ? 0.28 : 0.22;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // --- draw drones ----------------------------------------------------
      for (const d of drones) {
        // coverage radius halo
        ctx.beginPath();
        ctx.arc(d.x, d.y, 16, 0, Math.PI * 2);
        ctx.fillStyle = c.indigo;
        ctx.globalAlpha = 0.07;
        ctx.fill();

        // body
        ctx.beginPath();
        ctx.arc(d.x, d.y, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = c.indigo;
        ctx.globalAlpha = 1;
        ctx.fill();

        // heading tick
        const sp = Math.hypot(d.vx, d.vy) + 1e-3;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + (d.vx / sp) * 7, d.y + (d.vy / sp) * 7);
        ctx.strokeStyle = c.indigo;
        ctx.globalAlpha = 0.6;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
  };
};
