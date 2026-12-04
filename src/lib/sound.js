'use client';

// Tiny UI sound engine: short, quiet tones synthesized with the Web Audio API (no audio files).
// Kept deliberately soft — low volume, very short envelopes, a gentle low-pass filter and a little
// pitch variation so repeated hovers don't sound mechanical. Users can mute it (saved in localStorage).
//
//   import { sound } from '@/lib/sound';
//   sound.hover(); sound.click(); sound.slide(dir); sound.toggle();
//   sound.isEnabled(); sound.setEnabled(bool);   // fires a window 'soundchange' event

const STORAGE_KEY = 'sound';
let ctx = null;
let out = null;
let enabled = null;

const readEnabled = () => {
    if (enabled !== null) return enabled;
    try {
        enabled = localStorage.getItem(STORAGE_KEY) !== 'off';
    } catch {
        enabled = true;
    }
    return enabled;
};

// Browsers only allow audio after a user gesture, so the context is created on the first
// pointerdown/keydown (see SoundFx) and resumed if the tab suspended it.
const unlock = () => {
    if (typeof window === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
        ctx = new AC();
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 7000;
        out = ctx.createGain();
        out.gain.value = 1;
        out.connect(filter).connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
};

const tone = ({ freq, to, dur, gain, type = 'sine', delay = 0 }) => {
    if (!readEnabled() || !ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.02);
};

const vary = (f) => f * (0.97 + Math.random() * 0.06);

// One shared white-noise buffer for swooshes and the tiny transients that make taps feel physical.
let noise = null;
const noiseBuffer = () => {
    if (!noise) {
        noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.4), ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return noise;
};

// Very short band-passed noise burst: the "t" in a tap (a fingertip on glass, a key bottoming out).
const tick = ({ freq, q = 1.2, dur, gain, delay = 0 }) => {
    if (!readEnabled() || !ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer();
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = freq;
    band.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(band).connect(g).connect(out);
    src.start(t, Math.random() * 0.3);
    src.stop(t + dur + 0.01);
};

// Short filtered-noise "swoosh" (like a card sliding past).
const swoosh = ({ from, to, dur, gain }) => {
    if (!readEnabled() || !ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer();
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 1.4;
    band.frequency.setValueAtTime(from, t);
    band.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(band).connect(g).connect(out);
    src.start(t);
    src.stop(t + dur + 0.02);
};

export const sound = {
    unlock,
    isEnabled: readEnabled,
    setEnabled(next) {
        enabled = Boolean(next);
        try {
            localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
        } catch {}
        window.dispatchEvent(new CustomEvent('soundchange', { detail: enabled }));
    },
    // Hover: a light glassy tap — a tiny bright transient with a soft bell partial underneath.
    // Quieter and shorter than a click so sweeping across links never gets busy.
    hover() {
        tick({ freq: vary(5200), q: 2.5, dur: 0.012, gain: 0.6 });
        tone({ freq: vary(1760), dur: 0.045, gain: 0.13 });
    },
    // Click: a warm, premium "thock" — low body that drops in pitch, a crisp key-down transient
    // and a faint high pluck that rounds it off.
    click() {
        tone({ freq: vary(320), to: 160, dur: 0.09, gain: 0.34 });
        tick({ freq: vary(2600), q: 1.6, dur: 0.018, gain: 0.45 });
        tone({ freq: vary(1320), dur: 0.06, gain: 0.05, type: 'triangle', delay: 0.005 });
    },
    // Gallery panel change: swoosh rising when moving forward, falling when going back, plus a soft tick.
    slide(dir = 1) {
        swoosh(dir > 0 ? { from: 500, to: 2200, dur: 0.22, gain: 1 } : { from: 2200, to: 500, dur: 0.22, gain: 1 });
        tone({ freq: vary(dir > 0 ? 740 : 620), dur: 0.05, gain: 0.08, delay: 0.12 });
    },
    // Two-note confirmation when sound is switched on.
    toggle() {
        tone({ freq: 660, dur: 0.09, gain: 0.18, type: 'triangle' });
        tone({ freq: 990, dur: 0.12, gain: 0.18, type: 'triangle', delay: 0.08 });
    },
};
