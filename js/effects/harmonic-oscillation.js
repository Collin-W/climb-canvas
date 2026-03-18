/**
 * Harmonic Oscillation — applies layered sine waves perpendicular to stroke direction.
 *
 * params: { layers: number, baseAmplitude: number, baseFrequency: number }
 */
export function apply(points, params, ctx) {
  const { layers = 3, baseAmplitude = 8, baseFrequency = 0.05 } = params;

  // Compute cumulative distance along path
  const dist = [0];
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    dist.push(dist[i - 1] + Math.sqrt(dx * dx + dy * dy));
  }

  return points.map((p, i) => {
    if (i === 0 || i === points.length - 1) return { ...p };

    // Perpendicular to local direction
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    // Sum of harmonic layers
    let offset = 0;
    for (let l = 0; l < layers; l++) {
      const freq = baseFrequency * (l + 1);
      const amp = baseAmplitude / (l + 1);
      const phase = l * 1.3; // offset phases
      offset += amp * Math.sin(dist[i] * freq + phase);
    }

    return {
      ...p,
      x: p.x + nx * offset,
      y: p.y + ny * offset,
    };
  });
}
