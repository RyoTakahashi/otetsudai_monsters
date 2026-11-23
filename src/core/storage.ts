import { STATE_VERSION, createInitialState } from './engine';
import type { GameState } from './types';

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
  return { ...createInitialState(), ...state, version: STATE_VERSION };
}
