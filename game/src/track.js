// Midnight Harbor GP circuit: a closed harbor loop defined by control points,
// resampled into evenly spaced centreline samples for physics, AI and progress.
export const WORLD = { w: 1280, h: 720 };
export const ROAD_HALF = 46;

// Hand-placed loop around the docks: long quay straight, lighthouse hairpin,
// container-yard esses and a sweeping return past the moored boats.
const CONTROL = [
  [250, 560], [470, 585], [720, 580], [950, 545], [1090, 460],
  [1105, 350], [1010, 265], [875, 285], [760, 205], [610, 150],
  [455, 165], [350, 245], [390, 350], [300, 430], [205, 475],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [0, 1].map((i) => 0.5 * ((2 * p1[i]) + (-p0[i] + p2[i]) * t +
    (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 +
    (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3));
}

export const SAMPLES = (() => {
  const pts = [];
  const n = CONTROL.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n], p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n], p3 = CONTROL[(i + 2) % n];
    for (let j = 0; j < 32; j++) {
      const [x, y] = catmull(p0, p1, p2, p3, j / 32);
      pts.push({ x, y });
    }
  }
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    a.angle = Math.atan2(b.y - a.y, b.x - a.x);
    a.seg = Math.hypot(b.x - a.x, b.y - a.y);
  }
  return pts;
})();

export const TRACK_LENGTH = SAMPLES.reduce((s, p) => s + p.seg, 0);
export const START_INDEX = 44; // on the quay straight, heading east

export function sampleAt(indexFloat) {
  const n = SAMPLES.length;
  const i = ((Math.floor(indexFloat) % n) + n) % n;
  const f = indexFloat - Math.floor(indexFloat);
  const a = SAMPLES[i], b = SAMPLES[(i + 1) % n];
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, angle: a.angle };
}

// Nearest centreline sample near a hint index (cars move continuously, so a
// local window search is exact in play and cheap).
export function nearestSample(x, y, hint = 0) {
  const n = SAMPLES.length;
  let best = hint, bestD = Infinity;
  for (let k = -70; k <= 70; k++) {
    const i = (((hint + k) % n) + n) % n;
    const dx = SAMPLES[i].x - x, dy = SAMPLES[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

export function nearestSampleGlobal(x, y) {
  let best = 0, bestD = Infinity;
  for (let i = 0; i < SAMPLES.length; i++) {
    const dx = SAMPLES[i].x - x, dy = SAMPLES[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

// Signed progress delta in samples, wrapped to (-n/2, n/2].
export function progressDelta(from, to) {
  const n = SAMPLES.length;
  let d = to - from;
  if (d > n / 2) d -= n;
  if (d < -n / 2) d += n;
  return d;
}

// Scenery anchors (containers, cranes, boats) kept clear of the road surface.
export const CONTAINERS = [
  [400, 455, '#e4572e'], [400, 490, '#f2b705'],
  [675, 470, '#7c4dff'], [740, 505, '#2ec4b6'], [675, 505, '#e4572e'],
  [500, 300, '#17a2b8'], [565, 300, '#f2b705'], [500, 335, '#e4572e'],
  [880, 420, '#2ec4b6'], [945, 420, '#e4572e'], [880, 455, '#7c4dff'],
  [180, 250, '#f2b705'], [180, 285, '#17a2b8'], [1050, 180, '#e4572e'],
];
export const CRANES = [[430, 705], [820, 690], [1160, 300]];
export const BOATS = [[120, 640, 0.4], [340, 665, -0.2], [1080, 640, 0.9], [90, 120, 1.2], [1180, 90, -0.6]];
export const LAMPS_EVERY = 16;
