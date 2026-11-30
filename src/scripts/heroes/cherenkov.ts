/*
 * cherenkov.ts — "cherenkov cones, n = 1.00 / 1.33 / 1.50"
 *
 * A charged particle crosses three stacked media. In each medium, if it moves
 * faster than light does there (beta > 1/n), it radiates a cone of light at the
 * Cherenkov angle, cos(theta_c) = 1 / (n * beta), measured from the track.
 *
 * The physics is honest:
 *   - top layer  n = 1.00 (vacuum): threshold beta > 1 is never met, so it
 *     stays dark — vacuum genuinely does not produce Cherenkov light.
 *   - middle     n = 1.33 (water):  theta_c ~ 41 deg at beta ~ 1
 *   - bottom     n = 1.50 (glass):  theta_c ~ 48 deg — a wider, brighter cone
 * Denser medium -> larger angle -> wider wake, which is exactly what you see.
 *
 * This is the CERN Beamline-for-Schools detector idea rendered as an animation.
 * Click anywhere to fire a particle down from that x position.
 */

import { palette, type HeroEnv, type HeroFactory } from './engine';

interface Layer {
  n: number;
  top: number; // fraction of height
  bottom: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number; // direction, normalized-ish; magnitude sets fall speed
  beta: number; // v / c, in (0, 1)
  life: number;
  born: number;
}

const LAYERS: Layer[] = [
  { n: 1.0, top: 0.0, bottom: 0.34 },
  { n: 1.33, top: 0.34, bottom: 0.67 },
  { n: 1.5, top: 0.67, bottom: 1.0 },
];

function layerAt(yFrac: number): Layer {
  for (const l of LAYERS) if (yFrac >= l.top && yFrac < l.bottom) return l;
  return LAYERS[LAYERS.length - 1];
}

export const cherenkovHero: HeroFactory = () => {
  const particles: Particle[] = [];
  let spawnTimer = 0;

  function spawn(e: HeroEnv, x: number) {
    particles.push({
      x,
      y: -10,
      vx: (Math.sin(x) * 0.05), // tiny deterministic lateral drift
      vy: 1,
      beta: 0.92 + 0.07 * Math.abs(Math.sin(x * 0.3)), // 0.92..0.99
      life: 0,
      born: 0,
    });
    if (particles.length > 14) particles.shift();
  }

  return {
    layout() {},

    onClick(e, x) {
      spawn(e, x);
    },

    draw(ctx, e, t, dt) {
      const c = palette(e.theme);
      const { width: w, height: h } = e;
      const step = dt > 0 ? dt : 1 / 60;

      // --- media layers ---------------------------------------------------
      for (let i = 0; i < LAYERS.length; i++) {
        const l = LAYERS[i];
        const y0 = l.top * h;
        const y1 = l.bottom * h;
        ctx.fillStyle = c.ink;
        ctx.globalAlpha = e.theme === 'dark' ? 0.015 * (i + 1) : 0.02 * (i + 1);
        ctx.fillRect(0, y0, w, y1 - y0);

        if (i > 0) {
          ctx.strokeStyle = c.line;
          ctx.globalAlpha = 1;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, y0);
          ctx.lineTo(w, y0);
          ctx.stroke();
        }

        // tiny mono index label at the right edge
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = c.muted;
        ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`n = ${l.n.toFixed(2)}`, w - 12, y0 + (i === 0 ? 20 : 16));
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';

      // --- ambient spawns -------------------------------------------------
      spawnTimer += step;
      if (spawnTimer > 1.7) {
        spawnTimer = 0;
        spawn(e, w * (0.2 + 0.6 * Math.abs(Math.sin(t))));
      }

      // --- integrate & draw particles ------------------------------------
      const fall = h * 0.42; // px/sec vertical speed
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += step;
        p.x += p.vx * fall * step;
        p.y += p.vy * fall * step;

        if (p.y > h + 20) {
          particles.splice(i, 1);
          continue;
        }

        const yFrac = p.y / h;
        const layer = layerAt(Math.max(0, Math.min(0.999, yFrac)));
        const nb = layer.n * p.beta;

        // reverse direction of travel (cones trail behind the particle)
        const vlen = Math.hypot(p.vx, p.vy) || 1;
        const backAngle = Math.atan2(-p.vy / vlen, -p.vx / vlen);

        if (nb > 1) {
          const thetaC = Math.acos(1 / nb); // emission angle from the track
          const coneLen = Math.min(h * 0.5, (p.y + 10) * 1.05);
          const col = layer.n > 1.4 ? c.indigo : c.green;

          for (const sign of [-1, 1]) {
            const a = backAngle + sign * thetaC;
            const ex = p.x + Math.cos(a) * coneLen;
            const ey = p.y + Math.sin(a) * coneLen;
            const g = ctx.createLinearGradient(p.x, p.y, ex, ey);
            g.addColorStop(0, col);
            g.addColorStop(1, 'transparent');
            ctx.strokeStyle = g;
            ctx.globalAlpha = 0.5;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(ex, ey);
            ctx.stroke();
          }

          // faint filled wedge between the two cone arms
          const a1 = backAngle - thetaC;
          const a2 = backAngle + thetaC;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + Math.cos(a1) * coneLen, p.y + Math.sin(a1) * coneLen);
          ctx.lineTo(p.x + Math.cos(a2) * coneLen, p.y + Math.sin(a2) * coneLen);
          ctx.closePath();
          ctx.fillStyle = col;
          ctx.globalAlpha = 0.05;
          ctx.fill();
        }

        // particle head + short bright track
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = c.ink;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(p.x - (p.vx / vlen) * 12, p.y - (p.vy / vlen) * 12);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = c.ink;
        ctx.globalAlpha = 1;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
  };
};
