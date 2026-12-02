// Tiny synthesised sounds (WebAudio, no audio files): pops, splashes and chimes
// made from oscillators and filtered noise. Created lazily on the first gesture.
let ctx = null;
let master = null;

function audio() {
  if (ctx) return ctx;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.25;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  const ac = audio();
  if (!ac || !master) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, freq) {
  const ac = audio();
  if (!ac || !master) return;
  const t0 = ac.currentTime;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const gain = ac.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

/** Play the named effect unless muted. */
export function playSound(name, muted) {
  if (muted) return;
  switch (name) {
    case 'plant': tone(420, 0.12, 'sine', 0.5, 0, 640); break;
    case 'water': noiseBurst(0.28, 0.5, 1400); tone(300, 0.2, 'sine', 0.2, 0.02, 180); break;
    case 'harvest': tone(660, 0.12, 'triangle', 0.5); tone(880, 0.18, 'triangle', 0.5, 0.09); break;
    case 'coin': tone(990, 0.1, 'square', 0.25); tone(1320, 0.16, 'square', 0.22, 0.07); break;
    case 'error': tone(160, 0.18, 'sawtooth', 0.3, 0, 110); break;
    case 'spray': noiseBurst(0.18, 0.35, 3200); break;
    case 'levelup': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.45, i * 0.09)); break;
    case 'day': tone(392, 0.25, 'sine', 0.35); tone(523, 0.35, 'sine', 0.3, 0.18); break;
    case 'goal': [784, 988].forEach((f, i) => tone(f, 0.14, 'triangle', 0.4, i * 0.08)); break;
    default: break;
  }
}

/** Unlock the audio context from a user gesture (browsers require one). */
export function unlockAudio() {
  const ac = audio();
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}
