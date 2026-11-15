import { ELEMENT_IDS } from './elements';
import type { Branch, Difficulty, ElementId, Stage } from './types';

// ===== 成長バランス =====
// 1日 4〜6タスク（≒60〜120XP）想定で
//   Lv3  孵化     … 初日
//   Lv8  こども   … 4日前後
//   Lv15 おとな   … 2週間弱
//   Lv20 旅立ち可 … 3週間前後
export const MAX_LEVEL = 30;
export const STAGE_LEVELS: Record<Stage, number> = { egg: 1, baby: 3, child: 8, adult: 15 };
export const GRADUATE_LEVEL = 20;
export const STAGE_ORDER: Stage[] = ['egg', 'baby', 'child', 'adult'];

/** level → level+1 に必要なXP */
export function xpToNext(level: number): number {
  return 20 + (level - 1) * 10;
}

/** そのレベルに到達するための累計XP */
export function totalXpForLevel(level: number): number {
  const n = level - 1;
  return 20 * n + 5 * n * (n - 1);
}

export function levelFromXp(xp: number): number {
  let level = 1;
  while (level < MAX_LEVEL && xp >= totalXpForLevel(level + 1)) level++;
  return level;
}

export function levelProgress(xp: number): { level: number; current: number; needed: number; isMax: boolean } {
  const level = levelFromXp(xp);
  if (level >= MAX_LEVEL) return { level, current: 0, needed: 0, isMax: true };
  return { level, current: xp - totalXpForLevel(level), needed: xpToNext(level), isMax: false };
}

export function stageForLevel(level: number): Stage {
  let stage: Stage = 'egg';
  for (const s of STAGE_ORDER) if (level >= STAGE_LEVELS[s]) stage = s;
  return stage;
}

/** 連続日数ボーナス込みの獲得XP */
export function taskXp(difficulty: Difficulty, streak: number): number {
  const base = difficulty * 10;
  const mult = streak >= 7 ? 1.2 : streak >= 3 ? 1.1 : 1;
  return Math.round(base * mult);
}

export function elementPoints(difficulty: Difficulty): number {
  return difficulty;
}

/**
 * おとなへの進化先を決める。
 * どれか1つが突出していればその属性、3つがバランスよく育っていれば「にじ（balance）」。
 */
export const BALANCE_MAX_SHARE = 0.42;
export const BALANCE_MIN_SHARE = 0.24;

export function decideBranch(elements: Record<ElementId, number>): Branch {
  const total = ELEMENT_IDS.reduce((s, e) => s + elements[e], 0);
  if (total <= 0) return 'courage';
  const shares = ELEMENT_IDS.map((e) => elements[e] / total);
  if (Math.max(...shares) < BALANCE_MAX_SHARE && Math.min(...shares) >= BALANCE_MIN_SHARE) return 'balance';
  let best: ElementId = ELEMENT_IDS[0];
  for (const e of ELEMENT_IDS) if (elements[e] > elements[best]) best = e;
  return best;
}
