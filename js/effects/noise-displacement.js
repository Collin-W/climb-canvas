import Noise from '../../vendor/noise.js';

const noise = new Noise(42);

/**
 * Noise Displacement — offsets each point using simplex noise.
 *
 * params: { scale: number, amplitude: number }
 */
export function apply(points, params, ctx) {
  const { scale = 0.02, amplitude = 8 } = params;

  return points.map(p => ({
    ...p,
    x: p.x + noise.simplex2(p.x * scale, p.y * scale) * amplitude,
    y: p.y + noise.simplex2(p.x * scale + 100, p.y * scale + 100) * amplitude,
  }));
}
