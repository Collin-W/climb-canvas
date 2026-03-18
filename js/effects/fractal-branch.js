/**
 * Fractal Branch — at random points, spawns recursive sub-paths.
 * Returns { mainPath, branches } so branches can be drawn separately.
 *
 * params: { probability: number, maxDepth: number, angleDelta: number, lengthDecay: number }
 */
export function apply(points, params, ctx) {
  const { probability = 0.08, maxDepth = 3, angleDelta = 0.5, lengthDecay = 0.65 } = params;

  const branches = [];

  for (let i = 1; i < points.length - 1; i++) {
    const rand = Math.abs(Math.sin(points[i].x * 31.7 + points[i].y * 59.3 + i * 13.1)) % 1;

    if (rand < probability) {
      const p = points[i];
      const prev = points[i - 1];
      const dx = p.x - prev.x;
      const dy = p.y - prev.y;
      const baseAngle = Math.atan2(dy, dx);
      const baseLen = Math.sqrt(dx * dx + dy * dy) * 3;

      // Generate branches recursively
      generateBranch(p, baseAngle, baseLen, maxDepth, angleDelta, lengthDecay, branches);
    }
  }

  return { mainPath: points, branches };
}

function generateBranch(origin, angle, length, depth, angleDelta, decay, branches) {
  if (depth <= 0 || length < 2) return;

  const steps = Math.max(3, Math.floor(length / 3));
  const branch = [];

  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    branch.push({
      x: origin.x + Math.cos(angle) * length * t,
      y: origin.y + Math.sin(angle) * length * t,
      z: origin.z * (1 - t * 0.5),
      t: origin.t,
      hr: origin.hr,
    });
  }

  branches.push(branch);

  const tip = branch[branch.length - 1];

  // Fork into two sub-branches
  const seed = Math.sin(tip.x * 17.1 + tip.y * 43.7) * 2;
  generateBranch(tip, angle + angleDelta + seed * 0.1, length * decay, depth - 1, angleDelta, decay, branches);
  generateBranch(tip, angle - angleDelta + seed * 0.1, length * decay, depth - 1, angleDelta, decay, branches);
}
