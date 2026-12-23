// The cue table of docs/DESIGN.md 7.2: wood, water, koto and a distant shakuhachi on the yo scale (D E G A B).
// Everything goes through the shared mix; every peak is 0.04 or less. Nothing here can throw into the game.
import { withMix } from '../../sound.js';

const D5 = 587.33; const E5 = 659.25; const G5 = 783.99; const A5 = 880; const B5 = 987.77; const D4 = 293.66; const A3 = 220;
export const YO = [D4, 329.63, 392, 440, 493.88, D5, E5, G5, A5, B5];

// A lowpass inside a feedback loop must have no resonance. The default Q (1 dB) lifts some notes by 1.25,
// so the loop gain passes 1 and the sound grows into a scream. At this Q the filter never lifts anything.
export const LOOP_Q = -3.02;
export const PLUCK_FEEDBACK = 0.94;
/** One plucked string: a short burst in a damped delay loop. The loop is cut after the note. */
export function pluckInto(ctx, dest, t, freq, gain) {
  const len = Math.max(2, Math.round(ctx.sampleRate / freq));
  const burst = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.005), ctx.sampleRate); const d = burst.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = burst; const del = ctx.createDelay(1); del.delayTime.value = len / ctx.sampleRate;
  const fb = ctx.createGain(); fb.gain.setValueAtTime(PLUCK_FEEDBACK, t); fb.gain.setValueAtTime(0, t + 1.4);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3000; lp.Q.value = LOOP_Q; const out = ctx.createGain();
  out.gain.setValueAtTime(gain, t); out.gain.exponentialRampToValueAtTime(0.0001, t + 1.35); out.gain.linearRampToValueAtTime(0, t + 1.4);
  src.connect(del); del.connect(lp); lp.connect(fb); fb.connect(del); lp.connect(out); out.connect(dest); src.start(t); src.stop(t + 0.01);
  return () => { for (const n of [del, lp, fb, out]) { try { n.disconnect(); } catch { /* done */ } } };
}

export function createSound(audio, settings) {
  let lastClack = 0; let bed = null; let phraseTimer = null; const creaks = new Map(); let humNode = null;
  const on = () => settings.sound !== false;
  const tone = (o) => { if (on()) { try { audio.tone?.(o); } catch { /* sound is optional */ } } };
  const mix = (fn) => { if (on()) withMix(audio, fn); };
  const noise = (ctx, dest, t, dur, freq, q, gain, type = 'bandpass') => {
    const n = Math.max(1, Math.floor(ctx.sampleRate * dur)); const buf = ctx.createBuffer(1, n, ctx.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ctx.createBufferSource(); src.buffer = buf; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ctx.createGain(); g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(dest); src.start(t);
  };
  const pluck = (freq, delay = 0, gain = 0.03) => mix((ctx, dest, now) => { const end = pluckInto(ctx, dest, now + delay, freq, gain); setTimeout(end, 1800 + delay * 1000); });
  const breath = (freq, dur = 2.4) => mix((ctx, dest, t) => {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq; const lfo = ctx.createOscillator(); lfo.frequency.value = 5; const lg = ctx.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(4, t + 0.5 + 0.5); lfo.connect(lg); lg.connect(o.frequency);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.012, t + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); lfo.start(t); o.stop(t + dur + 0.1); lfo.stop(t + dur + 0.1); noise(ctx, dest, t + 0.2, dur - 0.4, 900, 4, 0.0018);
  });
  const cues = {
    clack() { const n = performance.now(); if (n - lastClack < 80) return; lastClack = n; tone({ freq: 164, slideTo: 92, dur: 0.09, gain: 0.042 }); tone({ freq: 308, dur: 0.045, type: 'triangle', gain: 0.018, delay: 0.014 }); mix((ctx, dest, t) => noise(ctx, dest, t, 0.02, 2400, 1, 0.012)); },
    lift() { tone({ freq: 274, slideTo: 190, dur: 0.08, gain: 0.02 }); },
    peg() { tone({ freq: 587, dur: 0.05, gain: 0.008 }); },
    tock() { tone({ freq: 130, dur: 0.07, type: 'triangle', gain: 0.02 }); },
    creak(piece, use) { const n = performance.now(); if (n - (creaks.get(piece) || 0) < 420) return; creaks.set(piece, n); tone({ freq: 190 + 320 * Math.min(1.5, use), slideTo: 80, dur: 0.18, type: 'triangle', gain: 0.016 }); tone({ freq: 95, dur: 0.18, gain: 0.01, delay: 0.02 }); },
    step() { mix((ctx, dest, t) => noise(ctx, dest, t, 0.015, 2500, 1, 0.01)); },
    stamp() { tone({ freq: 90, dur: 0.15, gain: 0.03 }); mix((ctx, dest, t) => noise(ctx, dest, t, 0.03, 600, 0.7, 0.02, 'lowpass')); },
    brush() { mix((ctx, dest, t) => { const n = Math.floor(ctx.sampleRate * 3); const buf = ctx.createBuffer(1, n, ctx.sampleRate); const d = buf.getChannelData(0); let b0 = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b0 = 0.97 * b0 + 0.03 * w; d[i] = b0 * 6; } const s = ctx.createBufferSource(); s.buffer = buf; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(3000, t); f.frequency.exponentialRampToValueAtTime(700, t + 3); const g = ctx.createGain(); g.gain.value = 0.012; s.connect(f); f.connect(g); g.connect(dest); s.start(t); }); },
    lantern() { pluck(D5, 0, 0.03); pluck(G5, 0.12, 0.03); pluck(B5, 0.24, 0.03); },
    chime() { tone({ freq: A5, dur: 0.4, gain: 0.012 }); },
    tama() { tone({ freq: 880, slideTo: 1100, dur: 0.12, type: 'triangle', gain: 0.008 }); },
    page() { mix((ctx, dest, t) => { const n = Math.floor(ctx.sampleRate * 0.3); const buf = ctx.createBuffer(1, n, ctx.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / n) * Math.PI); const s = ctx.createBufferSource(); s.buffer = buf; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(2000, t + 0.3); const g = ctx.createGain(); g.gain.value = 0.008; s.connect(f); f.connect(g); g.connect(dest); s.start(t); }); },
    breath(which = 0) { breath(which ? A3 : D4); },
    pluck(f) { pluck(f); },
    hum(use) { if (!on()) return; if (!humNode) mix((ctx, dest, t) => { const o = ctx.createOscillator(); o.type = 'sine'; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.006, t + 0.12); o.frequency.value = 196; o.connect(g); g.connect(dest); o.start(t); humNode = { o, g, ctx }; }); if (humNode) { try { humNode.o.frequency.value = 196 + 80 * use; } catch { /* gone */ } } },
    humOff() { const h = humNode; humNode = null; if (!h) return; try { const t = h.ctx.currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setValueAtTime(Math.max(0.0001, h.g.gain.value), t); h.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); h.o.stop(t + 0.35); } catch { /* gone */ } },
  };
  return {
    cue(name, a, b) { try { cues[name]?.(a, b); } catch { /* a sound must not break a tap */ } },
    /** A river bed (and rain in the storm), faded in; one at a time. */
    bed(kind) {
      this.stopBed(); if (!kind || !on()) return;
      withMix(audio, (ctx, dest, t) => {
        const n = ctx.sampleRate * 3; const buf = ctx.createBuffer(1, n, ctx.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; const lp = ctx.createBiquadFilter(); lp.type = kind === 'rain' ? 'highpass' : 'lowpass'; lp.frequency.value = kind === 'rain' ? 1800 : 420;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = kind === 'rain' ? 0 : 120; lfo.connect(lg); lg.connect(lp.frequency);
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(kind === 'rain' ? 0.014 : 0.012, t + 0.8);
        s.connect(lp); lp.connect(g); g.connect(dest); s.start(t); lfo.start(t); bed = { s, g, lfo, ctx };
      });
      const phrase = () => { phraseTimer = setTimeout(() => { if (!document.hidden && kind !== 'rain') { let i = 3 + Math.floor(Math.random() * 4); for (let k = 0; k < 3; k++) { i = Math.max(0, Math.min(YO.length - 1, i + Math.floor(Math.random() * 3) - 1)); pluck(YO[i], k * 0.5, 0.012); } } phrase(); }, 20000 + Math.random() * 20000); };
      phrase();
    },
    stopBed() { clearTimeout(phraseTimer); const b = bed; bed = null; if (!b) return; try { const t = b.ctx.currentTime; b.g.gain.cancelScheduledValues(t); b.g.gain.setValueAtTime(Math.max(0.0001, b.g.gain.value), t); b.g.gain.linearRampToValueAtTime(0.0001, t + 0.8); b.s.stop(t + 0.9); b.lfo.stop(t + 0.9); } catch { /* gone */ } },
  };
}
