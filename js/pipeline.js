import { apply as midpointDisplacement } from './effects/midpoint-displacement.js';
import { apply as noiseDisplacement } from './effects/noise-displacement.js';
import { apply as harmonicOscillation } from './effects/harmonic-oscillation.js';
import { apply as curlSpiral } from './effects/curl-spiral.js';
import { apply as fragmentation } from './effects/fragmentation.js';
import { apply as fractalBranch } from './effects/fractal-branch.js';

import { draw as bloomGlow } from './effects/bloom-glow.js';
import { draw as echoGhost } from './effects/echo-ghost.js';
import { draw as particleEmission } from './effects/particle-emission.js';
import { draw as gravityDrip } from './effects/gravity-drip.js';

const GEOMETRIC = {
  'midpoint-displacement': midpointDisplacement,
  'noise-displacement': noiseDisplacement,
  'harmonic-oscillation': harmonicOscillation,
  'curl-spiral': curlSpiral,
  'fragmentation': fragmentation,
  'fractal-branch': fractalBranch,
};

const ADDITIVE = {
  'bloom-glow': bloomGlow,
  'echo-ghost': echoGhost,
  'particle-emission': particleEmission,
  'gravity-drip': gravityDrip,
};

/**
 * Process raw points through the geometric effect pipeline.
 * Returns { mainPath, branches, additiveEffects }
 */
export function processStroke(rawPoints, styleConfig, seed) {
  let mainPath = rawPoints.map(p => ({ ...p }));
  let branches = [];

  const ctx = { seed };

  // Run geometric effects in order
  for (const effect of styleConfig.effects) {
    const fn = GEOMETRIC[effect.type];
    if (!fn) continue;

    const result = fn(mainPath, effect.params, ctx);

    // fractal-branch returns { mainPath, branches }
    if (result.mainPath) {
      mainPath = result.mainPath;
      if (result.branches) {
        branches = branches.concat(result.branches);
      }
    } else if (Array.isArray(result)) {
      mainPath = result;
    }
  }

  // Collect additive effects
  const additiveEffects = styleConfig.effects
    .filter(e => ADDITIVE[e.type])
    .map(e => ({ draw: ADDITIVE[e.type], params: e.params }));

  return { mainPath, branches, additiveEffects };
}
