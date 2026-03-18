/**
 * Maps heart rate BPM to an HSL color string.
 * 60-100:  Deep blue → Cyan
 * 100-130: Cyan → Green
 * 130-155: Green → Yellow
 * 155-175: Yellow → Orange-Red
 * 175-200: Red → Magenta/Purple
 */
export function hrToColor(bpm, alpha = 1) {
  const clamped = Math.max(60, Math.min(200, bpm));
  let h, s, l;

  if (clamped <= 100) {
    // Deep blue (230) → Cyan (185)
    const t = (clamped - 60) / 40;
    h = 230 - t * 45;
    s = 70 + t * 20;
    l = 40 + t * 15;
  } else if (clamped <= 130) {
    // Cyan (185) → Green (120)
    const t = (clamped - 100) / 30;
    h = 185 - t * 65;
    s = 80 + t * 10;
    l = 50 + t * 5;
  } else if (clamped <= 155) {
    // Green (120) → Yellow (55)
    const t = (clamped - 130) / 25;
    h = 120 - t * 65;
    s = 85 + t * 10;
    l = 52 + t * 5;
  } else if (clamped <= 175) {
    // Yellow (55) → Orange-Red (10)
    const t = (clamped - 155) / 20;
    h = 55 - t * 45;
    s = 90 + t * 10;
    l = 55 - t * 8;
  } else {
    // Red (10) → Magenta/Purple (310)
    const t = (clamped - 175) / 25;
    h = 10 - t * 60 + 360; // wrap around
    s = 100;
    l = 47 + t * 8;
  }

  h = ((h % 360) + 360) % 360;

  if (alpha < 1) {
    return `hsla(${h.toFixed(0)}, ${s.toFixed(0)}%, ${l.toFixed(0)}%, ${alpha})`;
  }
  return `hsl(${h.toFixed(0)}, ${s.toFixed(0)}%, ${l.toFixed(0)}%)`;
}
