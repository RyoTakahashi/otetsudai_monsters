import type { StorageAdapter } from '../core';

const KEY = 'otetsudai-monster:v1';

/** Web 用の保存先。ネイティブでは AsyncStorage 版に差し替える。 */
export const localStorageAdapter: StorageAdapter = {
  async load() {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  },
  async save(data) {
    try {
      localStorage.setItem(KEY, data);
    } catch {
      /* プライベートモード等では保存できない */
    }
  },
  async clear() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* noop */
    }
  },
};
