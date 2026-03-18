import { hrToColor } from '../color.js';

/**
 * Bloom Glow — additive effect that draws the stroke with shadowBlur for a glow.
 *
 * params: { radius: number, intensity: number (0-1) }
 */
export function draw(ctx2d, points, params, startIdx, endIdx) {
  const { radius = 15, intensity = 0.6 } = params;

  ctx2d.save();
  ctx2d.shadowOffsetX = 0;
  ctx2d.shadowOffsetY = 0;
  ctx2d.shadowBlur = radius;
  ctx2d.globalAlpha = intensity;
  ctx2d.lineCap = 'round';
  ctx2d.lineWidth = 2;

  for (let i = startIdx; i < endIdx && i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    if (!p0 || !p1 || p0.gap || p1.gap) continue;

    const color = hrToColor(p1.hr);
    ctx2d.shadowColor = color;
    ctx2d.strokeStyle = color;

    ctx2d.beginPath();
    ctx2d.moveTo(p0.x, p0.y);
    ctx2d.lineTo(p1.x, p1.y);
    ctx2d.stroke();
  }

  ctx2d.restore();
}
