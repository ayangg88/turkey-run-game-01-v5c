// Tiny WebAudio sound effects, all synthesized — no audio files, no network.
// Creaks, clucks, bells and jingles made from oscillators and filtered noise.
let audioCtx = null;
let muted = false;

export function ensureAudio() {
  if (!audioCtx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    } catch {
      audioCtx = null;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function noiseBurst(dur, vol, lowFreq) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(now);
}

export const sfx = {
  creak() { tone(180, 0.5, 'sawtooth', 0.06, 70); tone(95, 0.45, 'triangle', 0.05, 55); },
  cluck() { tone(420, 0.09, 'square', 0.05, 300); setTimeout(() => tone(380, 0.08, 'square', 0.04, 280), 110); },
  gobble() {
    tone(300, 0.07, 'square', 0.06, 220);
    setTimeout(() => tone(340, 0.07, 'square', 0.06, 240), 90);
    setTimeout(() => tone(280, 0.09, 'square', 0.06, 200), 180);
  },
  bell() {
    tone(880, 0.9, 'sine', 0.12, 840);
    tone(1320, 0.6, 'sine', 0.05, 1290);
    setTimeout(() => tone(880, 0.7, 'sine', 0.08, 850), 260);
  },
  thud() { tone(120, 0.25, 'sine', 0.14, 45); noiseBurst(0.12, 0.08, 300); },
  pickup() { tone(660, 0.1, 'sine', 0.08, 990); },
  key() { tone(520, 0.12, 'triangle', 0.09, 780); setTimeout(() => tone(780, 0.16, 'triangle', 0.09, 1040), 120); },
  lever() { tone(200, 0.18, 'square', 0.06, 320); noiseBurst(0.15, 0.06, 900); },
  hurt() { tone(220, 0.3, 'sawtooth', 0.1, 90); },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.1), i * 140));
  },
  caught() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sawtooth', 0.07), i * 160));
  },
  step() { noiseBurst(0.05, 0.02, 500); },
};
