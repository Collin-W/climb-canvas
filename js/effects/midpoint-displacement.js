/**
 * Midpoint Displacement — recursively subdivides segments and offsets midpoints
 * perpendicular to the segment direction.
 *
 * params: { depth: number, roughness: number (0-1) }
 */
export function apply(points, params, ctx) {
  const { depth = 4, roughness = 0.5 } = params;
  let result = points;

  for (let d = 0; d < depth; d++) {
    const next = [];
    const scale = roughness * Math.pow(0.5, d);

    for (let i = 0; i < result.length; i++) {
      next.push(result[i]);

      if (i < result.length - 1) {
        const a = result[i];
        const b = result[i + 1];

        // Midpoint
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;

        // Perpendicular direction
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.sqrt(dx * dx + dy * dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;

        // Seeded-ish random offset (deterministic per point position + depth)
        const seed = Math.sin((mx * 12.9898 + my * 78.233 + d * 43.1) * 43758.5453) % 1;
        const offset = seed * scale * len;

        next.push({
          x: mx + nx * offset,
          y: my + ny * offset,
          z: (a.z + b.z) / 2,
          t: (a.t + b.t) / 2,
          hr: (a.hr + b.hr) / 2,
        });
      }
    }
    result = next;
  }

  return result;
}
