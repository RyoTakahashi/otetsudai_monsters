import type { DomainId, GiftId } from '../types';

// ===== 第3段階のテキスト（すべて下書き・要監修） =====

/**
 * B1 こまりごとのミニドラマ（領域ごとのテンプレート）。
 * 困る → 助けを求める（行動名を差し込む） → ありがとう。悲しみ・恐怖は避け、「ほっとする」で終える。
 */
export const TROUBLE_DRAMA: Record<DomainId, { trouble: string; thanks: string }> = {
  eat: { trouble: 'おさらの ごはんつぶが「さいごまで たべてね」って いってるよ', thanks: 'ぴかぴかの おさらに なったね。ほっと したよ。ありがとう！' },
  water_energy: { trouble: 'みずと でんきが「ちょっと ひとやすみ したいな」って いってるよ', thanks: 'みずと でんきが ひとやすみ できたよ。ありがとう！' },
  things: { trouble: 'モノたちが「まだ つかえるよ」「なかまわけ してね」って いってるよ', thanks: 'モノたちが また だいかつやく できるよ。ありがとう！' },
  nature: { trouble: 'ちいさな いきものたちが「みつけて！」って かくれているよ', thanks: 'いきものたちが うれしそう。ありがとう！' },
  outing: { trouble: 'そとの せかいが「あそびに きて」って よんでいるよ', thanks: 'いっしょに でかけて たのしかったね。ありがとう！' },
  protect: { trouble: 'あめや かぜの ひの じゅんびが まだ みたい', thanks: 'じゅんび ばっちり。あんしん したよ。ありがとう！' },
  family: { trouble: 'かぞくの みんなが「てつだって ほしいな」って いってるよ', thanks: 'かぞくが にっこり。ありがとう！' },
};

/** C2 すきなもの さがし：好物ごとのヒント（試した回数に応じて順に出す。ランダムなし） */
export const GIFT_HINTS: Record<GiftId, string[]> = {
  berry: ['あまい ものが すきみたい', 'あかくて まるい ものが すきみたい'],
  leaf: ['みどりいろの ものが すきみたい', 'かぜで ゆれる ものが すきみたい'],
  water: ['つめたい ものが すきみたい', 'きらきら ひかる ものが すきみたい'],
  sun: ['ぽかぽか あったかいのが すきみたい', 'おそらに ある ものが すきみたい'],
  seed: ['ちいさくて かたい ものが すきみたい', 'つちに うめる ものが すきみたい'],
};

/** F2 おやこクイズの称号（出題した回数） */
export const QUIZ_TITLES: { rounds: number; name: string }[] = [
  { rounds: 1, name: 'はじめての せんせい' },
  { rounds: 5, name: 'クイズ せんせい' },
  { rounds: 15, name: 'なかま はかせ' },
];

/** ③ すみか：かけらを置いたときの見た目（領域ごと・仮） */
export const SUMIKA_ITEMS: Record<DomainId, { emoji: string; name: string }> = {
  eat: { emoji: '🍎', name: 'きのみの き' },
  water_energy: { emoji: '⛲', name: 'いずみ' },
  things: { emoji: '🧺', name: 'たからばこ' },
  nature: { emoji: '🌳', name: 'もり' },
  outing: { emoji: '🪨', name: 'こみち' },
  protect: { emoji: '🏮', name: 'あかり' },
  family: { emoji: '🏡', name: 'おうち' },
};
