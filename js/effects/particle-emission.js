import { hrToColor } from '../color.js';

/**
 * Particle Emission — scatters small dots around the stroke path.
 *
 * params: { density: number (0-1), spread: number (px), size: number (px) }
 */
export function draw(ctx2d, points, params, startIdx, endIdx) {
  const { density = 0.15, spread = 20, size = 2 } = params;

  ctx2d.save();

  for (let i = startIdx; i < endIdx && i < points.length; i++) {
    const p = points[i];
    if (!p || p.gap) continue;

    // Deterministic particle spawn
    const rand = Math.abs(Math.sin(p.x * 12.98 + p.y * 78.23 + i * 3.17)) % 1;
    if (rand > density) continue;

    // Scatter 1-3 particles per qualifying point
    const count = 1 + Math.floor(rand * 3);
    for (let c = 0; c < count; c++) {
      const seed1 = Math.sin(i * 47.1 + c * 31.7) * 43758.5453;
      const seed2 = Math.sin(i * 59.3 + c * 17.9) * 43758.5453;
      const ox = ((seed1 % 1) * 2 - 1) * spread;
      const oy = ((seed2 % 1) * 2 - 1) * spread;
      const alpha = 0.2 + (Math.abs(seed1 % 1)) * 0.5;
      const r = size * (0.5 + Math.abs(seed2 % 1));

      ctx2d.globalAlpha = alpha;
      ctx2d.fillStyle = hrToColor(p.hr, alpha);
      ctx2d.beginPath();
      ctx2d.arc(p.x + ox, p.y + oy, r, 0, Math.PI * 2);
      ctx2d.fill();
    }
  }

  ctx2d.restore();
}
