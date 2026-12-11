// 효과음: 파일 없이 Web Audio로 합성한다. 사용자의 첫 클릭 뒤에만 소리가 난다.
let ctx = null;
let enabled = true;

export function setSound(on) { enabled = on; }
export function unlockAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch { ctx = null; }
}

function tone(freq, dur, { type = 'sine', gain = 0.12, at = 0, slide = 0 } = {}) {
  if (!ctx || !enabled) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  sms() { tone(1318, 0.16, { gain: 0.09 }); tone(1760, 0.28, { gain: 0.08, at: 0.12 }); },
  buzz() { for (let i = 0; i < 2; i++) tone(70, 0.18, { type: 'sawtooth', gain: 0.05, at: i * 0.26 }); },
  key() { tone(1900, 0.03, { type: 'square', gain: 0.025 }); },
  unlock() { tone(600, 0.06, { type: 'triangle', gain: 0.06 }); tone(900, 0.08, { type: 'triangle', gain: 0.05, at: 0.05 }); },
  wrong() { tone(220, 0.12, { type: 'square', gain: 0.04 }); tone(180, 0.16, { type: 'square', gain: 0.04, at: 0.11 }); },
  pin() { tone(420, 0.05, { type: 'triangle', gain: 0.08, slide: 0.6 }); },
  type() { tone(2400 + Math.random() * 400, 0.012, { type: 'square', gain: 0.012 }); },
  ring() { tone(440, 0.5, { gain: 0.05 }); tone(480, 0.5, { gain: 0.05 }); },
  hang() { tone(480, 0.12, { gain: 0.05 }); tone(360, 0.18, { gain: 0.05, at: 0.12 }); },
  stamp() { tone(90, 0.18, { type: 'triangle', gain: 0.18, slide: 0.5 }); },
  page() { tone(3000, 0.05, { type: 'sawtooth', gain: 0.008, slide: 0.3 }); },
};
