import { climbs as mockClimbs } from './mock-data.js';
import { Stroke } from './stroke.js';
import { processStroke } from './pipeline.js';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

let strokes = [];
let animating = false;

// --- Canvas setup ---

function resize() {
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function clearCanvas() {
  const dpr = window.devicePixelRatio || 1;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.restore();

  ctx.fillStyle = '#0a0a0f';
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
}

// --- Placement: golden-ratio spiral distribution ---
// Pre-compute for max 20 positions so layout is stable regardless of arrival order

const MAX_SLOTS = 20;
let placementSlots = null;

function computePlacements(w, h) {
  const placements = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const maxRadius = Math.min(w, h) * 0.35;

  for (let i = 0; i < MAX_SLOTS; i++) {
    const t = i / MAX_SLOTS;
    const angle = i * goldenAngle;
    const r = maxRadius * Math.sqrt(t + 0.1);
    placements.push({
      cx: w / 2 + Math.cos(angle) * r,
      cy: h / 2 + Math.sin(angle) * r,
      radius: Math.min(w, h) * (0.12 + t * 0.08),
    });
  }
  return placements;
}

function getPlacement(index) {
  if (!placementSlots) {
    placementSlots = computePlacements(window.innerWidth, window.innerHeight);
  }
  return placementSlots[index % MAX_SLOTS];
}

// --- Add a single stroke to the canvas ---

function addStroke(climb, index, staggerDelay) {
  const { cx, cy, radius } = getPlacement(index);
  const stroke = new Stroke(climb, cx, cy, radius);

  const { mainPath, branches, additiveEffects } = processStroke(
    stroke.rawPoints,
    climb.style,
    index * 1000
  );

  stroke.setProcessedData(mainPath, branches, additiveEffects);

  if (staggerDelay > 0) {
    stroke.paused = true;
    stroke.pauseFrames = staggerDelay;
  }

  strokes.push(stroke);

  // Ensure animation loop is running
  if (!animating) {
    animating = true;
    requestAnimationFrame(loop);
  }
}

// --- Init canvas (no stroke creation) ---

function initCanvas() {
  resize();
  clearCanvas();
  strokes = [];
  placementSlots = null;
  animating = false;
}

// --- Mode detection: live (WebSocket) vs mock ---

function isLiveMode() {
  const params = new URLSearchParams(window.location.search);
  if (params.has('live')) return true;
  if (params.has('mock')) return false;
  // Auto-detect: if served from port 8080, assume live
  return window.location.port === '8080';
}

// --- Mock mode: load all climbs immediately ---

function initMockMode() {
  initCanvas();

  for (let i = 0; i < mockClimbs.length; i++) {
    addStroke(mockClimbs[i], i, i * 90);
  }
}

// --- Live mode: WebSocket ---

async function initLiveMode() {
  initCanvas();

  const { ClimbSession } = await import('./ws-client.js');

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${protocol}//${window.location.host}/ws`;
  const session = new ClimbSession(wsUrl);

  session.onSessionState((payload) => {
    // Replay all existing climbs on connect/reconnect
    initCanvas();
    const climbs = payload.climbs || [];
    for (let i = 0; i < climbs.length; i++) {
      addStroke(climbs[i], i, i * 60); // faster replay stagger
    }
  });

  session.onClimbStyled((climb) => {
    addStroke(climb, climb.index, 0);
  });

  session.onSessionReset(() => {
    initCanvas();
  });

  // Make session available for R key reset
  window._climbSession = session;
}

// --- Animation loop ---

function loop() {
  if (!animating) return;

  let allComplete = true;

  for (const stroke of strokes) {
    const prevIndex = stroke.lastDrawnIndex;
    stroke.update();

    if (!stroke.isComplete || stroke.lastDrawnIndex < stroke.mainPath.length - 1) {
      allComplete = false;
    }

    const currentIndex = Math.min(
      Math.floor(stroke.progress * stroke.mainPath.length),
      stroke.mainPath.length - 1
    );

    if (currentIndex > prevIndex) {
      for (const effect of stroke.additiveEffects) {
        effect.draw(ctx, stroke.mainPath, effect.params, prevIndex, currentIndex);
      }
    }

    stroke.draw(ctx);
  }

  if (!allComplete) {
    requestAnimationFrame(loop);
  } else {
    animating = false;
  }
}

// --- Event listeners ---

window.addEventListener('resize', () => {
  if (isLiveMode()) {
    // In live mode, resize resets canvas and replays from WS session state
    // The session_state message will re-trigger on reconnect
    initCanvas();
    // Re-add current strokes at new positions
    // We don't have the climb data here, so just reinit
    // The WS session will re-send state
  } else {
    initMockMode();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'r' || e.key === 'R') {
    if (isLiveMode() && window._climbSession) {
      window._climbSession.resetSession();
    } else {
      initMockMode();
    }
  }
});

// --- Start ---

if (isLiveMode()) {
  initLiveMode();
} else {
  initMockMode();
}
