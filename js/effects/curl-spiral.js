/**
 * Curl Spiral — at random points along the stroke, injects a spiral sequence.
 *
 * params: { probability: number, turns: number, radiusBase: number }
 */
export function apply(points, params, ctx) {
  const { probability = 0.05, turns = 2, radiusBase = 12 } = params;
  const result = [];

  for (let i = 0; i < points.length; i++) {
    const p = points[i];

    // Deterministic "random" based on point position
    const rand = Math.abs(Math.sin(p.x * 73.17 + p.y * 91.23 + i * 17.3)) % 1;

    if (rand < probability && i > 0 && i < points.length - 2) {
      // Insert a spiral at this point
      const steps = Math.floor(20 + turns * 15);
      const prev = points[i - 1];
      const dx = p.x - prev.x;
      const dy = p.y - prev.y;
      const entryAngle = Math.atan2(dy, dx);

      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const angle = entryAngle + t * turns * Math.PI * 2;
        const r = radiusBase * (1 - t * 0.7); // shrinking radius
        result.push({
          x: p.x + Math.cos(angle) * r,
          y: p.y + Math.sin(angle) * r,
          z: p.z,
          t: p.t,
          hr: p.hr,
        });
      }
    } else {
      result.push(p);
    }
  }

  return result;
}
