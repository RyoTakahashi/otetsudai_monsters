import { getCharacter, type DomainId } from '../core';

// ===== 鳴き声・うた（B3 / E2 / G3）★ 仮 ★ =====
// 録音や作曲の前に、ブラウザで合成した短い音で「キャラごとの鳴き声」「領域のうた」「重なるうた」を試す。
// 本番は収録音声・作曲したうたに差し替える想定（呼び出し側はこのファイルの関数だけを使う）。
// 音は小さめ・短め。ユーザーの操作のあとにだけ鳴る（ブラウザの自動再生ルール）。

let enabled = true;
let ctx: AudioContext | null = null;

export function setSoundEnabled(on: boolean) {
  enabled = on;
}

function audio(): AudioContext | null {
  if (!enabled) return null;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx ??= new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

// ペンタトニック（ド・レ・ミ・ソ・ラ）。どう重なっても濁りにくい
const PENTA = [0, 2, 4, 7, 9];
const noteHz = (step: number, base = 523.25) => base * Math.pow(2, (PENTA[((step % 5) + 5) % 5] + 12 * Math.floor(step / 5)) / 12);

function tone(ac: AudioContext, at: number, hz: number, dur: number, type: OscillatorType, vol = 0.07, glide = 0) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(hz, at);
  if (glide) o.frequency.linearRampToValueAtTime(hz * glide, at + dur);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(ac.destination);
  o.start(at);
  o.stop(at + dur + 0.02);
}

const SHAPE_WAVE: Record<string, OscillatorType> = { round: 'sine', drop: 'sine', sprout: 'triangle', tall: 'triangle', wide: 'sine', star: 'triangle' };

/** キャラの鳴き声：id から決まる2〜3音（毎回同じ） */
export function playCry(characterId: string, delay = 0) {
  const ac = audio();
  if (!ac) return;
  const ch = getCharacter(characterId);
  const h = hash(characterId);
  const n = 2 + (h % 2);
  const start = ac.currentTime + delay;
  for (let i = 0; i < n; i++) {
    const step = ((h >> (i * 3)) % 7) + 2;
    tone(ac, start + i * 0.13, noteHz(step), 0.16, SHAPE_WAVE[ch.shape] ?? 'sine', 0.06, i === n - 1 ? (h % 3 === 0 ? 1.2 : 0.9) : 0);
  }
}

/** 領域のうた（G3 行動の合図）：4音のモチーフ */
const MOTIF: Record<DomainId, number[]> = {
  eat: [0, 2, 4, 2],
  water_energy: [4, 3, 2, 0],
  things: [0, 4, 2, 4],
  nature: [2, 4, 5, 4],
  outing: [0, 1, 2, 4],
  protect: [4, 4, 2, 0],
  family: [0, 2, 4, 5],
};

export function playMotif(domain: DomainId) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  MOTIF[domain].forEach((s, i) => tone(ac, t + i * 0.18, noteHz(s + 3), 0.22, 'triangle', 0.06));
}

/** うたの輪（E2）：仲間が増えるほど音が重なる（同じ和音の上に、それぞれの鳴き声） */
export function playChorus(characterIds: string[]) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  [0, 2, 4].forEach((s) => tone(ac, t, noteHz(s, 261.63), 0.9, 'sine', 0.035));
  characterIds.slice(0, 6).forEach((id, i) => playCry(id, 0.15 + i * 0.22));
}

/** 口ぐせ（ことば図鑑）：名前のはじめの2文字をくり返す（仮） */
export function kuchiguse(name: string): string {
  const head = [...name].slice(0, 2).join('');
  return `${head}${head}〜`;
}
