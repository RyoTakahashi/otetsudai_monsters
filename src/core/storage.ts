import { STATE_VERSION, createInitialState } from './engine';
import { affectionLevel } from './rules';
import type { Child, Companion, GameState } from './types';

/**
 * 永続化アダプタ。Web では localStorage、ネイティブでは AsyncStorage / MMKV 等で実装する。
 * 非同期 I/F にしておくことで、どちらにも合わせられる。
 */
export interface StorageAdapter {
  load(): Promise<string | null>;
  save(data: string): Promise<void>;
  clear(): Promise<void>;
}

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

export function deserialize(raw: string | null): GameState {
  if (!raw) return createInitialState();
  try {
    const parsed = JSON.parse(raw) as GameState;
    return migrate(parsed);
  } catch {
    return createInitialState();
  }
}

/** バージョンアップ時のデータ移行をここに追加していく */
function migrate(state: GameState): GameState {
  if (!state || typeof state !== 'object' || !Array.isArray(state.children)) return createInitialState();
  // v1（旧プロトタイプ：1体育成）とはデータ構造が別物のため引き継がない
  if (!state.version || state.version < 2) return createInitialState();
  const base = createInitialState();
  return {
    ...base,
    ...state,
    settings: { ...base.settings, ...state.settings },
    // v2 → v3：予告・しるし・まいにちの記録を追加（既存の段階はしるしとして引き継ぐ）
    // v3 → v4：かぞくのやくそく・つながり・みてみての履歴を追加
    // v4 → v5：すみか・すきなもの さがし・クイズ・こまりごと・音の設定を追加
    family: state.family ?? base.family,
    children: state.children.map(migrateChild),
    version: STATE_VERSION,
  };
}

function migrateChild(c: Child): Child {
  return { ...c, playLog: c.playLog ?? {}, eventSeen: c.eventSeen ?? {}, bonds: c.bonds ?? {}, history: c.history ?? [], sumika: c.sumika ?? [], sumikaBoosted: c.sumikaBoosted ?? [], quiz: c.quiz ?? { rounds: 0 }, companions: c.companions.map(migrateCompanion) };
}

function migrateCompanion(raw: Companion): Companion {
  const c = { ...raw, favorite: raw.favorite ?? { found: false, tried: [] } };
  if (c.marks) return c;
  const marks: Companion['marks'] = [];
  for (const [domain, stage] of Object.entries(c.stages) as [keyof Companion['stages'], number][]) {
    for (let s = 1; s <= stage; s++) marks.push({ domain, stage: s, at: c.metAt });
  }
  return { ...c, nakayoshiShown: c.nakayoshiShown ?? affectionLevel(c.affection), pendingIkikawari: [], stageTally: {}, marks };
}
