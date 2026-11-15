import { useCallback, useEffect, useRef, useState } from 'react';
import { GameError, createInitialState, deserialize, serialize, toDateKey, type GameState, type StorageAdapter } from '../core';

export type Act = (fn: (s: GameState, now: Date) => GameState) => boolean;

export function useGame(adapter: StorageAdapter) {
  const [state, setState] = useState<GameState | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const ref = useRef<GameState | null>(null);

  useEffect(() => {
    adapter.load().then((raw) => {
      const s = deserialize(raw);
      ref.current = s;
      setState(s);
    });
  }, [adapter]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const act: Act = useCallback(
    (fn) => {
      const prev = ref.current;
      if (!prev) return false;
      try {
        const next = fn(prev, new Date());
        ref.current = next;
        setState(next);
        void adapter.save(serialize(next));
        return true;
      } catch (e) {
        if (e instanceof GameError) {
          setToast(e.message);
          return false;
        }
        throw e;
      }
    },
    [adapter],
  );

  const reset = useCallback(async () => {
    await adapter.clear();
    const s = createInitialState();
    ref.current = s;
    setState(s);
  }, [adapter]);

  return { state, act, toast, setToast, reset };
}

/** 日付が変わったら再描画されるように「今日」を持つ */
export function useToday(): string {
  const [today, setToday] = useState(() => toDateKey(new Date()));
  useEffect(() => {
    const update = () => setToday(toDateKey(new Date()));
    const id = setInterval(update, 60_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return today;
}
