import { withMix } from '../../sound.js';

/**
 * Wood, water, and a cart. One knock, one creak, and one creek at a time,
 * so a quick finger cannot stack them. All of it goes through the shared mix.
 */

const gate = { knock: 0, creak: 0, home: 0, creek: 0 };
let creekStop = null;

function now() {
  return globalThis.performance?.now?.() ?? Date.now();
}

export function playClack(audio) {
  const t = now();
  if (t - gate.knock < 80) return;
  gate.knock = t;
  audio?.tone?.({ freq: 164, dur: 0.09, type: 'sine', gain: 0.042, slideTo: 92 });
  audio?.tone?.({ freq: 308, dur: 0.045, type: 'triangle', gain: 0.018, delay: 0.014 });
  audio?.tone?.({ freq: 520, dur: 0.03, type: 'sine', gain: 0.007, delay: 0.024 });
}

export function playLift(audio) {
  audio?.tone?.({ freq: 274, dur: 0.08, type: 'sine', gain: 0.02, slideTo: 190 });
}

export function playHome(audio) {
  const t = now();
  if (t - gate.home < 500) return;
  gate.home = t;
  audio?.tone?.({ freq: 392, dur: 0.18, type: 'sine', gain: 0.028 });
  audio?.tone?.({ freq: 494, dur: 0.22, type: 'triangle', gain: 0.018, delay: 0.12 });
  audio?.tone?.({ freq: 587, dur: 0.26, type: 'sine', gain: 0.012, delay: 0.24 });
}

/** A short wooden creak. Ignored unless the beam is actually working, and never piled up. */
export function playCreak(audio, strain = 0) {
  const t = now();
  if (!(strain > 0.07) || t - gate.creak < 420) return;
  gate.creak = t;
  const start = 190 + Math.min(160, strain * 320);
  audio?.tone?.({ freq: start, dur: 0.18, type: 'triangle', gain: 0.016, slideTo: 80 });
  audio?.tone?.({ freq: start * 0.5, dur: 0.12, type: 'sine', gain: 0.01, delay: 0.02 });
}

export function stopCreek() {
  try {
    creekStop?.();
  } catch {
    // The bed may already have ended.
  }
  creekStop = null;
  gate.creek = 0;
}

export function playCreek(audio) {
  const t = now();
  if (t < gate.creek) return;
  gate.creek = t + 6400;
  withMix(audio, (ctx, dest, time) => {
    const start = time || ctx.currentTime || 0;
    const seconds = 6.2;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      last = last * 0.9 + (Math.random() * 2 - 1) * 0.1;
      const env = Math.sin((i / length) * Math.PI);
      data[i] = last * env * 0.8;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, start);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.018, start + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    source.start(start);
    source.stop(start + seconds + 0.05);
    creekStop = () => {
      try {
        source.stop();
      } catch {
        // Already stopped.
      }
    };
  });
}
