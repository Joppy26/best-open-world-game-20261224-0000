// Emberfall Vale — generated WebAudio sound. No audio files, no network:
// every chime, footstep and engine note is synthesised from oscillators.
let ctx = null;
let muted = false;
let engine = null; // {osc, gain} while the Puffcart is running

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}
export function toggleMute() { muted = !muted; if (muted) stopEngine(); return muted; }
export function isMuted() { return muted; }

function tone(freq, dur = 0.18, type = 'sine', vol = 0.08, when = 0, slide = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

// Named cues used by the quest / interaction systems.
export const sfx = {
  talk:   () => { tone(660, .12, 'triangle', .05); tone(880, .14, 'triangle', .05, .09); },
  shard:  () => { [1046, 1318, 1568].forEach((f, i) => tone(f, .35, 'sine', .07, i * .08)); },
  quest:  () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, .4, 'triangle', .08, i * .11)); },
  lantern:() => { tone(392, .5, 'sine', .07); tone(587, .6, 'sine', .06, .12); },
  beacon: () => { [262, 392, 523, 784, 1046].forEach((f, i) => tone(f, .9, 'sine', .08, i * .16)); },
  step:   () => tone(140 + Math.random() * 40, .06, 'triangle', .018, 0, -50),
  splash: () => tone(320, .25, 'sine', .04, 0, -180),
  pin:    () => tone(990, .15, 'sine', .05),
  bump:   () => tone(90, .12, 'square', .03, 0, -30),
};

export function setEngine(on, speedRatio = 0) {
  if (!ctx || muted) on = false;
  if (on && !engine) {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'sawtooth'; osc.frequency.value = 55;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 320;
    g.gain.value = 0.0;
    osc.connect(filter).connect(g).connect(ctx.destination);
    osc.start();
    engine = { osc, gain: g, filter };
  }
  if (engine) {
    const target = on ? 0.028 + speedRatio * 0.03 : 0;
    engine.gain.gain.setTargetAtTime(target, ctx.currentTime, 0.1);
    engine.osc.frequency.setTargetAtTime(52 + speedRatio * 95, ctx.currentTime, 0.1);
    engine.filter.frequency.setTargetAtTime(300 + speedRatio * 700, ctx.currentTime, 0.1);
    if (!on) { const e = engine; engine = null; setTimeout(() => { try { e.osc.stop(); } catch {} }, 400); }
  }
}
function stopEngine() { if (engine) setEngine(false); }
