// All sound is synthesised with WebAudio oscillators: bells, footsteps, canvas sails,
// lake water and a slow pentatonic road-song. No audio files, no network.
let ctx = null, master = null, songTimer = 0, noteIndex = 0;
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659];

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain, freq) {
  if (!ctx) return;
  const len = Math.max(1, (ctx.sampleRate * dur) | 0);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter); filter.connect(g); g.connect(master); src.start();
}

export const sfx = {
  step: (fast) => noiseBurst(0.07, fast ? 0.05 : 0.035, 420),
  bell: (n = 0) => { const f = 523 * Math.pow(2, n / 12); tone(f, 2.4, 'sine', 0.22); tone(f * 2.76, 1.4, 'sine', 0.07); tone(f * 5.4, 0.6, 'sine', 0.03); },
  chime: () => { tone(880, 0.5, 'triangle', 0.12); tone(1318, 0.7, 'triangle', 0.1, null, 0.09); },
  talk: () => tone(520 + Math.random() * 120, 0.12, 'triangle', 0.07),
  board: () => { noiseBurst(0.25, 0.1, 900); tone(196, 0.3, 'triangle', 0.1, 294); },
  splash: () => noiseBurst(0.4, 0.09, 700),
  coin: () => { tone(1568, 0.18, 'square', 0.045); tone(2093, 0.3, 'square', 0.04, null, 0.07); },
  fanfare: () => [0, 2, 4, 7].forEach((n, i) => tone(SCALE[n] * 2, 0.9, 'triangle', 0.13, null, i * 0.14)),
};

// A gentle plucked road-song while playing; pauses itself on title/pause screens.
export function updateSong(dt, playing) {
  if (!ctx || !playing) return;
  songTimer -= dt;
  if (songTimer > 0) return;
  songTimer = 0.62;
  const pattern = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 2, -1];
  const n = pattern[noteIndex++ % pattern.length];
  if (n >= 0) tone(SCALE[n], 1.1, 'triangle', 0.055);
  if (noteIndex % 8 === 0) tone(SCALE[0] / 2, 2.2, 'sine', 0.06);
}
