// audio.js — sound, one job: synthesize every sound with WebAudio.
// No audio files, no network: short bleeps, a whistle and crowd noise made
// from oscillators and a generated noise buffer.

/** A sound engine that starts silent until the first player gesture. */
export function createAudio() {
  let context = null;
  let muted = false;
  let noiseBuffer = null;

  function ensureContext() {
    if (context) return context;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    context = new AudioContextClass();
    const length = context.sampleRate * 1.2;
    noiseBuffer = context.createBuffer(1, length, context.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return context;
  }

  function tone(frequency, duration, type, volume, slideTo) {
    if (muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  function noise(duration, volume, filterFrequency) {
    if (muted) return;
    const ctx = ensureContext();
    if (!ctx || !noiseBuffer) return;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFrequency;
    filter.Q.value = 0.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
    source.stop(ctx.currentTime + duration);
  }

  return {
    /** Call from a user gesture so the browser lets sound start. */
    unlock() {
      const ctx = ensureContext();
      if (ctx && ctx.state === 'suspended') ctx.resume();
    },

    setMuted(value) {
      muted = value;
    },

    /** A boot hitting the ball: low thump. */
    kick() {
      tone(150, 0.12, 'sine', 0.5, 60);
      noise(0.06, 0.15, 900);
    },

    /** The referee's whistle: two sharp peeps. */
    whistle() {
      tone(2350, 0.16, 'square', 0.12);
      setTimeout(() => tone(2350, 0.22, 'square', 0.12), 180);
    },

    /** The long blast that ends the match: three peeps. */
    whistleLong() {
      tone(2350, 0.18, 'square', 0.12);
      setTimeout(() => tone(2350, 0.18, 'square', 0.12), 200);
      setTimeout(() => tone(2350, 0.5, 'square', 0.14), 400);
    },

    /** The crowd roaring after a goal: rising filtered noise. */
    cheer() {
      noise(2.4, 0.5, 1100);
      setTimeout(() => noise(1.8, 0.3, 1600), 250);
    },

    /** A menu click: one bright blip. */
    click() {
      tone(880, 0.07, 'triangle', 0.2);
    },
  };
}
