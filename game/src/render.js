// Rendering: the whole neon harbor circuit on one screen so the track, the
// car, the finish line, lap counter and speed readout read at a glance.
import { SAMPLES, ROAD_HALF, START_INDEX, CONTAINERS, CRANES, BOATS, LAMPS_EVERY, WORLD } from './track.js';
import { kmhOf, speedOf } from './physics.js';

export function fmtTime(sec) {
  if (!isFinite(sec) || sec == null) return '--:--.-';
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function path(ctx, pts, close = true) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  if (close) ctx.closePath();
}

function drawWater(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD.h);
  g.addColorStop(0, '#06233f'); g.addColorStop(0.55, '#041a30'); g.addColorStop(1, '#031222');
  ctx.fillStyle = g; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  ctx.strokeStyle = 'rgba(90,200,255,0.16)'; ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const x = ((i * 173) % 1240) + 20, y = ((i * 97) % 690) + 15;
    const w = 18 + (i % 5) * 7, ph = Math.sin(time * 1.4 + i) * 4;
    ctx.beginPath(); ctx.moveTo(x + ph, y); ctx.lineTo(x + ph + w, y); ctx.stroke();
  }
  // Moon + reflection
  ctx.fillStyle = '#f4ecd8'; ctx.beginPath(); ctx.arc(1195, 58, 26, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(244,236,216,0.20)';
  for (let i = 0; i < 7; i++) ctx.fillRect(1178 + Math.sin(time * 2 + i) * 6, 96 + i * 16, 34 - i * 3, 3);
}

function drawIsland(ctx) {
  // Concrete harbor island under the circuit.
  ctx.save();
  path(ctx, SAMPLES);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#1d2a38'; ctx.lineWidth = ROAD_HALF * 2 + 118; ctx.stroke();
  ctx.strokeStyle = '#243447'; ctx.lineWidth = ROAD_HALF * 2 + 96; ctx.stroke();
  ctx.restore();
  // Quay edge glow where concrete meets water.
  ctx.save(); path(ctx, SAMPLES); ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(0,229,255,0.20)'; ctx.lineWidth = ROAD_HALF * 2 + 122; ctx.stroke();
  ctx.restore();
}

function drawContainers(ctx) {
  for (const [x, y, colour] of CONTAINERS) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + 3, y + 4, 58, 24);
    ctx.fillStyle = colour; ctx.fillRect(x, y, 58, 24);
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x + i * 9.6, y + 2); ctx.lineTo(x + i * 9.6, y + 22); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.strokeRect(x + 0.5, y + 0.5, 57, 23);
  }
}

function drawCranesAndBoats(ctx, time) {
  ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const [x, y] of CRANES) {
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x, y - 74); ctx.lineTo(x + 74, y - 74);
    ctx.moveTo(x, y - 74); ctx.lineTo(x - 30, y - 58);
    ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,183,3,0.75)';
    ctx.beginPath(); ctx.moveTo(x + 62, y - 74); ctx.lineTo(x + 62, y - 38); ctx.stroke();
    ctx.fillStyle = '#e4572e'; ctx.fillRect(x + 48, y - 38, 28, 13);
    ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 5;
  }
  for (const [x, y, a] of BOATS) {
    ctx.save(); ctx.translate(x, y + Math.sin(time + x) * 2); ctx.rotate(a);
    ctx.fillStyle = '#8d2f39';
    ctx.beginPath(); ctx.moveTo(-42, -11); ctx.lineTo(30, -11); ctx.lineTo(46, 0); ctx.lineTo(30, 11); ctx.lineTo(-42, 11); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e3d5'; ctx.fillRect(-26, -7, 30, 14);
    ctx.fillStyle = '#17a2b8'; ctx.fillRect(8, -7, 16, 14);
    ctx.restore();
  }
  // Lighthouse on the hairpin point, sweeping beam.
  const lx = 1010, ly = 150;
  const beam = ctx.createConicGradient ? null : null;
  ctx.save(); ctx.translate(lx, ly); ctx.rotate(Math.sin(time * 0.55) * 0.9 - 0.4);
  const bg = ctx.createLinearGradient(0, 0, 260, 0);
  bg.addColorStop(0, 'rgba(255,240,180,0.30)'); bg.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(260, -34); ctx.lineTo(260, 34); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#e8e3d5'; ctx.fillRect(lx - 9, ly - 34, 18, 40);
  ctx.fillStyle = '#d90429'; ctx.fillRect(lx - 9, ly - 24, 18, 9); ctx.fillRect(lx - 9, ly - 6, 18, 9);
  ctx.fillStyle = '#ffe66d'; ctx.beginPath(); ctx.arc(lx, ly - 38, 7, 0, 7); ctx.fill();
}

function drawRoad(ctx, time) {
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // Neon kerb glow, magenta outside / cyan inside feel via two strokes.
  path(ctx, SAMPLES); ctx.strokeStyle = 'rgba(255,45,149,0.55)'; ctx.lineWidth = ROAD_HALF * 2 + 12; ctx.stroke();
  path(ctx, SAMPLES); ctx.strokeStyle = '#10151d'; ctx.lineWidth = ROAD_HALF * 2 + 6; ctx.stroke();
  path(ctx, SAMPLES); ctx.strokeStyle = '#232b36'; ctx.lineWidth = ROAD_HALF * 2; ctx.stroke();
  // Asphalt speckle lane shading
  path(ctx, SAMPLES); ctx.strokeStyle = 'rgba(255,255,255,0.045)'; ctx.lineWidth = ROAD_HALF * 1.25; ctx.stroke();
  // Edge lines
  for (const side of [-1, 1]) {
    ctx.beginPath();
    SAMPLES.forEach((p, i) => {
      const nx = -Math.sin(p.angle) * side * (ROAD_HALF - 4), ny = Math.cos(p.angle) * side * (ROAD_HALF - 4);
      i ? ctx.lineTo(p.x + nx, p.y + ny) : ctx.moveTo(p.x + nx, p.y + ny);
    });
    ctx.closePath();
    ctx.strokeStyle = side < 0 ? 'rgba(0,229,255,0.9)' : 'rgba(255,45,149,0.9)';
    ctx.lineWidth = 3; ctx.stroke();
  }
  // Centre dashes
  ctx.setLineDash([16, 20]); ctx.lineDashOffset = -time * 30;
  path(ctx, SAMPLES); ctx.strokeStyle = 'rgba(255,230,109,0.75)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  drawFinishLine(ctx);
  drawLamps(ctx, time);
}

function drawFinishLine(ctx) {
  const p = SAMPLES[START_INDEX];
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
  const sq = 11.5, rows = 8;
  for (let r = 0; r < rows; r++) for (let c = 0; c < 2; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#0b0e13' : '#f5f7fa';
    ctx.fillRect(-sq + c * sq, -ROAD_HALF + r * sq, sq, sq);
  }
  // Gantry posts + banner
  ctx.fillStyle = '#00e5ff'; ctx.fillRect(-4, -ROAD_HALF - 20, 8, 20); ctx.fillRect(-4, ROAD_HALF, 8, 20);
  ctx.restore();
  ctx.save(); ctx.translate(p.x, p.y - ROAD_HALF - 34);
  ctx.fillStyle = 'rgba(4,16,31,0.88)'; roundRect(ctx, -86, -17, 172, 30, 8); ctx.fill();
  ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 2; roundRect(ctx, -86, -17, 172, 30, 8); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = '900 17px system-ui,sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('START / FINISH', 0, -1);
  ctx.restore();
}

function drawLamps(ctx, time) {
  for (let i = 0; i < SAMPLES.length; i += LAMPS_EVERY) {
    const p = SAMPLES[i], side = (i / LAMPS_EVERY) % 2 ? 1 : -1;
    const x = p.x - Math.sin(p.angle) * side * (ROAD_HALF + 14);
    const y = p.y + Math.cos(p.angle) * side * (ROAD_HALF + 14);
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 30);
    glow.addColorStop(0, 'rgba(255,214,120,0.55)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, 30, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export function drawCar(ctx, car, isPlayer, time) {
  // Skid marks + smoke under the car
  ctx.fillStyle = 'rgba(5,6,8,0.5)';
  for (const s of car.skid) { ctx.globalAlpha = s.a * 0.6; ctx.beginPath(); ctx.arc(s.x, s.y, 4.5, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  for (const s of car.smoke) {
    ctx.fillStyle = `rgba(210,220,230,${Math.max(0, s.a)})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
  }
  ctx.save(); ctx.translate(car.x, car.y); ctx.rotate(car.angle);
  // Headlight cone
  const hg = ctx.createLinearGradient(16, 0, 92, 0);
  hg.addColorStop(0, 'rgba(255,240,180,0.34)'); hg.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.moveTo(16, -8); ctx.lineTo(92, -26); ctx.lineTo(92, 26); ctx.lineTo(16, 8); ctx.closePath(); ctx.fill();
  // Shadow + body
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; roundRect(ctx, -19, -9, 40, 20, 7); ctx.fill();
  ctx.fillStyle = car.colour; roundRect(ctx, -21, -11, 42, 22, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.4; roundRect(ctx, -21, -11, 42, 22, 8); ctx.stroke();
  // Nose stripe, cockpit, spoiler
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(4, -3, 16, 6);
  ctx.fillStyle = '#0d1622'; roundRect(ctx, -9, -8, 17, 16, 5); ctx.fill();
  ctx.fillStyle = 'rgba(140,220,255,0.85)'; roundRect(ctx, 1, -7, 6, 14, 3); ctx.fill();
  ctx.fillStyle = '#111'; ctx.fillRect(-23, -13, 5, 26);
  ctx.fillStyle = car.colour; ctx.fillRect(-23, -13, 5, 5); ctx.fillRect(-23, 8, 5, 5);
  // Wheels (front pair shows steering)
  ctx.fillStyle = '#07090c';
  for (const [wx, wy, front] of [[13, -13, 1], [13, 9, 1], [-16, -13, 0], [-16, 9, 0]]) {
    ctx.save(); ctx.translate(wx, wy + 2); if (front) ctx.rotate(car.steerVis || 0);
    roundRect(ctx, -6, -3.4, 12, 6.8, 2.5); ctx.fill(); ctx.restore();
  }
  // Lights
  ctx.fillStyle = '#fff6c9'; ctx.beginPath(); ctx.arc(20, -7, 2.6, 0, 7); ctx.arc(20, 7, 2.6, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff3355'; ctx.fillRect(-21.5, -8, 2.5, 5); ctx.fillRect(-21.5, 3, 2.5, 5);
  ctx.restore();
  if (isPlayer) {
    const bob = Math.sin(time * 5) * 3;
    ctx.fillStyle = '#00e5ff';
    ctx.beginPath();
    ctx.moveTo(car.x, car.y - 30 + bob); ctx.lineTo(car.x - 9, car.y - 44 + bob); ctx.lineTo(car.x + 9, car.y - 44 + bob);
    ctx.closePath(); ctx.fill();
    ctx.font = '900 13px system-ui,sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff'; ctx.fillText('YOU', car.x, car.y - 50 + bob);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(3,14,26,0.82)'; roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(0,229,255,0.55)'; ctx.lineWidth = 1.6; roundRect(ctx, x, y, w, h, 12); ctx.stroke();
}

function drawMinimap(ctx, state) {
  const x = 1032, y = 512, w = 228, h = 132;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = '#9fd8ff'; ctx.font = '800 12px system-ui,sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('HARBOR MAP', x + 14, y + 20);
  const sx = (v) => x + 14 + (v / WORLD.w) * (w - 28);
  const sy = (v) => y + 30 + (v / WORLD.h) * (h - 42);
  ctx.beginPath();
  SAMPLES.forEach((p, i) => (i ? ctx.lineTo(sx(p.x), sy(p.y)) : ctx.moveTo(sx(p.x), sy(p.y))));
  ctx.closePath(); ctx.strokeStyle = 'rgba(255,45,149,0.85)'; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = '#dfe9f5'; ctx.lineWidth = 2; ctx.stroke();
  const sp = SAMPLES[START_INDEX];
  ctx.fillStyle = '#ffffff'; ctx.fillRect(sx(sp.x) - 4, sy(sp.y) - 4, 8, 8);
  for (const r of state.rivals) {
    ctx.fillStyle = r.colour; ctx.beginPath(); ctx.arc(sx(r.x), sy(r.y), 4.5, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#00e5ff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(sx(state.player.x), sy(state.player.y), 6.5, 0, 7); ctx.fill(); ctx.stroke();
}

function drawHud(ctx, state) {
  const { player } = state;
  // Title + lap/position/time panel (top-left)
  panel(ctx, 18, 16, 348, 104);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffffff'; ctx.font = '900 25px system-ui,sans-serif';
  ctx.fillText('MIDNIGHT HARBOR GP', 34, 48);
  ctx.fillStyle = '#00e5ff'; ctx.font = '900 21px system-ui,sans-serif';
  ctx.fillText(`LAP ${Math.min(player.lap, state.totalLaps)}/${state.totalLaps}`, 34, 80);
  ctx.fillStyle = '#ff2d95';
  ctx.fillText(`POS ${state.position}/${state.rivals.length + 1}`, 150, 80);
  ctx.fillStyle = '#ffe66d'; ctx.font = '800 19px system-ui,sans-serif';
  ctx.fillText(fmtTime(state.raceTime), 248, 80);
  ctx.fillStyle = '#b9d6ea'; ctx.font = '700 14px system-ui,sans-serif';
  ctx.fillText(`Best lap ${fmtTime(state.bestLap)}   Last ${fmtTime(state.lastLap)}`, 34, 104);

  // Speedometer (bottom-left): big readout + arc gauge
  panel(ctx, 18, 548, 252, 152);
  const kmh = kmhOf(player);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.arc(94, 638, 52, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
  ctx.strokeStyle = player.drifting ? '#ff2d95' : '#00e5ff';
  ctx.beginPath(); ctx.arc(94, 638, 52, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * Math.min(1, kmh / 270))); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = '900 44px system-ui,sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(String(kmh), 94, 650);
  ctx.fillStyle = '#9fd8ff'; ctx.font = '800 14px system-ui,sans-serif';
  ctx.fillText('km/h', 94, 672);
  ctx.textAlign = 'left';
  ctx.fillStyle = player.drifting ? '#ff2d95' : '#5f7d94'; ctx.font = '900 18px system-ui,sans-serif';
  ctx.fillText(player.drifting ? 'DRIFT!' : 'GRIP', 162, 606);
  ctx.fillStyle = '#b9d6ea'; ctx.font = '700 13.5px system-ui,sans-serif';
  ctx.fillText('W/↑ drive · S/↓ brake', 158, 634);
  ctx.fillText('A D steer · SPACE drift', 158, 654);
  ctx.fillText('Mouse hold: steer+go', 158, 674);
  ctx.fillText('R restart · M mute', 158, 692);

  drawMinimap(ctx, state);

  if (state.message && state.time < state.messageUntil) {
    ctx.font = '900 30px system-ui,sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(3,14,26,0.75)';
    const w = ctx.measureText(state.message).width + 44;
    roundRect(ctx, 640 - w / 2, 96, w, 48, 12); ctx.fill();
    ctx.fillStyle = '#ffe66d'; ctx.fillText(state.message, 640, 131);
  }
}

function drawOverlay(ctx, state) {
  ctx.textAlign = 'center';
  if (state.phase === 'countdown') {
    const n = Math.ceil(state.countdown);
    ctx.fillStyle = 'rgba(2,10,20,0.16)'; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
    ctx.font = '900 150px system-ui,sans-serif';
    ctx.fillStyle = n > 0 ? '#ffe66d' : '#2eff8f';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 10;
    const label = n > 0 ? String(n) : 'GO!';
    ctx.strokeText(label, 640, 400); ctx.fillText(label, 640, 400);
    ctx.font = '800 24px system-ui,sans-serif'; ctx.fillStyle = '#ffffff';
    ctx.fillText('3 laps · beat 5 rivals around the neon harbor', 640, 452);
  }
  if (state.phase === 'title') {
    ctx.fillStyle = 'rgba(2,10,20,0.42)'; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
    panel(ctx, 330, 196, 620, 300);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 52px system-ui,sans-serif';
    ctx.fillText('MIDNIGHT HARBOR GP', 640, 272);
    ctx.fillStyle = '#00e5ff'; ctx.font = '800 22px system-ui,sans-serif';
    ctx.fillText('Neon docks · lighthouse hairpin · container esses', 640, 312);
    ctx.fillStyle = '#d7e9f7'; ctx.font = '700 20px system-ui,sans-serif';
    ctx.fillText('WASD / arrows drive · SPACE handbrake drift', 640, 356);
    ctx.fillText('Hold mouse to steer toward the pointer', 640, 386);
    ctx.fillText('3 laps against 5 rivals — fastest lap is saved', 640, 416);
    ctx.fillStyle = '#ffe66d'; ctx.font = '900 27px system-ui,sans-serif';
    ctx.fillText('Press ENTER or click to race', 640, 464);
  }
  if (state.phase === 'finished') {
    ctx.fillStyle = 'rgba(2,10,20,0.45)'; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
    panel(ctx, 360, 176, 560, 340);
    ctx.fillStyle = '#ffe66d'; ctx.font = '900 54px system-ui,sans-serif';
    ctx.fillText('FINISH!', 640, 252);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 34px system-ui,sans-serif';
    ctx.fillText(`Position ${state.position} of ${state.rivals.length + 1}`, 640, 306);
    ctx.font = '800 24px system-ui,sans-serif'; ctx.fillStyle = '#d7e9f7';
    ctx.fillText(`Race time  ${fmtTime(state.raceTime)}`, 640, 352);
    ctx.fillText(`Best lap  ${fmtTime(state.bestLap)}`, 640, 388);
    ctx.fillText(`Top speed  ${state.topKmh} km/h`, 640, 424);
    ctx.fillStyle = '#00e5ff'; ctx.font = '900 25px system-ui,sans-serif';
    ctx.fillText('Press R or click to race again', 640, 478);
  }
}

export function drawScene(ctx, state) {
  drawWater(ctx, state.time);
  drawIsland(ctx);
  drawContainers(ctx);
  drawRoad(ctx, state.time);
  drawCranesAndBoats(ctx, state.time);
  for (const rival of state.rivals) drawCar(ctx, rival, false, state.time);
  drawCar(ctx, state.player, true, state.time);
  drawHud(ctx, state);
  drawOverlay(ctx, state);
}
