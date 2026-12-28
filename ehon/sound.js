// 音と読み上げ。音はその場で作る短い音（あとで録音に差し替える）。
let ctx, master, on = true;
export const setOn = (v) => { on = v; if (!v) hush(); };
export const isOn = () => on;

function ready() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.22; // 大きすぎない音に
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(f0, f1, t, d, type = 'sine', g = 1) {
  const o = ctx.createOscillator(), v = ctx.createGain(), s = ctx.currentTime + t;
  o.type = type;
  o.frequency.setValueAtTime(f0, s);
  o.frequency.exponentialRampToValueAtTime(f1, s + d);
  v.gain.setValueAtTime(0.0001, s);
  v.gain.exponentialRampToValueAtTime(g, s + 0.015);
  v.gain.exponentialRampToValueAtTime(0.0001, s + d);
  o.connect(v).connect(master);
  o.start(s);
  o.stop(s + d + 0.02);
}

function noise(t, d, freq, g = 0.5) {
  const n = ctx.sampleRate * d | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain();
  s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; v.gain.value = g;
  s.connect(f).connect(v).connect(master);
  s.start(ctx.currentTime + t);
}

const S = {
  pon: () => tone(420, 760, 0, 0.16),
  kachi: () => { tone(1500, 1100, 0, 0.05, 'triangle', 0.7); tone(1700, 1200, 0.16, 0.05, 'triangle', 0.7); },
  kira: () => [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, f, i * 0.07, 0.3, 'sine', 0.5)),
  fan: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, i * 0.11, 0.4, 'triangle', 0.7)),
  fuu: () => noise(0, 0.7, 700, 0.5),
  ame: () => noise(0, 1.2, 2600, 0.35),
  shon: () => tone(420, 220, 0, 0.5, 'sine', 0.7),
  paku: () => { tone(300, 620, 0, 0.1, 'triangle'); tone(520, 300, 0.12, 0.1, 'triangle', 0.7); },
  nya: () => { tone(620, 900, 0, 0.14, 'triangle', 0.5); tone(900, 520, 0.14, 0.26, 'triangle', 0.5); },
  truck: () => { tone(330, 330, 0, 0.16, 'square', 0.25); tone(330, 330, 0.24, 0.3, 'square', 0.25); noise(0.5, 1.1, 260, 0.9); },
  bun: () => { tone(190, 230, 0, 0.3, 'sawtooth', 0.16); tone(230, 180, 0.28, 0.28, 'sawtooth', 0.14); },
  page: () => noise(0, 0.28, 1800, 0.45),
  stamp: () => { tone(180, 90, 0, 0.18, 'triangle', 1); tone(784, 1047, 0.16, 0.3); },
};
export function snd(name) {
  if (!on || !S[name]) return;
  try { if (ready()) S[name](); } catch { /* 音が出せない端末でも遊べる */ }
}

const synth = window.speechSynthesis;
export function hush() { try { synth?.cancel(); } catch { /* 読み上げなし */ } }
export function speak(text) {
  if (!on || !synth) return;
  try {
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ja-JP';
    u.rate = 0.9;
    u.pitch = 1.15;
    const v = synth.getVoices().find((x) => x.lang.replace('_', '-').startsWith('ja'));
    if (v) u.voice = v;
    synth.speak(u);
  } catch { /* 読み上げなし */ }
}
