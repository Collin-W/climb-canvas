import { hrToColor } from '../color.js';

/**
 * Gravity Drip — from random points, draws downward-flowing drip lines.
 *
 * params: { probability: number, maxLength: number (px), width: number }
 */
export function draw(ctx2d, points, params, startIdx, endIdx) {
  const { probability = 0.1, maxLength = 40, width = 1.5 } = params;

  ctx2d.save();
  ctx2d.lineCap = 'round';
  ctx2d.lineWidth = width;

  for (let i = startIdx; i < endIdx && i < points.length; i++) {
    const p = points[i];
    if (!p || p.gap) continue;

    const rand = Math.abs(Math.sin(p.x * 23.17 + p.y * 67.89 + i * 11.3)) % 1;
    if (rand > probability) continue;

    // Drip length varies
    const length = maxLength * (0.3 + rand * 0.7);
    const steps = Math.floor(length / 2);

    let x = p.x;
    let y = p.y;

    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const alpha = (1 - t) * 0.6;
      const wobble = Math.sin(s * 0.5 + p.x) * 1.5;

      const nx = x + wobble * 0.3;
      const ny = y + 2;

      ctx2d.globalAlpha = alpha;
      ctx2d.strokeStyle = hrToColor(p.hr, alpha);
      ctx2d.beginPath();
      ctx2d.moveTo(x, y);
      ctx2d.lineTo(nx, ny);
      ctx2d.stroke();

      x = nx;
      y = ny;
    }
  }

  ctx2d.restore();
}
