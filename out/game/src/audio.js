// WebAudio synthesizer - no external audio files.
// Creates a single AudioContext lazily on first user interaction.

let ctx = null;

function ensure() {
  if (ctx) return ctx;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  ctx = new Ctx();
  return ctx;
}

export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') {
    c.resume().catch(() => {});
  }
}

function tone({ freq = 440, endFreq = null, duration = 0.15, type = 'sine', volume = 0.18, attack = 0.01, release = 0.08, delay = 0 }) {
  const c = ensure();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + duration);
  }
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export function sfxFound() {
  // Satisfying two-note chime
  tone({ freq: 660, endFreq: 990, duration: 0.16, type: 'sine', volume: 0.16, attack: 0.005, release: 0.1 });
  tone({ freq: 990, endFreq: 1320, duration: 0.22, type: 'sine', volume: 0.13, attack: 0.005, release: 0.15, delay: 0.08 });
  tone({ freq: 1980, duration: 0.08, type: 'triangle', volume: 0.04, attack: 0.005, release: 0.06, delay: 0.12 });
}

export function sfxWrong() {
  // Dull buzz/thud
  tone({ freq: 140, endFreq: 70, duration: 0.18, type: 'sawtooth', volume: 0.08, attack: 0.005, release: 0.12 });
  tone({ freq: 100, endFreq: 60, duration: 0.12, type: 'square', volume: 0.04, attack: 0.005, release: 0.1, delay: 0.02 });
}

export function sfxHint() {
  tone({ freq: 520, endFreq: 780, duration: 0.18, type: 'triangle', volume: 0.1, attack: 0.01, release: 0.12 });
  tone({ freq: 780, endFreq: 1040, duration: 0.18, type: 'triangle', volume: 0.07, attack: 0.01, release: 0.12, delay: 0.1 });
}

export function sfxComplete() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((f, i) => {
    tone({ freq: f, duration: 0.28, type: 'sine', volume: 0.12, attack: 0.01, release: 0.2, delay: i * 0.12 });
    tone({ freq: f * 2, duration: 0.18, type: 'triangle', volume: 0.03, attack: 0.01, release: 0.15, delay: i * 0.12 + 0.02 });
  });
}

export function sfxGameOver() {
  tone({ freq: 260, endFreq: 130, duration: 0.35, type: 'triangle', volume: 0.12, attack: 0.01, release: 0.25 });
  tone({ freq: 196, endFreq: 98, duration: 0.4, type: 'sine', volume: 0.1, attack: 0.01, release: 0.3, delay: 0.18 });
  tone({ freq: 130, endFreq: 65, duration: 0.5, type: 'sine', volume: 0.1, attack: 0.01, release: 0.4, delay: 0.35 });
}

export function sfxClick() {
  tone({ freq: 440, duration: 0.06, type: 'sine', volume: 0.06, attack: 0.005, release: 0.05 });
}
