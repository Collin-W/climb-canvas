import { hrToColor } from './color.js';

export class Stroke {
  constructor(climb, centerX, centerY, radius) {
    this.climb = climb;
    this.centerX = centerX;
    this.centerY = centerY;
    this.radius = radius;

    // Normalize accel points to canvas coordinates around center
    this.rawPoints = this.normalizePoints(climb.accel);

    // Interpolate HR at each point
    this.assignHeartRates(this.rawPoints, climb.heartRate);

    // Pipeline results (set after processing)
    this.mainPath = null;
    this.branches = [];
    this.additiveEffects = [];

    // Animation state
    this.progress = 0;
    this.lastDrawnIndex = 0;
    this.isComplete = false;
    this.paused = false;
    this.pauseFrames = 0;

    // Speed: base speed adjusted by duration (longer climb = slower per-point)
    const totalPoints = climb.accel.length;
    this.baseSpeed = 1 / (climb.duration * 40); // complete over ~duration * 40 frames
  }

  normalizePoints(accel) {
    if (accel.length === 0) return [];

    // Find bounds of raw data
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    for (const p of accel) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }

    const rangeX = maxX - minX || 1;
    const rangeY = maxY - minY || 1;

    return accel.map(p => ({
      x: this.centerX + ((p.x - minX) / rangeX - 0.5) * this.radius * 2,
      y: this.centerY + ((p.y - minY) / rangeY - 0.5) * this.radius * 2,
      z: p.z,
      t: p.t,
      hr: 0, // assigned below
    }));
  }

  assignHeartRates(points, heartRateData) {
    if (!heartRateData || heartRateData.length === 0) return;

    for (let i = 0; i < points.length; i++) {
      // Linear interpolation between HR samples
      const ratio = i / (points.length - 1);
      const hrIndex = ratio * (heartRateData.length - 1);
      const lo = Math.floor(hrIndex);
      const hi = Math.min(lo + 1, heartRateData.length - 1);
      const frac = hrIndex - lo;
      points[i].hr = heartRateData[lo].bpm * (1 - frac) + heartRateData[hi].bpm * frac;
    }
  }

  setProcessedData(mainPath, branches, additiveEffects) {
    this.mainPath = mainPath;
    this.branches = branches;
    this.additiveEffects = additiveEffects;
  }

  update() {
    if (this.isComplete) return;

    if (this.paused) {
      this.pauseFrames--;
      if (this.pauseFrames <= 0) this.paused = false;
      return;
    }

    // Variable speed: slow down at high HR (crux moments)
    const path = this.mainPath;
    if (!path || path.length === 0) {
      this.isComplete = true;
      return;
    }

    const currentIndex = Math.floor(this.progress * path.length);
    const currentHR = currentIndex < path.length ? path[currentIndex].hr : 120;

    // Speed modifier: higher HR → slower drawing
    const hrFactor = 1 - Math.max(0, Math.min(0.6, (currentHR - 100) / 200));
    const speed = this.baseSpeed * (0.4 + hrFactor * 1.2);

    this.progress = Math.min(1, this.progress + speed);
    if (this.progress >= 1) this.isComplete = true;
  }

  draw(ctx) {
    if (!this.mainPath || this.mainPath.length < 2) return;

    const totalPoints = this.mainPath.length;
    const currentIndex = Math.min(Math.floor(this.progress * totalPoints), totalPoints - 1);

    if (currentIndex <= this.lastDrawnIndex) return;

    const style = this.climb.style;

    // Draw new segments since last frame
    ctx.save();
    ctx.globalAlpha = style.opacity;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Main path segments
    for (let i = this.lastDrawnIndex; i < currentIndex; i++) {
      const p0 = this.mainPath[i];
      const p1 = this.mainPath[i + 1];
      if (!p0 || !p1) continue;

      const color = hrToColor(p1.hr);
      const width = style.baseWidth * (0.5 + p1.z * 0.8);

      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }

    // Draw branches up to current progress
    if (this.branches.length > 0) {
      const branchProgress = this.progress;
      for (const branch of this.branches) {
        // Only draw branches whose start point index is within progress
        const branchLimit = Math.floor(branchProgress * branch.length);
        if (branchLimit < 2) continue;

        for (let i = 0; i < branchLimit - 1; i++) {
          const p0 = branch[i];
          const p1 = branch[i + 1];
          if (!p0 || !p1) continue;

          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.strokeStyle = hrToColor(p1.hr, 0.5);
          ctx.lineWidth = style.baseWidth * 0.4;
          ctx.stroke();
        }
      }
    }

    ctx.restore();

    this.lastDrawnIndex = currentIndex;
  }
}
