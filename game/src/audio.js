// Synthesised sound: drum beats, spear whooshes, water, lantern chimes.
// No audio files, no network — WebAudio oscillators only.

let ctx = null;
function audioContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = audioContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const start = ac.currentTime + delay;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.001, start + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.06); },
  move() { tone(220, 0.14, 'sine', 0.05, 330); },
  attack() { tone(880, 0.16, 'sawtooth', 0.05, 220); },
  hit() { tone(140, 0.2, 'square', 0.1, 70); tone(90, 0.28, 'sine', 0.14, 55, 0.02); },
  miss() { tone(1200, 0.18, 'sine', 0.05, 500); },
  heal() { tone(523, 0.22, 'sine', 0.08); tone(784, 0.3, 'sine', 0.08, null, 0.1); },
  flood() { tone(180, 0.7, 'sine', 0.14, 60); tone(320, 0.5, 'triangle', 0.07, 120, 0.08); },
  drum() { tone(85, 0.35, 'sine', 0.2, 50); tone(85, 0.3, 'sine', 0.16, 50, 0.22); },
  flare() { tone(1560, 0.35, 'triangle', 0.08, 2100); },
  death() { tone(300, 0.45, 'triangle', 0.1, 80); },
  gate() { tone(110, 0.3, 'square', 0.1, 65); },
  draft() { [523, 659, 784].forEach((f, i) => tone(f, 0.25, 'triangle', 0.08, null, i * 0.09)); },
  win() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.13)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.45, 'triangle', 0.1, null, i * 0.18)); },
};
