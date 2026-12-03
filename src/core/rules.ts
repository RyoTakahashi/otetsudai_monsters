import type { Frequency } from './types';

// ===== バランス調整はこのファイルで =====

/** 頻度ごとの重み（＝獲得ポイント）。難易度に相当 */
export const FREQUENCY_WEIGHT: Record<Frequency, number> = {
  daily: 1,
  occasion: 2,
  weekly: 3,
  monthly: 5,
  once: 5,
};

export const FREQUENCY_LABEL: Record<Frequency, string> = {
  daily: 'まいにち',
  occasion: 'できたとき',
  weekly: 'しゅうに1かい',
  monthly: 'つきに1かい',
  once: 'いちどだけ',
};

/** このポイントに達すると、その小分類のキャラに出会える（毎日の行動なら3回、週1なら1回） */
export const ENCOUNTER_POINTS = 3;

/** パーティの最大人数 */
export const PARTY_MAX = 3;

/** 領域ステータスがこの値を越えるたびに「いきかわり」（各領域3段階） */
export const IKIKAWARI_THRESHOLDS = [6, 20, 45];

/** なかよし度の上がり方 */
export const AFFECTION = {
  /** パーティにいて行動を記録したとき */
  perRecord: 1,
  /** おせわ（1体につき1日1回） */
  care: 2,
  /** 出会ったときのおくりもの（好物 / それ以外） */
  giftFavorite: 3,
  giftOther: 1,
};

/** なかよし度の段階（ハートの数） */
export const AFFECTION_LEVELS = [5, 15, 30];

/** なかよしの段階の名前（コンセプト C1：気づく→近づく→ぎゅっ） */
export const NAKAYOSHI_NAMES = ['はじめまして', 'きづく', 'ちかづく', 'ぎゅっ'];

/** 同じ演出をこの回数見たら、つぎからは短縮版 */
export const SHORT_AFTER = 3;

/** この年齢以下は説明の文を減らして演出を短くする */
export const COMPACT_MAX_AGE = 4;

/** 遊んだ時間の記録を残す日数 */
export const PLAYLOG_DAYS = 14;

/** 保護者が延長するときの分数 */
export const EXTENSION_MINUTES = 15;

export function affectionLevel(affection: number): number {
  return AFFECTION_LEVELS.filter((t) => affection >= t).length;
}

export function stageForStat(value: number): number {
  return IKIKAWARI_THRESHOLDS.filter((t) => value >= t).length;
}
