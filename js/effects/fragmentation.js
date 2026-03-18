/**
 * Fragmentation — breaks the path into scattered sub-segments with gaps.
 *
 * params: { pieces: number, gapSize: number (0-1), scatter: number (px) }
 */
export function apply(points, params, ctx) {
  const { pieces = 5, gapSize = 0.05, scatter = 5 } = params;
  if (points.length < pieces * 2) return points;

  const result = [];
  const segLen = Math.floor(points.length / pieces);
  const gapLen = Math.max(1, Math.floor(segLen * gapSize));

  for (let p = 0; p < pieces; p++) {
    const start = p * segLen;
    const end = Math.min(start + segLen - gapLen, points.length);

    // Random offset for this fragment
    const seed = Math.sin(p * 47.13 + 123.45) * 43758.5453;
    const ox = (seed % 1) * scatter;
    const oy = (Math.sin(seed * 2.1) % 1) * scatter;

    for (let i = start; i < end; i++) {
      result.push({
        ...points[i],
        x: points[i].x + ox,
        y: points[i].y + oy,
      });
    }

    // Insert a NaN gap marker so drawing knows to lift the pen
    if (p < pieces - 1) {
      result.push({ x: NaN, y: NaN, z: 0, t: 0, hr: points[start].hr, gap: true });
    }
  }

  return result;
}
