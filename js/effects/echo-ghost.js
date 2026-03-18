import { hrToColor } from '../color.js';

/**
 * Echo Ghost — draws offset copies of the stroke at reduced opacity.
 *
 * params: { count: number, offsetRange: number (px), opacityDecay: number }
 */
export function draw(ctx2d, points, params, startIdx, endIdx) {
  const { count = 3, offsetRange = 5, opacityDecay = 0.3 } = params;

  ctx2d.save();
  ctx2d.lineCap = 'round';
  ctx2d.lineWidth = 1.5;

  for (let c = 0; c < count; c++) {
    const seed1 = Math.sin(c * 73.17 + 11.5) * 43758.5453;
    const seed2 = Math.sin(c * 91.23 + 7.3) * 43758.5453;
    const ox = ((seed1 % 1) * 2 - 1) * offsetRange * (c + 1) / count;
    const oy = ((seed2 % 1) * 2 - 1) * offsetRange * (c + 1) / count;
    const alpha = Math.pow(1 - opacityDecay, c + 1);

    ctx2d.globalAlpha = alpha * 0.5;

    for (let i = startIdx; i < endIdx && i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      if (!p0 || !p1 || p0.gap || p1.gap) continue;

      ctx2d.strokeStyle = hrToColor(p1.hr, alpha * 0.5);
      ctx2d.beginPath();
      ctx2d.moveTo(p0.x + ox, p0.y + oy);
      ctx2d.lineTo(p1.x + ox, p1.y + oy);
      ctx2d.stroke();
    }
  }

  ctx2d.restore();
}
