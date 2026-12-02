// Midnight Harbor GP — race state, input, lap/checkpoint logic and the loop.
// Top-down neon harbor circuit: 3 laps, 5 AI rivals, drift handbrake,
// minimap, speedometer, countdown and a finish classification.
import { SAMPLES, START_INDEX, WORLD, nearestSampleGlobal, progressDelta, sampleAt } from './track.js';
import { makeCar, stepPlayer, stepRival, kmhOf } from './physics.js';
import { drawScene, fmtTime } from './render.js';
import { ensureAudio, setEngine, beep, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const TOTAL_LAPS = 3;
const RIVAL_DEFS = [
  ['Vega', '#ff2d95', 42.5], ['Orin', '#ffb703', 41.4], ['Sable', '#7c4dff', 40.3],
  ['Marina', '#2ec4b6', 39.2], ['Kaito', '#e4572e', 38.1],
];

const state = {
  phase: 'title', time: 0, raceTime: 0, countdown: 3.2, lastCountBeep: 4,
  totalLaps: TOTAL_LAPS, position: 6, bestLap: null, lastLap: null,
  lapStart: 0, topKmh: 0, message: '', messageUntil: 0,
  player: null, rivals: [],
};

const keys = new Set();
const mouse = { down: false, x: WORLD.w / 2, y: WORLD.h / 2 };

function gridSlot(back, side) {
  const p = sampleAt(START_INDEX - back);
  const nx = -Math.sin(p.angle) * side, ny = Math.cos(p.angle) * side;
  return { x: p.x + nx, y: p.y + ny, angle: p.angle };
}

function resetRace() {
  const slot = gridSlot(30, -21);
  state.player = makeCar(slot.x, slot.y, slot.angle, '#00b4ff', 'You');
  state.player.sampleIndex = nearestSampleGlobal(slot.x, slot.y).index;
  state.player.progress = START_INDEX - 30;
  state.player.lap = 1;
  state.rivals = RIVAL_DEFS.map(([name, colour, pace], i) => {
    const back = 6 + Math.floor(i / 2) * 11;
    const s = gridSlot(back, i % 2 ? 21 : -21);
    const car = makeCar(s.x, s.y, s.angle, colour, name);
    car.pace = pace; car.phase = i * 1.7; car.lineBias = (i % 2 ? 14 : -14);
    car.progress = START_INDEX - back;
    car.lap = 1;
    return car;
  });
  state.raceTime = 0; state.lapStart = 0; state.lastLap = null;
  state.topKmh = 0; state.position = 6; state.message = '';
  try {
    const saved = Number(localStorage.getItem('midnight-harbor-best-lap'));
    state.bestLap = saved > 0 ? saved : null;
  } catch { state.bestLap = null; }
}

function startCountdown() {
  resetRace();
  state.phase = 'countdown';
  state.countdown = 3.2; state.lastCountBeep = 4;
  ensureAudio();
}

function say(text, seconds = 2.2) {
  state.message = text;
  state.messageUntil = state.time + seconds;
  statusEl.textContent = text;
}

function updatePosition() {
  const mine = state.player.progress;
  state.position = 1 + state.rivals.filter((r) => r.progress > mine).length;
}

function updatePlayerProgress() {
  const car = state.player;
  const near = nearestSampleGlobal(car.x, car.y);
  // Only trust jumps that match actual movement; local window in physics
  // already tracks sampleIndex, so use that for the delta.
  const delta = progressDelta(car._prevIndex ?? car.sampleIndex, car.sampleIndex);
  car._prevIndex = car.sampleIndex;
  if (Math.abs(delta) < 40) car.progress += delta;
  void near;

  const lapLine = START_INDEX + (car.lap) * SAMPLES.length;
  if (car.progress >= lapLine && state.phase === 'racing') {
    const lapTime = state.raceTime - state.lapStart;
    state.lapStart = state.raceTime;
    if (car.lap >= 1 && lapTime > 5) {
      state.lastLap = lapTime;
      if (!state.bestLap || lapTime < state.bestLap) {
        state.bestLap = lapTime;
        try { localStorage.setItem('midnight-harbor-best-lap', String(lapTime)); } catch { /* offline ok */ }
      }
    }
    car.lap += 1;
    if (car.lap > TOTAL_LAPS) {
      state.phase = 'finished';
      car.finished = true; car.finishTime = state.raceTime;
      updatePosition();
      beep(880, 0.22, 0.07); setTimeout(() => beep(1174, 0.3, 0.07), 160);
      say(`Finish! Position ${state.position}`, 5);
    } else {
      beep(988, 0.16, 0.06);
      say(car.lap === TOTAL_LAPS ? `Final lap! Last ${fmtTime(state.lastLap)}` : `Lap ${car.lap} — ${fmtTime(state.lastLap)}`);
    }
  }
}

function readInput() {
  const left = keys.has('ArrowLeft') || keys.has('KeyA');
  const right = keys.has('ArrowRight') || keys.has('KeyD');
  const up = keys.has('ArrowUp') || keys.has('KeyW');
  const down = keys.has('ArrowDown') || keys.has('KeyS');
  const input = {
    steer: (right ? 1 : 0) - (left ? 1 : 0),
    throttle: up ? 1 : 0,
    brake: down ? 1 : 0,
    handbrake: keys.has('Space') || keys.has('ShiftLeft') || keys.has('ShiftRight'),
  };
  if (mouse.down && state.phase === 'racing') {
    const car = state.player;
    const want = Math.atan2(mouse.y - car.y, mouse.x - car.x);
    let diff = want - car.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    input.steer = Math.max(-1, Math.min(1, diff * 2.2));
    input.throttle = Math.abs(diff) > 2.4 ? 0 : 1;
    input.handbrake = input.handbrake || Math.abs(diff) > 1.15;
  }
  return input;
}

function step(dt) {
  state.time += dt;
  if (state.phase === 'countdown') {
    state.countdown -= dt;
    const n = Math.ceil(state.countdown);
    if (n !== state.lastCountBeep && n >= 0) {
      state.lastCountBeep = n;
      beep(n === 0 ? 1046 : 587, n === 0 ? 0.32 : 0.15, 0.07);
    }
    if (state.countdown <= -0.55) { state.phase = 'racing'; state.raceTime = 0; state.lapStart = 0; say('GO!', 1); }
  }
  if (state.phase === 'racing') {
    state.raceTime += dt;
    stepPlayer(state.player, readInput(), dt);
    for (const rival of state.rivals) stepRival(rival, dt, state.player.progress, state.time);
    updatePlayerProgress();
    updatePosition();
    state.topKmh = Math.max(state.topKmh, kmhOf(state.player));
    setEngine(Math.min(1, kmhOf(state.player) / 270), state.player.drifting);
  } else if (state.phase === 'finished') {
    stepPlayer(state.player, { steer: 0, throttle: 0, brake: 0.4, handbrake: false }, dt);
    for (const rival of state.rivals) stepRival(rival, dt, state.player.progress, state.time);
    setEngine(0, false);
  }
}

// Deterministic screenshot poses: the real game state, parked at a moment
// that shows the circuit, HUD and finish line. Used by shots.json only.
function applyShot(name) {
  resetRace();
  state.phase = 'racing';
  if (name === 'start') {
    state.phase = 'countdown'; state.countdown = 2.4; state.raceTime = 0;
    state.player.vx = 0; state.player.vy = 0;
  } else if (name === 'play') {
    const p = sampleAt(150);
    Object.assign(state.player, { x: p.x, y: p.y, angle: p.angle, progress: 150, lap: 2 });
    state.player.sampleIndex = 150; state.player._prevIndex = 150;
    state.player.vx = Math.cos(p.angle) * 330; state.player.vy = Math.sin(p.angle) * 330;
    state.raceTime = 47.3; state.lapStart = 24.1; state.lastLap = 23.2; state.bestLap = 22.8;
    state.rivals.forEach((r, i) => { r.progress = 138 + i * 9; stepRival(r, 0.001, 150, 3); });
    say('Lap 2 — 0:23.2', 99);
  } else if (name === 'drift') {
    const p = sampleAt(292);
    Object.assign(state.player, { x: p.x, y: p.y, angle: p.angle + 0.55, progress: 292, lap: 2, drifting: true });
    state.player.sampleIndex = 292; state.player._prevIndex = 292;
    state.player.vx = Math.cos(p.angle) * 300; state.player.vy = Math.sin(p.angle) * 300;
    for (let i = 0; i < 26; i++) {
      const q = sampleAt(292 - i * 0.9);
      state.player.skid.push({ x: q.x, y: q.y + 8, a: 0.55 });
      if (i % 3 === 0) state.player.smoke.push({ x: q.x, y: q.y + 10, r: 6 + i * 0.5, a: 0.3 });
    }
    state.raceTime = 71.6; state.lapStart = 47.3; state.lastLap = 23.2; state.bestLap = 22.8;
    state.rivals.forEach((r, i) => { r.progress = 272 + i * 11; stepRival(r, 0.001, 292, 5); });
    say('DRIFT!', 99);
  } else if (name === 'finish') {
    const p = sampleAt(START_INDEX + 4);
    Object.assign(state.player, { x: p.x, y: p.y, angle: p.angle, progress: START_INDEX + SAMPLES.length * 3 + 4, lap: 4 });
    state.player.sampleIndex = START_INDEX + 4; state.player._prevIndex = START_INDEX + 4;
    state.player.vx = Math.cos(p.angle) * 260; state.player.vy = Math.sin(p.angle) * 260;
    state.phase = 'finished'; state.raceTime = 69.4; state.bestLap = 22.4; state.lastLap = 22.9;
    state.topKmh = 248; state.position = 1;
    state.rivals.forEach((r, i) => { r.progress = state.player.progress - 26 - i * 34; stepRival(r, 0.001, state.player.progress, 7); });
  }
  updatePosition();
  if (name === 'finish') state.position = 1;
  state.time = 12;
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function frame(now) {
  const dt = Math.min(0.033, Math.max(0.001, (now - (frame.last || now)) / 1000));
  frame.last = now;
  if (!shotMode) step(dt);
  const scale = Math.min(canvas.width / WORLD.w, canvas.height / WORLD.h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#031222'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - WORLD.w * scale) / 2, (canvas.height - WORLD.h * scale) / 2);
  drawScene(ctx, state);
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  ensureAudio();
  if (e.code === 'Enter' && state.phase === 'title') startCountdown();
  if (e.code === 'KeyR' && state.phase !== 'title') startCountdown();
  if (e.code === 'KeyM') say(toggleMute() ? 'Sound off' : 'Sound on', 1.2);
  keys.add(e.code);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

function pointerPos(e) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / WORLD.w, rect.height / WORLD.h);
  mouse.x = (e.clientX - rect.left - (rect.width - WORLD.w * scale) / 2) / scale;
  mouse.y = (e.clientY - rect.top - (rect.height - WORLD.h * scale) / 2) / scale;
}
canvas.addEventListener('pointerdown', (e) => {
  ensureAudio(); pointerPos(e); mouse.down = true;
  if (state.phase === 'title' || state.phase === 'finished') startCountdown();
});
canvas.addEventListener('pointermove', pointerPos);
window.addEventListener('pointerup', () => { mouse.down = false; });

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
resetRace();
if (shotMode) applyShot(shotMode);
requestAnimationFrame(frame);
