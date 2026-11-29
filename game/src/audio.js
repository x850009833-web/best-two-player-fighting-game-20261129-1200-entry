// Synthesised sound effects, made with the Web Audio API at run time: no
// audio files, nothing to download. Everything is guarded, so the game
// plays silently (never crashes) where audio is unavailable.

let context = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

/** Call from a user gesture so the browser lets audio start. */
export function ensureAudio() {
  if (context || typeof window === 'undefined') return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  try {
    context = new AudioContextClass();
  } catch {
    context = null;
  }
}

function tone(freqFrom, freqTo, duration, type, volume, delay = 0) {
  if (!context || muted) return;
  try {
    const t0 = context.currentTime + delay;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + duration);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(context.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  } catch {
    // Audio is decoration; never let it break the game.
  }
}

function noise(duration, volume, lowFreq) {
  if (!context || muted) return;
  try {
    const t0 = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(context.destination);
    source.start(t0);
  } catch {
    // Audio is decoration; never let it break the game.
  }
}

export const sfx = {
  jab() {
    noise(0.08, 0.25, 1800);
    tone(220, 90, 0.08, 'square', 0.12);
  },
  kick() {
    noise(0.12, 0.35, 1200);
    tone(160, 55, 0.14, 'square', 0.18);
  },
  block() {
    tone(900, 700, 0.06, 'triangle', 0.15);
    noise(0.05, 0.12, 4000);
  },
  special() {
    tone(300, 900, 0.25, 'sawtooth', 0.12);
    noise(0.25, 0.15, 2500);
  },
  ko() {
    tone(110, 30, 0.6, 'sawtooth', 0.3);
    noise(0.5, 0.4, 700);
  },
  round() {
    tone(440, 440, 0.09, 'triangle', 0.15);
    tone(660, 660, 0.12, 'triangle', 0.15, 0.1);
  },
  select() {
    tone(520, 780, 0.08, 'triangle', 0.15);
  },
};
