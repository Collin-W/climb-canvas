// Seeded PRNG for reproducible mock data generation
function mulberry32(a) {
  return function() {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function generateAccel(rand, count, style) {
  const points = [];
  let x = 0.3 + rand() * 0.4;
  let y = 0.8; // start near bottom (wall base)

  for (let i = 0; i < count; i++) {
    const t = i / count;

    // General upward trajectory with lateral movement
    const dx = (rand() - 0.5) * style.lateralRange;
    const dy = -style.verticalRate * (0.5 + rand() * 0.5);

    x += dx;
    y += dy;

    // Keep in bounds with soft clamping
    x = Math.max(0.05, Math.min(0.95, x));
    y = Math.max(0.05, Math.min(0.95, y));

    // Z represents grip intensity — higher during crux
    const cruxT = Math.abs(t - style.cruxPosition);
    const z = 0.2 + (1 - cruxT) * 0.6 * rand();

    points.push({ x, y, z, t: i / 10 }); // 10Hz sampling
  }
  return points;
}

function generateHeartRate(rand, count, restBpm, peakBpm, cruxPosition) {
  const samples = [];
  for (let i = 0; i < count; i++) {
    const t = i / count;
    // Ramp up toward crux, peak slightly after crux position
    const effort = Math.exp(-8 * Math.pow(t - (cruxPosition + 0.1), 2));
    const bpm = restBpm + (peakBpm - restBpm) * effort + (rand() - 0.5) * 5;
    samples.push({ bpm: Math.round(bpm), t: i });
  }
  return samples;
}

const rand1 = mulberry32(42);
const rand2 = mulberry32(137);
const rand3 = mulberry32(256);
const rand4 = mulberry32(891);
const rand5 = mulberry32(1024);

export const climbs = [
  {
    id: "climb-001",
    grade: "V2",
    duration: 25,
    accel: generateAccel(rand1, 60, { lateralRange: 0.06, verticalRate: 0.012, cruxPosition: 0.6 }),
    heartRate: generateHeartRate(rand1, 60, 75, 125, 0.6),
    style: {
      effects: [
        { type: "midpoint-displacement", params: { depth: 3, roughness: 0.4 } },
        { type: "harmonic-oscillation", params: { layers: 2, baseAmplitude: 6, baseFrequency: 0.08 } },
        { type: "bloom-glow", params: { radius: 12, intensity: 0.5 } },
      ],
      baseWidth: 2.5,
      opacity: 0.85,
    }
  },
  {
    id: "climb-002",
    grade: "V4",
    duration: 45,
    accel: generateAccel(rand2, 100, { lateralRange: 0.08, verticalRate: 0.008, cruxPosition: 0.45 }),
    heartRate: generateHeartRate(rand2, 100, 80, 155, 0.45),
    style: {
      effects: [
        { type: "midpoint-displacement", params: { depth: 4, roughness: 0.6 } },
        { type: "noise-displacement", params: { scale: 0.02, amplitude: 8 } },
        { type: "echo-ghost", params: { count: 3, offsetRange: 5, opacityDecay: 0.3 } },
        { type: "bloom-glow", params: { radius: 15, intensity: 0.6 } },
      ],
      baseWidth: 3,
      opacity: 0.85,
    }
  },
  {
    id: "climb-003",
    grade: "V6",
    duration: 65,
    accel: generateAccel(rand3, 140, { lateralRange: 0.1, verticalRate: 0.006, cruxPosition: 0.35 }),
    heartRate: generateHeartRate(rand3, 140, 85, 175, 0.35),
    style: {
      effects: [
        { type: "midpoint-displacement", params: { depth: 4, roughness: 0.7 } },
        { type: "curl-spiral", params: { probability: 0.06, turns: 2.5, radiusBase: 15 } },
        { type: "particle-emission", params: { density: 0.15, spread: 20, size: 2 } },
        { type: "bloom-glow", params: { radius: 18, intensity: 0.7 } },
      ],
      baseWidth: 3.5,
      opacity: 0.8,
    }
  },
  {
    id: "climb-004",
    grade: "V3",
    duration: 35,
    accel: generateAccel(rand4, 80, { lateralRange: 0.07, verticalRate: 0.01, cruxPosition: 0.7 }),
    heartRate: generateHeartRate(rand4, 80, 72, 140, 0.7),
    style: {
      effects: [
        { type: "midpoint-displacement", params: { depth: 3, roughness: 0.5 } },
        { type: "harmonic-oscillation", params: { layers: 3, baseAmplitude: 10, baseFrequency: 0.05 } },
        { type: "fractal-branch", params: { probability: 0.08, maxDepth: 3, angleDelta: 0.5, lengthDecay: 0.65 } },
        { type: "gravity-drip", params: { probability: 0.1, maxLength: 40, width: 1.5 } },
      ],
      baseWidth: 2.8,
      opacity: 0.9,
    }
  },
  {
    id: "climb-005",
    grade: "V7",
    duration: 80,
    accel: generateAccel(rand5, 180, { lateralRange: 0.12, verticalRate: 0.005, cruxPosition: 0.3 }),
    heartRate: generateHeartRate(rand5, 180, 90, 190, 0.3),
    style: {
      effects: [
        { type: "midpoint-displacement", params: { depth: 5, roughness: 0.8 } },
        { type: "noise-displacement", params: { scale: 0.015, amplitude: 12 } },
        { type: "fragmentation", params: { pieces: 6, gapSize: 0.03, scatter: 8 } },
        { type: "echo-ghost", params: { count: 4, offsetRange: 8, opacityDecay: 0.25 } },
        { type: "particle-emission", params: { density: 0.2, spread: 25, size: 2.5 } },
        { type: "bloom-glow", params: { radius: 22, intensity: 0.8 } },
      ],
      baseWidth: 3.5,
      opacity: 0.75,
    }
  },
];
