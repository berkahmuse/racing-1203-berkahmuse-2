// Car physics: arcade bicycle feel with a real drift state. Velocity is kept
// as a vector; grip pulls it toward the heading, the handbrake loosens grip
// so the car slides, and off-road concrete/water-edge drag punishes shortcuts.
import { ROAD_HALF, nearestSample, sampleAt } from './track.js';

export function makeCar(x, y, angle, colour, name) {
  return {
    x, y, angle, vx: 0, vy: 0, colour, name,
    steerVis: 0, drifting: false, offRoad: false,
    sampleIndex: 0, progress: 0, lap: 1, finished: false, finishTime: 0,
    skid: [], smoke: [],
  };
}

export function speedOf(car) { return Math.hypot(car.vx, car.vy); }
export function kmhOf(car) { return Math.round(speedOf(car) * 0.62); }

const MAX_SPEED = 430;      // px/s on the quay straight
const ENGINE = 340;
const BRAKE = 520;
const REVERSE_MAX = 110;

export function stepPlayer(car, input, dt) {
  const fx = Math.cos(car.angle), fy = Math.sin(car.angle);
  const forwardSpeed = car.vx * fx + car.vy * fy;
  const near = nearestSample(car.x, car.y, car.sampleIndex);
  car.sampleIndex = near.index;
  car.offRoad = near.dist > ROAD_HALF;

  // Steering authority grows with speed, then eases off at the top end.
  const authority = Math.min(1, Math.abs(forwardSpeed) / 130) *
    (1 - 0.35 * Math.min(1, Math.abs(forwardSpeed) / MAX_SPEED));
  const turnRate = 2.55 * authority * (input.handbrake ? 1.45 : 1);
  car.angle += input.steer * turnRate * dt * (forwardSpeed < -4 ? -1 : 1);
  car.steerVis += ((input.steer * 0.55) - car.steerVis) * Math.min(1, dt * 12);

  const nfx = Math.cos(car.angle), nfy = Math.sin(car.angle);
  if (input.throttle > 0) {
    const power = ENGINE * input.throttle * (car.offRoad ? 0.45 : 1);
    car.vx += nfx * power * dt; car.vy += nfy * power * dt;
  }
  if (input.brake > 0) {
    if (forwardSpeed > 12) { car.vx -= nfx * BRAKE * dt; car.vy -= nfy * BRAKE * dt; }
    else if (forwardSpeed > -REVERSE_MAX) { car.vx -= nfx * ENGINE * 0.55 * dt; car.vy -= nfy * ENGINE * 0.55 * dt; }
  }

  // Grip: kill lateral velocity. Handbrake keeps most of it -> drift.
  const latX = -nfy, latY = nfx;
  const lateral = car.vx * latX + car.vy * latY;
  const grip = input.handbrake ? 1.6 : 9.5;
  const kill = lateral * (1 - Math.exp(-grip * dt));
  car.vx -= latX * kill; car.vy -= latY * kill;
  car.drifting = Math.abs(lateral) > 85 && speedOf(car) > 150;

  // Drag + rolling resistance; off-road is heavy going.
  const drag = car.offRoad ? 1.55 : 0.42;
  const keep = Math.exp(-drag * dt);
  car.vx *= keep; car.vy *= keep;
  if (input.handbrake) { const k = Math.exp(-0.85 * dt); car.vx *= k; car.vy *= k; }

  const sp = speedOf(car);
  const cap = car.offRoad ? 185 : MAX_SPEED;
  if (sp > cap) { car.vx *= cap / sp; car.vy *= cap / sp; }

  car.x += car.vx * dt; car.y += car.vy * dt;
  car.x = Math.max(24, Math.min(1256, car.x));
  car.y = Math.max(24, Math.min(696, car.y));

  if (car.drifting || (input.handbrake && sp > 120)) {
    car.skid.push({ x: car.x - nfx * 13, y: car.y - nfy * 13, a: 0.55 });
    if (car.skid.length > 260) car.skid.shift();
    if (car.smoke.length < 40) car.smoke.push({ x: car.x - nfx * 15, y: car.y - nfy * 15, r: 5, a: 0.35 });
  }
  for (const s of car.smoke) { s.r += dt * 22; s.a -= dt * 0.55; }
  car.smoke = car.smoke.filter((s) => s.a > 0);
}

// Rival cars follow the centreline with a personal pace, a wandering racing
// line and gentle rubber-banding so the field stays in the fight.
export function stepRival(car, dt, playerProgress, time) {
  const gap = playerProgress - car.progress; // samples; + means player ahead
  const band = Math.max(-0.07, Math.min(0.09, gap * 0.00045));
  const pace = car.pace * (1 + band) * (1 + 0.03 * Math.sin(time * 0.7 + car.phase));
  car.progress += pace * dt;
  const offset = Math.sin(car.progress * 0.018 + car.phase) * 22 + car.lineBias;
  const here = sampleAt(car.progress);
  const px = -Math.sin(here.angle), py = Math.cos(here.angle);
  car.x = here.x + px * offset;
  car.y = here.y + py * offset;
  const ahead = sampleAt(car.progress + 6);
  car.angle = Math.atan2(ahead.y - car.y, ahead.x - car.x);
  car.vx = Math.cos(car.angle) * pace * 7.2;
  car.vy = Math.sin(car.angle) * pace * 7.2;
  car.sampleIndex = ((Math.round(car.progress) % 480) + 480) % 480;
}
