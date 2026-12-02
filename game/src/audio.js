// Tiny WebAudio synth: engine hum tied to speed, countdown beeps, lap chime.
// Everything is generated; no audio files, no network. M toggles mute.
let ctx = null, engineOsc = null, engineGain = null, muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 720;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  } catch { ctx = null; }
}

export function setEngine(speedRatio, drifting) {
  if (!ctx || !engineOsc) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(58 + speedRatio * 210 + (drifting ? 26 : 0), t, 0.05);
  engineGain.gain.setTargetAtTime(muted ? 0 : 0.018 + speedRatio * 0.035, t, 0.08);
}

export function beep(freq, dur = 0.14, gain = 0.06) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = 'square'; osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(); osc.stop(ctx.currentTime + dur);
}

export function toggleMute() { muted = !muted; if (muted) setEngine(0, false); return muted; }
export function isMuted() { return muted; }
