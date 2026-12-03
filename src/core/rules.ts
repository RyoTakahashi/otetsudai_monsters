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

// ===== 第2段階：かぞく・つながり・かけら =====

/** かぞくのやくそくの目標（重みの合計）：ひとりなら6、こどもが1人増えるごとに +3 */
export function familyTarget(childCount: number): number {
  return 6 + 3 * Math.max(0, childCount - 1);
}

/** やくそくに選べるのは、週に何度もできる行動だけ（週1・月1・1回の行動では届かないため） */
export const PROMISE_FREQUENCIES = ['daily', 'occasion'] as const;

/** 景色の段階（旗の数）。E1 */
export const SCENERY_LEVELS = [1, 3, 6, 10];

export function sceneryLevel(flags: number): number {
  return SCENERY_LEVELS.filter((t) => flags >= t).length;
}

/** この回数いっしょに記録すると「なかよしペア」（特別なしるし）。E3 */
export const PAIR_BOND = 5;

/** かけらを1つ渡すと、その領域が育つ量となかよし度 */
export const KAKERA_GIFT = { stat: 1, affection: 1 };

/** 1体が1日にもらえるかけら（ちょうどいい：それ以上は「おなかいっぱい」） */
export const KAKERA_PER_DAY = 3;

/** みてみて用に残す出来事の数 */
export const HISTORY_MAX = 200;

// ===== 第3段階：すみか・クイズ・こまりごと =====

/** すみかのマス（6×4） */
export const SUMIKA_COLS = 6;
export const SUMIKA_CELLS = 24;

/** すみかの素材で近づけるのは、1つの行動につき1回・1ポイントまで（実際の行動が主役） */
export const SUMIKA_BOOST = 1;

/** こまりごとを解決したときのなかよし度 */
export const TROUBLE_AFFECTION = 2;

/** クイズを出せる年齢（3歳と6歳の出し分け：5歳から） */
export const QUIZ_MIN_AGE = 5;
export const QUIZ_QUESTIONS = 3;
