import type { Branch, LineDef, SpeciesDef, Stage } from './types';

// 仮のモンスターデータ。名前・説明・色は本デザイン決定時に差し替える想定。
// 1系統 = たまご → ベビー → こども → おとな(4分岐: ゆうき/やさしさ/しぜん/バランス)

export const LINES: LineDef[] = [
  { id: 'moko', name: 'モコ', eggDescription: 'ふわふわの もようが ある たまご' },
  { id: 'picho', name: 'ピチョ', eggDescription: 'つめたくて すきとおった たまご' },
  { id: 'tane', name: 'タネ', eggDescription: 'はっぱが ちょこんと ついた たまご' },
];

export const SPECIES: SpeciesDef[] = [
  // --- モコ系統（ふわふわ）---
  { id: 'moko_egg', lineId: 'moko', name: 'モコのたまご', stage: 'egg', description: 'なかで なにかが うごいている。', palette: { body: '#ffe3ef', accent: '#ffb3cf' } },
  { id: 'moko_baby', lineId: 'moko', name: 'モコリン', stage: 'baby', description: 'うまれたばかり。だっこが だいすき。', palette: { body: '#ffd1e3', accent: '#ff8fb8' } },
  { id: 'moko_child', lineId: 'moko', name: 'モコモコ', stage: 'child', description: 'けが ふえて ふかふかに なった。', palette: { body: '#ffc2d9', accent: '#ff7aa8' } },
  { id: 'moko_courage', lineId: 'moko', name: 'ライモコ', stage: 'adult', branch: 'courage', description: 'たてがみが キラリ。こわいときも まえに すすむ。', palette: { body: '#ffd166', accent: '#f08a00' } },
  { id: 'moko_kindness', lineId: 'moko', name: 'ハートモコ', stage: 'adult', branch: 'kindness', description: 'ハートの けで みんなを つつみこむ。', palette: { body: '#ffb3c6', accent: '#ff4d7d' } },
  { id: 'moko_nature', lineId: 'moko', name: 'モリモコ', stage: 'adult', branch: 'nature', description: 'せなかに こけと はなが そだつ。', palette: { body: '#b8e0a8', accent: '#3f8f4f' } },
  { id: 'moko_balance', lineId: 'moko', name: 'ニジモコ', stage: 'adult', branch: 'balance', description: 'なんでも できる こに だけ なつく まぼろしの すがた。', palette: { body: '#d9c8ff', accent: '#7c5cff' } },

  // --- ピチョ系統（みず）---
  { id: 'picho_egg', lineId: 'picho', name: 'ピチョのたまご', stage: 'egg', description: 'さわると ひんやり。みずの おとが する。', palette: { body: '#dff3ff', accent: '#9fd8ff' } },
  { id: 'picho_baby', lineId: 'picho', name: 'ピチョン', stage: 'baby', description: 'しずくの かたちを した あかちゃん。', palette: { body: '#bfe6ff', accent: '#4fb3ff' } },
  { id: 'picho_child', lineId: 'picho', name: 'ピチャット', stage: 'child', description: 'みずたまりで あそぶのが すき。', palette: { body: '#a6dcff', accent: '#2c95e8' } },
  { id: 'picho_courage', lineId: 'picho', name: 'サンピチョ', stage: 'adult', branch: 'courage', description: 'たいようの ひかりを あびて かがやく。', palette: { body: '#ffe08a', accent: '#ff9f1c' } },
  { id: 'picho_kindness', lineId: 'picho', name: 'ララピチョ', stage: 'adult', branch: 'kindness', description: 'やさしい あめを ふらせて はなを さかせる。', palette: { body: '#ffc8dd', accent: '#e85d9b' } },
  { id: 'picho_nature', lineId: 'picho', name: 'アクアピチョ', stage: 'adult', branch: 'nature', description: 'きれいな うみと かわを まもっている。', palette: { body: '#8fe3d0', accent: '#0f9d8a' } },
  { id: 'picho_balance', lineId: 'picho', name: 'ニジピチョ', stage: 'adult', branch: 'balance', description: 'あめあがりの そらに にじを かける。', palette: { body: '#c9d4ff', accent: '#5b6cff' } },

  // --- タネ系統（しょくぶつ）---
  { id: 'tane_egg', lineId: 'tane', name: 'タネのたまご', stage: 'egg', description: 'つちの いい においが する。', palette: { body: '#efe6cf', accent: '#c9a96e' } },
  { id: 'tane_baby', lineId: 'tane', name: 'タネポン', stage: 'baby', description: 'あたまに ふたばが はえている。', palette: { body: '#d8efb5', accent: '#7cc142' } },
  { id: 'tane_child', lineId: 'tane', name: 'メブキン', stage: 'child', description: 'おひさまが だいすきで いつも うえを むく。', palette: { body: '#c4e79a', accent: '#5aa832' } },
  { id: 'tane_courage', lineId: 'tane', name: 'ヒマワリオン', stage: 'adult', branch: 'courage', description: 'おおきな はなで みんなを げんきに する。', palette: { body: '#ffe066', accent: '#d98e04' } },
  { id: 'tane_kindness', lineId: 'tane', name: 'サクラン', stage: 'adult', branch: 'kindness', description: 'はなびらを くばって なかよしを ふやす。', palette: { body: '#ffd6e0', accent: '#f472a6' } },
  { id: 'tane_nature', lineId: 'tane', name: 'モリノヌシ', stage: 'adult', branch: 'nature', description: 'もりを そだてる おおきな き の せいれい。', palette: { body: '#9ed98a', accent: '#2e7d32' } },
  { id: 'tane_balance', lineId: 'tane', name: 'ニジタネ', stage: 'adult', branch: 'balance', description: 'なないろの みを みのらせる ふしぎな き。', palette: { body: '#d7ccff', accent: '#8e6cf0' } },
];

const byId = new Map(SPECIES.map((s) => [s.id, s]));

export function getSpecies(id: string): SpeciesDef {
  const s = byId.get(id);
  if (!s) throw new Error(`unknown species: ${id}`);
  return s;
}

export function findSpecies(lineId: string, stage: Stage, branch?: Branch): SpeciesDef {
  const s = SPECIES.find((x) => x.lineId === lineId && x.stage === stage && (stage !== 'adult' || x.branch === branch));
  if (!s) throw new Error(`species not found: ${lineId}/${stage}/${branch}`);
  return s;
}

export function getLine(id: string): LineDef {
  const l = LINES.find((x) => x.id === id);
  if (!l) throw new Error(`unknown line: ${id}`);
  return l;
}
